import { names } from "../model/names.ts";
import { mapVec3, type Vec3, type Point } from "../model/volume.ts";
import type { MeshVolume } from "./mesh-profile.ts";
type Matrix = { name: string; w: number; h: number; d: number; offset: Vec3; colors: Uint32Array };
import { VoxelDocument, layer } from "../model/document.ts";
import { VoxelVolume, validSize } from "../model/volume.ts";
import { EMPTY, indexColors, indexedDocument } from "./image.ts";

function check(ok: unknown, message = "Повреждён файл объёма."): asserts ok {
  if (!ok) throw new Error(message);
}

function length(size: Point) {
  check(validSize(size), "Объём должен помещаться в 256 × 256 × 256.");
  return size[0] * size[1] * size[2];
}
const rgb = (r: number, g: number, b: number) => (r << 16) | (g << 8) | b;
const channels = (c: number) => [c >> 16, (c >> 8) & 255, c & 255];
const viewOf = (bytes: Uint8Array) => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
const readSize = (view: DataView, start: number) =>
  mapVec3([0, 4, 8], (i) => view.getUint32(start + i, true));
const writeSize = (view: DataView, start: number, size: Point) =>
  size.forEach((n, i) => view.setUint32(start + i * 4, n, true));

export function encodeXRaw(volume: MeshVolume, palette: Uint32Array) {
  const count = length(volume.size),
    bytes = new Uint8Array(24 + count + 256 * 4);
  const view = viewOf(bytes);
  bytes.set([88, 82, 65, 87, 0, 4, 8, 8]);
  writeSize(view, 8, volume.size);
  view.setUint32(20, 256, true);
  const [w, h] = volume.size;
  volume.forEach((x, y, z, index) => {
    bytes[24 + x + w * (y + h * z)] = index;
  });
  for (let i = 1; i < 256; i++) bytes.set([...channels(palette[i]), 255], 24 + count + 4 * i);
  return bytes;
}

export function decodeXRaw(bytes: Uint8Array) {
  const view = viewOf(bytes);
  check(bytes.length >= 24 && view.getUint32(0) === 0x58524157, "Нет заголовка XRAW.");
  const size = readSize(view, 8),
    count = length(size);
  const bits = bytes[7],
    colors = view.getUint32(20, true);
  check(
    bytes[4] === 0 && bytes[5] === 4 && bytes[6] === 8 && [0, 8, 16].includes(bits),
    "Поддерживается XRAW RGBA8 с палитрой 8/16 бит или прямыми цветами.",
  );
  const begin = 24 + count * (bits ? bits / 8 : 4);
  check(
    bytes.length === begin + (bits ? 4 * colors : 0),
    "Размер данных XRAW не совпадает с заголовком.",
  );
  check(!bits || (colors > 0 && colors <= 2 ** bits));
  if (bits === 8) {
    const palette = new Uint32Array(256),
      indices = bytes.slice(24, begin);
    for (let i = 1; i < colors; i++) {
      const p = begin + 4 * i;
      palette[i] = rgb(bytes[p], bytes[p + 1], bytes[p + 2]);
    }
    check(indices.every((i) => i < colors));
    return indexedDocument({ size, indices, palette }, "XRAW");
  }
  const pixels = new Uint32Array(count).fill(EMPTY);
  for (let i = 0; i < count; i++) {
    const index = bits ? view.getUint16(24 + 2 * i, true) : i;
    if (bits && index >= colors) continue;
    const p = (bits ? begin : 24) + 4 * index;
    if (bits || bytes[p + 3]) pixels[i] = rgb(bytes[p], bytes[p + 1], bytes[p + 2]);
  }
  return indexedDocument({ size, ...indexColors(pixels) }, "XRAW");
}

// SLAB6 uses [x][y][z] with the top voxel first and a 6-bit VGA palette.
// Its 255 is air. Map every other index to 1..255, including opaque black.
export function encodeSlab(volume: MeshVolume, palette: Uint32Array) {
  const count = length(volume.size),
    bytes = new Uint8Array(12 + count + 768);
  const [, h, d] = volume.size;
  writeSize(viewOf(bytes), 0, volume.size);
  bytes.fill(255, 12, 12 + count);
  volume.forEach((x, y, z, i) => {
    bytes[12 + (x * h + y) * d + d - 1 - z] = i - 1;
  });
  for (let i = 0; i < 255; i++)
    bytes.set(
      channels(palette[i + 1]).map((c) => Math.round((c * 63) / 255)),
      12 + count + 3 * i,
    );
  return bytes;
}

export function decodeSlab(bytes: Uint8Array) {
  check(bytes.length >= 781, "Неполный заголовок SLAB6.");
  const size = readSize(viewOf(bytes), 0),
    count = length(size);
  check(bytes.length === 12 + count + 768, "Размер данных SLAB6 не совпадает с заголовком.");
  const palette = new Uint32Array(256),
    indices = new Uint8Array(count);
  for (let i = 0; i < 255; i++) {
    const p = 12 + count + 3 * i;
    const channels = bytes.subarray(p, p + 3);
    check(
      channels.every((c) => c <= 63),
      "Цвет SLAB6 выходит за пределы палитры VGA.",
    );
    const [r, g, b] = channels.map((c) => Math.round((c * 255) / 63));
    palette[i + 1] = rgb(r, g, b);
  }
  const [w, h, d] = size;
  let p = 12;
  for (let x = 0; x < w; x++)
    for (let y = 0; y < h; y++)
      for (let z = d - 1; z >= 0; z--) indices[x + w * (y + h * z)] = (bytes[p++] + 1) & 255;
  return indexedDocument({ size, palette, indices }, "SLAB6");
}

