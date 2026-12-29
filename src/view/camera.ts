import { OrthographicCamera, PerspectiveCamera, Matrix4, Vector3 } from "three";
import type { CameraSnapshot, Projection } from "../model/document.ts";
import { isCameraSnapshot } from "../model/camera-data.ts";
import type { Ray } from "../model/raycast.ts";
export type { CameraSnapshot, Projection } from "../model/document.ts";
import { VoxelVolume, mapVec3, type Vec3, type Point, type Bounds } from "../model/volume.ts";
import { frameFraction } from "../model/vox-units.ts";

const halfPi = Math.PI / 2;
const views: Record<string, [number, number]> = {
  front: [-halfPi, 0],
  back: [halfPi, 0],
  left: [Math.PI, 0],
  right: [0, 0],
  top: [-halfPi, halfPi],
  bottom: [-halfPi, -halfPi],
  iso: [-Math.PI / 4, Math.asin(1 / Math.sqrt(3))],
};

export function occupiedBounds(volume: VoxelVolume | undefined) {
  return volume?.count ? VoxelVolume.occupiedBounds([volume]) : null;
}

export class OrbitCamera {
  readonly ortho = new OrthographicCamera();
  readonly perspective = new PerspectiveCamera();
  camera: OrthographicCamera | PerspectiveCamera = this.ortho;
  projection: Projection = "ortho";
  target: Vec3 = [0, 0, 0];
  yaw = 0;
  pitch = 0;
  roll = 0;
  extent = 1;
  zoom = 1;
  fov = 36;
  xyStep = 1;
  zStep = 1;
  sensitivity = 1;
  speed = 1;
  framing: Point | null = null;
  fitByHeight = false;
  fitRatio = 1;
  scale = 0;
  w = 0;
  h = 0;
  constructor(size: Point) {
    this.reset(size);
  }
  reset(size: Point, box: Bounds | null = null) {
    this.framing = null;
    this.fitByHeight = false;
    this.target = box
      ? mapVec3(box.min, (n, i) => (n + box.max[i] + 1) / 2)
      : [size[0] / 2, size[1] / 2, 0];
    this.yaw = -Math.PI * 0.304;
    this.pitch = 0.54;
    this.roll = 0;
    this.zoom = 1;
    this.extent = Math.max(...size);
  }
  frameEmpty(size: Point) {
    this.target = mapVec3(size, (n) => n / 2);
    this.framing = [...size];
  }
  // Only auto-fit a new, empty volume. A user orbit or wheel gesture
  // freezes the current scale, so there is no zoom animation while drawing.
  releaseFraming() {
    if (!this.framing) return;
    this.framing = null;
    if (this.fitRatio) this.zoom *= this.fitRatio;
    this.fitRatio = 1;
  }
  snapshot(): CameraSnapshot {
    const { target, yaw, pitch, roll, extent, zoom, projection, fov } = this;
    return {
      target: [...target],
      yaw,
      pitch,
      roll,
      extent,
      zoom: zoom * (this.framing ? (this.fitRatio ?? 1) : 1),
      projection,
      fov,
      ...(this.fitByHeight ? { fitByHeight: true } : {}),
    };
  }
  load(data: unknown) {
    if (!isCameraSnapshot(data)) return false;
    this.yaw = data.yaw;
    this.pitch = data.pitch;
    this.roll = data.roll;
    this.extent = data.extent;
    this.zoom = data.zoom;
    this.projection = data.projection;
    this.fov = data.fov;
    this.fitByHeight = data.fitByHeight === true;
    this.target = [...data.target];
    this.framing = null;
    return true;
  }
  setView(name: string) {
    if (!views[name]) return;
    this.framing = null;
    [this.yaw, this.pitch] = views[name];
    this.roll = 0;
    this.projection = "ortho";
  }
  orbit(dx: number, dy: number) {
    this.releaseFraming();
    const eye = this.projection === "free" ? this.camera.position.clone() : null;
    this.yaw -= dx * 0.009 * this.sensitivity;
    this.pitch = Math.max(-halfPi, Math.min(halfPi, this.pitch + dy * 0.008 * this.sensitivity));
    if (eye && this.w && this.h) {
      const after = this.update(this.w, this.h);
      this.target = new Vector3().fromArray(this.target).add(eye).sub(after.position).toArray();
    }
  }
  fly(x: number, y: number, z: number, seconds: number, width: number, height: number) {
    const view = this.update(width, height);
    const right = new Vector3().setFromMatrixColumn(view.matrixWorld, 0);
    const forward = view.getWorldDirection(new Vector3());
    const move = right.multiplyScalar(x).addScaledVector(forward, y);
    move.z += z;
    move.normalize().multiply(new Vector3(this.xyStep, this.xyStep, this.zStep));
    this.target = new Vector3()
      .fromArray(this.target)
      .addScaledVector(move, seconds * this.extent * this.speed)
      .toArray();
  }
  focusCell(cell: Point) {
    this.target = mapVec3(cell, (n) => n + 0.5);
  }
  nearestFace() {
    if (Math.abs(this.pitch) > Math.PI / 4) return this.setView(this.pitch > 0 ? "top" : "bottom");
    const dir = ["right", "back", "left", "front"];
    this.setView(dir[((Math.round(this.yaw / halfPi) % 4) + 4) % 4]);
  }
  pan(dx: number, dy: number, width: number, height: number) {
    const view = this.update(width, height);
    const right = new Vector3().setFromMatrixColumn(view.matrixWorld, 0);
    const up = new Vector3().setFromMatrixColumn(view.matrixWorld, 1);
    this.target = new Vector3()
      .fromArray(this.target)
      .addScaledVector(right, -dx / this.scale)
      .addScaledVector(up, dy / this.scale)
      .toArray();
  }
  zoomAt(factor: number, x?: number, y?: number, w?: number, h?: number) {
    this.releaseFraming();
    if (this.projection === "free") {
      this.fly(
        0,
        Math.sign(factor - 1),
        0,
        Math.abs(Math.log(factor)) * 0.8,
        w ?? (this.w || 1),
        h ?? (this.h || 1),
      );
      return;
    }
    const prev = this.zoom;
    this.zoom = Math.max(0.07, Math.min(64, this.zoom * factor));
    if (w && h && x !== undefined && y !== undefined && Number.isFinite(x) && Number.isFinite(y))
      this.pan((w / 2 - x) * (this.zoom / prev - 1), (h / 2 - y) * (this.zoom / prev - 1), w, h);
  }
  update(width: number, height: number) {
    this.w = width;
    this.h = height;
    // Match apparent size and centre across projections at the orbit pivot.
    const orthogonal = this.projection === "ortho";
    const camera = (this.camera = orthogonal ? this.ortho : this.perspective);
    // VOX camera slots keep the vertical field of view when the viewport
    // aspect changes. Editor-created cameras retain the adaptive framing.
    const baseScale =
      (this.fitByHeight ? height * frameFraction : Math.min(width * frameFraction, height * 0.76)) /
      this.extent;
    if (this.framing) {
      const [x, y, z] = this.framing;
      const ca = Math.abs(Math.cos(this.yaw)),
        sa = Math.abs(Math.sin(this.yaw));
      const spanX = sa * x + ca * y;
      const spanY =
        (ca * x + sa * y) * Math.abs(Math.sin(this.pitch)) + z * Math.abs(Math.cos(this.pitch));
      const heightBudget = height < 500 ? 0.63 : 0.74;
      this.fitRatio = Math.min(
        1,
        (width * 0.84) / (baseScale * spanX),
        (height * heightBudget) / (baseScale * spanY),
      );
    }
    const scale = (this.scale = baseScale * this.zoom * (this.framing ? this.fitRatio : 1));
    const reach = Math.max(2048, 4 * this.extent);
    let distance = reach;
    if (camera instanceof OrthographicCamera) {
      camera.right = width / (2 * scale);
      camera.left = -camera.right;
      camera.top = height / (2 * scale);
      camera.bottom = -camera.top;
      camera.near = 0.01;
    } else {
      camera.fov = this.fov;
      camera.aspect = width / height;
      distance = height / (2 * scale * Math.tan((this.fov * Math.PI) / 360));
      camera.near = Math.max(0.01, distance / 8192);
    }
    camera.far = distance + reach * 2;
    // Explicit up vector preserves yaw at both poles and avoids lookAt's
    // small corrective rotation at a perfectly vertical viewing direction.
    const c = Math.cos(this.yaw),
      s = Math.sin(this.yaw);
    const cp = Math.cos(this.pitch),
      sp = Math.sin(this.pitch);
    const clean = (n: number) => (Math.abs(n) < 1e-12 ? 0 : n);
    const direction = new Vector3(clean(c * cp), clean(s * cp), clean(sp));
    const center = new Vector3().fromArray(this.target);
    camera.up.set(clean(-c * sp), clean(-s * sp), clean(cp));
    camera.position.copy(center).addScaledVector(direction, distance);
    camera.lookAt(center);
    if (this.roll) camera.rotateZ(this.roll);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    return camera;
  }
  matrix(w: number, h: number) {
    const view = this.update(w, h);
    return new Matrix4().multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse);
  }
  screen(point: readonly number[], w: number, h: number): Vec3 {
    const v = new Vector3().fromArray(point).project(this.update(w, h));
    return [((v.x + 1) * w) / 2, ((1 - v.y) * h) / 2, v.z];
  }
  ray(x: number, y: number, w: number, h: number): Ray {
    const c = this.update(w, h);
    const near = new Vector3((2 * x) / w - 1, 1 - (2 * y) / h, -1).unproject(c);
    const direction =
      c instanceof OrthographicCamera
        ? c.getWorldDirection(new Vector3())
        : near.clone().sub(c.position).normalize();
    return {
      origin: near.toArray(),
      direction: mapVec3(direction.toArray(), (n) => (Math.abs(n) < 1e-10 ? 0 : n)),
    };
  }
}
