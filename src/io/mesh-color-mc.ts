import { mapVec3, type Point, type Vec3 } from "../model/volume.ts";
import type { TriangleVisitor } from "./mesh-isosurface.ts";
import type { MeshVolume } from "./mesh-profile.ts";
import { packSurface, vertices } from "./mesh-isosurface.ts";

const cache = new Map<number, { points: Vec3[]; polygons: number[][] }>();
const midpoint = (a: Point, b: Point) => mapVec3(a, (n, i) => (n + b[i]) / 2);
const length2 = (a: Point, b: Point) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
function planar([a, b, c, d]: Point[]) {
  const [x, y, z] = b.map((n, i) => n - a[i]);
  const [u, v, w] = c.map((n, i) => n - a[i]);
  const [i, j, k] = d.map((n, i) => n - a[i]);
  return (y * w - z * v) * i + (z * u - x * w) * j + (x * v - y * u) * k === 0;
}

// Match the diagonal convention of the interchange surface. Cycling axes
// YZX preserves handedness, including for asymmetric four-corner cases.
// Rejoin pairs of coplanar triangles before dividing the polygon by color.
// Midpoints on shared edges must be identical in both adjacent cells.
function topology(code: number) {
  const cached = cache.get(code);
  if (cached) return cached;
  const points: Vec3[] = [],
    polygons: number[][] = [];
  function edge(i: number) {
    const v: Vec3 = [vertices[i + 2] - 0.5, vertices[i] - 0.5, vertices[i + 1] - 0.5];
    const key = points.findIndex((p) => p.every((n, k) => n === v[k]));
    return key < 0 ? points.push(v) - 1 : key;
  }
  for (let i = code * 64; vertices[i + 3] !== -1; i += 12) {
    const ids = [edge(i), edge(i + 8), edge(i + 4)];
    let merged = false;
    for (const other of polygons) {
      if (other.length !== 3) continue;
      for (let j = 0; j < 3; j++) {
        const k = ids.indexOf(other[j]);
        if (k < 0 || ids[(k + 2) % 3] !== other[(j + 1) % 3]) continue;
        const fourth = ids[(k + 1) % 3];
        if (!planar([...other, fourth].map((t) => points[t]))) continue;
        other.splice(j + 1, 0, fourth);
        merged = true;
        break;
      }
      if (merged) break;
    }
    if (!merged) polygons.push(ids);
  }
  const result = { points, polygons };
  cache.set(code, result);
  return result;
}

function split(points: Vec3[], colors: number[], emit: TriangleVisitor) {
  const n = points.length;
  const changes: number[] = [];
  for (let i = 0; i < n; i++) if (colors[i] !== colors[(i + 1) % n]) changes.push(i);
  if (!changes.length) {
    if (n === 3) emit(points[0], points[1], points[2], colors[0]);
    else {
      emit(points[0], points[1], points[3], colors[0]);
      emit(points[1], points[2], points[3], colors[0]);
    }
    return;
  }
  const edgeLength2 = (i: number) => length2(points[i], points[(i + 1) % n]);
  // Opposite, equal cuts split a regular strip into two quads.
  if (
    n === 4 &&
    changes.length === 2 &&
    changes[1] - changes[0] === 2 &&
    edgeLength2(changes[0]) === edgeLength2(changes[1])
  ) {
    const i = changes[0];
    const [a, b, c, d] = [1, 2, 3, 4].map((j) => points[(j + i) % 4]);
    const left = midpoint(d, a),
      right = midpoint(b, c);
    emit(a, b, right, colors[(i + 1) % 4]);
    emit(a, right, left, colors[(i + 1) % 4]);
    emit(c, d, left, colors[i]);
    emit(c, left, right, colors[i]);
    return;
  }
  // Fan from the longest cut. If multiple seams cross an irregular quad,
  // join them at the midpoint of its long diagonal instead.
  const center = n === 4 && changes.length > 2;
  const start = center
    ? length2(points[0], points[2]) > length2(points[1], points[3])
      ? 0
      : 1
    : changes.reduce((a, b) => (edgeLength2(a) >= edgeLength2(b) ? a : b));
  const pivot = midpoint(points[start], points[(start + (center ? 2 : 1)) % n]);
  for (let i = center ? 0 : 1; i < n; i++) {
    const j = (start + i) % n,
      k = (j + 1) % n;
    if (colors[j] === colors[k]) emit(pivot, points[j], points[k], colors[j]);
    else {
      const middle = midpoint(points[j], points[k]);
      emit(pivot, points[j], middle, colors[j]);
      emit(pivot, middle, points[k], colors[k]);
    }
  }
}

export function colorTriangles(volume: MeshVolume, emit: TriangleVisitor) {
  const [nx, ny, nz] = volume.size;
  const {
    cells,
    size: [w, h, d],
  } = packSurface({
    size: [ny, nz, nx],
    forEach: (visit) => volume.forEach((x, y, z, index) => visit(y, z, x, index)),
  });
  for (let x = 0; x < d; x++)
    for (let z = 0; z < h; z++)
      for (let y = 0; y < w; y++) {
        const at = 2 * (y + w * (z + h * x));
        if (!cells[at]) continue;
        const { points, polygons } = topology(cells[at + 1]);
        const positions = points.map<Vec3>(([a, b, c]) => [x + a, y + b, z + c]);
        // A crossing edge always has one occupied and one empty endpoint.
        const colors = positions.map(
          ([a, b, c]) =>
            volume.get(Math.floor(a), Math.floor(b), Math.floor(c)) ||
            volume.get(Math.ceil(a) - 1, Math.ceil(b) - 1, Math.ceil(c) - 1),
        );
        for (const ids of polygons)
          split(
            ids.map((i) => positions[i]),
            ids.map((i) => colors[i]),
            emit,
          );
      }
}
