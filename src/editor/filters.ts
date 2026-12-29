import type { Point } from "../model/volume.ts";
import type { EditorSession } from "./session.ts";
import type { MaskMode } from "./brushes.ts";
import { visitSelection } from "./mask.ts";

export type FilterBytes = Uint8Array<ArrayBuffer>;
export interface FilterData {
  source: FilterBytes;
  size: Point;
  mask: FilterBytes | null;
}
export const filterActions = [
  "shell",
  "hull",
  "seal",
  "dilate",
  "erode",
  "smooth",
  "clean",
  "terrain",
  "noise",
  "checker",
  "maze",
  "perlin",
] as const;
export type FilterAction = (typeof filterActions)[number];
export interface FilterOptions {
  action: FilterAction;
  color: number;
  iterations?: number;
  seed?: number;
  scale?: number;
  amount?: number;
  operation?: "add" | "paint" | "erase" | "replace";
  // Dilation and erosion only. 26 also counts edge and corner contacts.
  neighbors?: 6 | 26;
}

// Workers receive a dense, transferable copy. The session and its chunk storage
// stay on the main thread. No result may overwrite a newer document revision.
export function filterSnapshot(session: EditorSession, mode: MaskMode = "inside") {
  const layer = session.active,
    { selection } = session;
  const size = layer.volume.size,
    [w, h, d] = size;
  const source = new Uint8Array(w * h * d);
  layer.volume.forEach((x, y, z, index) => (source[x + w * (y + h * z)] = index));
  let mask: FilterBytes | null = null;
  if (selection && mode !== "off") {
    const bits = (mask = new Uint8Array(source.length));
    if (mode === "outside") mask.fill(1);
    visitSelection(selection, (x, y, z) => (bits[x + w * (y + h * z)] = Number(mode === "inside")));
  }
  const revision = session.doc.revision;
  const bounds = selection && [...selection.min, ...selection.max].join();
  return {
    data: { size, source, mask },
    current(s: EditorSession) {
      return (
        s === session &&
        s.active === layer &&
        revision === s.doc.revision &&
        s.selection === selection &&
        (!selection || bounds === [...selection.min, ...selection.max].join()) &&
        s.editable &&
        !s.placement &&
        !s.inStroke
      );
    },
    commit(s: EditorSession, before: Uint8Array, after: Uint8Array) {
      if (!this.current(s)) throw new Error("Модель или выделение изменились. Повторите операцию.");
      if (before.length !== w * h * d || after.length !== before.length)
        throw new Error("Размер результата не совпадает с моделью.");
      return s.patch((set) => {
        for (let i = 0; i < after.length; i++) {
          if (before[i] === after[i]) continue;
          const row = Math.floor(i / w);
          set(i % w, row % h, Math.floor(row / h), after[i]);
        }
      });
    },
  };
}

// Flood only air accessible through a face of the model. An open cavity and
// two cavities touching at a corner must be distinguished.
function sealed(source: Uint8Array, [w, h, d]: Point, color: number, hull: boolean) {
  const plane = w * h,
    outside = new Uint8Array(source.length);
  const queue = new Uint32Array(source.length);
  let head = 0,
    tail = 0;
  function add(i: number) {
    if (source[i] || outside[i]) return;
    outside[i] = 1;
    queue[tail++] = i;
  }
  for (let i = 0; i < plane; i++) {
    add(i);
    add(i + plane * (d - 1));
  }
  for (let z = 0; z < d; z++) {
    for (let x = 0; x < w; x++) {
      add(plane * z + x);
      add(plane * z + x + w * (h - 1));
    }
    for (let y = 0; y < h; y++) {
      add(plane * z + w * y);
      add(plane * z + w * y + w - 1);
    }
  }
  while (head < tail) {
    const i = queue[head++],
      x = i % w,
      y = Math.floor(i / w) % h;
    if (x > 0) add(i - 1);
    if (x < w - 1) add(i + 1);
    if (y > 0) add(i - w);
    if (y < h - 1) add(i + w);
    if (i >= plane) add(i - plane);
    if (i + plane < source.length) add(i + plane);
  }
  const result = source.slice();
  if (hull) {
    for (let z = 1; z < d - 1; z++)
      for (let y = 1; y < h - 1; y++)
        for (let x = 1; x < w - 1; x++) {
          const i = x + y * w + z * plane;
          if (
            !outside[i - 1] &&
            !outside[i + 1] &&
            !outside[i - w] &&
            !outside[i + w] &&
            !outside[i - plane] &&
            !outside[i + plane]
          )
            result[i] = 0;
        }
    return result;
  }
  for (let i = 0; i < source.length; i++) if (!outside[i] && !source[i]) result[i] = color;
  return result;
}

