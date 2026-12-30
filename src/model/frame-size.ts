import type { RenderSettings } from "./materials.ts";

export type FrameSize = { width: number; height: number };

export const frameFormats = [
  { id: "full-hd", label: "Full HD · 16:9", width: 1920, height: 1080 },
  { id: "hd", label: "HD · 16:9", width: 1280, height: 720 },
  { id: "uhd", label: "4K UHD", width: 3840, height: 2160 },
  { id: "panorama", label: "Панорама · 2:1", width: 2048, height: 1024 },
  { id: "classic", label: "Стандарт · 4:3", width: 1440, height: 1080 },
  { id: "square", label: "Квадрат · 1:1", width: 1080, height: 1080 },
  { id: "portrait", label: "Портрет · 4:5", width: 1080, height: 1350 },
  { id: "vertical", label: "Вертикальный · 9:16", width: 1080, height: 1920 },
  { id: "portrait-hd", label: "Вертикальный HD", width: 720, height: 1280 },
] as const;
export type FormatId = (typeof frameFormats)[number]["id"];

export function fixedSize({ width, height }: FrameSize) {
  return { sizeMode: "custom" as const, width, height };
}

export function resolution(
  settings: Pick<RenderSettings, "width" | "height" | "sizeMode" | "scale">,
  w: number,
  h: number,
) {
  const width = settings.sizeMode === "custom" ? settings.width : w * settings.scale;
  const height = settings.sizeMode === "custom" ? settings.height : h * settings.scale;
  // Two 32-bit float RGBA images can consume considerable GPU memory.
  const scale = Math.min(1, 4096 / Math.max(width, height), Math.sqrt(8388608 / (width * height)));
  return [width, height].map((value) => Math.max(1, Math.round(value * scale)));
}
