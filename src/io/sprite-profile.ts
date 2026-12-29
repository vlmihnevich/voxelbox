import type { MeshVolume } from "./mesh-profile.ts";
export interface SpriteOptions {
  turn?: number;
  size?: number;
  height?: number;
  views?: number;
  outline?: boolean;
  shadow?: boolean;
}
import { VoxelVolume } from "../model/volume.ts";

function checked(n: number, min: number, max: number) {
  if (!Number.isInteger(n) || n < min || n > max) throw Error("Параметры спрайта вне диапазона.");
  return n;
}
function raster(width: number, height: number) {
  if (width * height > 16777216 || Math.max(width, height) > 8192)
    throw Error(
      "Слишком большой спрайт. Уменьшите размер ячейки, число ракурсов или область экспорта.",
    );
  return { width, height, data: new Uint8ClampedArray(width * height * 4) };
}
const clamp = (i: number, n: number) => Math.max(0, Math.min(n - 1, i));

// The original 2D exporter projects along +Y. A neighbour closer to the
// camera darkens this cell according to the area inside a two-cell window.
// Counting the intersection of rectangles avoids a blur over the large PNG.
function planar(
  volume: MeshVolume,
  palette: Uint32Array,
  { size = 16, shadow = true, outline = false }: SpriteOptions,
) {
  checked(size, 1, 32);
  const [w, , h] = volume.size;
  const out = raster(w * size, h * size),
    { data, width } = out;
  const depth = new Int32Array(w * h).fill(0x7fffffff),
    indices = new Uint8Array(w * h);
  volume.forEach((x, y, z, color) => {
    const i = x + w * (h - 1 - z);
    if (y < depth[i]) {
      indices[i] = color;
      depth[i] = y;
    }
  });
  const near = new Uint8Array(9);
  const step = 55 / (4 * size * size);
  for (let cell = 0; cell < indices.length; cell++) {
    if (!indices[cell]) continue;
    const x = cell % w,
      y = Math.floor(cell / w);
    const rgb = palette[indices[cell]];
    const red = rgb >> 16,
      green = (rgb >> 8) & 255,
      blue = rgb & 255;
    let dark = false,
      edges = 0;
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const j = clamp(x + dx, w) + w * clamp(y + dy, h);
        const k = 4 + dy * 3 + dx;
        near[k] = Number(depth[j] < depth[cell]);
        if (near[k]) dark = true;
        if (
          !indices[j] ||
          depth[j] > depth[cell] ||
          x + dx < 0 ||
          x + dx >= w ||
          y + dy < 0 ||
          y + dy >= h
        )
          edges |= 1 << k;
      }
    for (let j = 0; j < size; j++) {
      let offset = ((y * size + j) * width + x * size) * 4;
      const a = size - 1 - j,
        b = 1 + j;
      const left = near[0] * a + near[3] * size + near[6] * b;
      const mid = near[1] * a + near[7] * b;
      const right = near[2] * a + near[5] * size + near[8] * b;
      const across = (j === 0 && edges & 2) || (j === size - 1 && edges & 128);
      for (let i = 0; i < size; i++) {
        const edge = outline && (across || (i === 0 && edges & 8) || (i === size - 1 && edges & 32));
        const dim = shadow && dark ? Math.ceil(((size - i) * left + size * mid + i * right) * step) : 0;
        data[offset++] = edge ? 0 : red - dim;
        data[offset++] = edge ? 0 : green - dim;
        data[offset++] = edge ? 0 : blue - dim;
        data[offset++] = 255;
      }
    }
  }
  return out;
}

function shades(palette: Uint32Array) {
  const bytes = new Uint8ClampedArray(4 * 4 * 256);
  bytes[3] = 255; // The reserved index zero is opaque black for the outline.
  const lights = [
    [1.17, 1.15, 1.25],
    [0.37, 0.35, 0.55],
    [0.87, 0.85, 0.95],
    [1, 1, 1],
  ];
  for (let i = 1; i < 256; i++)
    for (let face = 0; face < 4; face++) {
      const p = 16 * i + 4 * face;
      for (let j = 0; j < 3; j++) {
        const n = (palette[i] >> ((2 - j) * 8)) & 255;
        bytes[p + j] = Math.round(n * lights[face][j] + (face === 3 ? 0.13 * 255 : 0));
      }
      bytes[p + 3] = 255;
    }
  return new Uint32Array(bytes.buffer);
}

// A silhouette consists of six edges and the vertices where two of them
// meet. Edge samples can belong to both edges, so they carry a bit mask.
const topLeft = 1,
  topRight = 2,
  left = 4,
  right = 8,
  bottomLeft = 16,
  bottomRight = 32;
const topTip = 64,
  leftTip = 128,
  rightTip = 256,
  bottomTip = 512;

