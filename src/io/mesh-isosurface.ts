import { mapVec3, type VoxelVolume, type Vec3 } from "../model/volume.ts";
export type TriangleVisitor = (a: Vec3, b: Vec3, c: Vec3, color: number) => void;
type SurfaceInput = Pick<VoxelVolume, "size" | "forEach">;
import { triTable } from "three/examples/jsm/objects/MarchingCubes.js";

// Marching Cubes with the field sampled at voxel centres, outside density 0,
// inside density 1 and iso level 0.5. Cache edge midpoints once, indexed by
// the standard corner bitmask. The GPU intersects the actual triangles.
const edges: Vec3[] = [
  [0.5, 0, 0],
  [1, 0.5, 0],
  [0.5, 1, 0],
  [0, 0.5, 0],
  [0.5, 0, 1],
  [1, 0.5, 1],
  [0.5, 1, 1],
  [0, 0.5, 1],
  [0, 0, 0.5],
  [1, 0, 0.5],
  [1, 1, 0.5],
  [0, 1, 0.5],
];
export const vertices = new Float32Array(256 * 16 * 4);
for (let i = 0; i < triTable.length; i++) {
  if (triTable[i] < 0) vertices[i * 4 + 3] = -1;
  else vertices.set(edges[triTable[i]], i * 4);
}

export const isSurface = (shape: string) => shape === "marching" || shape === "clay";

export function packSurface(volume: SurfaceInput) {
  if (Math.max(...volume.size) > 256)
    throw new Error("Для изоповерхности нужна модель до 256 ячеек по стороне.");
  const size = mapVec3(volume.size, (n) => n + 1);
  const [nx, ny, nz] = size,
    layer = nx * ny;
  const coarse = mapVec3(size, (n) => Math.ceil(n / 8));
  const blocks = new Uint8Array(coarse[0] * coarse[1] * coarse[2]);
  const cells = new Uint8Array(2 * layer * nz);
  const offsets = [0, -1, -1 - nx, -nx, -layer, -layer - 1, -layer - nx - 1, -layer - nx];
  // Each occupied voxel contributes one corner to eight neighbouring cubes.
  volume.forEach((x, y, z, index) => {
    const base = x + 1 + nx * (y + 1) + layer * (z + 1);
    for (let i = 0; i < 8; i++) {
      const at = (base + offsets[i]) * 2;
      cells[at] = index;
      cells[at + 1] |= 1 << i;
    }
  });
  for (let z = 0; z < nz; z++)
    for (let y = 0; y < ny; y++)
      for (let x = 0; x < nx; x++) {
        const at = 2 * (x + nx * y + layer * z),
          code = cells[at + 1];
        if (code === 255) cells[at] = 0;
        else if (code) blocks[(x >> 3) + coarse[0] * ((y >> 3) + coarse[1] * (z >> 3))] = 1;
      }
  return {
    size,
    coarse,
    blocks,
    cells,
    atlasSize: size,
    paged: false,
    marching: true,
    lights: vertices,
    lightCount: 0,
  };
}

export function visitTriangles(volume: SurfaceInput, emit: TriangleVisitor) {
  const {
    cells,
    size: [w, h, d],
  } = packSurface(volume);
  for (let z = 0; z < d; z++)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const at = 2 * (x + w * (y + h * z)),
          color = cells[at];
        if (!color) continue;
        const row = 16 * cells[at + 1];
        const point = (i: number): Vec3 => {
          const v = edges[triTable[row + i]];
          return [x + v[0] - 0.5, y + v[1] - 0.5, z + v[2] - 0.5];
        };
        for (let i = 0; i < 15 && triTable[row + i] >= 0; i += 3)
          emit(point(i), point(i + 2), point(i + 1), color);
      }
}
