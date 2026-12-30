// A lesson can open a fresh example with the worked camera and lighting.
// Never apply its settings directly to the user's current project.
import type { Workspace } from "../../io/project.ts";
import type { CameraSnapshot } from "../../model/document.ts";
import type { RenderSettings } from "../../model/materials.ts";
import { fixedSize, type FrameSize } from "../../model/frame-size.ts";
import { hasKey } from "../../model/values.ts";
import { prepareShort, shorts } from "../../model/shorts.ts";
import { lighting } from "../render-presets.ts";

const degrees = (x: number) => (x * Math.PI) / 180;
type SceneRecipe = {
  example: string;
  dimensions: [number, number];
  camera?: Partial<CameraSnapshot>;
  settings: Partial<RenderSettings>;
};

export const photos = {
  studio: {
    example: "Beacon",
    dimensions: [1080, 1080],
    settings: {
      ...lighting.Студия,
      groundColor: 0xdde4ea,
      groundGloss: 0.12,
      groundRoughness: 0.45,
      exposure: -0.65,
      contrast: 1.02,
      samples: 96,
    },
  },
  night: {
    example: "Caldera",
    dimensions: [1920, 1080],
    settings: {
      ...lighting.Ночь,
      skyPower: 0.98,
      sunPower: 0.5,
      sunYaw: 115,
      sunPitch: 26,
      exposure: -0.04,
      bloom: 0.27,
      threshold: 1.05,
      radius: 9,
      samples: 128,
    },
  },
  shadows: {
    example: "Guardian",
    dimensions: [1920, 1080],
    settings: {
      ...lighting.Закат,
      exposure: -0.8,
      groundColor: 10325897,
      fog: 0,
      sunYaw: -168,
      sunPitch: 16,
      samples: 96,
    },
  },
  macro: {
    example: "Citadel",
    dimensions: [1500, 1000],
    camera: { target: [106, 24, 25], zoom: 4.8, yaw: degrees(-55), pitch: degrees(32) },
    settings: { aperture: 1.4, focus: -3, samples: 128 },
  },
  alpha: {
    example: "Shipyard",
    dimensions: [1080, 1080],
    settings: { transparent: true, bloomEnabled: false, samples: 96 },
  },
  orbit: {
    example: "Harbor",
    dimensions: [1920, 1080],
    camera: { zoom: 0.88 },
    settings: { samples: 48 },
  },
  panorama: {
    example: "Citadel",
    dimensions: [2048, 1024],
    camera: { target: [106, 133, 32], zoom: 7.95, yaw: degrees(-90), pitch: 0 },
    settings: { projection: "panorama", fov: 360, aperture: 0, sunDisk: false, samples: 96 },
  },
  denoise: {
    example: "Obelisk",
    dimensions: [1080, 1080],
    settings: { guided: true, denoise: 0.72, samples: 8 },
  },
  relief: {
    example: "Highlands",
    dimensions: [1080, 1350],
    settings: {
      ...lighting.Студия,
      pass: "clay",
      shape: "cube",
      groundColor: 0x64738a,
      groundGloss: 0,
      sunPitch: 31,
      sunYaw: -140,
      exposure: -0.82,
      contrast: 1.07,
      bloomEnabled: false,
      samples: 96,
    },
  },
  trains: {
    example: "Metropolis",
    dimensions: [1280, 720],
    settings: {},
  },
} satisfies Record<string, SceneRecipe>;

export type RecipeId = keyof typeof photos | keyof typeof shorts;
export function recipeModel(slug: string) {
  if (hasKey(shorts, slug))
    return { id: shorts[slug].example, recipe: slug, plan: "overview" as const };
  if (hasKey(photos, slug))
    return {
      id: photos[slug].example,
      recipe: slug,
      plan: slug === "trains" ? ("detail" as const) : ("overview" as const),
    };
  return undefined;
}
export function applyLesson({ data, view }: Workspace, id: RecipeId, size?: FrameSize) {
  if (!view.camera) throw Error("У этого проекта нет камеры.");
  if (hasKey(shorts, id)) {
    prepareShort(shorts[id], view.camera, data.render);
    if (size) Object.assign(data.render, fixedSize(size));
    return;
  }
  const {
    camera,
    settings,
    dimensions: [width, height],
  }: SceneRecipe = photos[id];
  Object.assign(view.camera, camera);
  Object.assign(data.render, settings, fixedSize({ width, height }));
}
