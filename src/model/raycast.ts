import { mapVec3, type Point, type Vec3, type VoxelVolume } from "./volume.ts";

export type Ray = { origin: Point; direction: Point };
export type RayHit = { cell: Vec3; normal: Vec3; index: number; t: number };
type Grid = Pick<VoxelVolume, "size" | "contains" | "get">;

// Clip against [0,size], then visit half-open grid cells in increasing ray t.
// The direction need not be normalized. t is distance for unit directions.
export function raycast(volume: Grid, origin: Point, direction: Point): RayHit | null {
  let enter = 0,
    exit = Infinity,
    entryAxis = -1;
  const step = direction.map(Math.sign);
  if (step.every((s) => !s)) return null;
  for (let axis = 0; axis < 3; axis++) {
    const p = origin[axis],
      d = direction[axis],
      size = volume.size[axis];
    if (!d) {
      if (p < 0 || p >= size) return null;
      continue;
    }
    const a = -p / d,
      b = (size - p) / d;
    if (Math.min(a, b) >= enter) {
      enter = Math.min(a, b);
      entryAxis = axis;
    }
    exit = Math.min(exit, Math.max(a, b));
  }
  if (exit <= enter) return null;
  const cell = mapVec3(origin, (p, i) => {
    const value = p + enter * direction[i];
    // At an integer boundary, negative rays start in the lower cell.
    const coord = step[i] < 0 ? Math.ceil(value) - 1 : Math.floor(value);
    return Math.max(0, Math.min(volume.size[i] - 1, coord));
  });
  const stride = direction.map((d) => (d ? Math.abs(1 / d) : Infinity));
  const next = cell.map((p, i) =>
    step[i] ? (p + Number(step[i] > 0) - origin[i]) / direction[i] : Infinity,
  );
  let t = enter;
  while (volume.contains(...cell)) {
    const index = volume.get(...cell);
    if (index) {
      const normal: Vec3 = [0, 0, 0];
      if (entryAxis >= 0) normal[entryAxis] = -step[entryAxis];
      return { cell, normal, index, t };
    }
    t = Math.min(...next);
    if (t >= exit) break;
    // Advance all tied axes so an edge contact never selects a zero-length cell.
    entryAxis = next.indexOf(t);
    for (let i = 0; i < 3; i++)
      if (next[i] === t) {
        cell[i] += step[i];
        next[i] += stride[i];
      }
  }
  return null;
}