export function encodeQB(volume: MeshVolume, palette: Uint32Array, name = "Voxelbox") {
  const count = length(volume.size);
  const label = new TextEncoder().encode(name.slice(0, 60));
  const bytes = new Uint8Array(24 + 1 + label.length + 24 + count * 4);
  const view = viewOf(bytes);
  // Version 1.1, RGBA, left-handed Y up, uncompressed, ordinary alpha.
  bytes.set([1, 1, 0, 0]);
  view.setUint32(20, 1, true);
  bytes[24] = label.length;
  bytes.set(label, 25);
  const [w, h, d] = volume.size,
    start = 25 + label.length;
  writeSize(view, start, [w, d, h]);
  const colors = Array.from(palette, (c) => [...channels(c), 255]);
  volume.forEach((x, y, z, index) => bytes.set(colors[index], start + 24 + 4 * (x + w * (z + d * y))));
  return bytes;
}

export function decodeQB(bytes: Uint8Array) {
  const view = viewOf(bytes);
  let cursor = 0;
  function read(signed = false) {
    check(cursor + 4 <= bytes.length, "Неожиданный конец файла QB.");
    const n = signed ? view.getInt32(cursor, true) : view.getUint32(cursor, true);
    cursor += 4;
    return n;
  }
  const version = read(),
    bgra = read(),
    rightHanded = read(),
    compressed = read(),
    visibility = read(),
    count = read();
  check(
    version &&
      count > 0 &&
      count <= 1024 &&
      [bgra, rightHanded, compressed, visibility].every((n) => n < 2),
    "Некорректный заголовок Qubicle Binary.",
  );
  const min: Vec3 = [Infinity, Infinity, Infinity],
    max: Vec3 = [-Infinity, -Infinity, -Infinity],
    matrices: Matrix[] = [];
  let total = 0;
  for (let m = 0; m < count; m++) {
    const len = bytes[cursor++];
    check(cursor + len + 24 <= bytes.length);
    const name =
      new TextDecoder().decode(bytes.subarray(cursor, cursor + len)) || names().matrix + " " + (m + 1);
    cursor += len;
    const w = read(),
      h = read(),
      d = read(),
      x = read(true),
      y = read(true),
      z = read(true);
    const amount = length([w, h, d]);
    total += amount;
    check(total <= 256 ** 3, "Суммарный размер матриц QB превышает 256³.");
    const offset: Vec3 = [x, rightHanded ? -z - d : z, y];
    [w, d, h].forEach((n, i) => {
      min[i] = Math.min(min[i], offset[i]);
      max[i] = Math.max(max[i], offset[i] + n);
    });
    const colors = new Uint32Array(amount).fill(EMPTY);
    let pos = 0;
    for (let plane = 0; plane < d; plane++) {
      const end = (plane + 1) * w * h;
      while (pos < end) {
        let packed = read(),
          run = 1;
        if (compressed && packed === 2) {
          run = read();
          packed = read();
        } else check(!compressed || packed !== 6, "Пустой конец среза QB.");
        check(run > 0 && pos + run <= end, "Серия QB выходит за границу среза.");
        if (packed >>> 24) {
          const c0 = packed & 255,
            c1 = (packed >>> 8) & 255,
            c2 = (packed >>> 16) & 255;
          colors.fill(bgra ? rgb(c2, c1, c0) : rgb(c0, c1, c2), pos, pos + run);
        }
        pos += run;
      }
      if (compressed) check(read() === 6, "Нет маркера конца среза QB.");
    }
    matrices.push({ name, w, h, d, offset, colors });
  }
  check(cursor === bytes.length, "После последней матрицы QB остались данные.");
  const size = mapVec3(max, (n, i) => n - min[i]);
  length(size);
  const pixels = new Uint32Array(total);
  let at = 0;
  for (const m of matrices) {
    pixels.set(m.colors, at);
    at += m.colors.length;
    m.colors = new Uint32Array(0);
  }
  const { indices, palette } = indexColors(pixels);
  const doc = new VoxelDocument(new VoxelVolume(size), palette);
  at = 0;
  doc.layers = matrices.map(({ name, w, h, d, offset }) => {
    const grid = new VoxelVolume(size),
      [a, b, c] = offset.map((n, i) => n - min[i]);
    for (let z = 0; z < d; z++)
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const color = indices[at++];
          if (color) grid.set(a + x, b + (rightHanded ? d - 1 - z : z), c + y, color);
        }
    return layer(name, grid);
  });
  return doc;
}

export function decodeXYZ(text: string) {
  const min: Vec3 = [Infinity, Infinity, Infinity],
    max: Vec3 = [-Infinity, -Infinity, -Infinity];
  const points: number[][] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.split("#")[0].trim();
    if (!line) continue;
    const values = line.split(/\s+/).map(Number);
    check(
      values.length === 6 &&
        values.every((v, i) => Number.isSafeInteger(v) && (i < 3 || (v >= 0 && v <= 255))),
      "Ожидаются целые числа X Y Z R G B.",
    );
    check(points.length < 1000000, "В таблице XYZ больше миллиона точек.");
    for (let i = 0; i < 3; i++) {
      min[i] = Math.min(min[i], values[i]);
      max[i] = Math.max(max[i], values[i]);
    }
    points.push(values);
  }
  const size = mapVec3(max, (n, i) => n - min[i] + 1);
  const buffer = new Uint32Array(length(size)).fill(EMPTY);
  for (const [x, y, z, r, g, b] of points)
    buffer[x - min[0] + size[0] * (y - min[1] + size[1] * (z - min[2]))] = rgb(r, g, b);
  return indexedDocument({ size, ...indexColors(buffer) }, "XYZ");
}
