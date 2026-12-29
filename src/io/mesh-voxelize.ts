import { mapVec3, type Point, type Vec3 } from "../model/volume.ts";
import type { Triangle, TexturedFace, Mesh } from "./mesh-read.ts";

type Plane = [x: number, y: number, z: number, lo: number, hi: number];
export type VoxelizeOptions = {
  resolution?: number | "auto";
  fill?: boolean;
  up?: "y" | "z";
  fallback?: number;
  step?: number;
};
export type VoxelizedMesh = {
  size: Vec3;
  indices: Uint8Array<ArrayBuffer>;
  palette: Uint32Array<ArrayBuffer>;
  quantized: boolean;
};
import { EMPTY, indexColors } from "./image.ts";

const subtract = (a: Point, b: Point): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Point, b: Point): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const dot = (a: Point, b: Point | Plane) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const clamp = (x: number, max: number) => Math.max(0, Math.min(max - 1, Math.floor(x)));

// The triangle must overlap the box on every separating axis. X/Y/Z are
// enforced by the loop bounds. Remaining axes are the normal and edge crosses.
function intervals(a: Point, b: Point, c: Point, normal: Point) {
  const planes: Plane[] = [];
  function add(axis: Point) {
    const r = 0.5 * (Math.abs(axis[0]) + Math.abs(axis[1]) + Math.abs(axis[2]));
    if (!r) return;
    const x = dot(a, axis),
      y = dot(b, axis),
      z = dot(c, axis);
    planes.push([...axis, Math.min(x, y, z) - r - 1e-8, Math.max(x, y, z) + r + 1e-8]);
  }
  add(normal);
  for (const [x, y, z] of [subtract(b, a), subtract(c, b), subtract(a, c)]) {
    add([0, z, -y]);
    add([-z, 0, x]);
    add([y, -x, 0]);
  }
  return planes;
}

function interpolated(colors: Point, s: number, t: number) {
  if (colors[0] === colors[1] && colors[1] === colors[2]) return colors[0];
  const w = Math.max(0, 1 - s - t);
  s = Math.max(0, s);
  t = Math.max(0, t);
  let color = 0;
  for (let shift = 0; shift <= 16; shift += 8) {
    const value =
      ((colors[0] >> shift) & 255) * w +
      ((colors[1] >> shift) & 255) * s +
      ((colors[2] >> shift) & 255) * t;
    color |= Math.round(value / (w + s + t)) << shift;
  }
  return color;
}

// Palette OBJs use texel centers, not necessarily consecutive UV indices.
// Preserve the source slots, including duplicate RGBs and unused colors.
function paletteStrip(triangles: Triangle[]) {
  const strip = triangles[0]?.[4];
  if (strip?.width !== 256 || strip.height !== 1) return null;
  for (const triangle of triangles) {
    if (
      triangle.length !== 9 ||
      triangle[4] !== strip ||
      (triangle[3] != null && triangle[3] !== 0xffffff)
    )
      return null;
    const x = Math.floor(triangle[5][0] * 256);
    if (x < 0 || x > 254) return null;
    for (const i of [5, 6, 7] as const) {
      if (Math.abs(triangle[i][0] * 256 - x - 0.5) > 0.001 || Math.abs(triangle[i][1] - 0.5) > 0.001)
        return null;
    }
  }
  return strip;
}

function texel(triangle: TexturedFace, s: number, t: number) {
  const [, , , tint, { width, height, data }, a, b, c] = triangle;
  const w = Math.max(0, 1 - s - t);
  s = Math.max(0, s);
  t = Math.max(0, t);
  const sum = w + s + t;
  const x = clamp(((a[0] * w + b[0] * s + c[0] * t) * width) / sum, width);
  const y = height - 1 - clamp(((a[1] * w + b[1] * s + c[1] * t) * height) / sum, height);
  const i = 4 * (x + y * width);
  if (data[i + 3] < 128) return EMPTY;
  if (tint == null || tint === 0xffffff) return (data[i] << 16) | (data[i + 1] << 8) | data[i + 2];
  return (
    (Math.round((data[i] * (tint >> 16)) / 255) << 16) |
    (Math.round((data[i + 1] * ((tint >> 8) & 255)) / 255) << 8) |
    Math.round((data[i + 2] * (tint & 255)) / 255)
  );
}

