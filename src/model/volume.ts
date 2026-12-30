import { isList } from "./values.ts";
export type Vec3 = [number, number, number];
export type Point = Readonly<Vec3>;
export type Axis = 0 | 1 | 2;
export type Bounds = { min: Vec3; max: Vec3 };
export type Voxel = [x: number, y: number, z: number, index: number];
export type VoxelWriter = (x: number, y: number, z: number, index: number) => void;
export type VolumeSnapshot = {
  size: Point;
  keys: Uint16Array<ArrayBuffer>;
  cells: Uint8Array<ArrayBuffer>;
};

export type VolumePatch = {
  chunks: number[];
  bytes: number;
  preservesSelection?: boolean;
  undo(): void;
  redo(): void;
  // null cancels the entire stroke. undefined leaves unrelated commands to the journal.
  compact(commands: readonly Pick<VolumePatch, "redo" | "undo">[]): VolumePatch | null | undefined;
};

type Chunk = { cells: Uint8Array; count: number; shared: boolean };
type Change = [key: number, before: Chunk | undefined, after: Chunk | undefined];
type ProjectionBounds = Bounds & { mask?: { has(x: number, y: number, z: number): boolean } };
type CellSource = { forEach(visit: VoxelWriter): void };

export function mapVec3(point: Point, fn: (value: number, axis: Axis) => number): Vec3 {
  return [fn(point[0], 0), fn(point[1], 1), fn(point[2], 2)];
}

// Integer, right-handed Z-up coordinates. Chunk keys are stable across resizes.
export const EDGE = 8;
const CAPACITY = EDGE ** 3;
const solidMask = { cells: new Uint8Array(CAPACITY).fill(1), count: CAPACITY, shared: true };
const patchData = new WeakMap<object, { volume: VoxelVolume; changes: Change[] }>();

export function chunkKey(x: number, y: number, z: number) {
  return (x >> 3) + 32 * ((y >> 3) + 32 * (z >> 3));
}
export function chunkOrigin(key: number): Vec3 {
  return [(key & 31) << 3, ((key >> 5) & 31) << 3, (key >> 10) << 3];
}
function offset(x: number, y: number, z: number) {
  return (x & 7) + ((y & 7) << 3) + ((z & 7) << 6);
}
function copy(chunk?: Chunk): Chunk {
  return {
    cells: chunk ? chunk.cells.slice() : new Uint8Array(CAPACITY),
    count: chunk?.count ?? 0,
    shared: false,
  };
}
function share<T extends Chunk | undefined>(chunk: T): T {
  if (chunk) chunk.shared = true;
  return chunk;
}
function put(chunk: Chunk, at: number, index: number) {
  const delta = Number(index !== 0) - Number(chunk.cells[at] !== 0);
  chunk.cells[at] = index;
  chunk.count += delta;
  return delta;
}
function equal(a: Chunk | undefined, b: Chunk | undefined) {
  if (!a || !b) return a === b;
  if (a.count !== b.count) return false;
  for (let i = 0; i < CAPACITY; i++) if (a.cells[i] !== b.cells[i]) return false;
  return true;
}
function validDimension(value: unknown) {
  return typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 256;
}
export function validSize(size: unknown): size is Point {
  return (
    isList(size) &&
    size.length === 3 &&
    validDimension(size[0]) &&
    validDimension(size[1]) &&
    validDimension(size[2])
  );
}

export class VoxelVolume {
  declare readonly size: Point;
  #chunks = new Map<number, Chunk>();
  #sharedIndex: { sealed: boolean; token: object } | undefined;
  #count = 0;

  constructor(size: Point = [32, 32, 32]) {
    if (!validSize(size)) {
      throw new RangeError("Размер каждой оси должен быть от 1 до 256.");
    }
    Object.defineProperty(this, "size", {
      value: Object.freeze([...size]),
      enumerable: true,
    });
  }

  get count() {
    return this.#count;
  }

  get allocatedChunks() {
    return this.#chunks.size;
  }

  // Valid for the duration of a read-only operation. Never expose the
  // chunk map or its mutability flag to serializers.
  get storageIdentity(): object {
    return this.#sharedIndex?.token ?? this;
  }

