import type { Transform } from "./transform.ts";
import type { TransformKey, TransformTrack } from "./frames.ts";
import { compose } from "./transform.ts";
import { LAST_FRAME, transformAt } from "./frames.ts";

const same = (a: Transform, b: Transform) =>
  a.t.every((v, i) => v === b.t[i]) && a.r.every((v, i) => v === b.r[i]);
function span(track: TransformTrack) {
  if (!track.keys?.length || !track.loopTransform) return null;
  return [track.keys[0].frame, track.keys[track.keys.length - 1].frame];
}

// A change of basis is exact at the keys. Between keys, integer truncation
// need not commute with a translation, and two nested loops need not have the
// same period. Preserve all existing keys and split only diverging intervals.
export function composeTrack<T extends TransformTrack>(
  parent: Transform & Partial<TransformTrack>,
  node: T,
  interpolate: boolean,
): T & TransformTrack {
  if (!parent.keys?.length && !node.keys.length) return { ...node, ...compose(parent, node) };
  const outer: TransformTrack = { ...parent, keys: parent.keys ?? [] };
  const a = span(outer),
    b = span(node);
  const loop = !node.keys.length
    ? a
    : !outer.keys.length
      ? b
      : a && b && a[0] === b[0] && a[1] === b[1]
        ? a
        : null;
  const base = compose(outer, node);
  const first = loop?.[0] ?? 0,
    last = loop?.[1] ?? LAST_FRAME;
  const values = new Map<number, TransformKey>();
  const sample = (frame: number) => {
    const cached = values.get(frame);
    if (cached) return cached;
    const value = {
      frame,
      ...compose(transformAt(outer, frame, interpolate), transformAt(node, frame, interpolate)),
    };
    values.set(frame, value);
    return value;
  };
  const times = new Set([...outer.keys, ...node.keys].map((k) => k.frame));
  if (!same(sample(first), base)) times.add(first);
  // If a single loop had to be flattened, account for the repeated segment
  // after its final explicit key. Otherwise the last key already holds.
  let end = Math.max(first, ...times);
  if ((a || b) && !loop) {
    for (let f = end + 1; f <= last; f++) if (!same(sample(f), sample(f - 1))) end = f;
    times.add(end);
  }
  if (!interpolate) {
    for (let f = first + 1; f <= end; f++) if (!same(sample(f), sample(f - 1))) times.add(f);
  } else {
    function split(left: number, right: number) {
      if (right <= left + 1) return;
      const approx = { ...base, keys: [sample(left), sample(right)] };
      for (let f = left + 1; f < right; f++) {
        if (same(sample(f), transformAt(approx, f, true))) continue;
        times.add(f);
        split(left, f);
        split(f, right);
        return;
      }
    }
    let previous = first;
    for (const next of [...times].sort((x, y) => x - y)) {
      split(previous, next);
      previous = next;
    }
  }
  const out = { ...node, ...base, keys: [...times].sort((x, y) => x - y).map(sample) };
  if (loop) out.loopTransform = true;
  else delete out.loopTransform;
  return out;
}
