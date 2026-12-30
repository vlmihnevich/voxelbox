import type { RenderSettings } from "./materials.ts";

export const processing = {
  Нейтральная: {
    tone: "linear",
    exposure: -0.5,
    contrast: 1,
    saturation: 1,
    vignette: 0,
    bloom: 0,
    gamma: 2.2,
  },
  Плёнка: {
    tone: "aces",
    exposure: -0.65,
    contrast: 1.08,
    saturation: 0.87,
    vignette: 0.38,
    bloom: 0.1,
    gamma: 2.2,
  },
  Монохром: {
    tone: "aces",
    exposure: -0.45,
    contrast: 1.15,
    saturation: 0,
    vignette: 0.2,
    bloom: 0,
    gamma: 2.2,
  },
  "Мягкий свет": {
    tone: "reinhard",
    exposure: 0.1,
    contrast: 0.95,
    saturation: 1.06,
    vignette: 0.1,
    bloom: 0.55,
    threshold: 0.8,
    radius: 16,
  },
} satisfies Record<string, Partial<RenderSettings>>;
