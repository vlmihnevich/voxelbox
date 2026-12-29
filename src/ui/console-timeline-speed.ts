import type { Timeline } from "../scene/frames.ts";

// The reference slider gives k, not fps. Approximate a 60 Hz tick divided by
// 32 − k. Keep the exact preview rate with the immutable timeline snapshot,
// so undo/redo restores the step without adding a field to VBOX.
const steps = new WeakMap<Timeline, number>();
export const speedRate = (k: number) => 60 / (32 - k);

export function nearestSpeed(fps: number) {
  let best = 0;
  for (let k = 1; k <= 31; k++)
    if (Math.abs(speedRate(k) - fps) < Math.abs(speedRate(best) - fps)) best = k;
  return best;
}

export const speedStep = (timeline: Timeline) => steps.get(timeline);
export function rememberSpeed(timeline: Timeline, k: number | undefined) {
  if (k != null) steps.set(timeline, k);
}
export function playbackFps(timeline: Timeline) {
  const k = speedStep(timeline);
  return k == null ? timeline.fps : speedRate(k);
}
