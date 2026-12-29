import type { CameraSnapshot } from "../model/document.ts";
import { mapVec3, type Point, type Vec3 } from "../model/volume.ts";
import { finiteCoordinates } from "../model/camera-data.ts";
// rCAM has no source viewport dimensions. Use the square framing convention
// of OrbitCamera (68% width occupied by the extent at zoom=1).
import { frameFraction as FRAME, cameraHeight, cameraSpread } from "../model/vox-units.ts";
const RAD = Math.PI / 180;
const compact = (n: number) => Number(n.toFixed(8)).toString();
const wrap = (n: number) => ((n % 360) + 360) % 360;
const defaultOrigin = (size: Point): Vec3 => [size[0] >> 1, size[1] >> 1, 0];
export const emptyCameraSlot = Object.freeze({
  _mode: "pers",
  _focus: "0 0 0",
  _angle: "0 0 0",
  _radius: "0",
  _frustum: "0.414214",
  _fov: "45",
});

function vector(text: unknown) {
  if (typeof text !== "string") return null;
  const values = text.trim().split(/\s+/).map(Number);
  return finiteCoordinates(values) ? values : null;
}

export function cameraFromVox(
  dict: Record<string, string>,
  size: Point,
  origin: Point = defaultOrigin(size),
): CameraSnapshot | null {
  const focus = vector(dict?._focus),
    angles = vector(dict?._angle);
  if (!focus || !angles || !["pers", "free", "orth", "iso", "pano"].includes(dict._mode)) return null;
  const ortho = dict._mode === "orth" || dict._mode === "iso";
  const radius = Number(dict._radius);
  const frustum = Number(dict._frustum);
  // Real VOX 200 files contain ten zero-radius placeholders. Older exporters
  // also wrote empty cameras at the origin with radius 1 and FOV 45.
  if (
    !(radius > 0) ||
    !Number.isFinite(radius) ||
    (radius === 1 &&
      Number(dict._fov) === 45 &&
      dict._mode === "pers" &&
      [...focus, ...angles].every((n) => n === 0))
  )
    return null;
  const fov = Number(dict._fov ?? (!ortho && frustum > 0 ? (2 * Math.atan(frustum)) / RAD : 45));
  if (!Number.isFinite(fov)) return null;
  const boundedFov = Math.max(1, Math.min(170, fov));
  const target = mapVec3(focus, (n, i) => n + origin[i]);
  if (target.some((n) => Math.abs(n) > 1e6)) return null;
  // Native orthographic _frustum is half the displayed vertical span.
  // In perspective the same field is a tangent, not a scene distance.
  const height = ortho ? (frustum > 0 ? 2 * frustum : radius) : radius * cameraSpread(boundedFov);
  if (!Number.isFinite(height) || height <= 0) return null;
  // Native Save As can put a tiny moving model first. That must not clamp
  // the camera of an entire city to the first model's zoom range.
  const sizeExtent = Math.max(...size);
  const ratio = sizeExtent / (FRAME * height);
  const extent = ratio < 0.07 || ratio > 64 ? Math.min(1e5, FRAME * height) : sizeExtent;
  // At yaw 0 the VOX camera faces the scene from the front (negative Y in
  // the editor's Z-up frame). Preserve a flipped view beyond either pole.
  let [pitch, yaw, roll] = angles;
  pitch = wrap(pitch + 180) - 180;
  if (Math.abs(pitch) > 90) {
    pitch = Math.sign(pitch) * 180 - pitch;
    yaw += 180;
    roll += 180;
  }
  return {
    target,
    extent,
    fitByHeight: true,
    projection: ortho ? "ortho" : "perspective",
    pitch: -pitch * RAD || 0,
    yaw: (wrap(yaw) - 90) * RAD,
    roll: wrap(roll) * RAD,
    zoom: Math.min(256, Math.max(0.01, extent / (FRAME * height))),
    fov: boundedFov,
  };
}

export function cameraToVox(camera: CameraSnapshot, size: Point, origin: Point = defaultOrigin(size)) {
  return cameraAtOrigin(camera, origin);
}
export function cameraAtOrigin(camera: CameraSnapshot, offset: Point) {
  const ortho = camera.projection === "ortho";
  const height = cameraHeight(camera);
  const fov = Math.round(camera.fov);
  const tangent = cameraSpread(fov) / 2;
  return {
    _mode: ortho ? "orth" : "pers",
    _focus: camera.target.map((n, i) => compact(n - offset[i])).join(" "),
    _angle: [-camera.pitch / RAD, wrap(camera.yaw / RAD + 90), wrap(camera.roll / RAD)]
      .map(compact)
      .join(" "),
    _radius: compact(ortho ? height : height / (2 * tangent)),
    _frustum: compact(ortho ? height / 2 : tangent),
    _fov: String(fov),
  };
}
