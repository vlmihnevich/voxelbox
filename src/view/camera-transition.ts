import { Matrix4, Quaternion, Vector3 } from "three";
import type { OrbitCamera } from "./camera.ts";

export type CameraAngles = { yaw: number; pitch: number; roll: number };
export type TransitionCamera = Pick<
  OrbitCamera,
  "yaw" | "pitch" | "roll" | "target" | "zoom" | "projection" | "releaseFraming"
>;

function orientation({ yaw, pitch, roll }: CameraAngles): Quaternion {
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  const cp = Math.cos(pitch),
    sp = Math.sin(pitch);
  const right = new Vector3(-s, c, 0);
  const up = new Vector3(-c * sp, -s * sp, cp);
  const out = new Vector3(c * cp, s * cp, sp);
  const x = right.clone().multiplyScalar(Math.cos(roll)).addScaledVector(up, Math.sin(roll));
  const y = up.multiplyScalar(Math.cos(roll)).addScaledVector(right, -Math.sin(roll));
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, out));
}

function angles(q: Quaternion, fallbackYaw: number): CameraAngles {
  const matrix = new Matrix4().makeRotationFromQuaternion(q);
  const out = new Vector3().setFromMatrixColumn(matrix, 2);
  const up = new Vector3().setFromMatrixColumn(matrix, 1);
  const pitch = Math.asin(Math.max(-1, Math.min(1, out.z)));
  const yaw = Math.hypot(out.x, out.y) < 1e-8 ? fallbackYaw : Math.atan2(out.y, out.x);
  const right = new Vector3(-Math.sin(yaw), Math.cos(yaw), 0);
  const baseUp = new Vector3(
    -Math.cos(yaw) * Math.sin(pitch),
    -Math.sin(yaw) * Math.sin(pitch),
    Math.cos(pitch),
  );
  return { yaw, pitch, roll: Math.atan2(-up.dot(right), up.dot(baseUp)) };
}

// Rotate around the camera's screen axes, so a drag remains meaningful at
// either pole and after the view has been rolled.
export function orbitOnScreen(camera: OrbitCamera, dx: number, dy: number) {
  // Away from the poles, use the same horizon-stable orbit as the viewport.
  // Resolve the drag into the unrolled screen axes when the view is tilted.
  if (Math.abs(Math.cos(camera.pitch)) >= 0.3) {
    const c = Math.cos(camera.roll),
      s = Math.sin(camera.roll);
    camera.orbit(dx * c + dy * (0.008 / 0.009) * s, dy * c - dx * (0.009 / 0.008) * s);
    return;
  }
  // At a pole azimuth cannot move the eye sideways. Use a local rotation to
  // leave the pole without a sudden jump in the cube or camera orientation.
  camera.releaseFraming();
  const eye = camera.projection === "free" ? camera.camera.position.clone() : null;
  const rotation = orientation(camera)
    .multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -dx * 0.009 * camera.sensitivity))
    .multiply(
      new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -dy * 0.008 * camera.sensitivity),
    );
  Object.assign(camera, angles(rotation, camera.yaw));
  if (eye && camera.w && camera.h) {
    const after = camera.update(camera.w, camera.h);
    camera.target = new Vector3().fromArray(camera.target).add(eye).sub(after.position).toArray();
  }
}

// A new gesture or another camera control takes ownership immediately.
export function cameraTransition(camera: TransitionCamera, redraw: () => void, refresh: () => void) {
  let frame = 0;
  function cancel() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  }
  function moveTo(destination: CameraAngles) {
    cancel();
    camera.releaseFraming();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      Object.assign(camera, destination);
      refresh();
      return;
    }
    const start = orientation(camera),
      end = orientation(destination);
    const target = [...camera.target],
      zoom = camera.zoom,
      projection = camera.projection;
    let last = { yaw: camera.yaw, pitch: camera.pitch, roll: camera.roll };
    let started: number | undefined;
    const tick = (time: number) => {
      if (
        camera.yaw !== last.yaw ||
        camera.pitch !== last.pitch ||
        camera.roll !== last.roll ||
        camera.zoom !== zoom ||
        camera.projection !== projection ||
        camera.target.some((n, i) => n !== target[i])
      ) {
        cancel();
        return;
      }
      started ??= time;
      const t = Math.min(1, (time - started) / 360);
      const eased = t * t * (3 - 2 * t);
      last = t === 1 ? destination : angles(start.clone().slerp(end, eased), camera.yaw);
      Object.assign(camera, last);
      if (t === 1) {
        frame = 0;
        refresh();
      } else {
        redraw();
        frame = requestAnimationFrame(tick);
      }
    };
    frame = requestAnimationFrame(tick);
  }
  return { moveTo, cancel };
}