  // A read-only comparison with a copy-on-write checkpoint. Untouched
  // layers and blocks usually share the complete index or the block itself.
  sameCells(other: unknown) {
    if (
      !(other instanceof VoxelVolume) ||
      other.#count !== this.#count ||
      other.#chunks.size !== this.#chunks.size ||
      this.size.some((n, i) => n !== other.size[i])
    )
      return false;
    if (other.#chunks === this.#chunks) return true;
    for (const [key, block] of this.#chunks) {
      const previous = other.#chunks.get(key);
      if (previous !== block && !equal(block, previous)) return false;
    }
    return true;
  }

  contains(x: number, y: number, z: number) {
    return (
      Number.isInteger(x) &&
      Number.isInteger(y) &&
      Number.isInteger(z) &&
      x >= 0 &&
      x < this.size[0] &&
      y >= 0 &&
      y < this.size[1] &&
      z >= 0 &&
      z < this.size[2]
    );
  }

  get(x: number, y: number, z: number) {
    if (!this.contains(x, y, z)) return 0;
    return this.#chunks.get(chunkKey(x, y, z))?.cells[offset(x, y, z)] ?? 0;
  }

  #check(x: number, y: number, z: number, index: number) {
    if (!this.contains(x, y, z) || !Number.isInteger(index) || index < 0 || index > 255)
      throw new RangeError("Координаты или индекс цвета вне диапазона.");
  }

  // A held animation frame can be inspected without visiting every block.
  // Both sides detach on their first write, including Undo of an old patch.
  #detachIndex() {
    if (!this.#sharedIndex) return;
    if (!this.#sharedIndex.sealed) {
      for (const chunk of this.#chunks.values()) share(chunk);
      this.#sharedIndex.sealed = true;
    }
    this.#chunks = new Map(this.#chunks);
    this.#sharedIndex = undefined;
  }

  set(x: number, y: number, z: number, index: number) {
    this.#check(x, y, z, index);
    const key = chunkKey(x, y, z),
      at = offset(x, y, z);
    let chunk = this.#chunks.get(key);
    if ((chunk?.cells[at] ?? 0) === index) return;
    this.#detachIndex();
    if (!chunk || chunk.shared) {
      chunk = copy(chunk);
      this.#chunks.set(key, chunk);
    }
    this.#count += put(chunk, at, index);
    if (!chunk.count) this.#chunks.delete(key);
  }

  #replace(key: number, next: Chunk | undefined) {
    this.#detachIndex();
    this.#count += (next?.count ?? 0) - this.chunkCount(key);
    if (next) this.#chunks.set(key, share(next));
    else this.#chunks.delete(key);
  }

  clone() {
    const result = new VoxelVolume(this.size);
    result.#chunks = this.#chunks;
    result.#count = this.#count;
    result.#sharedIndex = this.#sharedIndex ??= { sealed: false, token: {} };
    return result;
  }

