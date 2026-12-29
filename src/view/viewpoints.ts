import type { OrbitCamera, CameraSnapshot } from "./camera.ts";
import { isCameraSnapshot } from "../model/camera-data.ts";
import { isList, isRecord } from "../model/values.ts";
import { mapVec3, type Point, type Vec3 } from "../model/volume.ts";
import type { Transform } from "../scene/transform.ts";
type ViewProject = {
  activeId: string;
  active: { matrix: Transform; doc: { size: Point } };
  graph: { byId: { has(key: string): boolean } };
};
type SavedView = { view: CameraSnapshot; size: string };
import { linear, point, inverse } from "../scene/transform.ts";

function basis(yaw: number, pitch: number): { out: Vec3; right: Vec3; up: Vec3 } {
  const c = Math.cos(yaw),
    s = Math.sin(yaw),
    cp = Math.cos(pitch),
    sp = Math.sin(pitch);
  return { out: [c * cp, s * cp, sp], right: [-s, c, 0], up: [-c * sp, -s * sp, cp] };
}
const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// Camera slots use world coordinates even when saved in the model editor.
// Reconstruct the look direction and screen up, including a roll around the
// optical axis. At a pole there is no unique yaw, so keep the previous one.
export function transformCamera(view: CameraSnapshot, matrix: Transform): CameraSnapshot;
export function transformCamera(
  view: CameraSnapshot | null | undefined,
  matrix: Transform,
): CameraSnapshot | null;
export function transformCamera(view: CameraSnapshot | null | undefined, matrix: Transform) {
  if (!view || !Array.isArray(view.target) || view.target.length !== 3) return null;
  const target = point(matrix, view.target);
  if (matrix.r.every((v, i) => v === i + 1)) return { ...view, target };
  const axes = basis(view.yaw, view.pitch);
  const out = linear(matrix.r, axes.out);
  const screenUp = linear(
    matrix.r,
    mapVec3(axes.up, (v, i) => v * Math.cos(view.roll) - axes.right[i] * Math.sin(view.roll)),
  );
  const pitch = Math.asin(Math.max(-1, Math.min(1, out[2])));
  const yaw = Math.hypot(out[0], out[1]) < 1e-10 ? view.yaw : Math.atan2(out[1], out[0]);
  const { right, up } = basis(yaw, pitch);
  const roll = Math.atan2(-dot(screenUp, right), dot(screenUp, up));
  return { ...view, target, roll, pitch, yaw };
}

export function viewpoints({
  camera,
  getProject,
  isWorld,
}: {
  camera: OrbitCamera;
  getProject(): ViewProject;
  isWorld(): boolean;
}) {
  const record = new Map<string, SavedView>();
  const key = (mode: string) => (mode === "world" ? "scene" : "object:" + getProject().activeId);
  return {
    snapshot: () =>
      isWorld() ? camera.snapshot() : transformCamera(camera.snapshot(), getProject().active.matrix),
    load: (view: CameraSnapshot | null | undefined) =>
      camera.load(isWorld() ? view : transformCamera(view, inverse(getProject().active.matrix))),
    remember(mode: string) {
      const p = getProject();
      record.set(key(mode), { view: camera.snapshot(), size: p.active.doc.size.join() });
    },
    restore(mode: string) {
      const saved = record.get(key(mode));
      if (mode !== "world" && saved?.size !== getProject().active.doc.size.join()) return false;
      return camera.load(saved?.view);
    },
    read(values: unknown) {
      record.clear();
      if (!isList(values)) return;
      for (const entry of values) {
        if (!isList(entry)) continue;
        const name: unknown = entry[0],
          data: unknown = entry[1];
        if (
          typeof name !== "string" ||
          !isRecord(data) ||
          !isCameraSnapshot(data.view) ||
          typeof data.size !== "string"
        )
          continue;
        record.set(name, { view: data.view, size: data.size });
      }
    },
    write() {
      const graph = getProject().graph;
      return [...record.entries()].filter(([k]) => k === "scene" || graph.byId.has(k.slice(7)));
    },
  };
}
