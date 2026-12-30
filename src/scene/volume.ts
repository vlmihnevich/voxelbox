import type { Point, Bounds, Voxel, VoxelWriter } from "../model/volume.ts";
import type { ModelEntry } from "./graph.ts";
import { VoxelVolume, chunkOrigin, mapVec3 } from "../model/volume.ts";
import { extent } from "../editor/region.ts";
import { transformedCells, cellAt, sub, worldBox, type Transform } from "./transform.ts";

// Signed axis permutations preserve 8³ blocks at aligned positions.
// Build at most one local index table per orientation, including mirrors.
const turns = new Map<string, Uint16Array>();
function orientation(r: Transform["r"]) {
  if (r[0] === 1 && r[1] === 2 && r[2] === 3) return;
  const code = r.join();
  const cached = turns.get(code);
  if (cached) return cached;
  const local = { r, t: mapVec3(r, (v) => (v < 0 ? 8 : 0)) };
  const indices = new Uint16Array(512);
  for (let i = 0; i < 512; i++) {
    const [x, y, z] = cellAt(local, i & 7, (i >> 3) & 7, i >> 6);
    indices[i] = x + 8 * y + 64 * z;
  }
  turns.set(code, indices);
  return indices;
}

// World scenes can span many 256³ models. A sparse projection is only needed
// for interchange, Boolean operations and the renderer, never for orbiting.
export class WorldVolume {
  #blocks = new Map<number, Uint8Array>();
  #lastKey = -1;
  #lastBlock: Uint8Array = new Uint8Array(0);
  #xy: number;
  #width: number;
  readonly size: Point;
  count: number;
  constructor(size: Point) {
    this.size = Object.freeze([...size] as const);
    this.#width = Math.ceil(size[0] / 8);
    this.#xy = this.#width * Math.ceil(size[1] / 8);
    this.count = 0;
  }
  get allocatedChunks() {
    return this.#blocks.size;
  }

  // Copy in iteration order without exposing the mutable storage. Each
  // destination offset is the first byte of a whole 8 × 8 × 8 block.
  copyBlocksTo(target: Uint8Array, offset: (x: number, y: number, z: number) => number) {
    for (const [key, block] of this.#blocks) {
      const x = (key % this.#width) * 8,
        y = Math.floor((key % this.#xy) / this.#width) * 8,
        z = Math.floor(key / this.#xy) * 8;
      target.set(block, offset(x, y, z));
    }
  }
  // A straight, unoccluded placement is a block copy. Reordered or
  // overlapping blocks must still preserve the scene's last-solid rule.
  place(source: VoxelVolume, matrix: Transform) {
    const bounds = worldBox(matrix, source.size);
    if (
      matrix.t.some((n) => n % 8 !== 0) ||
      !this.contains(...bounds.min) ||
      !this.contains(...bounds.max)
    ) {
      transformedCells(source, matrix, (x, y, z, i) => this.set(x, y, z, i));
      return;
    }
    const remap = orientation(matrix.r);
    const scratch = new Uint8Array(512);
    for (const key of source.chunkKeys()) {
      const at = this.#key(...cellAt(matrix, ...chunkOrigin(key)));
      const previous = this.#blocks.get(at);
      const block = previous ?? new Uint8Array(512);
      if (!previous) this.#blocks.set(at, block);
      if (!previous && !remap) {
        this.count += source.copyChunkTo(key, block);
        continue;
      }
      source.copyChunkTo(key, scratch);
      for (let i = 0; i < 512; i++) {
        if (!scratch[i]) continue;
        const j = remap ? remap[i] : i;
        if (!block[j]) this.count++;
        block[j] = scratch[i];
      }
    }
  }
  contains(x: number, y: number, z: number) {
    return (
      Number.isInteger(x) &&
      x >= 0 &&
      x < this.size[0] &&
      Number.isInteger(y) &&
      y >= 0 &&
      y < this.size[1] &&
      Number.isInteger(z) &&
      z >= 0 &&
      z < this.size[2]
    );
  }
  #key(x: number, y: number, z: number) {
    return (x >> 3) + (y >> 3) * this.#width + (z >> 3) * this.#xy;
  }
  get(x: number, y: number, z: number) {
    if (!this.contains(x, y, z)) return 0;
    return this.#blocks.get(this.#key(x, y, z))?.[(x & 7) + ((y & 7) << 3) + ((z & 7) << 6)] ?? 0;
  }
  set(x: number, y: number, z: number, c: number) {
    if (!this.contains(x, y, z) || !Number.isInteger(c) || c < 0 || c > 255)
      throw new RangeError("Координаты или цвет за границами сцены.");
    const key = this.#key(x, y, z);
    // Most consecutive writes land in the same block of a placement.
    if (key !== this.#lastKey) {
      let block = this.#blocks.get(key);
      if (!block) {
        if (!c) return;
        block = new Uint8Array(512);
        this.#blocks.set(key, block);
      }
      this.#lastKey = key;
      this.#lastBlock = block;
    }
    const block = this.#lastBlock;
    const i = (x & 7) + ((y & 7) << 3) + ((z & 7) << 6);
    this.count += Number(c !== 0) - Number(block[i] !== 0);
    block[i] = c;
    if (!c && !block.some(Boolean)) {
      this.#blocks.delete(key);
      this.#lastKey = -1;
    }
  }
  *occupied(): Generator<Voxel, void, void> {
    for (const [key, block] of this.#blocks) {
      const x = (key % this.#width) * 8,
        y = Math.floor((key % this.#xy) / this.#width) * 8,
        z = Math.floor(key / this.#xy) * 8;
      for (let i = 0; i < 512; i++)
        if (block[i]) yield [x + (i & 7), y + ((i >> 3) & 7), z + (i >> 6), block[i]];
    }
  }
  forEach(visit: VoxelWriter) {
    for (const [key, block] of this.#blocks) {
      const x = (key % this.#width) * 8,
        y = Math.floor((key % this.#xy) / this.#width) * 8,
        z = Math.floor(key / this.#xy) * 8;
      for (let i = 0; i < 512; i++)
        if (block[i]) visit(x + (i & 7), y + ((i >> 3) & 7), z + (i >> 6), block[i]);
    }
  }
}

export function flatten(items: readonly Pick<ModelEntry, "doc" | "matrix">[], box: Bounds) {
  const size = extent(box);
  if (size.some((n) => n > 65536))
    throw new RangeError("Область больше 65 536. Сблизьте объекты перед объединением.");
  if (size.some((n) => n > 256)) {
    const world = new WorldVolume(size);
    for (const { doc, matrix } of items)
      world.place(doc.visibleVolume, { r: matrix.r, t: sub(matrix.t, box.min) });
    return world;
  }
  const volume = new VoxelVolume(size);
  const [a, b, c] = box.min;
  for (const it of items)
    transformedCells(it.doc.visibleVolume, it.matrix, (x, y, z, i) =>
      volume.set(x - a, y - b, z - c, i),
    );
  return volume;
}