function morphology(source: Uint8Array, [w, h, d]: Point, action: FilterAction, color: number) {
  const result = source.slice(),
    plane = w * h;
  let i = 0;
  for (let z = 0; z < d; z++)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++, i++) {
        const count =
          Number(x > 0 && !!source[i - 1]) +
          Number(x + 1 < w && !!source[i + 1]) +
          Number(y > 0 && !!source[i - w]) +
          Number(y + 1 < h && !!source[i + w]) +
          Number(z > 0 && !!source[i - plane]) +
          Number(z + 1 < d && !!source[i + plane]);
        switch (action) {
          case "erode":
            if (count < 6) result[i] = 0;
            break;
          case "dilate":
            if (!source[i] && count) result[i] = color;
            break;
          case "clean":
            if (!count) result[i] = 0;
            break;
          case "smooth":
            if (count < 2) result[i] = 0;
            if (!source[i] && count >= 4) result[i] = color;
            break;
        }
      }
  return result;
}

// A 3×3×3 neighbourhood separates into one pass per axis, so 26 neighbours
// cost three short passes. Cells outside the model count as empty.
function cube(source: Uint8Array, size: Point, expand: boolean, color: number) {
  let input = new Uint8Array(source.length),
    output = new Uint8Array(source.length);
  for (let i = 0; i < source.length; i++) input[i] = Number(source[i] !== 0);
  let stride = 1;
  for (const length of size) {
    const span = stride * length;
    for (let start = 0; start < source.length; start += span)
      for (let at = 0; at < span; at++) {
        const i = start + at,
          before = at >= stride ? input[i - stride] : 0,
          after = at + stride < span ? input[i + stride] : 0;
        output[i] = expand ? input[i] | before | after : input[i] & before & after;
      }
    [input, output] = [output, input];
    stride = span;
  }
  const result = source.slice();
  for (let i = 0; i < result.length; i++) {
    if (!input[i]) result[i] = 0;
    else if (!source[i]) result[i] = color;
  }
  return result;
}

// Deterministic integer hash for procedural texture, independent of traversal.
export function randomCell(x: number, y: number, z: number, seed: number) {
  let v = Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791) ^ seed;
  v = Math.imul(v ^ (v >>> 16), 0x7feb352d);
  v = Math.imul(v ^ (v >>> 15), 0x846ca68b);
  return ((v ^ (v >>> 16)) >>> 0) / 4294967296;
}
const fade = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

function terrain(x: number, y: number, seed: number) {
  const a = Math.floor(x),
    b = Math.floor(y),
    t = fade(x - a);
  return mix(
    mix(randomCell(a, b, 0, seed), randomCell(a + 1, b, 0, seed), t),
    mix(randomCell(a, b + 1, 0, seed), randomCell(a + 1, b + 1, 0, seed), t),
    fade(y - b),
  );
}

function gradientNoise(x: number, y: number, z: number, seed: number) {
  const a = Math.floor(x),
    b = Math.floor(y),
    c = Math.floor(z);
  const u = x - a,
    v = y - b,
    w = z - c;
  function corner(i: number, j: number, k: number) {
    const bits = Math.floor(randomCell(a + i, b + j, c + k, seed) * 16);
    const p = bits < 8 ? u - i : v - j;
    const q = bits < 4 ? v - j : bits === 12 || bits === 14 ? u - i : w - k;
    return (bits & 1 ? -p : p) + (bits & 2 ? -q : q);
  }
  const row = (j: number, k: number) => mix(corner(0, j, k), corner(1, j, k), fade(u));
  return mix(mix(row(0, 0), row(1, 0), fade(v)), mix(row(0, 1), row(1, 1), fade(v)), fade(w));
}

