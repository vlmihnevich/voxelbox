import { raycast, type Ray } from "./model/raycast.ts";
import { mapVec3, type Vec3, type VoxelVolume } from "./model/volume.ts";
import type { BrushTool } from "./editor/brushes.ts";

export type WorkPlane = { axis: number; level: number };
export type BrushHit = { cell: Vec3; hit: Vec3 | null; normal: Vec3; index: number };

export function planeCell({ origin, direction }: Ray, axis: number, position: number) {
  if (Math.abs(direction[axis]) < 1e-8) return null;
  const t = (position - origin[axis]) / direction[axis];
  if (t < 0) return null;
  const cell = mapVec3(origin, (n, i) => Math.floor(n + direction[i] * t));
  cell[axis] = Math.floor(position);
  return cell;
}

export function brushHit(
  volume: VoxelVolume,
  ray: Ray,
  tool: BrushTool,
  workPlane: WorkPlane | null = null,
): BrushHit | null {
  const { origin, direction } = ray;
  const hit = raycast(volume, origin, direction);
  if (hit) {
    const { cell, normal, index } = hit;
    const target = tool === "add" ? mapVec3(cell, (v, i) => v + normal[i]) : cell;
    if (!volume.contains(...target) || (tool === "add" && volume.get(...target))) return null;
    return { cell: target, hit: cell, normal, index };
  }
  if (tool !== "add") return null;
  // Prefer the floor. If a ray crosses the work box but misses the floor,
  // use the back wall it exits through. This makes all six boundary faces
  // usable even when the unoccupied part of the grid fills the screen.
  for (const axis of workPlane ? [workPlane.axis] : [2, 0, 1]) {
    if (Math.abs(direction[axis]) < 1e-8) continue;
    const sign = direction[axis] < 0 ? 1 : -1;
    const level = workPlane?.level ?? (sign === 1 ? 0 : volume.size[axis] - 1);
    const cell = planeCell(ray, axis, level + (sign < 0 ? 1 : 0));
    if (!cell) continue;
    cell[axis] = level;
    if (!volume.contains(...cell)) continue;
    const normal: Vec3 = [0, 0, 0];
    normal[axis] = sign;
    return { cell, hit: null, normal, index: 0 };
  }
  return null;
}

export function brushTarget(volume: VoxelVolume, ray: Ray, tool: BrushTool) {
  return brushHit(volume, ray, tool)?.cell ?? null;
}
