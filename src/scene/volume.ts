import type { Point, Bounds, Voxel, VoxelWriter } from "../model/volume.ts";
import type { ModelEntry } from "./graph.ts";
import { VoxelVolume } from "../model/volume.ts";
import { extent } from "../editor/region.ts";
import { transformedCells } from "./transform.ts";

// World scenes can span many 256³ models. A sparse projection is only needed
// for interchange, Boolean operations and the renderer, never for orbiting.
export class WorldVolume {
  #blocks = new Map<number, Uint8Array>();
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
    let block = this.#blocks.get(key);
    if (!block) {
      if (!c) return;
      block = new Uint8Array(512);
      this.#blocks.set(key, block);
    }
    const i = (x & 7) + ((y & 7) << 3) + ((z & 7) << 6);
    this.count += Number(c !== 0) - Number(block[i] !== 0);
    block[i] = c;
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
  const volume = size.every((n) => n <= 256) ? new VoxelVolume(size) : new WorldVolume(size);
  const [a, b, c] = box.min;
  for (const it of items)
    transformedCells(it.doc.visibleVolume, it.matrix, (x, y, z, i) =>
      volume.set(x - a, y - b, z - c, i),
    );
  return volume;
}
