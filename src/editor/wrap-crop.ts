import { EDGE, chunkOrigin, type Bounds, type Point, type VoxelVolume } from "../model/volume.ts";
import { VoxelDocument, type Layer } from "../model/document.ts";
import { makeFragment, occupiedBounds, visitFragment, type Fragment } from "./region.ts";
import type { AxisFlags } from "./brushes.ts";

// Index each output coordinate by its input coordinate. The tile numbered 0
// stays at the original position even when a drag grows both ends. floor()
// keeps gaps and mirror parity consistent on the negative side of that tile.
export function tileWindow(
  source: Fragment,
  size: Point,
  origin: Point,
  gap: Point,
  mirror: AxisFlags,
) {
  if (size.every((n, i) => n === source.size[i] && origin[i] === source.origin[i])) return source;
  const [xs, ys, zs] = source.size.map((width, axis) => {
    const stride = width + gap[axis],
      offset = origin[axis] - source.origin[axis];
    const positions: number[][] = Array.from({ length: width }, () => []);
    for (let out = 0; out < size[axis]; out++) {
      const tile = Math.floor((out + offset) / stride);
      const local = out + offset - tile * stride;
      if (local >= width) continue;
      const input = mirror[axis] && tile % 2 !== 0 ? width - 1 - local : local;
      positions[input].push(out);
    }
    return positions;
  });
  return makeFragment(size, origin, source.masked, (push) => {
    visitFragment(source, (x, y, z, c) => {
      for (const k of zs[z]) for (const j of ys[y]) for (const i of xs[x]) push(i, j, k, c);
    });
  });
}

// Number of cells clipped from each of the six faces of an 8³ block.
// Each margin fits in three bits. A zero code is intact, -1 is empty.
// A matching code means the entire block can be left alone.
function clippingCode(key: number, box: Bounds) {
  const start = chunkOrigin(key);
  let code = 0;
  for (let axis = 0; axis < 3; axis++) {
    const left = Math.max(0, box.min[axis] - start[axis]);
    const right = Math.max(0, start[axis] + EDGE - 1 - box.max[axis]);
    if (left >= EDGE || right >= EDGE) return -1;
    code = (code << 6) | (left << 3) | right;
  }
  return code;
}

const outside = (box: Bounds, x: number, y: number, z: number) =>
  x < box.min[0] ||
  x > box.max[0] ||
  y < box.min[1] ||
  y > box.max[1] ||
  z < box.min[2] ||
  z > box.max[2];

// A crop affects every layer. Clip the composite for the viewport only,
// keeping its cells in the original camera coordinates until commit.
export class CropPreview {
  readonly layers: { layer: Layer; box: Bounds }[] = [];
  readonly source: VoxelVolume;
  readonly volume: VoxelVolume;
  readonly codes = new Map<number, number>();
  readonly doc: VoxelDocument;
  readonly active: Layer;
  constructor(doc: VoxelDocument) {
    for (const layer of doc.layers) {
      if (!layer.volume.count) continue;
      const box = occupiedBounds([layer.volume]);
      if (box) this.layers.push({ layer, box });
    }
    this.source = doc.visibleVolume;
    this.volume = this.source.clone();

    this.doc = new VoxelDocument(this.volume, doc.palette);
    this.doc.materials = doc.materials;
    this.active = this.doc.layers[0];
  }

  check(box: Bounds): { error: string; trimmed?: never } | { trimmed: string[]; error?: never } {
    const moving = box.min.some(Boolean);
    const trimmed: string[] = [];
    for (const { layer, box: area } of this.layers) {
      const cuts = area.min.some((n, i) => n < box.min[i] || area.max[i] > box.max[i]);
      if (layer.locked && (moving || cuts))
        return { error: "Границы затрагивают заблокированный слой." };
      if (!layer.visible && cuts) return { error: "Границы обрезают скрытый слой." };
      if (cuts) trimmed.push(layer.name);
    }
    return { trimmed };
  }

  show(box: Bounds, trim: boolean) {
    if (!trim && !this.codes.size) return;
    const empty: number[] = [],
      restore: number[] = [],
      partial: number[] = [];
    for (const key of this.source.chunkKeys()) {
      const code = trim ? clippingCode(key, box) : 0;
      if (code === (this.codes.get(key) ?? 0)) continue;
      if (code) this.codes.set(key, code);
      else this.codes.delete(key);
      if (code < 0) empty.push(key);
      else {
        restore.push(key);
        if (code > 0) partial.push(key);
      }
    }
    if (!empty.length && !restore.length) return;
    this.volume.compose([], empty);
    this.volume.compose([this.source], restore);
    for (const key of partial)
      for (const [x, y, z] of this.source.occupied(key))
        if (outside(box, x, y, z)) this.volume.set(x, y, z, 0);
    this.doc.invalidate([...empty, ...restore]);
  }
}