// A closed integer diamond includes both corner pixels. The top and vertical
// face edges share a pixel. Store offsets once and reuse them for every cell.
function stencil(width: number, size: number, rise: number, outline: boolean) {
  const offsets: number[] = [],
    faces: number[] = [],
    edges: number[] = [];
  const half = size * 2;
  for (let dx = -half; dx <= half; dx++) {
    const edge = Math.floor(Math.abs(dx) / 2),
      front = half - edge;
    for (let y = edge; y <= front + rise; y++) {
      offsets.push(y * width + dx);
      const highlight = outline && (y === front || (dx === 0 && y > front));
      faces.push(highlight ? 3 : y <= front ? 0 : dx < 0 ? 1 : 2);
      // The upper endpoints of the verticals belong to the top face.
      let mask = 0;
      if (y === edge) mask = dx < 0 ? topLeft : dx > 0 ? topRight : topLeft | topRight | topTip;
      else if (Math.abs(dx) === half) mask = dx < 0 ? left : right;
      if (y === front + rise) {
        if (dx <= 0) mask |= bottomLeft;
        if (dx >= 0) mask |= bottomRight;
        if (Math.abs(dx) === half) mask |= dx < 0 ? leftTip : rightTip;
        if (front === half) mask |= bottomTip;
      }
      edges.push(mask);
    }
  }
  return [Int32Array.from(offsets), Uint8Array.from(faces), Uint16Array.from(edges)] as const;
}

// +a and +b recede to the right and left, respectively, in this view.
// A seam vanishes only when the adjacent face is present AND exposed.
// At a corner its diagonal continuation also has to be visible. The low
// vertex can be obscured by the cube touching it from below and in front.
function outlineMask(
  volume: MeshVolume,
  x: number,
  y: number,
  z: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
) {
  const a = volume.get(x + ax, y + ay, z);
  const b = volume.get(x + bx, y + by, z);
  const below = volume.get(x, y, z - 1);
  let mask = 0;
  if (!a) mask |= topRight | right;
  if (!b) mask |= topLeft | left;
  if (a && b && !volume.get(x + ax + bx, y + ay + by, z)) mask |= topTip;
  if (b && volume.get(x + bx - ax, y + by - ay, z)) mask |= left;
  if (a && volume.get(x + ax - bx, y + ay - by, z)) mask |= right;
  if (!below) return mask | bottomLeft | bottomRight;
  if (volume.get(x - ax, y - ay, z - 1)) mask |= bottomLeft;
  if (volume.get(x - bx, y - by, z - 1)) mask |= bottomRight;
  if (
    !(mask & (left | bottomLeft)) &&
    (!volume.get(x + bx, y + by, z - 1) || volume.get(x + bx - ax, y + by - ay, z - 1))
  )
    mask |= leftTip;
  if (
    !(mask & (right | bottomRight)) &&
    (!volume.get(x + ax, y + ay, z - 1) || volume.get(x + ax - bx, y + ay - by, z - 1))
  )
    mask |= rightTip;
  if (volume.get(x - ax - bx, y - ay - by, z - 1)) mask |= bottomTip;
  return mask;
}

function isometric(
  volume: MeshVolume,
  palette: Uint32Array,
  { turn = 0, size = 2, height = 4, views = 4, outline = true }: SpriteOptions,
) {
  checked(size, 1, 8);
  checked(height, 1, 24);
  checked(views, 1, 4);
  checked(turn, 0, 3);
  const area = VoxelVolume.occupiedBounds([volume]);
  if (!area) throw Error("Область не содержит видимых вокселей.");
  const { min, max } = area;
  const [sx, sy, sz] = max.map((n, i) => n - min[i] + 1);
  const width = (sx + sy) * 2 * size + 9,
    h = (sx + sy) * size + sz * height + 9;
  const out = raster(width * views, h);
  const pixels = new Uint32Array(out.data.buffer);
  const colors = shades(palette),
    black = colors[0];
  const [offsets, faces, edges] = stencil(width, size, height, outline);
  const plane = sx * sy;
  const order = plane * sz < 0xffffffff ? new Uint32Array(width * h) : new Float64Array(width * h);
  for (let k = 0; k < views; k++) {
    const view = (turn + k) % 4;
    const flip = view % 2 !== 0;
    const signX = view >= 2 ? -1 : 1;
    const signY = view === 1 || view === 2 ? -1 : 1;
    const ax = flip ? 0 : signX,
      ay = flip ? signY : 0,
      bx = flip ? signX : 0,
      by = flip ? 0 : signY;
    const w = flip ? sy : sx,
      d = flip ? sx : sy;
    order.fill(0);
    volume.forEach((x, y, z, index) => {
      if (volume.get(x - signX, y, z) && volume.get(x, y - signY, z) && volume.get(x, y, z + 1)) return;
      const rx = signX < 0 ? max[0] - x : x - min[0],
        ry = signY < 0 ? max[1] - y : y - min[1];
      const a = flip ? ry : rx,
        b = flip ? rx : ry;
      const key = (z - min[2] + 1) * plane - b * w - a;
      const u = 4 + (a + d - b) * 2 * size;
      const v = 4 + (sx + sy - a - b - 2) * size + (max[2] - z) * height;
      const top = v * width + u;
      const mask = outline ? outlineMask(volume, x, y, z, ax, ay, bx, by) : 0;
      for (let i = 0; i < offsets.length; i++) {
        const addr = top + offsets[i];
        if (order[addr] >= key) continue;
        order[addr] = key;
        const row = Math.floor(addr / width);
        pixels[addr + width * (k + row * (views - 1))] =
          mask & edges[i] ? black : colors[index * 4 + faces[i]];
      }
    });
  }
  return out;
}
export function profileSprite(
  kind: "iso" | "planar",
  volume: MeshVolume,
  palette: Uint32Array,
  options: SpriteOptions = {},
) {
  if (!volume.count) throw Error("Область не содержит видимых вокселей.");
  if (kind === "iso") return isometric(volume, palette, options);
  if (kind === "planar") return planar(volume, palette, options);
  throw Error("Выберите изометрию или 2D-спрайт.");
}
