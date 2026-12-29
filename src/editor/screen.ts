import type { VoxelVolume } from "../model/volume.ts";
import { matching } from "./mask.ts";

type Edge = { x1: number; y1: number; y2: number; dx: number; dy: number };
export type ScreenPoint = readonly [number, number];
type Path = readonly ScreenPoint[];

export function inPolygon(points: Path, x: number, y: number) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [x1, y1] = points[i],
      [x2, y2] = points[j];
    if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) inside = !inside;
  }
  return inside;
}

// Index edges by horizontal strips once per stroke. Within a strip we still
// evaluate the crossing at the exact fractional Y of the projected centre.
// A bounded number of bins prevents pathological contours from exhausting RAM.
export function polygonIndex(points: Path) {
  let top = Infinity,
    bottom = -Infinity,
    left = Infinity,
    right = -Infinity;
  for (const [x, y] of points) {
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
    left = Math.min(left, x);
    right = Math.max(right, x);
  }
  const height = Math.max(1, bottom - top);
  const n = Math.max(
    1,
    Math.min(2048, Math.ceil(height), Math.floor(2 ** 20 / Math.max(1, points.length))),
  );
  const rows: Edge[][] = Array.from({ length: n }, () => []);
  const row = (y: number) => Math.min(n - 1, Math.floor(((y - top) * n) / height));
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [x1, y1] = points[i],
      [x2, y2] = points[j];
    if (y1 === y2) continue;
    const edge = { x1, y1, y2, dx: x2 - x1, dy: y2 - y1 };
    const end = row(Math.max(y1, y2));
    for (let k = row(Math.min(y1, y2)); k <= end; k++) rows[k].push(edge);
  }
  return (x: number, y: number) => {
    if (x < left || x > right || y < top || y >= bottom) return false;
    const edges = rows[row(y)];
    let inside = false;
    for (let i = 0; i < edges.length; i++) {
      const edge = edges[i];
      if (edge.y1 > y !== edge.y2 > y && x < (edge.dx * (y - edge.y1)) / edge.dy + edge.x1)
        inside = !inside;
    }
    return inside;
  };
}

// Selection includes occluded cells of the active layer. Direct projection
// avoids a Three.js object or point-array allocation for every occupied cell.
export function screenSelection(
  volume: VoxelVolume,
  matrix: ArrayLike<number>,
  width: number,
  height: number,
  points: Path,
  lasso: boolean,
) {
  if (points.length < (lasso ? 3 : 2)) return null;
  const inside = lasso ? polygonIndex(points) : null;
  let left = Infinity,
    top = Infinity,
    right = -Infinity,
    bottom = -Infinity;
  for (const [x, y] of points) {
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  const m = matrix;
  return matching(volume, (x, y, z) => {
    x += 0.5;
    y += 0.5;
    z += 0.5;
    const w = m[3] * x + m[7] * y + m[11] * z + m[15];
    if (w <= 0) return false;
    const u = ((1 + (m[0] * x + m[4] * y + m[8] * z + m[12]) / w) * width) / 2;
    const v = ((1 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w) * height) / 2;
    return inside ? inside(u, v) : u >= left && u <= right && v >= top && v <= bottom;
  });
}