function rasterize(
  a: Point,
  b: Point,
  c: Point,
  colors: Point,
  size: Point,
  cells: Uint32Array,
  triangle: Triangle,
  slot: number,
  up: "z" | "y",
  coverage?: Uint8Array,
) {
  const ab = subtract(b, a),
    ac = subtract(c, a),
    n = cross(ab, ac);
  const abs = n.map(Math.abs);
  const k = abs.indexOf(Math.max(...abs));
  if (abs[k] < 1e-12) return;
  const u = (k + 1) % 3,
    v = (k + 2) % 3;
  const planes = intervals(a, b, c, n);
  const min = size.map((s, i) => clamp(Math.min(a[i], b[i], c[i]), s));
  const max = size.map((s, i) => clamp(Math.max(a[i], b[i], c[i]), s));
  let bias = 0;
  if (slot && !abs[u] && !abs[v]) {
    // Grid faces lie exactly on voxel boundaries. Ignore touches at the
    // outer edges and paint the inside of the plane, also for CW exports.
    for (const axis of [u, v])
      max[axis] = clamp(Math.ceil(Math.max(a[axis], b[axis], c[axis])) - 1, size[axis]);
    const normal = triangle[8];
    const sign = normal && up === "y" ? [normal[0], -normal[2], normal[1]][k] : normal?.[k];
    if (Number.isInteger(a[k]) && (sign || n[k]) > 0) bias = -1e-6;
    min[k] = max[k] = clamp(a[k] + bias, size[k]);
  }
  const p: Vec3 = [0, 0, 0];
  const spacing = (abs[u] + abs[v]) / (2 * abs[k]);
  // On the dominant projection the depth interval per pixel spans at most
  // three voxels, even for a triangle across the entire 256³ box.
  for (let j = min[v]; j <= max[v]; j++)
    for (let i = min[u]; i <= max[u]; i++) {
      p[u] = i + 0.5;
      p[v] = j + 0.5;
      const du = p[u] - a[u],
        dv = p[v] - a[v];
      const depth = a[k] + bias - (n[u] * du + n[v] * dv) / n[k];
      const lo = Math.max(min[k], clamp(depth - spacing, size[k]));
      const hi = Math.min(max[k], clamp(depth + spacing, size[k]));
      candidate: for (let h = lo; h <= hi; h++) {
        p[k] = h + 0.5;
        for (const plane of planes) {
          const d = dot(p, plane);
          if (d < plane[3] || d > plane[4]) continue candidate;
        }
        const at = iOffset(p, size);
        if (slot) {
          cells[at] = slot;
          continue;
        }
        const s = (du * ac[v] - dv * ac[u]) / n[k];
        const t = (dv * ab[u] - du * ab[v]) / n[k];
        // Prefer a triangle containing the projected cell center to one
        // merely touching an edge. Otherwise the opposite triangle can
        // overwrite a transparent texel on the diagonal of a quad.
        const center = coverage && s >= -1e-8 && t >= -1e-8 && s + t <= 1 + 1e-8;
        if (!center && coverage?.[at]) continue;
        const value = triangle.length === 9 ? texel(triangle, s, t) : interpolated(colors, s, t);
        if (value !== EMPTY || (center && !coverage[at])) cells[at] = value;
        if (center) coverage[at] = 1;
      }
    }
}

function iOffset(p: Point, size: Point) {
  return (p[0] | 0) + size[0] * ((p[1] | 0) + size[1] * (p[2] | 0));
}

function fillInterior(cells: Uint32Array, [w, h, d]: Point) {
  const area = w * h,
    queue = new Uint32Array(cells.length),
    outside = 0xfffffffe;
  let head = 0,
    tail = 0;
  function visit(i: number) {
    if (cells[i] === EMPTY) {
      cells[i] = outside;
      queue[tail++] = i;
    }
  }
  for (let i = 0; i < area; i++) {
    visit(i);
    visit(i + area * (d - 1));
  }
  for (let z = 0; z < d; z++) {
    for (let x = 0; x < w; x++) {
      visit(x + area * z);
      visit(x + area * z + area - w);
    }
    for (let y = 0; y < h; y++) {
      visit(y * w + area * z);
      visit(y * w + area * z + w - 1);
    }
  }
  while (head < tail) {
    const p = queue[head++],
      x = p % w,
      y = Math.floor(p / w) % h;
    if (x > 0) visit(p - 1);
    if (x + 1 < w) visit(p + 1);
    if (y > 0) visit(p - w);
    if (y + 1 < h) visit(p + w);
    if (p >= area) visit(p - area);
    if (p + area < cells.length) visit(p + area);
  }
  let previous = EMPTY;
  for (let i = 0; i < cells.length; i++) {
    if (cells[i] === outside) cells[i] = EMPTY;
    else if (cells[i] === EMPTY) cells[i] = previous;
    previous = cells[i];
  }
}

