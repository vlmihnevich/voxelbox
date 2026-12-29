import type { VoxelDocument } from "../model/document.ts";
import { mapVec3, type Vec3 } from "../model/volume.ts";
import { raycast } from "../model/raycast.ts";

// Tiny orthographic software thumbnails use exactly the same cell and palette
// indices as picking. They never create new WebGL contexts or animation loops.
export function thumbnail(
  doc: Pick<VoxelDocument, "visibleVolume" | "palette">,
  canvas: HTMLCanvasElement,
  yaw = -0.88,
  zoom = 1,
) {
  const w = canvas.width,
    h = canvas.height,
    ctx = canvas.getContext("2d");
  if (!ctx) return;
  const pixels = ctx.createImageData(w, h),
    d = pixels.data;
  const v = doc.visibleVolume;
  const c = Math.cos(yaw),
    s = Math.sin(yaw),
    e = 0.58,
    cp = Math.cos(e),
    sp = Math.sin(e);
  const eye: Vec3 = [c * cp, s * cp, sp],
    dir = mapVec3(eye, (n) => -n),
    right = [-s, c, 0],
    up = [-c * sp, -s * sp, cp];
  const center = v.size.map((n) => n * 0.5),
    extent = Math.max(...v.size);
  const scale = (Math.min(w, h) * 0.64 * zoom) / extent;
  const origin: Vec3 = [0, 0, 0];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      for (let i = 0; i < 3; i++)
        origin[i] =
          center[i] +
          eye[i] * extent * 2 +
          (right[i] * (x + 0.5 - w * 0.5) + up[i] * (h * 0.5 - y - 0.5)) / scale;
      const hit = raycast(v, origin, dir);
      if (!hit) continue;
      const index = 4 * (x + y * w),
        rgb = doc.palette[hit.index];
      const level = hit.normal[2] ? 1 : hit.normal[0] ? 0.77 : 0.9;
      d[index] = (rgb >> 16) * level;
      d[index + 1] = ((rgb >> 8) & 255) * level;
      d[index + 2] = (rgb & 255) * level;
      d[index + 3] = 255;
    }
  ctx.putImageData(pixels, 0, 0);
}
