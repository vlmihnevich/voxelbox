import type { Material } from "../model/materials.ts";

export const presetsByName = {
  Вода: { type: "glass", ior: 1.333, density: 0.035, roughness: 0.02 },
  Лёд: { type: "glass", ior: 1.31, density: 0.2, roughness: 0.24 },
  Зеркало: { type: "metal", metalness: 1, roughness: 0 },
  Пластик: { type: "metal", metalness: 0, roughness: 0.24, specular: 0.6 },
  Лампа: { type: "emit", emission: 12, ldr: 0.5 },
  Дым: { type: "media", medium: "scatter", density: 0.25, phase: 0.4 },
  Воск: { type: "media", medium: "sss", density: 0.65, phase: 0.35, ior: 1.44 },
  Стекло: { type: "glass", ior: 1.52, density: 0.08, roughness: 0 },
} satisfies Record<string, Material>;
