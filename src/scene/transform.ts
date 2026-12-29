import { isList } from "../model/values.ts";
import {
  mapVec3,
  type Vec3,
  type Point,
  type Bounds,
  type VoxelWriter,
  type VoxelVolume,
} from "../model/volume.ts";
export type Transform = { r: Vec3; t: Vec3 };

// Signed permutation matrices. Each row contains the signed one-based input
// axis. All right-angle rotations and reflections stay exact on the voxel grid.
export const identity = (): Transform => ({ r: [1, 2, 3], t: [0, 0, 0] });
// Screen handles operate in pixels, while scene placement uses all three axes.
type ScreenPoint = readonly [number, number];
export function add(a: Point, b: Point): Vec3;
export function add(a: ScreenPoint, b: ScreenPoint): [number, number];
export function add(a: readonly number[], b: readonly number[]) {
  return a.map((n, i) => n + b[i]);
}
export function sub(a: Point, b: Point): Vec3;
export function sub(a: ScreenPoint, b: ScreenPoint): [number, number];
export function sub(a: readonly number[], b: readonly number[]) {
  return a.map((n, i) => n - b[i]);
}
export const pivot = (size: Point) => mapVec3(size, (n) => Math.floor(n / 2));
export const linear = (r: Point, v: Point) => mapVec3(r, (a) => Math.sign(a) * v[Math.abs(a) - 1]);
export const point = (m: Transform, p: Point) => add(m.t, linear(m.r, p));
export function vector(v: unknown, min = -1048576, max = 1048576): v is Vec3 {
  const valid = (x: unknown) => typeof x === "number" && Number.isInteger(x) && x >= min && x <= max;
  return isList(v) && v.length === 3 && valid(v[0]) && valid(v[1]) && valid(v[2]);
}

export function validTransform(m: unknown): m is Transform {
  return (
    typeof m === "object" &&
    m !== null &&
    "t" in m &&
    "r" in m &&
    vector(m.t) &&
    vector(m.r, -3, 3) &&
    !m.r.includes(0) &&
    new Set(mapVec3(m.r, Math.abs)).size === 3
  );
}
export function compose(a: Transform, b: Transform): Transform {
  return { r: linear(a.r, b.r), t: point(a, b.t) };
}
export function inverse({ r, t }: Transform): Transform {
  const rows: Vec3 = [0, 0, 0];
  r.forEach((a, i) => (rows[Math.abs(a) - 1] = Math.sign(a) * (i + 1)));
  return { r: rows, t: mapVec3(linear(rows, t), (n) => -n || 0) };
}
export function rotate(axis: number, turns = 1) {
  const r: Vec3 = [1, 2, 3],
    u = (axis + 1) % 3,
    v = (axis + 2) % 3;
  for (let i = ((turns % 4) + 4) % 4; i > 0; i--) [r[u], r[v]] = [-r[v], r[u]];
  return r;
}
export function mirror(axis: number) {
  const r: Vec3 = [1, 2, 3];
  r[axis] = -r[axis];
  return r;
}
export function around(r: Vec3, center: Point) {
  return { r, t: sub(center, linear(r, center)) };
}
export function modelTransform(m: Transform, size: Point) {
  return { r: m.r, t: sub(m.t, linear(m.r, pivot(size))) };
}
export function cellAt(m: Transform, x: number, y: number, z: number) {
  const v = [x, y, z];
  return mapVec3(m.r, (a, i) => m.t[i] + (a > 0 ? v[a - 1] : -v[-a - 1] - 1));
}
// Iterate large models without allocating point arrays for every voxel.
export function transformedCells(
  volume: Pick<VoxelVolume, "forEach">,
  m: Transform,
  visit: VoxelWriter,
) {
  const a = mapVec3(m.r, (n) => Math.abs(n) - 1),
    d = mapVec3(m.r, Math.sign);
  const t = mapVec3(m.t, (n, i) => n - (d[i] < 0 ? 1 : 0)),
    p = [0, 0, 0];
  volume.forEach((x, y, z, c) => {
    p[0] = x;
    p[1] = y;
    p[2] = z;
    visit(t[0] + d[0] * p[a[0]], t[1] + d[1] * p[a[1]], t[2] + d[2] * p[a[2]], c);
  });
}
export function worldBox(m: Transform, size: Point): Bounds {
  const end = point(m, size);
  return {
    min: mapVec3(m.t, (n, i) => Math.min(n, end[i])),
    max: mapVec3(m.t, (n, i) => Math.max(n, end[i]) - 1),
  };
}
export function mergeBoxes(boxes: Iterable<Bounds>) {
  let box: Bounds | null = null;
  for (const { min, max } of boxes) {
    if (!box) box = { min: [...min], max: [...max] };
    else
      for (let i = 0; i < 3; i++) {
        box.min[i] = Math.min(min[i], box.min[i]);
        box.max[i] = Math.max(max[i], box.max[i]);
      }
  }
  return box;
}
export const centerOf = (box: Bounds) =>
  mapVec3(box.min, (n, i) => Math.round((n + box.max[i] + 1) / 2));
