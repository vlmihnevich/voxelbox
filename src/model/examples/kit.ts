import { VoxelDocument, layer } from "../document.ts";
import type { Material } from "../materials.ts";
import { artistPalette } from "../palette.ts";
import { VoxelVolume, type Point, type Vec3, type Axis } from "../volume.ts";

type Framing = { target: Vec3; zoom: number; yaw?: number; pitch?: number };
export type Example = {
  id: string;
  name: string;
  color: number;
  create(): VoxelDocument;
  layer: string;
  view: Framing;
  detail: Framing;
};
export type Paint = number | ((x: number, y: number, z: number) => number);

// Every invocation owns its layers, paint indices and noise sequence. Only
// the chosen model is built; importing the catalogue allocates no volumes.
export function kit(size: Point, base: string, seed = 1) {
  let grid = new VoxelVolume(size);
  const doc = new VoxelDocument(grid, artistPalette());
  doc.layers[0].name = base;
  let color = 0;
  function next(name: string) {
    grid = new VoxelVolume(size);
    doc.layers.push(layer(name, grid));
  }
  function ink(rgb: number, material?: Material) {
    if (++color >= doc.palette.length) throw new RangeError("Палитра заполнена.");
    doc.palette[color] = rgb;
    if (material) doc.materials[color] = material;
    return color;
  }
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  function put(x: number, y: number, z: number, index: number) {
    x = Math.round(x);
    y = Math.round(y);
    z = Math.round(z);
    if (grid.contains(x, y, z)) grid.set(x, y, z, index);
  }
  function get(x: number, y: number, z: number) {
    return grid.get(Math.round(x), Math.round(y), Math.round(z));
  }
  function paintAt(x: number, y: number, z: number, paint: Paint) {
    put(x, y, z, typeof paint === "number" ? paint : paint(x, y, z));
  }
  function box(x: number, y: number, z: number, w: number, d: number, h: number, paint: Paint) {
    const x0 = Math.round(x),
      y0 = Math.round(y),
      z0 = Math.round(z);
    const x1 = Math.min(x0 + Math.round(w), size[0]),
      y1 = Math.min(y0 + Math.round(d), size[1]),
      z1 = Math.min(z0 + Math.round(h), size[2]);
    for (let k = Math.max(z0, 0); k < z1; k++)
      for (let j = Math.max(y0, 0); j < y1; j++)
        for (let i = Math.max(x0, 0); i < x1; i++)
          grid.set(i, j, k, typeof paint === "number" ? paint : paint(i, j, k));
  }
  function line(a: Point, b: Point, paint: Paint, thickness = 1) {
    const [u, v, w] = a;
    const dx = b[0] - u,
      dy = b[1] - v,
      dz = b[2] - w;
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz))));
    const r = (thickness - 1) * 0.5;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps,
        x = u + t * dx,
        y = v + t * dy,
        z = w + t * dz;
      if (thickness === 1) paintAt(Math.round(x), Math.round(y), Math.round(z), paint);
      else box(x - r, y - r, z - r, thickness, thickness, thickness, paint);
    }
  }
  // Axis 2 gives a horizontal disc. Axes 0 and 1 are the two upright planes.
  function disk(axis: Axis, x: number, y: number, z: number, radius: number, paint: Paint, inner = 0) {
    const n = Math.floor(radius),
      min = inner * inner,
      max = radius * radius;
    for (let i = -n; i <= n; i++)
      for (let j = -n; j <= n; j++) {
        const d = i * i + j * j;
        if (d < min || d > max) continue;
        if (axis === 2) paintAt(x + i, y + j, z, paint);
        else if (axis === 1) paintAt(x + i, y, z + j, paint);
        else paintAt(x, y + i, z + j, paint);
      }
  }
  function oval(x: number, y: number, z: number, rx: number, ry: number, rz: number, paint: Paint) {
    for (let k = Math.ceil(z - rz); k <= z + rz; k++) {
      const top = 1 - ((k - z) / rz) ** 2;
      for (let j = Math.ceil(y - ry); j <= y + ry; j++) {
        const row = top - ((j - y) / ry) ** 2;
        if (row < 0) continue;
        const width = rx * Math.sqrt(row);
        for (let i = Math.ceil(x - width); i <= x + width; i++) paintAt(i, j, k, paint);
      }
    }
  }
  return { doc, next, ink, put, get, box, line, disk, oval, random };
}

// Sculpt a closed landscape from a height field, keeping its walkable
// surface thick enough to edit. Only exposed cliffs extend to the floor.
export function relief(
  size: Point,
  height: (x: number, y: number) => number,
  write: (x: number, y: number, z: number, top: number) => void,
) {
  const [w, d] = size;
  const stride = w + 2,
    map = new Int16Array(stride * (d + 2)).fill(-1);
  for (let y = 0; y < d; y++)
    for (let x = 0; x < w; x++) map[(y + 1) * stride + x + 1] = Math.round(height(x, y));
  const top = (x: number, y: number) => map[(y + 1) * stride + x + 1];
  for (let y = 0; y < d; y++)
    for (let x = 0; x < w; x++) {
      const h = top(x, y);
      if (h < 0) continue;
      const low = Math.max(
        0,
        Math.min(h - 2, top(x - 1, y), top(x + 1, y), top(x, y - 1), top(x, y + 1)),
      );
      for (let z = low; z <= h; z++) write(x, y, z, h);
      if (low > 0) write(x, y, 0, h);
    }
  return top;
}
