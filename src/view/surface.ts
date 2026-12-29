import {
  mapVec3,
  chunkOrigin,
  chunkKey,
  type VoxelVolume,
  type Vec3,
  type Point,
  type Bounds,
} from "../model/volume.ts";

export type QuadVisitor = (
  origin: Vec3,
  axis: number,
  side: number,
  width: number,
  height: number,
  color: number,
  ao: number,
) => void;
export type QuadBuffers = ReturnType<typeof quadBuffers>;

// Rendering groups 2³ storage chunks per tile. A one-cell halo lets boundary
// faces and ambient occlusion use the same rules as the interior.
export const TILE = 16;
const STRIDE = TILE + 2;
const STEPS = [1, STRIDE, STRIDE ** 2];
const keyAt = (x: number, y: number, z: number) => (x >> 4) + ((y >> 4) << 4) + ((z >> 4) << 8);
export const tileOrigin = (key: number): Vec3 => [
  (key & 15) << 4,
  ((key >> 4) & 15) << 4,
  (key >> 8) << 4,
];

export function tilesFor(volume: VoxelVolume, changes: Iterable<number> | null = null) {
  const dirty = new Set<number>();
  for (const key of changes ?? volume.chunkKeys()) {
    const [x, y, z] = chunkOrigin(key);
    // A chunk touches at most eight 16³ tiles, including diagonal AO neighbours.
    if (!changes) dirty.add(keyAt(x, y, z));
    else {
      for (let k = z - 1; k <= z + 8; k += 9)
        for (let j = y - 1; j <= y + 8; j += 9)
          for (let i = x - 1; i <= x + 8; i += 9)
            if (i >= 0 && j >= 0 && k >= 0 && i < 256 && j < 256 && k < 256) dirty.add(keyAt(i, j, k));
    }
  }
  return dirty;
}

const fullTile = Symbol("full tile");

function paddedCells(volume: VoxelVolume, base: Point, visit: QuadVisitor) {
  const [x, y, z] = base;
  let count = 0;
  for (let k = z; k < z + TILE; k += 8)
    for (let j = y; j < y + TILE; j += 8)
      for (let i = x; i < x + TILE; i += 8) count += volume.chunkCount(chunkKey(i, j, k));
  if (!count) return null;
  if (count === TILE ** 3) return fullTile;
  const cells = new Uint8Array(STRIDE ** 3);
  volume.forEach(
    (i, j, k, c) => {
      cells[i - x + 1 + STRIDE * (j - y + 1 + STRIDE * (k - z + 1))] = c;
    },
    {
      min: [Math.max(0, x - 1), Math.max(0, y - 1), Math.max(0, z - 1)],
      max: [
        Math.min(x + TILE, volume.size[0] - 1),
        Math.min(y + TILE, volume.size[1] - 1),
        Math.min(z + TILE, volume.size[2] - 1),
      ],
    },
  );
  // One occupied cell in the interior cannot merge. Keep the same winding,
  // neighbour tests and AO, skipping 96 empty planes on sparse volumes.
  if (count === 1) {
    for (let p = 0; p < cells.length; p++) {
      if (!cells[p]) continue;
      const local = [p % STRIDE, Math.floor(p / STRIDE) % STRIDE, Math.floor(p / STRIDE ** 2)];
      if (local.some((n) => n === 0 || n === STRIDE - 1)) continue;
      for (let axis = 0; axis < 3; axis++)
        for (let side = -1; side <= 1; side += 2) {
          const out = p + side * STEPS[axis];
          if (cells[out]) continue;
          const origin = mapVec3(base, (n, i) => n + local[i] - 1);
          if (side > 0) origin[axis]++;
          visit(
            origin,
            axis,
            side,
            1,
            1,
            cells[p],
            shade(cells, out, STEPS[(axis + 1) % 3], STEPS[(axis + 2) % 3]),
          );
        }
      return null;
    }
  }
  return cells;
}

function corner(cells: Uint8Array, out: number, du: number, dv: number) {
  const sideA = !!cells[out + du],
    sideB = !!cells[out + dv];
  return sideA && sideB ? 3 : +sideA + +sideB + Number(!!cells[out + du + dv]);
}
function shade(cells: Uint8Array, out: number, du: number, dv: number) {
  return (
    corner(cells, out, -du, -dv) |
    (corner(cells, out, du, -dv) << 2) |
    (corner(cells, out, du, dv) << 4) |
    (corner(cells, out, -du, dv) << 6)
  );
}

