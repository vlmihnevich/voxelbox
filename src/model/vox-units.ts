import type { CameraSnapshot } from "./document.ts";
import type { RenderSettings } from "./materials.ts";

type Tone = RenderSettings["tone"];

// Native camera and sun azimuths start at -Y, while the editor's internal
// spherical coordinates start at +X. Keep the VBOX coordinate system stable.
const wrap = (degrees: number) => ((degrees % 360) + 360) % 360;
export const azimuthFromVox = (degrees: number) => wrap(degrees + 90) - 180;
export const azimuthToVox = (degrees: number) => wrap(degrees + 90);
export const frameFraction = 0.68;
export const cameraHeight = (view: Pick<CameraSnapshot, "extent" | "zoom">) =>
  view.extent / (frameFraction * view.zoom);
export const cameraSpread = (fov: number) => 2 * Math.tan((fov * Math.PI) / 360);

// Calibrated on a flat diffuse sample with linear tone mapping in 0.99.7.2.
// At normal incidence 0.25 native intensity adds about 0.398 linear radiance.
// The factor is an empirical match, not a claim about the native shader.
const ratio = 5 / Math.PI;
export const sunFromVox = (value: number) => Number((value * ratio).toPrecision(14));
export const sunToVox = (value: number) => value / ratio;

// The native ACES switch changes the effective input exposure too. These
// conversions keep our stored exposure in stops ahead of the tone curve.
const filmFactor = (tone: Tone) => (tone === "aces" ? 0.6 : 1);
export const exposureFromVox = (gain: number, tone: Tone) =>
  Number(Math.log2(Math.max(0.001, gain * filmFactor(tone))).toFixed(10));
// Drop conversion noise only if the shorter decimal restores the very
// same project value. Never quantize a slider to the displayed UI step.
function decimal(value: number, read: (value: number) => number, original: number, digits = 14) {
  const short = Number(value.toPrecision(digits));
  return read(short) === original ? short : value;
}
export function exposureToVox(stops: number, tone: Tone) {
  const gain = 2 ** stops / filmFactor(tone);
  return decimal(gain, (value) => exposureFromVox(value, tone), stops, 9);
}

// Native bloom stores two normalized sliders. The renderer uses a radius
// in pixels and horizontal stretch (1 = circular). Its kernel is approximate.
export const radiusFromVox = (value: number) => 1 + 63 * value;
export const radiusToVox = (pixels: number) => decimal((pixels - 1) / 63, radiusFromVox, pixels);
export const aspectFromVox = (value: number) => 1 + 3 * value;
export const aspectToVox = (stretch: number) =>
  decimal(Math.max(0, stretch - 1) / 3, aspectFromVox, stretch);

// A 99-voxel path to a flat emitter at native density 5 transmits 50/82.
// exp(-99 * 5/1000) matches it. Store extinction per voxel in VBOX.
export const fogFromVox = (density: number) => density / 1000;
export const fogToVox = (extinction: number) => decimal(extinction * 1000, fogFromVox, extinction);
