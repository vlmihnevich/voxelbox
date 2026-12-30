import type { RenderSettings } from "./materials.ts";
import type { CameraSnapshot } from "./document.ts";
import { processing } from "./color-presets.ts";
import { fixedSize, frameFormats } from "./frame-size.ts";

// The practical lessons and the published clips share the same camera,
// grading and timing. They are applied to a fresh example, never to a draft.
type Recipe = {
  example: string;
  target: CameraSnapshot["target"];
  yaw: number;
  arc: number;
  grade: Partial<RenderSettings>;
};
export const shorts = {
  "shorts-mono": {
    example: "Shipyard",
    target: [111, 58, 105],
    yaw: -112,
    arc: 48,
    grade: { ...processing.Монохром, bloom: 0.1 },
  },
  "shorts-color": {
    example: "Falls",
    target: [122, 107, 84],
    yaw: -82,
    arc: -28,
    grade: { exposure: -0.95, contrast: 1.03, saturation: 1.04, tone: "aces" },
  },
} satisfies Record<string, Recipe>;
export type ShortId = keyof typeof shorts;
export const shotTiming = { fps: 24, frames: 120, samples: 24, shutter: 90 };
export function prepareShort(
  recipe: Recipe,
  camera: CameraSnapshot,
  settings: Partial<RenderSettings>,
) {
  const frame = frameFormats.find((f) => f.id === "shorts");
  if (!frame) throw Error("Недоступен формат Shorts.");
  Object.assign(camera, { target: [...recipe.target], yaw: (recipe.yaw * Math.PI) / 180, zoom: 1.95 });
  Object.assign(settings, recipe.grade, fixedSize(frame), { samples: shotTiming.samples });
}
