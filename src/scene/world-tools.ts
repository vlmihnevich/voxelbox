import { mapVec3, type Point, type Vec3, type Bounds } from "../model/volume.ts";
import type { Ray } from "../model/raycast.ts";
import type { SceneNode, SceneHit, SceneEntry } from "./graph.ts";
import type { TransformKey } from "./frames.ts";
import { identity, vector, worldBox, modelTransform, sub, inverse, compose } from "./transform.ts";
import { composeTrack } from "./reparent.ts";
import { LAST_FRAME, transformAt } from "./frames.ts";

// Положительное число добавляет экземпляры вдоль оси, отрицательное — против.
// Нулевой вектор оставляет исходную сцену без изменений.
export function repeatPlan(box: Bounds | null, copies: Point, gap: Point, both = false, nodes = 1) {
  if (!box || !vector(copies, -63, 63) || !vector(gap, -1024, 1024))
    return { error: "Проверьте число копий и интервалы." };
  const step = mapVec3(box.min, (v, i) => box.max[i] - v + 1 + gap[i]);
  if (step.some((v, i) => copies[i] && !v)) return { error: "Шаг повтора не может быть нулевым." };
  const size = mapVec3(copies, (n) => Math.abs(n) * (both ? 2 : 1) + 1);
  if ((size[0] * size[1] * size[2] - 1) * nodes > 4096)
    return { error: "За один раз можно добавить до 4096 узлов." };
  const ranges = size.map((n, i) =>
    Array.from(
      { length: n },
      (_, j) => (both ? j - Math.abs(copies[i]) : j * Math.sign(copies[i])) * step[i] || 0,
    ),
  );
  const offsets: Vec3[] = [];
  for (const z of ranges[2])
    for (const y of ranges[1]) for (const x of ranges[0]) if (x || y || z) offsets.push([x, y, z]);
  return { step, size, offsets };
}

// Координаты левого нижнего угла получаем из фактического повёрнутого объёма.
// У нечётных размеров после отражения и поворота опорная ячейка смещается.
export function stampTransform(
  size: Point,
  r: Vec3,
  ray: Ray,
  hit?: Pick<SceneHit, "normal" | "world"> | null,
) {
  const bounds = worldBox(modelTransform({ r, t: [0, 0, 0] }, size), size);
  const axis = hit ? hit.normal.findIndex((v) => v !== 0) : 2;
  if (axis < 0) return null;
  let target: Vec3;
  if (hit) target = hit.world;
  else {
    const { origin, direction } = ray;
    const t = -origin[2] / direction[2];
    if (!Number.isFinite(t) || t < 0) return null;
    target = mapVec3(origin, (v, i) => Math.floor(v + t * direction[i]));
  }
  const t = mapVec3(
    target,
    (v, i) => v - Math.floor((bounds.max[i] - bounds.min[i] + 1) / 2) - bounds.min[i],
  );
  t[axis] = !hit
    ? -bounds.min[2]
    : hit.normal[axis] > 0
      ? target[axis] + 1 - bounds.min[axis]
      : target[axis] - 1 - bounds.max[axis];
  if (!vector(t)) return null;
  const matrix = modelTransform({ r, t }, size);
  return { t, r, matrix, box: worldBox(matrix, size) };
}

// Snap the whole selection as one bounding box. The supporting face can be
// inside a rotated object, so use the contact in world coordinates. Keep all
// dimensions integral, including the centre of odd-width objects.
export function surfaceOffset(
  box: Bounds | null,
  ray: Ray,
  hit?: Pick<SceneHit, "normal" | "world" | "t"> | null,
) {
  const axis = hit ? hit.normal.findIndex(Boolean) : 2;
  if (!box || axis < 0) return null;
  const t = hit?.t ?? -ray.origin[2] / ray.direction[2];
  if (!Number.isFinite(t) || t < 0) return null;
  const offset = mapVec3(box.min, (lo, i) => {
    if (i === axis) {
      if (!hit) return -lo || 0;
      return hit.normal[i] > 0 ? hit.world[i] + 1 - lo : hit.world[i] - 1 - box.max[i];
    }
    const length = box.max[i] + 1 - lo;
    const at = ray.origin[i] + t * ray.direction[i];
    const cell = Math.floor(at - (length % 2 ? 0 : 0.5));
    return cell - Math.floor(length / 2) - lo;
  });
  return vector(offset) ? offset : null;
}

export function ancestors(entry?: SceneEntry | null) {
  const result: SceneNode[] = [];
  for (let it = entry; it; it = it.parent) result.push(it.node);
  return result;
}

// При переносе между группами сохраняем мировое положение на каждом кадре.
// У анимированной целевой группы нельзя просто обратить отдельные ключи.
// Интерполяция целых координат и инверсия не всегда перестановочны.
export function moveToParent(
  node: SceneNode,
  from: SceneNode[],
  to: SceneNode[],
  interpolate: boolean,
  offset: Vec3 = [0, 0, 0],
): SceneNode {
  let placed = node;
  for (const parent of from) placed = composeTrack(parent, placed, interpolate);
  const shift = { ...identity(), t: offset };
  if (offset.some(Boolean)) placed = composeTrack(shift, placed, interpolate);
  const target = to.reduce((m, n) => compose(n, m), identity());
  if (!to.some((n) => n.keys.length)) placed = composeTrack(inverse(target), placed, interpolate);
  else {
    const keys: TransformKey[] = [];
    for (let frame = 0; frame <= LAST_FRAME; frame++) {
      const at = (n: SceneNode) => transformAt(n, frame, interpolate);
      const parent = to.reduce((m, n) => compose(at(n), m), identity());
      const local = compose(inverse(parent), at(placed));
      const prev = keys.at(-1);
      if (
        !interpolate &&
        prev &&
        !sub(prev.t, local.t).some(Boolean) &&
        !sub(prev.r, local.r).some(Boolean)
      )
        continue;
      keys.push({ frame, ...local });
    }
    placed = { ...placed, ...compose(inverse(target), placed), keys };
    delete placed.loopTransform;
  }
  return { ...placed, parent: to[0]?.id ?? null };
}