// The interior of a full tile cannot contribute any faces. Skip a
// completely buried wall with four chunk counts. For an exposed wall,
// sample only the adjacent plane including its one-cell AO halo.
function boundary(volume: VoxelVolume, base: Point, axis: number, side: number, plane: Uint16Array) {
  const u = (axis + 1) % 3,
    v = (axis + 2) % 3;
  const p = [...base];
  const out = base[axis] + (side < 0 ? -1 : TILE);
  const inside = out >= 0 && out < volume.size[axis];
  let neighbours: Uint8Array | undefined;
  if (inside) {
    p[axis] = out;
    let count = 0;
    for (let j = 0; j < TILE; j += 8)
      for (let i = 0; i < TILE; i += 8) {
        p[u] = base[u] + i;
        p[v] = base[v] + j;
        count += volume.chunkCount(chunkKey(p[0], p[1], p[2]));
      }
    if (count === 4 * 512) return false;
    neighbours = new Uint8Array(STRIDE ** 2);
    for (let j = 0; j < STRIDE; j++)
      for (let i = 0; i < STRIDE; i++) {
        p[u] = base[u] + i - 1;
        p[v] = base[v] + j - 1;
        neighbours[i + STRIDE * j] = volume.get(p[0], p[1], p[2]);
      }
  }
  p[axis] = out - side;
  let exposed = false;
  for (let j = 0; j < TILE; j++)
    for (let i = 0; i < TILE; i++) {
      const n = 1 + i + STRIDE * (1 + j);
      if (neighbours?.[n]) continue;
      p[u] = base[u] + i;
      p[v] = base[v] + j;
      const ao = neighbours ? shade(neighbours, n, 1, STRIDE) : 0;
      plane[i + TILE * j] = volume.get(p[0], p[1], p[2]) | (ao << 8);
      exposed = true;
    }
  return exposed;
}

// A face key carries the material index plus four 2-bit corner shades.
// Only uniformly shaded neighbours can merge without changing interpolation.
export function visitQuads(
  volume: VoxelVolume,
  tile: number,
  visit: QuadVisitor,
  box: Bounds | null = null,
) {
  const base = tileOrigin(tile),
    size = volume.size;
  // A completely full model can expose only its six outer walls. Their
  // outside neighbours are empty, so AO is identically zero.
  const solid = !!box || volume.count === size[0] * size[1] * size[2];
  const cells = solid ? null : paddedCells(volume, base, visit);
  if (!solid && !cells) return;
  const plane = new Uint16Array(TILE ** 2);
  const first = 1 + STRIDE + STRIDE ** 2;
  for (let axis = 0; axis < 3; axis++) {
    const u = (axis + 1) % 3,
      v = (axis + 2) % 3;
    const da = STEPS[axis],
      du = STEPS[u],
      dv = STEPS[v];
    for (let side = -1; side <= 1; side += 2)
      for (let a = 0; a < TILE; a++) {
        let exposed = false;
        if (cells === fullTile) {
          if (a !== (side < 0 ? 0 : TILE - 1)) continue;
          exposed = boundary(volume, base, axis, side, plane);
        } else if (solid) {
          const wall = side < 0 ? (box?.min[axis] ?? 0) : (box?.max[axis] ?? size[axis] - 1);
          if (base[axis] + a !== wall) continue;
          const p = [...base];
          p[axis] += a;
          for (let j = 0; j < TILE; j++)
            for (let i = 0; i < TILE; i++) {
              p[u] = base[u] + i;
              p[v] = base[v] + j;
              plane[i + j * TILE] = volume.get(p[0], p[1], p[2]);
            }
          exposed = true;
        } else if (cells)
          for (let j = 0; j < TILE; j++)
            for (let i = 0; i < TILE; i++) {
              const pos = first + a * da + i * du + j * dv,
                out = pos + side * da,
                c = cells[pos];
              if (c && !cells[out]) {
                plane[i + j * TILE] = c | (shade(cells, out, du, dv) << 8);
                exposed = true;
              }
            }
        if (!exposed) continue;
        for (let j = 0; j < TILE; j++)
          for (let i = 0; i < TILE; i++) {
            const at = i + j * TILE,
              key = plane[at];
            if (!key) continue;
            const ao = key >> 8;
            let w = 1,
              h = 1;
            if (ao % 85 === 0) {
              while (i + w < TILE && plane[at + w] === key) w++;
              rows: while (j + h < TILE) {
                for (let x = 0; x < w; x++) if (plane[at + h * TILE + x] !== key) break rows;
                h++;
              }
            }
            for (let y = 0; y < h; y++) plane.fill(0, at + y * TILE, at + y * TILE + w);
            const origin: Vec3 = [...base];
            origin[axis] += a + (side > 0 ? 1 : 0);
            origin[u] += i;
            origin[v] += j;
            visit(origin, axis, side, w, h, key & 255, ao);
            i += w - 1;
          }
      }
  }
}