  // Snapshot only allocated blocks. Neither transferring these two buffers
  // nor changing the restored volume can detach a shared block or Undo data.
  copyChunks(): VolumeSnapshot {
    const keys = new Uint16Array(this.#chunks.size),
      cells = new Uint8Array(keys.length * CAPACITY);
    let at = 0;
    for (const [key, chunk] of this.#chunks) {
      keys[at] = key;
      cells.set(chunk.cells, at++ * CAPACITY);
    }
    return { size: this.size, keys, cells };
  }

  static async fromChunks(
    { size, keys, cells }: VolumeSnapshot,
    checkpoint?: () => void | Promise<void>,
  ) {
    if (size == null) throw new RangeError("Размер каждой оси должен быть от 1 до 256.");
    const volume = new VoxelVolume(size);
    const invalid = () => {
      throw new RangeError("Некорректные блоки модели.");
    };
    if (
      !(keys instanceof Uint16Array) ||
      keys.length > 32 ** 3 ||
      !(cells instanceof Uint8Array) ||
      cells.length !== keys.length * CAPACITY
    )
      invalid();
    const [w, h, d] = volume.size;
    const source = new Uint8Array(cells.buffer, cells.byteOffset, cells.byteLength);
    for (let i = 0; i < keys.length; i++) {
      if (checkpoint && i && !(i % 1024)) await checkpoint();
      const key = keys[i],
        [x, y, z] = chunkOrigin(key);
      if (x >= w || y >= h || z >= d || volume.#chunks.has(key)) invalid();
      // Undo can retain a single block for a long time. Give it an independent
      // allocation so one small edit never pins the entire transfer buffer.
      const block = source.slice(i * CAPACITY, (i + 1) * CAPACITY);
      const edge = x + EDGE > w || y + EDGE > h || z + EDGE > d;
      let count = CAPACITY;
      if (edge || block.includes(0)) {
        count = 0;
        for (let j = 0; j < CAPACITY; j++) {
          if (!block[j]) continue;
          if (edge && (x + (j & 7) >= w || y + ((j >> 3) & 7) >= h || z + (j >> 6) >= d)) invalid();
          count++;
        }
        if (!count) invalid();
      }
      volume.#chunks.set(key, { cells: block, count, shared: false });
      volume.#count += count;
    }
    return volume;
  }

  static occupiedBounds(volumes: Iterable<CellSource>): Bounds | null {
    const min: Vec3 = [Infinity, Infinity, Infinity],
      max: Vec3 = [-1, -1, -1];
    function include(x: number, y: number, z: number) {
      if (x < min[0]) min[0] = x;
      if (y < min[1]) min[1] = y;
      if (z < min[2]) min[2] = z;
      if (x > max[0]) max[0] = x;
      if (y > max[1]) max[1] = y;
      if (z > max[2]) max[2] = z;
    }
    for (const volume of volumes) {
      if (!(volume instanceof VoxelVolume)) {
        volume.forEach(include);
        continue;
      }
      const [w, h, d] = volume.size;
      if (volume.count === w * h * d) {
        include(0, 0, 0);
        include(w - 1, h - 1, d - 1);
        continue;
      }
      // Only partially occupied blocks that can grow the box need a cell scan.
      for (const [key, chunk] of volume.#chunks) {
        const [x, y, z] = chunkOrigin(key);
        if (
          x >= min[0] &&
          x + 7 <= max[0] &&
          y >= min[1] &&
          y + 7 <= max[1] &&
          z >= min[2] &&
          z + 7 <= max[2]
        )
          continue;
        if (chunk.count === CAPACITY) {
          include(x, y, z);
          include(x + 7, y + 7, z + 7);
        } else {
          for (let i = 0; i < CAPACITY; i++)
            if (chunk.cells[i]) include(x + (i & 7), y + ((i >> 3) & 7), z + (i >> 6));
        }
      }
    }
    return max[0] < 0 ? null : { min, max };
  }

  // Stage edits off-volume. Undo/redo only swap immutable chunk references.
  // If a writer throws, even the first valid write has not touched the model.
  patch(writer: (set: VoxelWriter) => void) {
    const drafts = new Map<number, Chunk>();
    writer((x, y, z, index) => {
      this.#check(x, y, z, index);
      const key = chunkKey(x, y, z),
        at = offset(x, y, z);
      let draft = drafts.get(key);
      if (!draft) {
        const before = this.#chunks.get(key);
        if ((before?.cells[at] ?? 0) === index) return;
        draft = copy(before);
        drafts.set(key, draft);
      }
      put(draft, at, index);
    });
    const changes: Change[] = [];
    for (const [key, draft] of drafts) {
      const before = this.#chunks.get(key);
      const after = draft.count ? draft : undefined;
      if (!equal(before, after)) changes.push([key, share(before), share(after)]);
    }
    return this.#patchCommand(changes);
  }

  // One palette index for a dense stroke. The XYZ bitset (X fastest) belongs
  // to the caller. Read in 8-cell rows, retaining only changed chunks.
  patchMask(bits: Uint32Array, index: number) {
    this.#check(0, 0, 0, index);
    const [w, h, d] = this.size;
    const length = w * h * d;
    if (
      !(bits instanceof Uint32Array) ||
      bits.length !== Math.ceil(length / 32) ||
      (length % 32 && bits[bits.length - 1] >>> (length % 32))
    )
      throw new RangeError("Маска не соответствует размеру модели.");
    const changes: Change[] = [];
    // Large pulls often fill thousands of complete empty blocks. They
    // can share a single immutable block until a later edit detaches it.
    let solid: Chunk | undefined;
    const wholeBlock = (start: number) => {
      const shift = start & 31;
      for (let k = 0; k < EDGE; k++)
        for (let j = 0; j < EDGE; j++)
          if (((bits[(start + w * (j + h * k)) >>> 5] >>> shift) & 255) !== 255) return false;
      return true;
    };
    for (let z = 0; z < d; z += EDGE)
      for (let y = 0; y < h; y += EDGE)
        for (let x = 0; x < w; x += EDGE) {
          const key = chunkKey(x, y, z);
          const before = this.#chunks.get(key);
          if (!index && !before) continue;
          if (
            (!before || !index) &&
            !(w % 32) &&
            y + EDGE <= h &&
            z + EDGE <= d &&
            wholeBlock(x + w * (y + h * z))
          ) {
            if (index)
              solid ??= { cells: new Uint8Array(CAPACITY).fill(index), count: CAPACITY, shared: true };
            changes.push([key, share(before), solid]);
            continue;
          }
          const valid = (1 << Math.min(EDGE, w - x)) - 1;
          let draft: Chunk | undefined;
          for (let k = 0; k < EDGE && z + k < d; k++)
            for (let j = 0; j < EDGE && y + j < h; j++) {
              const start = x + w * (y + j + h * (z + k));
              const word = start >>> 5,
                shift = start & 31;
              let row = bits[word] >>> shift;
              if (shift > 32 - EDGE) row |= bits[word + 1] << (32 - shift);
              row &= valid;
              while (row) {
                const at = offset(31 - Math.clz32(row & -row), j, k);
                if ((before?.cells[at] ?? 0) !== index) {
                  draft ??= copy(before);
                  put(draft, at, index);
                }
                row &= row - 1;
              }
            }
          if (draft) changes.push([key, share(before), draft.count ? share(draft) : undefined]);
        }
    return this.#patchCommand(changes);
  }

  #patchCommand(changes: Change[]): VolumePatch | null {
    if (!changes.length) return null;
    const apply = (side: 1 | 2) => {
      for (const change of changes) this.#replace(change[0], change[side]);
    };
    const command: VolumePatch = {
      chunks: changes.map(([key]) => key),
      bytes: changes.length * (CAPACITY + 96),
      undo: () => apply(1),
      redo: () => apply(2),
      // Retain only the original and final state of every chunk in a stroke.
      compact: (commands) => {
        const byKey = new Map<number, Change>();
        for (const part of commands) {
          const data = patchData.get(part);
          if (data?.volume !== this) return undefined;
          for (const [key, before, after] of data.changes) {
            const entry = byKey.get(key);
            if (entry) entry[2] = after;
            else byKey.set(key, [key, before, after]);
          }
        }
        const result = [...byKey.values()].filter(([, a, b]) => !equal(a, b));
        return this.#patchCommand(result);
      },
    };
    patchData.set(command, { volume: this, changes });
    return command;
  }

  // Overlay lower to upper layer. Empty chunks and single contributors need
  // no cell loop. Explicit keys also include chunks erased by the last stroke.
  compose(volumes: readonly VoxelVolume[], keys?: Iterable<number>) {
    if (keys == null) {
      const all = new Set(this.chunkKeys());
      for (const v of volumes) for (const key of v.chunkKeys()) all.add(key);
      keys = all;
    }
    for (const key of keys) {
      let merged: Chunk | undefined;
      for (const volume of volumes) {
        const chunk = volume.#chunks.get(key);
        if (!chunk) continue;
        if (!merged || chunk.count === CAPACITY) merged = share(chunk);
        else {
          if (merged.shared) merged = copy(merged);
          for (let i = 0; i < CAPACITY; i++) if (chunk.cells[i]) put(merged, i, chunk.cells[i]);
        }
      }
      this.#replace(key, merged);
    }
  }

  // Occupancy projection for the selection overlay. Occupied cells share one
  // palette index so colour boundaries don't fragment the highlight mesh.
  project(source: VoxelVolume, box: ProjectionBounds, keys?: Iterable<number> | null) {
    if (keys == null) {
      if (this.#sharedIndex) this.#chunks = new Map<number, Chunk>();
      else this.#chunks.clear();
      this.#sharedIndex = undefined;
      this.#count = 0;
      keys = source.chunkKeys();
    }
    const { min, max, mask } = box;
    for (const key of keys) {
      const chunk = source.#chunks.get(key);
      const [a, b, c] = chunkOrigin(key);
      if (
        !chunk ||
        a > max[0] ||
        b > max[1] ||
        c > max[2] ||
        a + 7 < min[0] ||
        b + 7 < min[1] ||
        c + 7 < min[2]
      ) {
        this.#replace(key, undefined);
        continue;
      }
      const inside =
        !mask &&
        a >= min[0] &&
        b >= min[1] &&
        c >= min[2] &&
        a + 7 <= max[0] &&
        b + 7 <= max[1] &&
        c + 7 <= max[2];
      if (inside && chunk.count === CAPACITY) {
        this.#replace(key, solidMask);
        continue;
      }
      const output = copy();
      for (let i = 0; i < CAPACITY; i++) {
        if (!chunk.cells[i]) continue;
        if (!inside) {
          const x = a + (i & 7),
            y = b + ((i >> 3) & 7),
            z = c + (i >> 6);
          if (
            mask
              ? !mask.has(x, y, z)
              : x < min[0] || y < min[1] || z < min[2] || x > max[0] || y > max[1] || z > max[2]
          )
            continue;
        }
        output.cells[i] = 1;
        output.count++;
      }
      this.#replace(key, output.count === CAPACITY ? solidMask : output.count ? output : undefined);
    }
  }

  chunkKeys() {
    return this.#chunks.keys();
  }
  chunkCount(key: number) {
    return this.#chunks.get(key)?.count ?? 0;
  }
  // A caller-owned buffer keeps the shared copy-on-write data private.
  copyChunkTo(key: number, target: Uint8Array) {
    const chunk = this.#chunks.get(key);
    if (chunk) target.set(chunk.cells);
    else target.fill(0, 0, CAPACITY);
    return chunk?.count ?? 0;
  }

  *occupied(key?: number): Generator<Voxel, void, void> {
    if (key === undefined) {
      for (const id of this.#chunks.keys()) yield* this.occupied(id);
      return;
    }
    const chunk = this.#chunks.get(key);
    if (!chunk) return;
    const [x0, y0, z0] = chunkOrigin(key);
    for (let i = 0; i < CAPACITY; i++) {
      const index = chunk.cells[i];
      if (index) yield [x0 + (i & 7), y0 + ((i >> 3) & 7), z0 + (i >> 6), index];
    }
  }

  // Hot loops (selection, transforms, resize) avoid allocating a tuple per cell.
  forEach(callback: VoxelWriter, box?: Bounds | null) {
    const min = box?.min,
      max = box?.max;
    const visit = (chunk: Chunk, key: number) => {
      const [x0, y0, z0] = chunkOrigin(key);
      if (
        min &&
        max &&
        (x0 + 7 < min[0] ||
          x0 > max[0] ||
          y0 + 7 < min[1] ||
          y0 > max[1] ||
          z0 + 7 < min[2] ||
          z0 > max[2])
      )
        return;
      for (let i = 0; i < CAPACITY; i++) {
        const index = chunk.cells[i];
        if (!index) continue;
        const x = x0 + (i & 7),
          y = y0 + ((i >> 3) & 7),
          z = z0 + (i >> 6);
        if (
          min &&
          max &&
          (x < min[0] || x > max[0] || y < min[1] || y > max[1] || z < min[2] || z > max[2])
        )
          continue;
        callback(x, y, z, index);
      }
    };
    if (!min || !max || this.#chunks.size < 64) {
      this.#chunks.forEach(visit);
      return;
    }
    for (let z = min[2] >> 3; z <= max[2] >> 3; z++)
      for (let y = min[1] >> 3; y <= max[1] >> 3; y++)
        for (let x = min[0] >> 3; x <= max[0] >> 3; x++) {
          const key = x + 32 * (y + 32 * z),
            chunk = this.#chunks.get(key);
          if (chunk) visit(chunk, key);
        }
  }
}
