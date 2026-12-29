import type { VoxelDocument } from "../model/document.ts";
import { errorText } from "../model/values.ts";
import type { PaletteContext } from "./palette.ts";
import { allIndices, decodeColors, encodeColors } from "../editor/colors.ts";
import { $, input, select, required } from "./controls.ts";
import { download as saveFile } from "./download.ts";

type PaletteData = { colors: number[]; notes?: string[]; materials?: VoxelDocument["materials"] };

export async function palettePNG(doc: Pick<VoxelDocument, "palette">) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 1;
  const ctx = required(canvas.getContext("2d"), "контекст 2D");
  const pixels = ctx.createImageData(256, 1);
  for (const i of allIndices) {
    const rgb = doc.palette[i];
    pixels.data.set([rgb >> 16, (rgb >> 8) & 255, rgb & 255, 255], (i - 1) * 4);
  }
  ctx.putImageData(pixels, 0, 0);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve));
  if (!blob) throw Error("Не удалось создать изображение палитры");
  return new Uint8Array(await blob.arrayBuffer());
}

async function readPNG(file: File): Promise<PaletteData> {
  const header = new DataView(await file.slice(0, 24).arrayBuffer());
  const width = header.getUint32(16),
    height = header.getUint32(20);
  if (header.getUint32(0) !== 0x89504e47 || width * height < 1 || width * height > 256)
    throw Error("В палитре PNG должно быть от 1 до 256 пикселей");
  const image = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = required(canvas.getContext("2d"), "контекст 2D");
  try {
    ctx.drawImage(image, 0, 0);
  } finally {
    image.close();
  }
  const data = ctx.getImageData(0, 0, width, height).data;
  const colors: number[] = [];
  // Voxelbox writes a 256×1 strip with the last pixel transparent.
  const offset = data.length === 1024 && !data[3] ? 4 : 0;
  for (let j = offset; j < data.length && colors.length < 255; j += 4)
    colors.push(data[j] * 65536 + data[j + 1] * 256 + data[j + 2]);
  return { colors };
}

export function paletteFiles(
  {
    getSession,
    getIndices,
    command,
    download = saveFile,
    status,
  }: Pick<PaletteContext, "getSession" | "getIndices" | "command" | "download" | "status">,
  remember: (name: string, colors: Uint32Array) => void,
) {
  $("pal-export").onclick = async () => {
    try {
      const { doc } = getSession(),
        format = select("pal-format").value;
      const name = $("filename").textContent.replace(/\.[^.]+$/, "") + "-palette.";
      if (format === "png") await download(await palettePNG(doc), name + "png", "image/png");
      else {
        const json = format === "json";
        const data = new TextEncoder().encode(encodeColors(doc, json ? "json" : "rgb"));
        await download(data, name + (json ? "json" : "txt"), json ? "application/json" : "text/plain");
      }
      status("Палитра передана на сохранение");
    } catch (err) {
      if (!(err instanceof Error && err.name === "AbortError"))
        status("Ошибка экспорта палитры. " + errorText(err));
    }
  };

  async function read(file?: File) {
    if (!file) return;
    const s = getSession(),
      current = s.current,
      subset = input("pal-subset").checked;
    const selection = getIndices();
    try {
      if (file.size > 1024 * 1024) throw Error("Файл палитры больше 1 МиБ");
      const data = /\.png$/i.test(file.name) ? await readPNG(file) : decodeColors(await file.text());
      if (s !== getSession() || current !== s.current)
        throw Error("Проект изменился, повторите импорт");
      const palette = s.doc.palette.slice();
      const materials = data.materials && { ...s.doc.materials };
      const targets = subset ? selection : allIndices.slice(0, data.colors.length);
      if (subset && data.colors.length !== 255 && data.colors.length !== targets.length)
        throw Error("Выберите столько же ячеек, сколько цветов в файле");
      for (const [i, index] of targets.entries()) {
        const source = data.colors.length === 255 ? index - 1 : i;
        palette[index] = data.colors[source];
        if (materials && data.materials) {
          if (data.materials[source + 1]) materials[index] = data.materials[source + 1];
          else delete materials[index];
        }
      }
      command(
        {
          palette,
          ...(materials && { materials }),
          ...(!subset && data.notes && { notes: data.notes }),
        },
        "Палитра загружена",
      );
      if (!subset && data.colors.length === 255) remember(file.name, palette);
    } catch (err) {
      status("Ошибка импорта палитры. " + errorText(err));
    }
  }
  $("pal-import").onclick = () => $("pal-file").click();
  const picker = input("pal-file");
  picker.onchange = () => {
    const file = picker.files?.[0];
    picker.value = "";
    read(file);
  };
  const root = $("palette");
  root.addEventListener("dragover", (e) => {
    if (!e.dataTransfer?.types.includes("Files")) return;
    e.stopPropagation();
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
  });
  root.addEventListener("drop", (e) => {
    const file = e.dataTransfer?.files[0];
    if (!file || !/\.(json|txt|png)$/i.test(file.name)) return;
    e.preventDefault();
    e.stopPropagation();
    read(file);
  });
}