// Intermediate cache for raster batching. Store the occupied cell, not the
// face coordinate (which can reach 256), followed by axis/sign, size and AO.
// The scratch block never escapes; only populated bytes are retained.
const scratch = new Uint8Array(TILE ** 3 * 6 * 8);
export function packedTile(volume: VoxelVolume, tile: number, box: Bounds | null = null) {
  let n = 0;
  visitQuads(
    volume,
    tile,
    (p, axis, side, w, h, color, ao) => {
      if (side > 0) p[axis]--;
      scratch[n++] = p[0];
      scratch[n++] = p[1];
      scratch[n++] = p[2];
      scratch[n++] = axis * 2 + Number(side > 0);
      scratch[n++] = w;
      scratch[n++] = h;
      scratch[n++] = color;
      scratch[n++] = ao;
    },
    box,
  );
  return n ? scratch.slice(0, n) : null;
}

// Expand directly into fixed-size typed arrays. A subset can be rewritten
// in place when a brush changes the colours but preserves the face count.
export function writeQuads(
  { positions, normals, colors, indices }: QuadBuffers,
  data: ArrayLike<number>,
  start = 0,
) {
  for (let i = 0, idx = start * 4; i < data.length; i += 8, idx += 4) {
    const face = data[i + 3],
      axis = face >> 1,
      side = face & 1 ? 1 : -1;
    const u = (axis + 1) % 3,
      v = (axis + 2) % 3;
    const w = data[i + 4],
      h = data[i + 5],
      color = data[i + 6],
      ao = data[i + 7];
    for (let j = 0; j < 4; j++) {
      const p = (idx + j) * 3,
        c = (idx + j) * 2;
      positions[p + axis] = data[i + axis] + (face & 1);
      positions[p + u] = data[i + u] + (j === 1 || j === 2 ? w : 0);
      positions[p + v] = data[i + v] + (j >= 2 ? h : 0);
      normals[p + axis] = side;
      normals[p + u] = normals[p + v] = 0;
      colors[c] = color;
      colors[c + 1] = (ao >> (j * 2)) & 3;
    }
    const flip = (ao & 3) + ((ao >> 4) & 3) > ((ao >> 2) & 3) + (ao >> 6);
    const a = idx + (flip ? 1 : 0),
      c = idx + (flip ? 3 : 2);
    let b = idx + (flip ? 2 : 1),
      d = idx + (flip ? 0 : 3);
    if (side < 0) [b, d] = [d, b];
    const at = (idx * 3) / 2;
    indices[at] = indices[at + 3] = a;
    indices[at + 1] = b;
    indices[at + 2] = indices[at + 4] = c;
    indices[at + 5] = d;
  }
}

export function quadBuffers(
  faces: number,
  PositionArray: Uint16ArrayConstructor | Float32ArrayConstructor = Uint16Array,
) {
  return {
    positions: new PositionArray(faces * 12),
    normals: new Int8Array(faces * 12),
    colors: new Uint8Array(faces * 8),
    indices: faces * 4 > 65535 ? new Uint32Array(faces * 6) : new Uint16Array(faces * 6),
  };
}

export function tileData(volume: VoxelVolume, tile: number) {
  const data = packedTile(volume, tile);
  if (!data) return null;
  const result = quadBuffers(data.length / 8, Float32Array);
  writeQuads(result, data);
  return result;
}
