import { frameFormats, fixedSize } from "../model/frame-size.ts";
import type { RenderSettings } from "../model/materials.ts";

export type RenderPreset =
  Partial<RenderSettings> | ((settings: RenderSettings) => Partial<RenderSettings>);
// The names are the button labels. Resolve relative presets at click time.
export const lighting = {
  Студия: {
    sun: true,
    sunPower: 1.6,
    sunPitch: 48,
    sunYaw: -115,
    sunSize: 12,
    sunColor: 0xfff4e4,
    sky: "gradient",
    skyPower: 0.9,
    skyColor: 0xc1d6ff,
    horizon: 0xe9efff,
    fog: 0,
    shadows: true,
  },
  Облачно: { sun: false, sky: "uniform", skyPower: 1.35, skyColor: 0xdceaff, fog: 0.001 },
  Закат: {
    sun: true,
    sunPower: 3.1,
    sunPitch: 19,
    sunYaw: -155,
    sunSize: 4,
    sunColor: 0xffa252,
    sky: "gradient",
    skyPower: 0.78,
    skyColor: 0x8999ff,
    horizon: 0xffd5c3,
    fog: 0.001,
    fogPhase: 0.12,
    shadows: true,
  },
  Ночь: {
    sun: true,
    sunPower: 0.24,
    sunPitch: 33,
    sunYaw: 97,
    sunSize: 6,
    sunColor: 0xadcaff,
    sky: "gradient",
    skyPower: 0.19,
    skyColor: 0x374c9e,
    horizon: 0x696d9a,
    fog: 0,
    shadows: true,
  },
} satisfies Record<string, RenderPreset>;
export { processing } from "../model/color-presets.ts";
export const sizes = {
  "По окну": { sizeMode: "view", scale: 1 },
  ...Object.fromEntries(frameFormats.map((format) => [format.label, fixedSize(format)])),
  "Поменять оси": (s) => ({ sizeMode: "custom", width: s.height, height: s.width }),
} satisfies Record<string, RenderPreset>;