// Depth-first carving in a 2D grid. Each visit joins one new room to the
// existing tree. Extruding its complement creates connected maze walls.
function maze(w: number, h: number, seed: number) {
  const cells = new Uint8Array(w * h).fill(1);
  if (w < 3 || h < 3) return cells;
  const stack = [1 + w];
  cells[1 + w] = cells[w] = 0;
  let step = 0;
  while (stack.length) {
    const at = stack[stack.length - 1],
      x = at % w,
      y = Math.floor(at / w),
      options: number[] = [];
    if (x > 2 && cells[at - 2]) options.push(-1);
    if (x + 3 < w && cells[at + 2]) options.push(1);
    if (y > 2 && cells[at - 2 * w]) options.push(-w);
    if (y + 3 < h && cells[at + 2 * w]) options.push(w);
    if (!options.length) stack.pop();
    else {
      const d = options[Math.floor(randomCell(x, y, step++, seed) * options.length)];
      cells[at + d] = cells[at + 2 * d] = 0;
      stack.push(at + 2 * d);
    }
  }
  const exitRow = (h - 2 - Number(h % 2 === 0)) * w;
  for (let x = w - 1; x > 0 && cells[exitRow + x]; x--) cells[exitRow + x] = 0;
  return cells;
}

function generate(source: Uint8Array, [w, h, d]: Point, options: FilterOptions) {
  const { action, color, seed = 1, scale = 4, amount = 50, operation = "add" } = options;
  const result = source.slice();
  const heights = new Uint16Array(w * h);
  const walls = action === "maze" ? maze(w, h, seed) : null;
  if (action === "terrain") {
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const base = terrain(x / scale, y / scale, seed);
        const detail = terrain((3 * x) / scale, (3 * y) / scale, seed + 1);
        heights[x + w * y] = Math.round(((0.75 * base + 0.25 * detail) * d * amount) / 100);
      }
  }
  let i = 0;
  for (let z = 0; z < d; z++)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++, i++) {
        let inside: boolean;
        if (walls) inside = !!walls[x + w * y] && z < (d * amount) / 100;
        else if (action === "terrain") inside = z < heights[x + w * y];
        else if (action === "checker")
          inside = (Math.floor(x / scale) + Math.floor(y / scale) + Math.floor(z / scale)) % 2 === 0;
        else if (action === "perlin")
          inside =
            gradientNoise((x + 0.5) / scale, (y + 0.5) / scale, (z + 0.5) / scale, seed) + 0.5 <
            amount / 100;
        else
          inside =
            randomCell(Math.floor(x / scale), Math.floor(y / scale), Math.floor(z / scale), seed) <
            amount / 100;
        if (operation === "replace") result[i] = inside ? color : 0;
        if (!inside) continue;
        if (operation === "erase") result[i] = 0;
        if (operation === "add" && !source[i]) result[i] = color;
        if (operation === "paint" && source[i]) result[i] = color;
      }
  return result;
}

export function constrain(result: FilterBytes, source: Uint8Array, mask: Uint8Array | null) {
  if (mask) for (let i = 0; i < result.length; i++) if (!mask[i]) result[i] = source[i];
  return result;
}

export function applyFilter({ source, size, mask }: FilterData, options: FilterOptions) {
  const { action, color, iterations = 1 } = options;
  if (
    !Number.isInteger(color) ||
    color < 1 ||
    color > 255 ||
    !Number.isInteger(iterations) ||
    iterations < 1 ||
    iterations > 32
  )
    throw new RangeError("Некорректный индекс цвета или число повторов.");
  if (action === "seal" || action === "hull")
    return constrain(sealed(source, size, color, action === "hull"), source, mask);
  if (["checker", "noise", "terrain", "maze", "perlin"].includes(action))
    return constrain(generate(source, size, options), source, mask);
  if (!["shell", "erode", "dilate", "clean", "smooth"].includes(action))
    throw new RangeError("Неизвестная операция.");
  const diagonal = options.neighbors === 26 && (action === "dilate" || action === "erode");
  let result = source;
  for (let i = 0; i < iterations; i++) {
    result = diagonal
      ? cube(result, size, action === "dilate", color)
      : morphology(result, size, action === "shell" ? "erode" : action, color);
    if (action !== "shell") constrain(result, source, mask);
  }
  if (action === "shell") {
    for (let i = 0; i < result.length; i++) result[i] = result[i] ? 0 : source[i];
    constrain(result, source, mask);
  }
  return result;
}
