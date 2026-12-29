import { isList } from "../model/values.ts";
import type { Point } from "../model/volume.ts";
import type { VoxelVolume } from "../model/volume.ts";
import type { WorldVolume } from "../scene/volume.ts";

export type MeshVolume = VoxelVolume | WorldVolume;
export type MeshKind = "obj" | "ply" | "mc" | "cubes" | "xyz";
export type MeshOptions = {
  scale: number;
  axis: "XZ-Y" | "XYZ";
  cw: boolean;
  merge: boolean;
  margin: number;
  offset: Point;
  origin: Point;
};

// Voxel coordinates are right-handed and Z-up. The OBJ profile rotates
// them about X, without reflecting the mesh or changing face winding.
export function meshDefaults(kind: MeshKind): Omit<MeshOptions, "origin"> {
  if (!["obj", "ply", "mc", "cubes", "xyz"].includes(kind)) throw Error("Неизвестный профиль сетки.");
  return {
    scale: kind === "xyz" ? 1 : 0.1,
    axis: kind === "obj" ? "XZ-Y" : "XYZ",
    cw: false,
    merge: kind === "obj",
    margin: 0.1,
    offset: [0, 0, 0],
  };
}

export function meshOptions(
  kind: MeshKind,
  volume: { size: Point },
  options: Partial<MeshOptions>,
): MeshOptions {
  const [w, h] = volume.size;
  const opts: MeshOptions = {
    ...meshDefaults(kind),
    ...options,
    origin: options.origin ?? [-Math.floor(w / 2), -Math.floor(h / 2), 0],
  };
  const vector = (v: Point, check: (n: number) => boolean) =>
    isList(v) && v.length === 3 && [0, 1, 2].every((i) => check(v[i]));
  const fraction = (x: number) => Number.isFinite(x) && x >= 0 && x <= 1;
  if (
    !Number.isFinite(opts.scale) ||
    opts.scale <= 0 ||
    !["XYZ", "XZ-Y"].includes(opts.axis) ||
    typeof opts.cw !== "boolean" ||
    typeof opts.merge !== "boolean" ||
    !fraction(opts.margin) ||
    !vector(opts.offset, fraction) ||
    !vector(opts.origin, Number.isFinite) ||
    !volume.size.every((n, i) => Number.isFinite((n + Math.abs(opts.origin[i])) * opts.scale))
  )
    throw Error("Проверьте масштаб, оси, грани и смещение экспорта.");
  return opts;
}
