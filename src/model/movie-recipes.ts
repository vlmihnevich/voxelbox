import type { CameraSnapshot } from "./document.ts";
import type { RenderSettings } from "./materials.ts";
import { processing } from "./color-presets.ts";
import { fixedSize, frameFormats, type FrameSize, type FormatId } from "./frame-size.ts";
import { hasKey } from "./values.ts";

// The tutorial, camera settings, export form and recorded clip all use one
// shot description. A frame's aspect ratio is independent of its container.
export type MovieRecipe = {
  example: string;
  plan: "overview" | "detail";
  size: FormatId;
  format: "mp4" | "webm";
  fps: number;
  frames: number;
  arc: number;
  shutter: number;
  animate: boolean;
  source: "orbit" | "frames";
  camera: Partial<CameraSnapshot>;
  render: Partial<RenderSettings>;
};
const radians = (degrees: number) => (degrees * Math.PI) / 180;
const common = {
  plan: "overview",
  format: "mp4",
  fps: 24,
  frames: 120,
  arc: 0,
  shutter: 90,
  animate: false,
  source: "orbit",
} as const;
export const movies = {
  orbit: {
    ...common,
    example: "Harbor",
    size: "full-hd",
    frames: 192,
    arc: 360,
    animate: true,
    camera: { zoom: 0.88 },
    render: { samples: 48 },
  },
  monochrome: {
    ...common,
    example: "Shipyard",
    size: "square",
    arc: 48,
    camera: { target: [111, 86, 106], zoom: 1.12, yaw: radians(-112) },
    render: { ...processing.Монохром, bloom: 0.1, samples: 24 },
  },
  waterfall: {
    ...common,
    example: "Falls",
    size: "vertical",
    arc: -28,
    camera: { target: [122, 107, 84], zoom: 1.95, yaw: radians(-82) },
    render: { exposure: -0.95, contrast: 1.03, saturation: 1.04, tone: "aces", samples: 24 },
  },
  viaduct: {
    ...common,
    example: "Highlands",
    size: "panorama",
    format: "webm",
    frames: 144,
    arc: 36,
    camera: {
      target: [-8, -268, 150],
      pitch: radians(15),
      yaw: radians(-106),
      zoom: 3.09,
      projection: "perspective",
      fov: 38,
    },
    render: { samples: 24 },
  },
  airship: {
    ...common,
    example: "Metropolis",
    size: "portrait",
    frames: 240,
    arc: 20,
    animate: true,
    camera: {
      target: [-160, 88, 644],
      pitch: radians(31),
      yaw: radians(-119),
      zoom: 1.45,
      projection: "perspective",
      fitByHeight: true,
      fov: 46,
    },
    render: {
      fog: 0,
      ground: false,
      background: "color",
      backgroundColor: 0x182041,
      exposure: -0.82,
      denoise: 0.75,
      samples: 24,
    },
  },
  trains: {
    ...common,
    example: "Metropolis",
    plan: "detail",
    size: "classic",
    frames: 240,
    source: "frames",
    shutter: 0,
    camera: {},
    render: {},
  },
} satisfies Record<string, MovieRecipe>;
export type MovieId = keyof typeof movies;
export function videoRecipe(id: string): MovieRecipe | undefined {
  return hasKey(movies, id) ? movies[id] : undefined;
}
export function dimensions(recipe: MovieRecipe) {
  const frame = frameFormats.find((f) => f.id === recipe.size);
  if (!frame) throw Error("Неизвестный размер кадра.");
  return frame;
}
export function prepareMovie(
  recipe: MovieRecipe,
  camera: CameraSnapshot,
  settings: Partial<RenderSettings>,
  size: FrameSize = dimensions(recipe),
) {
  const target = recipe.camera.target ?? camera.target;
  Object.assign(camera, recipe.camera, { target: [...target] });
  Object.assign(settings, recipe.render, fixedSize(size));
}

export function ratio(film: MovieRecipe) {
  const { width: w, height: h } = dimensions(film);
  let a: number = w,
    b: number = h;
  while (b) [a, b] = [b, a % b];
  return w / a + ":" + h / a;
}
export function runtime(film: MovieRecipe) {
  const seconds = film.frames / film.fps;
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}
