import type { CameraSnapshot } from "./document.ts";
import type { Vec3 } from "./volume.ts";

import { isList, isRecord } from "./values.ts";

const finite = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);
export function finiteCoordinates(x: unknown): x is Vec3 {
  return isList(x) && x.length === 3 && finite(x[0]) && finite(x[1]) && finite(x[2]);
}

// Slots store world-space positions. A distant model may still have a
// perfectly usable local view once its transform is factored out.
export function isStoredCamera(value: unknown): value is CameraSnapshot {
  if (!isRecord(value)) return false;
  const { target, yaw, pitch, roll, extent, zoom, fov, projection, fitByHeight } = value;
  return (
    finiteCoordinates(target) &&
    finite(yaw) &&
    finite(roll) &&
    finite(pitch) &&
    Math.abs(pitch) <= Math.PI / 2 &&
    finite(extent) &&
    extent > 0 &&
    finite(zoom) &&
    zoom >= 0.01 &&
    zoom <= 256 &&
    finite(fov) &&
    fov >= 1 &&
    fov <= 170 &&
    (projection === "ortho" || projection === "perspective" || projection === "free") &&
    (fitByHeight === undefined || typeof fitByHeight === "boolean")
  );
}

export function isCameraSnapshot(value: unknown): value is CameraSnapshot {
  return isStoredCamera(value) && value.extent <= 1e5 && value.target.every((n) => Math.abs(n) <= 1e6);
}
