import type { Bounds, Point, Vec3, VoxelVolume, VoxelWriter } from "../model/volume.ts";

export type Selection = Bounds & { mask?: Mask };
export type CombineMode = "replace" | "add" | "subtract" | "intersect";
export type CellVisitor = (x: number, y: number, z: number) => void;

// One bit per cell. A plain rectangular selection needs only min/max and may
// include empty space, allowing the same operations to build and edit a box.
export class Mask {
  readonly size: Point;
  readonly bits: Uint32Array;
  count: number;
  min: Vec3;
  max: Vec3;
  constructor(size: Point) {
    this.size = size;
    this.bits = new Uint32Array(Math.ceil((size[0] * size[1] * size[2]) / 32));
    this.count = 0;
    this.min = [...size];
    this.max = [-1, -1, -1];
  }
  has(x: number, y: number, z: number) {
    const [w, h, d] = this.size;
    if (x < 0 || x >= w || y < 0 || y >= h || z < 0 || z >= d) return false;
    const i = x + w * (y + h * z);
    return !!(this.bits[i >>> 5] & (1 << (i & 31)));
  }
  add(x: number, y: number, z: number) {
    const [w, h, d] = this.size;
    if (
      !Number.isInteger(x) ||
      !Number.isInteger(y) ||
      !Number.isInteger(z) ||
      x < 0 ||
      x >= w ||
      y < 0 ||
      y >= h ||
      z < 0 ||
      z >= d
    )
      return false;
    const i = x + w * (y + h * z),
      bit = 1 << (i & 31);
    if (this.bits[i >>> 5] & bit) return false;
    this.bits[i >>> 5] |= bit;
    this.count++;
    if (x < this.min[0]) this.min[0] = x;
    if (y < this.min[1]) this.min[1] = y;
    if (z < this.min[2]) this.min[2] = z;
    if (x > this.max[0]) this.max[0] = x;
    if (y > this.max[1]) this.max[1] = y;
    if (z > this.max[2]) this.max[2] = z;
    return true;
  }
  selection(): (Bounds & { mask: Mask }) | null {
    return this.count ? { min: [...this.min], max: [...this.max], mask: this } : null;
  }
  forEach(visit: CellVisitor) {
    const [w, h] = this.size;
    for (let i = 0; i < this.bits.length; i++) {
      let bits = this.bits[i];
      while (bits) {
        const offset = 32 * i + 31 - Math.clz32(bits & -bits);
        const row = Math.floor(offset / w);
        visit(offset % w, row % h, Math.floor(row / h));
        bits &= bits - 1;
      }
    }
  }
}

export function selected(box: Selection | null, x: number, y: number, z: number) {
  if (!box) return false;
  if (box.mask) return box.mask.has(x, y, z);
  return (
    x >= box.min[0] &&
    x <= box.max[0] &&
    y >= box.min[1] &&
    y <= box.max[1] &&
    z >= box.min[2] &&
    z <= box.max[2]
  );
}

export function visitSelection(box: Selection | null, visit: CellVisitor) {
  if (!box) return;
  if (box.mask) return box.mask.forEach(visit);
  const { min, max } = box;
  for (let z = min[2]; z <= max[2]; z++)
    for (let y = min[1]; y <= max[1]; y++) for (let x = min[0]; x <= max[0]; x++) visit(x, y, z);
}

export function visitOccupied(volume: VoxelVolume, box: Selection | null, visit: VoxelWriter) {
  if (!box) return;
  volume.forEach((x, y, z, index) => {
    if (!box.mask || box.mask.has(x, y, z)) visit(x, y, z, index);
  }, box);
}

export function combine(size: Point, old: Selection | null, next: Selection | null, mode: CombineMode) {
  if (mode === "replace") return next;
  if (mode === "add" && !old) return next;
  const result = new Mask(size);
  const add: CellVisitor = (x, y, z) => result.add(x, y, z);
  if (mode === "add") {
    visitSelection(old, add);
    visitSelection(next, add);
  } else if (mode === "subtract" || mode === "intersect") {
    visitSelection(old, (x, y, z) => {
      if (selected(next, x, y, z) === (mode === "intersect")) add(x, y, z);
    });
  } else throw new RangeError("Неизвестный режим выделения.");
  return result.selection();
}

export function matching(
  volume: VoxelVolume,
  predicate: (x: number, y: number, z: number, index: number) => boolean,
) {
  const mask = new Mask(volume.size);
  volume.forEach((x, y, z, index) => {
    if (predicate(x, y, z, index)) mask.add(x, y, z);
  });
  return mask.selection();
}

export function connected(volume: VoxelVolume, start: Point, sameColor = false, diagonal = false) {
  const color = volume.get(...start);
  if (!color) return null;
  const mask = new Mask(volume.size);
  // A ring queue keeps only the live breadth-first frontier of a dense model.
  let queue = new Uint32Array(256),
    head = 0,
    length = 0;
  function enqueue(x: number, y: number, z: number) {
    if (mask.has(x, y, z)) return;
    const index = volume.get(x, y, z);
    if (!index || (sameColor && color !== index)) return;
    mask.add(x, y, z);
    if (length === queue.length) {
      const bigger = new Uint32Array(length * 2);
      bigger.set(queue.subarray(head));
      bigger.set(queue.subarray(0, head), length - head);
      queue = bigger;
      head = 0;
    }
    queue[(head + length++) % queue.length] = x | (y << 8) | (z << 16);
  }
  enqueue(...start);
  while (length > 0) {
    const key = queue[head];
    head = (head + 1) % queue.length;
    length--;
    const x = key & 255,
      y = (key >> 8) & 255,
      z = key >> 16;
    if (diagonal) {
      for (let k = z - 1; k <= z + 1; k++)
        for (let j = y - 1; j <= y + 1; j++) for (let i = x - 1; i <= x + 1; i++) enqueue(i, j, k);
    } else {
      enqueue(x - 1, y, z);
      enqueue(x + 1, y, z);
      enqueue(x, y - 1, z);
      enqueue(x, y + 1, z);
      enqueue(x, y, z - 1);
      enqueue(x, y, z + 1);
    }
  }
  return mask.selection();
}

// Grow across touching faces of occupied cells. Erosion requires all six
// neighbours, including those at the model boundary.
export function grow(volume: VoxelVolume, selection: Selection | null, expand: boolean) {
  if (!selection) return null;
  return matching(volume, (x, y, z) => {
    if (selected(selection, x, y, z) === expand) return expand;
    return selected(selection, x + 1, y, z) === expand ||
      selected(selection, x - 1, y, z) === expand ||
      selected(selection, x, y + 1, z) === expand ||
      selected(selection, x, y - 1, z) === expand ||
      selected(selection, x, y, z + 1) === expand ||
      selected(selection, x, y, z - 1) === expand
      ? expand
      : !expand;
  });
}
