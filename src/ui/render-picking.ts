import type { Progressive } from "../render/progressive.ts";
import { mapVec3, type Vec3 } from "../model/volume.ts";
import { raycast, type RayHit } from "../model/raycast.ts";
import { imageRay } from "../render/scene.ts";

export function locate(engine: Progressive, x: number, y: number, report: (reason: unknown) => void) {
  if (!engine.active || !engine.view || engine.error || engine.lost) return null;
  const ray = imageRay(
    x,
    y,
    engine.canvas,
    engine.view,
    engine.width,
    engine.height,
    engine.settings.projection,
  );
  if (!ray) return null;
  const s = engine.settings;
  const scales = [s.scaleX, s.scaleY, s.scaleZ];
  const local = (p: number, i: number) => {
    const pivot = i === 2 ? 0 : engine.volume.size[i] / 2;
    return (p - pivot) / scales[i] + pivot;
  };
  let hit: Pick<RayHit, "cell" | "t" | "index"> | null;
  if (s.shape === "cube" && s.cellSize === 1) {
    hit = raycast(
      engine.volume,
      mapVec3(ray.origin, local),
      mapVec3(ray.direction, (d, i) => d / scales[i]),
    );
    const floor = (s.groundLevel - 0.005 - ray.origin[2]) / ray.direction[2];
    if (s.ground && ray.direction[2] < 0 && floor > 0 && hit && floor < hit.t) return null;
  } else {
    if (!engine.gpu || engine.sceneDirty) return null;
    try {
      hit = engine.gpu.pick(ray, s);
    } catch (reason) {
      report(reason);
      return null;
    }
    if (hit && engine.gpu.marching) {
      // A Marching Cubes cell has eight contributing samples. Point the
      // camera at the nearest occupied sample of the displayed material.
      const { t } = hit;
      const p = mapVec3(ray.origin, (n, i) => local(n + ray.direction[i] * t, i));
      let nearest = Infinity,
        owner: Vec3 | undefined;
      for (let corner = 0; corner < 8; corner++) {
        const cell = mapVec3(hit.cell, (n, i) => n - ((corner >> i) & 1));
        if (engine.volume.get(...cell) !== hit.index) continue;
        const d = cell.reduce((sum, n, i) => sum + ((p[i] - n - 0.5) * scales[i]) ** 2, 0);
        if (d < nearest) {
          owner = cell;
          nearest = d;
        }
      }
      if (!owner) return null;
      hit.cell = owner;
    }
  }
  if (!hit) return null;
  return { index: hit.index, cell: hit.cell, depth: hit.t * ray.focusFactor };
}