export function voxelize(
  mesh: Mesh,
  { resolution = 64, fill = false, up = "z", fallback = 0xd9ddd9, step }: VoxelizeOptions = {},
): VoxelizedMesh {
  const strip = paletteStrip(mesh.triangles);
  const min: Vec3 = [Infinity, Infinity, Infinity],
    max: Vec3 = [-Infinity, -Infinity, -Infinity];
  const points = mesh.vertices.map(([x, y, z]) => {
    const p: Vec3 = up === "y" ? [x, -z, y] : [x, y, z];
    for (let i = 0; i < 3; i++) {
      min[i] = Math.min(min[i], p[i]);
      max[i] = Math.max(max[i], p[i]);
    }
    return p;
  });
  const extent = mapVec3(max, (v, i) => v - min[i]);
  if (resolution === "auto") {
    const length = Math.max(...extent) / (step ?? NaN);
    resolution =
      strip && Number.isFinite(length) && length > 0
        ? Math.min(256, Math.max(1, Math.round(length)))
        : 64;
  }
  if (!Number.isInteger(resolution) || resolution < 1 || resolution > 256)
    throw new Error("Размер сетки должен быть от 1 до 256.");
  const scale = resolution / (Math.max(...extent) || 1);
  if (!Number.isFinite(scale)) throw Error("Проверьте масштаб исходной сетки.");
  const size = mapVec3(extent, (n) => Math.max(1, Math.ceil(n * scale - (strip ? 1e-4 : 1e-8))));
  for (const p of points)
    for (let i = 0; i < 3; i++) {
      p[i] = (p[i] - min[i]) * scale + (size[i] - extent[i] * scale) * 0.5;
      if (strip && Math.abs(p[i] - Math.round(p[i])) < 1e-4) p[i] = Math.round(p[i]);
    }
  const pixels = new Uint32Array(size[0] * size[1] * size[2]).fill(EMPTY);
  if (!mesh.triangles.length) {
    points.forEach((p, i) => {
      const at = iOffset(
        mapVec3(p, (n, j) => clamp(n, size[j])),
        size,
      );
      pixels[at] = mesh.colors[i] ?? fallback;
    });
  } else {
    const coverage =
      !strip && mesh.triangles.some((t) => t[4]) ? new Uint8Array(pixels.length) : undefined;
    const noTint: Point = [0, 0, 0];
    for (const triangle of mesh.triangles) {
      const [a, b, c, tint] = triangle;
      const slot = strip && triangle.length === 9 ? Math.floor(triangle[5][0] * 256) + 1 : 0;
      if (slot && strip && strip.data[4 * slot - 1] < 128) continue;
      const colors = triangle[4]
        ? noTint
        : mapVec3([a, b, c], (i) => mesh.colors[i] ?? tint ?? fallback);
      rasterize(points[a], points[b], points[c], colors, size, pixels, triangle, slot, up, coverage);
    }
    if (fill) fillInterior(pixels, size);
  }
  if (!pixels.some((n) => n !== EMPTY))
    throw new Error("Не удалось построить воксели из граней модели.");
  if (strip) {
    const palette = new Uint32Array(256);
    for (let slot = 1; slot < 256; slot++) {
      const i = (slot - 1) * 4;
      palette[slot] = (strip.data[i] << 16) | (strip.data[i + 1] << 8) | strip.data[i + 2];
    }
    const indices = new Uint8Array(pixels.length);
    for (let i = 0; i < pixels.length; i++) if (pixels[i] !== EMPTY) indices[i] = pixels[i];
    return { size, indices, palette, quantized: false };
  }
  return { size, ...indexColors(pixels) };
}
