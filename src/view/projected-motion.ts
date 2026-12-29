import type { OrbitCamera } from "./camera.ts";
import { mapVec3, type Point, type Vec3 } from "../model/volume.ts";

export type Vec2 = [number, number];
export type ProjectedAxes = { center: Vec2; slope: Vec3; unit: Vec2[]; scale: number };

// Exact screen-space derivative for each world axis at the rotation pivot.
// Store clip W as well, so the inverse stays valid after large perspective
// drags. The working camera and the original projection stay unchanged.
export function projectedAxes(
  camera: Pick<OrbitCamera, "matrix">,
  pivot: Point,
  width: number,
  height: number,
): ProjectedAxes | null {
  const m = camera.matrix(width, height).elements;
  const [x, y, z] = pivot;
  const dotRow = (r: number) => m[r] * x + m[r + 4] * y + m[r + 8] * z + m[r + 12];
  const w = dotRow(3);
  if (!(w > 1e-8)) return null;
  const u = dotRow(0) / w,
    v = dotRow(1) / w;
  const slope: Vec3 = [m[3] / w, m[7] / w, m[11] / w];
  const unit = slope.map<Vec2>((k, i) => [
    width * 0.5 * (m[4 * i] / w - u * k),
    -height * 0.5 * (m[4 * i + 1] / w - v * k),
  ]);
  const scale = (height * 0.5 * Math.hypot(m[1], m[5], m[9])) / w;
  return { center: [width * 0.5 * (1 + u), height * 0.5 * (1 - v)], slope, unit, scale };
}

const dot = (a: Vec2, b: Vec2) => a[0] * b[0] + a[1] * b[1];
const det = (u: Vec2, v: Vec2) => u[0] * v[1] - u[1] * v[0];

// Solve on one axis or on a plane. Near an edge-on view the floor is
// singular. The taller vertical plane then provides stable screen motion.
export function projectedMove({ unit, slope }: ProjectedAxes, delta: Vec2, axis: number) {
  const t: Vec3 = [0, 0, 0];
  if (axis >= 0) {
    const d = dot(unit[axis], unit[axis]);
    if (d < 1e-8) return null;
    t[axis] = dot(delta, unit[axis]) / d;
  } else {
    let i = 0,
      j = 1;
    const best = Math.max(...unit.map((a) => dot(a, a)));
    if (Math.abs(det(unit[0], unit[1])) < 0.15 * best) {
      i = dot(unit[0], unit[0]) > dot(unit[1], unit[1]) ? 0 : 1;
      j = 2;
    }
    const d = det(unit[i], unit[j]);
    if (Math.abs(d) < 1e-8) return null;
    t[i] = det(delta, unit[j]) / d;
    t[j] = det(unit[i], delta) / d;
  }
  const w = 1 - slope.reduce((sum, k, i) => sum + k * t[i], 0);
  if (!(w > 1e-8)) return null;
  const offset = mapVec3(t, (n) => Math.round(n / w) || 0);
  return offset.every((n) => Math.abs(n) <= 1048576) ? offset : null;
}
