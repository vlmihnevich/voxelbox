import type { Bounds, Point, Vec3, VoxelVolume } from "../model/volume.ts";
import type { Brush, BrushTool } from "./brushes.ts";
import type { EditorSession } from "./session.ts";
import type { Selection } from "./mask.ts";
import { row } from "./face-bits.ts";

// The union along one axis has at most two intervals. Join an overlapping
// reflected pair before projecting through other axes or writing any rows.
function intervals(min: number, max: number, size: number, mirror?: boolean, through?: boolean) {
  const low = Math.max(0, min),
    high = Math.min(size - 1, max);
  if (high < low) return [];
  if (through) return [[0, size - 1]];
  if (!mirror) return [[low, high]];
  const a = size - 1 - high,
    b = size - 1 - low;
  if (high + 1 < a || b + 1 < low)
    return [
      [low, high],
      [a, b],
    ];
  return [[Math.min(low, a), Math.max(high, b)]];
}

function mark(bits: Uint32Array, size: Point, min: Point, max: Point, brush?: Brush) {
  const [xs, ys, zs] = size.map((n, i) =>
    intervals(min[i], max[i], n, brush?.mirror[i], brush?.axes[i]),
  );
  const [w, h] = size;
  for (const [z0, z1] of zs)
    for (let z = z0; z <= z1; z++)
      for (const [y0, y1] of ys)
        for (let y = y0; y <= y1; y++)
          for (const [x0, x1] of xs) row(bits, x0 + w * (y + h * z), x1 - x0 + 1);
}

// Keep the exact brush visitor for tapered shapes and small footprints.
// Account for expansion, e.g. a single voxel projected on all three axes.
export function useRows(size: Point, extent: Point, brush: Brush) {
  if (brush.taper) return false;
  const visits = extent.reduce(
    (n, d, i) => n * (brush.axes[i] ? size[i] : d) * (brush.mirror[i] ? 2 : 1),
    1,
  );
  return visits >= 32768;
}

export class BoxRows {
  readonly volume: VoxelVolume;
  readonly size: Point;
  readonly length: number;
  readonly selection: Selection | null;
  occupiedBits?: Uint32Array;
  selectionBits?: Uint32Array;
  constructor(session: EditorSession) {
    this.volume = session.active.volume;
    this.size = this.volume.size;
    this.length = Math.ceil(this.size.reduce((n, d) => n * d, 1) / 32);
    this.selection = session.selection;
  }
  occupied() {
    if (!this.occupiedBits) {
      const [w, h] = this.size,
        bits = (this.occupiedBits = new Uint32Array(this.length));
      this.volume.forEach((x, y, z) => {
        const i = x + w * (y + h * z);
        bits[i >>> 5] |= 1 << (i & 31);
      });
    }
    return this.occupiedBits;
  }
  selected() {
    if (!this.selection) throw Error("Нет выделения.");
    if (this.selection.mask) return this.selection.mask.bits;
    if (!this.selectionBits) {
      this.selectionBits = new Uint32Array(this.length);
      mark(this.selectionBits, this.size, this.selection.min, this.selection.max);
    }
    return this.selectionBits;
  }
  writes({ min, max }: Bounds, brush: Brush, tool: BrushTool) {
    const bits = new Uint32Array(this.length);
    if (brush.hollow && min.some((n, i) => n !== max[i])) {
      // Build faces before clipping so the cut side stays open. Degenerate
      // axes contribute no faces, e.g. a flat outline is still hollow.
      for (let i = 0; i < 3; i++)
        if (min[i] !== max[i]) {
          const lo: Vec3 = [...min],
            hi: Vec3 = [...max];
          lo[i] = max[i];
          hi[i] = min[i];
          mark(bits, this.size, min, hi, brush);
          mark(bits, this.size, lo, max, brush);
        }
    } else mark(bits, this.size, min, max, brush);
    // A selection brush combines its footprint with the existing selection
    // later. It is not restricted by the paint mask.
    if (tool === "select") return bits;
    if (this.selection && brush.mask !== "off") {
      const mask = this.selected(),
        inside = brush.mask === "inside";
      for (let i = 0; i < bits.length; i++) bits[i] &= inside ? mask[i] : ~mask[i];
    }
    // patchMask already ignores empty erasures and equal colours.
    if (tool === "paint" || (tool === "add" && this.volume.count)) {
      const occupied = this.occupied();
      for (let i = 0; i < bits.length; i++) bits[i] &= tool === "paint" ? occupied[i] : ~occupied[i];
    }
    return bits;
  }
}
