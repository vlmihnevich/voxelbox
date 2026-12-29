import {
  mapVec3,
  VoxelVolume,
  type Bounds,
  type Vec3,
  type Point,
  type Voxel,
  type VoxelWriter,
} from "../model/volume.ts";
import type { Layer } from "../model/document.ts";
import { Mask, visitOccupied, visitSelection, type Selection } from "./mask.ts";

export interface Fragment {
  cells: Voxel[] | PackedCells;
  origin: Vec3;
  size: Point;
  masked: boolean;
  min?: Vec3;
  max?: Vec3;
  // Cells leaving the grid reappear on the opposite side of the same axis.
  cyclic?: boolean;
}
export type Placement = { fragment: Fragment; origin: Vec3 } & (
  | { mode: "move"; source: Fragment; targets?: Layer[] }
  | { mode: "paste" | "duplicate"; source: null; targets?: never }
);

export function bounds(first: Point, last: Point): Bounds {
  return {
    min: mapVec3(first, (v, i) => Math.min(v, last[i])),
    max: mapVec3(first, (v, i) => Math.max(v, last[i])),
  };
}

export function extent(box: Bounds) {
  return mapVec3(box.max, (v, i) => v - box.min[i] + 1);
}

export function occupiedBounds(volumes: Iterable<VoxelVolume>) {
  return VoxelVolume.occupiedBounds(volumes);
}

// Preserve array compatibility for small clipboard fragments. Larger fragments
// use four bytes per cell and iterate in the same [x,y,z,index] format.
class PackedCells {
  data: Uint32Array;
  length: number;
  constructor() {
    this.data = new Uint32Array(64);
    this.length = 0;
  }
  push(x: number, y: number, z: number, index: number) {
    if (this.length === this.data.length) {
      const data = new Uint32Array(this.length * 2);
      data.set(this.data);
      this.data = data;
    }
    this.data[this.length++] = x | (y << 8) | (z << 16) | (index << 24);
  }
  *[Symbol.iterator](): Generator<Voxel> {
    for (let i = 0; i < this.length; i++) {
      const v = this.data[i];
      yield [v & 255, (v >> 8) & 255, (v >> 16) & 255, v >>> 24];
    }
  }
  visit(fn: VoxelWriter) {
    for (let i = 0; i < this.length; i++) {
      const v = this.data[i];
      fn(v & 255, (v >> 8) & 255, (v >> 16) & 255, v >>> 24);
    }
  }
}

export function visitFragment(fragment: Fragment, fn: VoxelWriter) {
  if (fragment.cells instanceof PackedCells) fragment.cells.visit(fn);
  else for (const [x, y, z, index] of fragment.cells) fn(x, y, z, index);
}

export function makeFragment(
  size: Point,
  origin: Point,
  masked: boolean,
  write: (push: VoxelWriter) => void,
): Fragment {
  const cells = new PackedCells();
  const min: Vec3 = [...size],
    max: Vec3 = [-1, -1, -1];
  write((x, y, z, index) => {
    cells.push(x, y, z, index);
    if (x < min[0]) min[0] = x;
    if (y < min[1]) min[1] = y;
    if (z < min[2]) min[2] = z;
    if (x > max[0]) max[0] = x;
    if (y > max[1]) max[1] = y;
    if (z > max[2]) max[2] = z;
  });
  return {
    cells: cells.length <= 4096 ? Array.from(cells) : cells,
    size,
    origin: [...origin],
    masked,
    min,
    max,
  };
}

export function capture(volume: VoxelVolume, box: Selection) {
  const [a, b, c] = box.min;
  return makeFragment(extent(box), box.min, !!box.mask, (push) => {
    visitOccupied(volume, box, (x, y, z, index) => push(x - a, y - b, z - c, index));
  });
}

export function fits(volume: VoxelVolume, fragment: Fragment, origin: Point) {
  if (origin.length !== 3 || !origin.every(Number.isInteger)) return false;
  if (fragment.cyclic) return true;
  const { min, max } = fragment;
  if (min && max) return origin.every((n, i) => n + min[i] >= 0 && n + max[i] < volume.size[i]);
  for (const [x, y, z] of fragment.cells)
    if (!volume.contains(x + origin[0], y + origin[1], z + origin[2])) return false;
  return true;
}

// Resolve a cyclic placement into cells inside the complete grid. A box split
// by an edge is no longer a box, so its selection continues as a mask.
export function wrapPlacement(
  size: Point,
  fragment: Fragment,
  origin: Vec3,
): Pick<Placement, "fragment" | "origin"> {
  const { cyclic, ...plain } = fragment;
  const { min, max } = plain;
  if (!cyclic || (min && max && origin.every((n, i) => n + min[i] >= 0 && n + max[i] < size[i])))
    return { fragment: plain, origin };
  const [a, b, c] = mapVec3(origin, (n, i) => ((n % size[i]) + size[i]) % size[i]);
  const wrapped = makeFragment(size, [0, 0, 0], true, (push) => {
    visitFragment(plain, (x, y, z, index) =>
      push((x + a) % size[0], (y + b) % size[1], (z + c) % size[2], index),
    );
  });
  return { fragment: wrapped, origin: [0, 0, 0] };
}

export function cellCommand(volume: VoxelVolume, writes: Iterable<Voxel>) {
  return volume.patch((set) => {
    for (const [x, y, z, index] of writes) set(x, y, z, index);
  });
}

export function placedCells(fragment: Fragment, origin: Point, erase = false): Voxel[] {
  return Array.from(fragment.cells, ([x, y, z, c]): Voxel => [
    x + origin[0],
    y + origin[1],
    z + origin[2],
    erase ? 0 : c,
  ]);
}

// Both halves operate on a snapshot. Overlapping destinations are written last.
export function placementCommand(
  volume: VoxelVolume,
  source: Fragment | null,
  ...placement: [] | [fragment: Fragment, origin: Point]
) {
  const [fragment, origin] = placement;
  return volume.patch((set) => {
    if (source) {
      const [a, b, c] = source.origin;
      visitFragment(source, (x, y, z) => set(x + a, y + b, z + c, 0));
    }
    if (fragment && origin) {
      const [a, b, c] = origin;
      visitFragment(fragment, (x, y, z, index) => set(x + a, y + b, z + c, index));
    }
  });
}

export function placedSelection(size: Point, fragment: Fragment, origin: Point): Selection | null {
  if (fragment.masked) {
    const mask = new Mask(size);
    const [a, b, c] = origin;
    visitFragment(fragment, (x, y, z) => mask.add(x + a, y + b, z + c));
    return mask.selection();
  }
  return {
    min: mapVec3(origin, (n) => Math.max(n, 0)),
    max: mapVec3(origin, (n, i) => Math.min(size[i], n + fragment.size[i]) - 1),
  };
}

export function boxCommand(
  volume: VoxelVolume,
  selection: Selection,
  index: number,
  occupiedOnly = false,
) {
  const command = volume.patch((set) => {
    if (occupiedOnly)
      visitOccupied(volume, selection, (x, y, z, old) => {
        if (old !== index) set(x, y, z, index);
      });
    else
      visitSelection(selection, (x, y, z) => {
        if (!volume.get(x, y, z)) set(x, y, z, index);
      });
  });
  // The palette command, the mask action and the I shortcut all reach this
  // path. A recolour changes no occupancy, so Undo can keep the same mask.
  if (command && occupiedOnly && index) command.preservesSelection = true;
  return command;
}
