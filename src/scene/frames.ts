import { mapVec3 } from "../model/volume.ts";
import type { Transform } from "./transform.ts";

export type Timeline = { start: number; end: number; fps: number; loop: boolean; interpolate: boolean };
export type TransformKey = Transform & { frame: number };
export type ShapeKey = { model: string; frame: number };
export type TransformTrack = Transform & { keys: TransformKey[]; loopTransform?: boolean };
type ShapeTrack = { model: string | null; shapes: ShapeKey[]; loopShape?: boolean };
type Key = { frame: number };

// A VBOX model id names an editable document. Two placements can share
// just one document (e.g. after unpacking an animation), or the whole
// track. Only the latter share edits to the list of keys. Ignore poses.
export function sameShape(a: ShapeTrack, b: ShapeTrack) {
  return (
    a.model === b.model &&
    !!a.loopShape === !!b.loopShape &&
    (a.shapes === b.shapes ||
      (a.shapes.length === b.shapes.length &&
        a.shapes.every((k, i) => k.frame === b.shapes[i].frame && k.model === b.shapes[i].model)))
  );
}

// Intern tracks for one operation. Most models have a single track and
// linked VOX placements even share the same key array.
export function shapeIndex<T extends ShapeTrack>() {
  const first = new Map<string, T>(),
    variants = new Map<string, T>();
  return (node: T) => {
    if (!node.model) return node;
    const prior = first.get(node.model);
    if (!prior) {
      first.set(node.model, node);
      return node;
    }
    if (sameShape(prior, node)) return prior;
    const id = JSON.stringify([
      node.model,
      !!node.loopShape,
      node.shapes.map((k) => [k.frame, k.model]),
    ]);
    const variant = variants.get(id);
    if (variant) return variant;
    variants.set(id, node);
    return node;
  };
}

export const LAST_FRAME = 360;
export const defaultTimeline = (): Timeline => ({
  start: 0,
  end: 60,
  fps: 12,
  loop: true,
  interpolate: false,
});
export const validFrame = (n: unknown): n is number =>
  typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= LAST_FRAME;

// The playback loop and the two local animation loops are independent.
// VOX track bounds include both keys, also when the first key starts after 0.
export function localFrame(keys: readonly Key[], frame: number, loop?: boolean) {
  if (!loop || !keys.length) return frame;
  const begin = keys[0].frame,
    length = keys[keys.length - 1].frame - begin + 1;
  return begin + ((((frame - begin) % length) + length) % length);
}

export function keyAt<T extends Key>(keys: readonly T[], frame: number): T | undefined {
  for (let i = keys.length - 1; i >= 0; i--) if (keys[i].frame <= frame) return keys[i];
  return undefined;
}
export function transformAt(node: TransformTrack, frame: number, interpolate = false): Transform {
  frame = localFrame(node.keys, frame, node.loopTransform);
  const key = keyAt(node.keys, frame);
  const { r, t } = key ?? node;
  if (!interpolate || key?.frame === frame) return { r, t };
  const next = node.keys.find((k) => k.frame > frame);
  if (!next) return { r, t };
  const start = key?.frame ?? 0;
  // Only moving axes need the VOX reader's single-precision interpolation.
  // Two rounded products can add up to just below a constant integer.
  const f = Math.fround((frame - start) / (next.frame - start));
  const inv = Math.fround(1 - f);
  return {
    r,
    t: mapVec3(t, (n, i) =>
      n === next.t[i]
        ? n
        : Math.trunc(Math.fround(Math.fround(f * next.t[i]) + Math.fround(inv * n))) || 0,
    ),
  };
}
export function shapeAt(node: ShapeTrack & { model: string }, frame: number): string;
export function shapeAt(node: ShapeTrack, frame: number): string | null;
export function shapeAt(node: ShapeTrack, frame: number) {
  return keyAt(node.shapes, localFrame(node.shapes, frame, node.loopShape))?.model ?? node.model;
}
export function insertKey<T extends Key>(keys: readonly T[], key: T) {
  return [...keys.filter((k) => k.frame !== key.frame), key].sort((a, b) => a.frame - b.frame);
}
export function moveKeys<T extends Key>(
  keys: readonly T[],
  frames: ReadonlySet<number>,
  delta: number,
  copy: boolean,
) {
  const chosen = keys.filter((k) => frames.has(k.frame));
  if (chosen.some((k) => !validFrame(k.frame + delta))) return null;
  const next = copy ? [...keys] : keys.filter((k) => !frames.has(k.frame));
  if (chosen.some((k) => next.some((p) => p.frame === k.frame + delta))) return null;
  for (const k of chosen) next.push({ ...k, frame: k.frame + delta });
  return next.sort((a, b) => a.frame - b.frame);
}
