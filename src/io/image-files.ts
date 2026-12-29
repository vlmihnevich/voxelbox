import type { MeshVolume } from "./mesh-profile.ts";
import type { ImageOptions } from "./image.ts";
export type ImageImportOptions = ImageOptions & {
  columns: number;
  rows: number;
  depth: number;
  resolution: number;
};
import { imageVolume, slicePixels } from "./image.ts";

const fflate = () => import("../../node_modules/three/examples/jsm/libs/fflate.module.js");

export async function zip(files: Record<string, Uint8Array>) {
  const { zipSync } = await fflate();
  return zipSync(files, { level: 0 });
}

export async function unpackSlices(file: File) {
  const { unzipSync } = await fflate();
  let count = 0,
    size = 0;
  const entries = unzipSync(new Uint8Array(await file.arrayBuffer()), {
    filter(entry) {
      if (!/\.png$/i.test(entry.name) || entry.name.includes("__MACOSX/")) return false;
      size += entry.originalSize;
      if (++count > 256 || size > 100 * 1024 * 1024)
        throw new Error("В архиве больше 256 срезов или 100 МБ данных.");
      return true;
    },
  });
  const files = Object.entries(entries).map(
    ([name, data]) => new File([data.slice()], name, { type: "image/png" }),
  );
  if (!files.length) throw new Error("В архиве не найдены PNG-срезы.");
  return files;
}

async function pixels(file: File) {
  try {
    return await createImageBitmap(file);
  } catch {
    throw new Error("Не удалось декодировать изображение " + file.name);
  }
}

function dimensions(
  bitmap: ImageBitmap,
  { columns, rows, resolution }: Pick<ImageImportOptions, "columns" | "rows" | "resolution">,
) {
  const w = bitmap.width / columns,
    h = bitmap.height / rows;
  if (!Number.isInteger(w) || !Number.isInteger(h))
    throw new Error("Число рядов и столбцов должно делить размер листа нацело.");
  const scale = Math.min(1, resolution / Math.max(w, h));
  const width = Math.max(1, Math.round(w * scale)),
    height = Math.max(1, Math.round(h * scale));
  return { w, h, width, height };
}

function canvas2D(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw Error("Не удалось подготовить изображение.");
  return ctx;
}

export async function jpegSnapshot(source: ImageBitmapSource, quality: number, background: string) {
  if (!Number.isInteger(quality) || quality < 1 || quality > 100)
    throw Error("Задайте качество от 1 до 100%.");
  const image = await createImageBitmap(source);
  try {
    const ctx = canvas2D(image.width, image.height);
    ctx.fillStyle = "#ffffff";
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, image.width, image.height);
    ctx.drawImage(image, 0, 0);
    const result = await new Promise<Blob | null>((r) =>
      ctx.canvas.toBlob(r, "image/jpeg", quality / 100),
    );
    if (result?.type !== "image/jpeg") throw Error("Браузер не смог записать JPEG.");
    return result;
  } finally {
    image.close();
  }
}

export async function loadImages(
  files: readonly File[],
  options: ImageImportOptions,
  signal: AbortSignal,
) {
  const images: ImageData[] = [];
  const sheet = options.mode === "sheet";
  const { columns, rows, depth } = sheet ? options : { columns: 1, rows: 1, depth: 1 };
  if (depth > 256 || depth > columns * rows) throw new Error("Проверьте число ячеек на листе.");
  for (const file of files) {
    signal.throwIfAborted();
    const bitmap = await pixels(file);
    try {
      const { w, h, width, height } = dimensions(bitmap, {
        columns,
        rows,
        resolution: options.resolution,
      });
      const ctx = canvas2D(width, height);
      ctx.imageSmoothingEnabled = false;
      for (let i = 0; i < depth; i++) {
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(
          bitmap,
          (i % columns) * w,
          Math.floor(i / columns) * h,
          w,
          h,
          0,
          0,
          width,
          height,
        );
        images.push(ctx.getImageData(0, 0, width, height));
      }
    } finally {
      bitmap.close();
    }
    if (options.mode !== "slices") break;
  }
  signal.throwIfAborted();
  return imageVolume(images, sheet ? { ...options, mode: "slices" } : options);
}

function png(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject: (reason: unknown) => void) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Не удалось записать PNG."))),
      "image/png",
    ),
  );
}

export async function exportSlices(volume: MeshVolume, palette: Uint32Array, archive: boolean) {
  const [w, h, d] = volume.size;
  if (!volume.count) throw new Error("В сцене нет видимых вокселей.");
  if (Math.max(w, h, d) > 256) throw new Error("Выберите модель с размером до 256 по каждой оси.");
  const cols = archive ? 1 : Math.min(d, Math.ceil(Math.sqrt((d * h) / w)));
  const rows = archive ? 1 : Math.ceil(d / cols);
  const ctx = canvas2D(w * cols, h * rows);
  const files: Record<string, Uint8Array> = {};
  for (let z = 0; z < d; z++) {
    const { data } = slicePixels(volume, palette, z);
    ctx.putImageData(new ImageData(data, w, h), w * (z % cols), archive ? 0 : h * Math.floor(z / cols));
    if (archive) {
      const file = await png(ctx.canvas);
      files["z" + String(z).padStart(3, "0") + ".png"] = new Uint8Array(await file.arrayBuffer());
    }
  }
  if (archive) return { data: await zip(files), suffix: "-slices.zip", mime: "application/zip" };
  return {
    data: await png(ctx.canvas),
    suffix: "-z" + d + "-" + cols + "x" + rows + ".png",
    mime: "image/png",
  };
}
