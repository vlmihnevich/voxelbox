import { VoxelVolume, mapVec3 } from "../model/volume.ts";
import { defaultPalette } from "../model/palette.ts";

export function encodeVox({ volume, palette }: { volume: VoxelVolume; palette: Uint32Array }) {
  const bytes = new Uint8Array(8 + 12 + 24 + 16 + 4 * volume.count + 12 + 1024);
  const view = new DataView(bytes.buffer);
  let at = 0;
  function tag(s: string) {
    for (const c of s) bytes[at++] = c.charCodeAt(0);
  }
  function uint(n: number) {
    view.setUint32(at, n, true);
    at += 4;
  }
  function header(id: string, size: number, children = 0) {
    tag(id);
    uint(size);
    uint(children);
  }
  tag("VOX ");
  uint(150);
  header("MAIN", 0, bytes.length - 20);
  header("SIZE", 12);
  volume.size.forEach(uint);
  header("XYZI", 4 + 4 * volume.count);
  uint(volume.count);
  for (const entry of volume.occupied()) {
    bytes.set(entry, at);
    at += 4;
  }
  header("RGBA", 1024);
  for (let i = 1; i <= 255; i++) {
    const rgb = palette[i];
    bytes.set([rgb >> 16, (rgb >> 8) & 255, rgb & 255, 255], at);
    at += 4;
  }
  return bytes;
}

// Strict flat, single-model profile. Refuse unsupported data before replacing the document.
export function decodeVox(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const tag = (at: number) => String.fromCharCode(...bytes.subarray(at, at + 4));
  const uint = (at: number) => view.getUint32(at, true);
  function requireValue(ok: unknown, message: string): asserts ok {
    if (!ok) throw new Error(message);
  }
  requireValue(bytes.length >= 20 && tag(0) === "VOX ", "Файл не содержит заголовок VOX.");
  requireValue(uint(4) === 150, "Поддерживается однообъектный VOX версии 150.");
  requireValue(
    tag(8) === "MAIN" && uint(12) === 0 && uint(16) === bytes.length - 20,
    "Повреждён блок MAIN.",
  );
  const blocks = new Map<string, { start: number; length: number }>();
  for (let at = 20; at < bytes.length;) {
    requireValue(at + 12 <= bytes.length, "Неполный заголовок блока.");
    const id = tag(at),
      length = uint(at + 4),
      start = at + 12;
    requireValue(start + length <= bytes.length, "Неполный блок " + id);
    requireValue(
      ["SIZE", "XYZI", "RGBA", "PACK"].includes(id) && !blocks.has(id) && uint(at + 8) === 0,
      "Поддерживается одна плоская модель. Дополнительный блок: " + id,
    );
    blocks.set(id, { start, length });
    at = start + length;
  }
  const pack = blocks.get("PACK"),
    size = blocks.get("SIZE"),
    data = blocks.get("XYZI");
  requireValue(!pack || (pack.length === 4 && uint(pack.start) === 1), "Файл содержит набор моделей.");
  requireValue(
    size?.length === 12 && data && data.length >= 4,
    "Отсутствует размер или список вокселей.",
  );
  const volume = new VoxelVolume(mapVec3([0, 4, 8], (i) => uint(size.start + i)));
  const count = uint(data.start);
  requireValue(
    count <= volume.size.reduce((a, b) => a * b) && data.length === 4 + count * 4,
    "Некорректное число вокселей.",
  );
  const used = new Set<number>();
  for (let i = 0; i < count; i++) {
    const at = data.start + 4 + i * 4;
    const [x, y, z, index] = bytes.subarray(at, at + 4);
    requireValue(index && !volume.get(x, y, z), "Пустой индекс или повтор координат.");
    volume.set(x, y, z, index);
    used.add(index);
  }
  const palette = defaultPalette(),
    rgba = blocks.get("RGBA");
  if (rgba) {
    requireValue(rgba.length === 1024, "Повреждена палитра.");
    for (let i = 1; i <= 255; i++) {
      const at = rgba.start + (i - 1) * 4;
      requireValue(
        !used.has(i) || bytes[at + 3] === 255,
        "Прозрачные воксели выходят за профиль прототипа.",
      );
      palette[i] = (bytes[at] << 16) | (bytes[at + 1] << 8) | bytes[at + 2];
    }
  }
  return { volume, palette };
}
