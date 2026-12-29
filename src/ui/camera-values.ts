import type { CameraSnapshot } from "../model/document.ts";
import { mapVec3 } from "../model/volume.ts";
import { cameraHeight, cameraSpread, frameFraction } from "../model/vox-units.ts";
import { axis, requireValue } from "./console-values.ts";

const angles = ["pitch", "yaw", "roll"] as const;
const rad = Math.PI / 180;
const signed = (v: number) => ((((v + 180) % 360) + 360) % 360) - 180;
const spread = (v: CameraSnapshot) => (v.projection === "ortho" ? 1 : cameraSpread(v.fov));
const nativeZoom = (v: CameraSnapshot) => cameraHeight(v) / spread(v);

const increments = new WeakMap<
  object,
  { magic: { dx: number; dy: number }; voxelbox: { dx: number; dy: number } }
>();
export function cameraSteps(camera: object, native: boolean) {
  let values = increments.get(camera);
  if (!values) {
    values = { magic: { dx: 0.1, dy: 0.1 }, voxelbox: { dx: 1, dy: 1 } };
    increments.set(camera, values);
  }
  return native ? values.magic : values.voxelbox;
}

// MagicaVoxel command values were measured through persisted rCAM records.
// Orthographic zoom is the whole vertical span. In perspective it is the
// radius, which stays fixed on a field-of-view change.
export function cameraValue(view: CameraSnapshot, key: string, native: boolean) {
  if (key === "zoom") return native ? nativeZoom(view) : view.zoom;
  if (key === "fov") return view.fov;
  const i = axis(key.at(-1));
  if (key.length === 1) return view.target[i];
  const degrees = view[angles[i]] / rad;
  return native ? signed(-degrees - (i === 1 ? 90 : 0)) : degrees;
}

export function setCameraValue(
  view: CameraSnapshot,
  key: string,
  n: number,
  native: boolean,
  steps?: { dx: number; dy: number },
) {
  if (native && ["zoom", "tz", "fov"].includes(key)) {
    const zoom = key === "zoom" ? n : nativeZoom(view) + (key === "tz" ? n : 0);
    requireValue(zoom > 0, "Размер кадра или радиус камеры должен быть положительным.");
    if (key === "fov") view.fov = n;
    const height = zoom * spread(view);
    const scale = view.extent / (frameFraction * height);
    if (scale < 0.07 || scale > 64) view.extent = Math.min(1e5, frameFraction * height);
    view.fitByHeight = true;
    view.zoom = view.extent / (frameFraction * height);
    return;
  }
  if (key === "zoom" || key === "fov") {
    view[key] = n;
    return;
  }
  requireValue(/^[rt]?[xyz]$/.test(key), "Неизвестный параметр камеры.");
  const i = axis(key.at(-1));
  if (key.startsWith("r")) {
    view[angles[i]] = (native ? -n - (i === 1 ? 90 : 0) : n) * rad || 0;
  } else if (key.startsWith("t")) {
    const { yaw, pitch, roll } = view;
    const c = Math.cos(yaw),
      s = Math.sin(yaw),
      cp = Math.cos(pitch),
      sp = Math.sin(pitch);
    const right = [-s, c, 0],
      up = [-c * sp, -s * sp, cp],
      out = [c * cp, s * cp, sp];
    const a = roll + (i * Math.PI) / 2;
    const direction = i === 2 ? out : right.map((v, j) => v * Math.cos(a) + up[j] * Math.sin(a));
    const rate = i === 0 ? steps?.dx : i === 1 ? steps?.dy : undefined;
    const step = n * (rate ?? (native ? 0.1 : 1));
    view.target = mapVec3(
      view.target,
      (v, j) => v + step * (Math.abs(direction[j]) < 1e-12 ? 0 : direction[j]),
    );
  } else view.target[i] = n;
}
