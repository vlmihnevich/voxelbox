// A selection is a flat collection of local files. No path is ever opened.
// Duplicate basenames (including within a ZIP) would be ambiguous.
export function assetName(path: string) {
  const parts = path.replaceAll("\\", "/").split("/");
  if (
    !path ||
    path.length > 1024 ||
    /[:?#\x00-\x1f\x7f]/.test(path) ||
    parts.some((part) => !part || part === "..") ||
    parts.at(-1) === "."
  )
    throw Error("Для модели нужны локальные файлы без ссылок и переходов в родительскую папку.");
  return parts[parts.length - 1].normalize("NFC").toLowerCase();
}

const MiB = 1024 * 1024;
async function pngSize(file: File) {
  const bytes = new DataView(await file.slice(0, 33).arrayBuffer());
  if (
    bytes.byteLength !== 33 ||
    bytes.getUint32(0) !== 0x89504e47 ||
    bytes.getUint32(4) !== 0x0d0a1a0a ||
    bytes.getUint32(8) !== 13 ||
    bytes.getUint32(12) !== 0x49484452
  )
    throw Error("Повреждён заголовок PNG · " + file.name);
  const width = bytes.getUint32(16),
    height = bytes.getUint32(20);
  if (!width || !height || width > 4096 || height > 4096 || file.size > 32 * MiB)
    throw Error("Для текстуры PNG допустимо до 4096 на сторону и до 32 МиБ на файл.");
  return { width, height };
}

export async function meshSelection(files: readonly File[]) {
  const models = files.filter((f) => /\.(obj|ply)$/i.test(f.name));
  const libraries = files.filter((f) => /\.mtl$/i.test(f.name));
  const textures = files.filter((f) => /\.png$/i.test(f.name));
  if (
    models.length !== 1 ||
    libraries.length > 1 ||
    textures.length > 16 ||
    files.length !== 1 + libraries.length + textures.length ||
    (textures.length && (!libraries.length || !/\.obj$/i.test(models[0].name)))
  )
    throw Error("Выберите один OBJ с библиотекой MTL и до 16 текстур PNG или одну модель PLY.");
  const file = models[0],
    materials = libraries.at(0);
  if (materials && materials.size > 4 * MiB) throw Error("Выберите MTL размером до 4 МиБ.");
  if (new Set(textures.map((f) => assetName(f.name))).size !== textures.length)
    throw Error("Имена файлов модели должны быть уникальными.");
  let pixels = 0,
    palette = false;
  for (const png of textures) {
    const { width, height } = await pngSize(png);
    pixels += width * height;
    if (pixels > 8 * MiB) throw Error("Суммарный размер текстур PNG превышает 8 Мп.");
    palette = textures.length === 1 && width === 256 && height === 1;
  }
  const mapped =
    !!materials &&
    /\.obj$/i.test(file.name) &&
    /^[ \t]*map_Kd(?:[ \t]|$)/m.test(await materials.text());
  let up: "Y" | "Z" = "Z",
    scale: number | undefined;
  if (palette && mapped) {
    const start = await file.slice(0, 512).text();
    const match = /^# Voxelbox axis=(XYZ|XZ-Y) scale=(\S+)\r?$/m.exec(start);
    const uv = /^vt[ \t]+(\S+)[ \t]+(\S+)/m.exec(start);
    const u = Number(uv?.[1]) * 256;
    const centered = Math.abs(u - Math.floor(u) - 0.5) < 0.001 && Number(uv?.[2]) === 0.5;
    const factor = match ? Number(match[2]) : centered || /^# MagicaVoxel\b/m.test(start) ? 0.1 : 0;
    if (factor > 0 && Number.isFinite(factor)) {
      up = match?.[1] === "XYZ" ? "Z" : "Y";
      scale = factor;
    }
  }
  return { file, materials, textures, up, scale, mapped };
}

// The selection is bounded before decoding. Recheck dimensions in the worker
// and release each temporary bitmap before moving to the next image.
export async function decodeTextures(files: readonly File[]) {
  const result = new Map<string, ImageData>();
  let remaining = 8 * MiB;
  for (const file of files) {
    const { width, height } = await pngSize(file);
    if ((remaining -= width * height) < 0) throw Error("Слишком много пикселей в текстурах.");
    let bitmap: ImageBitmap | undefined;
    try {
      bitmap = await createImageBitmap(file, {
        colorSpaceConversion: "none",
        imageOrientation: "none",
      });
      if (bitmap.width !== width || bitmap.height !== height) throw Error();
      const canvas = new OffscreenCanvas(width, height);
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) throw Error();
      context.drawImage(bitmap, 0, 0);
      result.set(assetName(file.name), context.getImageData(0, 0, width, height));
      canvas.width = canvas.height = 1;
    } catch {
      throw Error("Не удалось прочитать текстуру PNG · " + file.name);
    } finally {
      bitmap?.close();
    }
  }
  return result;
}
