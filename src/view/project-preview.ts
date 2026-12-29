import { mapVec3, type Vec3, type Point, type Bounds, type VoxelVolume } from "../model/volume.ts";
import { occupiedBounds } from "../editor/region.ts";
import { raycast } from "../model/raycast.ts";
import { inverse, linear, point, type Transform } from "../scene/transform.ts";

type PreviewScene = {
  doc: { palette: Uint32Array };
  graph: { visible: readonly { doc: { visibleVolume: VoxelVolume }; matrix: Transform }[] };
};
type Part = { volume: VoxelVolume; matrix: Transform; x0: number; y0: number; x1: number; y1: number };

const c = Math.cos(0.9),
  s = Math.sin(0.9),
  p = Math.cos(0.53),
  q = Math.sin(0.53);
const right: Point = [s, c, 0],
  down: Point = [q * c, -q * s, -p],
  eye: Point = [p * c, -p * s, q];
const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// Project individual instances into a shared depth buffer. No flattened
// world volume, even for distant objects or many copies of one model.
export function projectPixels({ graph, doc }: PreviewScene, width = 176, height = 112) {
  const bounds = new Map<VoxelVolume, Bounds>(),
    parts: Part[] = [];
  let left = Infinity,
    top = Infinity,
    rightEdge = -Infinity,
    bottom = -Infinity,
    front = -Infinity;
  for (const { doc: model, matrix } of graph.visible) {
    const volume = model.visibleVolume;
    if (!volume.count) continue;
    let box = bounds.get(volume);
    if (!box) {
      box = occupiedBounds([volume]) ?? undefined;
      if (!box) continue;
      bounds.set(volume, box);
    }
    const { min, max } = box;
    const part = { volume, matrix, x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
    for (let i = 0; i < 8; i++) {
      const corner = point(
        matrix,
        mapVec3(min, (lo, a) => (i & (1 << a) ? max[a] + 1 : lo)),
      );
      const x = dot(right, corner),
        y = dot(down, corner);
      part.x0 = Math.min(part.x0, x);
      part.x1 = Math.max(part.x1, x);
      part.y0 = Math.min(part.y0, y);
      part.y1 = Math.max(part.y1, y);
      front = Math.max(front, dot(eye, corner));
    }
    left = Math.min(left, part.x0);
    rightEdge = Math.max(rightEdge, part.x1);
    top = Math.min(top, part.y0);
    bottom = Math.max(bottom, part.y1);
    parts.push(part);
  }
  if (!parts.length) return null;
  const scale = 0.9 * Math.min(width / (rightEdge - left), height / (bottom - top));
  const x0 = (left + rightEdge - width / scale) / 2,
    y0 = (top + bottom - height / scale) / 2;
  const depth = new Float64Array(width * height).fill(Infinity);
  const data = new Uint8ClampedArray(4 * depth.length);
  for (const part of parts) {
    const local = inverse(part.matrix);
    const dx = linear(local.r, right),
      dy = linear(local.r, down),
      dir = linear(
        local.r,
        mapVec3(eye, (n) => -n),
      );
    const start = point(
        local,
        mapVec3(eye, (n) => n * (front + 1)),
      ),
      origin: Vec3 = [0, 0, 0];
    const a = Math.floor((part.x0 - x0) * scale),
      b = Math.ceil((part.x1 - x0) * scale);
    const u = Math.floor((part.y0 - y0) * scale),
      v = Math.ceil((part.y1 - y0) * scale);
    for (let y = u; y < v; y++)
      for (let x = a; x < b; x++) {
        for (let i = 0; i < 3; i++)
          origin[i] = start[i] + dx[i] * (x0 + (x + 0.5) / scale) + dy[i] * (y0 + (y + 0.5) / scale);
        const hit = raycast(part.volume, origin, dir),
          index = x + y * width;
        if (!hit || hit.t > depth[index]) continue;
        depth[index] = hit.t;
        const rgb = doc.palette[hit.index],
          normal = linear(part.matrix.r, hit.normal);
        const light = normal[2] ? 1 : normal[0] ? 0.72 : 0.88;
        data[4 * index] = (rgb >> 16) * light;
        data[4 * index + 1] = ((rgb >> 8) & 255) * light;
        data[4 * index + 2] = (rgb & 255) * light;
        data[4 * index + 3] = 255;
      }
  }
  return { width, height, data };
}
