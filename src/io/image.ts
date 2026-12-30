import { names } from "../model/names.ts";
import { mapVec3, type Point, type Vec3 } from "../model/volume.ts";
import type { MeshVolume } from "./mesh-profile.ts";
export type PixelMode = "sprite" | "upright" | "slices" | "height" | "sheet";
export type RasterImage = { width: number; height: number; data: Uint8ClampedArray<ArrayBuffer> };
export type IndexedImage = { size: Point; indices: Uint8Array; palette: Uint32Array };
export interface ImageOptions {
  mode?: PixelMode;
  threshold?: number;
  height?: number;
  reverse?: boolean;
}
import { VoxelDocument } from "../model/document.ts";
import { VoxelVolume, validSize } from "../model/volume.ts";
import { artistPalette } from "../model/palette.ts";

export const EMPTY = 0xffffffff;
const rgb = (r: number, g: number, b: number) => (r << 16) | (g << 8) | b;
const bucket = (c: number) => ((c >> 9) & 0x7c00) | ((c >> 6) & 0x3e0) | ((c >> 3) & 31);

function colorBox(bins: number[], counts: Uint32Array) {
  const min = [31, 31, 31],
    max = [0, 0, 0];
  let weight = 0;
  for (const b of bins) {
    weight += counts[b];
    for (let i = 0; i < 3; i++) {
      const n = (b >> (5 * i)) & 31;
      min[i] = Math.min(min[i], n);
      max[i] = Math.max(max[i], n);
    }
  }
  const ranges = max.map((v, i) => v - min[i]);
  const span = Math.max(...ranges);
  return { bins, weight, score: span * Math.sqrt(weight), shift: 5 * ranges.indexOf(span) };
}

// Keep every distinct color if possible. For larger images perform weighted
// median cut in a bounded histogram, averaging original 8-bit channels.
export function indexColors(pixels: Uint32Array) {
  const exact = new Map<number, number>(),
    palette = artistPalette();
  const indices = new Uint8Array(pixels.length);
  for (const color of pixels) {
    if (color === EMPTY || exact.has(color)) continue;
    exact.set(color, exact.size + 1);
    if (exact.size > 255) break;
  }
  if (!exact.size) throw new Error("Нет видимых вокселей. Проверьте изображение и порог прозрачности.");
  if (exact.size <= 255) {
    for (const [color, index] of exact) palette[index] = color;
    for (let i = 0; i < pixels.length; i++) indices[i] = exact.get(pixels[i]) ?? 0;
    return { palette, indices, quantized: false };
  }

  const counts = new Uint32Array(32768),
    sums = new Uint32Array(32768 * 3);
  const occupied: number[] = [];
  for (const c of pixels) {
    if (c === EMPTY) continue;
    const k = bucket(c);
    if (!counts[k]++) occupied.push(k);
    sums[k * 3] += c >> 16;
    sums[k * 3 + 1] += (c >> 8) & 255;
    sums[k * 3 + 2] += c & 255;
  }
  const boxes = [colorBox(occupied, counts)];
  while (boxes.length < 255) {
    let biggest = 0;
    for (let j = 1; j < boxes.length; j++) if (boxes[j].score > boxes[biggest].score) biggest = j;
    const { bins, weight, score, shift } = boxes[biggest];
    if (!score) break;
    bins.sort((a, b) => ((a >> shift) & 31) - ((b >> shift) & 31));
    let at = 0,
      left = 0;
    do {
      left += counts[bins[at++]];
    } while (at < bins.length - 1 && 2 * left < weight);
    boxes[biggest] = colorBox(bins.slice(0, at), counts);
    boxes.push(colorBox(bins.slice(at), counts));
  }
  const lookup = new Uint8Array(32768);
  boxes.forEach(({ bins, weight }, i) => {
    const total: Vec3 = [0, 0, 0];
    for (const k of bins) {
      lookup[k] = i + 1;
      for (let j = 0; j < 3; j++) total[j] += sums[k * 3 + j];
    }
    palette[i + 1] = rgb(...mapVec3(total, (n) => Math.round(n / weight)));
  });
  for (let i = 0; i < pixels.length; i++)
    if (pixels[i] !== EMPTY) indices[i] = lookup[bucket(pixels[i])];
  return { palette, indices, quantized: true };
}

// Canonical slice order is Z increasing, then Y increasing, X fastest.
// Raster rows run the opposite way to the editor's +Y (or upright +Z).
export function imageVolume(
  images: readonly RasterImage[],
  { mode = "sprite", threshold = 128, height = 32, reverse = false }: ImageOptions = {},
) {
  if (!images.length) throw Error("Нет изображений для импорта.");
  const { width: w, height: h } = images[0];
  const upright = mode === "upright",
    terrain = mode === "height";
  const depth = terrain ? height : mode === "slices" ? images.length : 1;
  const size: Vec3 = upright ? [w, 1, h] : [w, h, depth];
  if (
    !validSize(size) ||
    images.some((img) => img.width !== w || img.height !== h || img.data.length !== 4 * w * h)
  )
    throw new Error("Срезы должны быть одного размера. Максимум 256 ячеек на каждой оси.");
  const area = w * h;
  const pixels = new Uint32Array(terrain ? area : area * depth).fill(EMPTY);
  const heights = new Uint16Array(terrain ? area : 0);
  for (let z = 0; z < (terrain ? 1 : depth); z++) {
    const data = images[reverse && mode === "slices" ? depth - z - 1 : z].data;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const offset = 4 * (x + w * (h - y - 1));
        if (!data[offset + 3] || data[offset + 3] < threshold) continue;
        const r = data[offset],
          g = data[offset + 1],
          b = data[offset + 2];
        const at = x + w * y + area * z;
        if (terrain) {
          heights[at] = Math.round(((0.2126 * r + 0.7152 * g + 0.0722 * b) * height) / 255);
          if (!heights[at]) continue;
        }
        pixels[at] = rgb(r, g, b);
      }
  }
  const result = indexColors(pixels);
  if (terrain) {
    const indices = new Uint8Array(area * depth);
    for (let i = 0; i < area; i++)
      for (let z = 0; z < heights[i]; z++) indices[i + area * z] = result.indices[i];
    result.indices = indices;
  }
  return { ...result, size };
}

export function indexedDocument({ size, indices, palette }: IndexedImage, name?: string) {
  const volume = new VoxelVolume(size);
  const [w, h, d] = size;
  if (indices.length !== w * h * d || palette.length !== 256)
    throw new Error("Некорректная сетка импорта.");
  let offset = 0;
  for (let z = 0; z < d; z++)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++, offset++) if (indices[offset]) volume.set(x, y, z, indices[offset]);
  const doc = new VoxelDocument(volume, palette);
  doc.layers[0].name = name || names().import;
  return doc;
}

export function slicePixels(volume: MeshVolume, palette: Uint32Array, z: number) {
  const [width, height] = volume.size;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let row = 0; row < height; row++)
    for (let x = 0; x < width; x++) {
      const i = volume.get(x, height - row - 1, z);
      if (!i) continue;
      const c = palette[i],
        at = (row * width + x) * 4;
      data[at] = c >> 16;
      data[at + 1] = (c >> 8) & 255;
      data[at + 2] = c & 255;
      data[at + 3] = 255;
    }
  return { width, height, data };
}
