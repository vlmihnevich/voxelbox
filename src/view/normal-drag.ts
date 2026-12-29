import type { OrbitCamera } from "./camera.ts";
import { mapVec3, type Point } from "../model/volume.ts";
import { projectedAxes, type Vec2 } from "./projected-motion.ts";

export type NormalDrag = {
  direction: Vec2;
  headOn: boolean;
  pixels: number;
  steps(current: Vec2): number;
  offset(steps: number): number;
};

// A point on the clicked plane moves along its normal. Its projection is a
// straight line even in perspective, but adjacent cells need not occupy the
// same number of pixels. Freeze the line at pointerdown and invert its
// homogeneous divide instead of integrating vertical mouse movement.
export function normalDrag(
  camera: Pick<OrbitCamera, "matrix" | "ray">,
  point: Vec2,
  cell: Point,
  normal: Point,
  width: number,
  height: number,
): NormalDrag | null {
  const axis = normal.findIndex(Boolean);
  if (axis < 0) return null;
  const ray = camera.ray(point[0], point[1], width, height);
  const face = cell[axis] + Number(normal[axis] > 0);
  const t = (face - ray.origin[axis]) / ray.direction[axis];
  if (!Number.isFinite(t)) return null;
  const hit = mapVec3(ray.origin, (v, i) => v + t * ray.direction[i]);
  const axes = projectedAxes(camera, hit, width, height);
  if (!axes) return null;
  const [dx, dy] = axes.unit[axis].map((value) => value * normal[axis]);
  const k = axes.slope[axis] * normal[axis];
  const length = Math.hypot(dx, dy);
  const localScale = axes.scale;
  // Within a few degrees of looking straight down the normal, using the
  // projected direction amplifies subpixel jitter. Indicate a vertical
  // handle instead. It cannot flip partway through the same gesture.
  const headOn = length < Math.max(1e-7, localScale * 0.05);
  const direction: Vec2 = headOn ? [0, -1] : [dx / length, dy / length];
  const pixels = headOn ? Math.max(1, localScale) : length;
  const slope = headOn ? 0 : k;
  return {
    direction,
    headOn,
    pixels,
    steps(current) {
      const distance = (current[0] - point[0]) * direction[0] + (current[1] - point[1]) * direction[1];
      const scale = pixels - distance * slope;
      // Do not run the gesture through the vanishing point and out the
      // opposite side. A movement can never exceed the 256-cell grid.
      if (scale <= 1e-10) return Math.sign(distance) * 256;
      return Math.sign(distance) * Math.min(256, Math.round(Math.abs(distance) / scale)) || 0;
    },
    offset(steps) {
      return (steps * pixels) / Math.max(1e-7, 1 + steps * slope);
    },
  };
}
