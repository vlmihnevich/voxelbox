import type { Bounds, Vec3, VoxelVolume } from "../model/volume.ts";
import type { Brush, BrushContext } from "./brushes.ts";
import type { FaceColumns, FaceEnvelope } from "./face.ts";
import { Mask, type Selection } from "./mask.ts";

export type FaceStroke = BrushContext & { face: FaceColumns };

// A gesture only grows while exploring new depths. Cache its accumulated
// changes as XYZ bits and keep a small summary for each visited depth.
export class FaceLayers {
  readonly face: FaceColumns;
  readonly brush: Brush;
  readonly volume: VoxelVolume;
  coveredAt: number;
  readonly paint: number | null;
  readonly selection: Selection | null;
  readonly changes: Mask;
  readonly history: FaceEnvelope[];
  readonly planeDepth: Uint16Array;
  readonly direct: Uint16Array;
  readonly projected: Uint16Array;
  bounds: Bounds = { min: [0, 0, 0], max: [-1, -1, -1] };
  stops = -1;
  constructor({ face, brush, session, tool, color }: FaceStroke) {
    this.face = face;
    this.brush = brush;
    this.volume = session.active.volume;
    this.coveredAt = Infinity;
    this.paint = tool === "paint" ? color : null;
    this.selection = tool === "select" || brush.mask === "off" ? null : session.selection;
    this.changes = new Mask(face.size);
    this.history = [{ count: 0, distance: 0, range: null }];
    const { axis, size } = face;
    this.planeDepth = new Uint16Array(size[axis]);
    const area = face.coverage.length;
    this.direct = new Uint16Array(area);
    this.projected = new Uint16Array(area);
  }

  // Reflections / axial copies in the face plane share the longest source
  // column reaching that location. The active layer at the destination may
  // differ from the source, even after the original column hit a wall.
  project() {
    const {
      face,
      brush: { axes, mirror },
      direct,
      projected,
    } = this;
    const { axis, size } = face;
    const u = (axis + 1) % 3,
      v = (axis + 2) % 3;
    const w = size[u],
      h = size[v];
    projected.fill(0);
    const min: Vec3 = [...size],
      max: Vec3 = [-1, -1, -1];
    for (const { point, height } of face.columns) {
      min[u] = Math.min(min[u], point[u]);
      max[u] = Math.max(max[u], point[u]);
      min[v] = Math.min(min[v], point[v]);
      max[v] = Math.max(max[v], point[v]);
      direct[point[u] + w * point[v]] = height;
      const x = axes[u] ? 0 : point[u],
        y = axes[v] ? 0 : point[v];
      for (let j = 0; j <= Number(mirror[v] && !axes[v]); j++)
        for (let i = 0; i <= Number(mirror[u] && !axes[u]); i++) {
          const key = (i ? w - 1 - x : x) + w * (j ? h - 1 - y : y);
          projected[key] = Math.max(projected[key], height);
        }
    }
    if (axes[u] || axes[v]) {
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++)
          projected[x + w * y] = projected[(axes[u] ? 0 : x) + w * (axes[v] ? 0 : y)];
    }
    for (const a of [u, v]) {
      if (axes[a]) {
        min[a] = 0;
        max[a] = size[a] - 1;
      } else if (mirror[a]) {
        min[a] = Math.min(min[a], size[a] - 1 - max[a]);
        max[a] = size[a] - 1 - min[a];
      }
      if (this.selection && this.brush.mask === "inside") {
        min[a] = Math.max(min[a], this.selection.min[a]);
        max[a] = Math.min(max[a], this.selection.max[a]);
      }
    }
    this.bounds = { min, max };
    this.stops = face.stops;
  }

  // A reflected pair first reached at depth i can be revisited later in
  // reverse. The footprint can only shrink, so its stored bits are final.
  // Plain reflection still reports the furthest valid source step. Axial
  // expansion suppresses duplicate visits before the write predicate.
  plane(p: number, depth: number, original: boolean) {
    const { changes, projected, direct, brush, face, volume, paint, selection } = this;
    const { axis, size, build } = face;
    const repeat = this.planeDepth[p] !== 0;
    if (repeat && brush.axes.some(Boolean)) return false;
    if (!repeat) this.planeDepth[p] = depth;
    const u = (axis + 1) % 3,
      v = (axis + 2) % 3;
    const w = size[u];
    const { min: lo, max: hi } = this.bounds;
    const stride = [1, size[0], size[0] * size[1]];
    const { bits, min, max } = changes;
    const inside = brush.mask === "inside";
    const mask = selection?.mask?.bits;
    const pt = [0, 0, 0];
    pt[axis] = p;
    const inSlice = selection && p >= selection.min[axis] && p <= selection.max[axis];
    if (!inSlice && selection && inside) return false;
    let count = 0;
    for (let y = lo[v]; y <= hi[v]; y++) {
      const inRow = inSlice && y >= selection.min[v] && y <= selection.max[v];
      if (!inRow && selection && inside) continue;
      let index = p * stride[axis] + y * stride[v] + lo[u] * stride[u];
      pt[v] = y;
      for (let x = lo[u], key = w * y + x; x <= hi[u]; x++, key++, index += stride[u]) {
        if (projected[key] < depth) continue;
        const word = index >>> 5,
          bit = 1 << (index & 31);
        if (repeat) {
          if (bits[word] & bit) return true;
          continue;
        }
        if (selection) {
          const selected = mask
            ? !!(mask[word] & bit)
            : inRow && x >= selection.min[u] && x <= selection.max[u];
          if (selected !== inside) continue;
        }
        if (!original || direct[key] < depth || paint !== null) {
          pt[u] = x;
          const before = volume.get(pt[0], pt[1], pt[2]);
          if (Boolean(before) === build || before === paint) continue;
          // A reflected addition can reach an empty cell of the active
          // layer hidden under geometry on another visible layer.
          if (
            build &&
            face.source !== volume &&
            this.coveredAt > depth &&
            face.source.get(pt[0], pt[1], pt[2])
          )
            this.coveredAt = depth;
        }
        bits[word] |= bit;
        count++;
        if (x < min[u]) min[u] = x;
        if (x > max[u]) max[u] = x;
        if (y < min[v]) min[v] = y;
        if (y > max[v]) max[v] = y;
      }
    }
    if (!count) return false;
    changes.count += count;
    min[axis] = Math.min(min[axis], p);
    max[axis] = Math.max(max[axis], p);
    return true;
  }

  // Hover needs bounds only. Visit opposing outer slices first and skip
  // interior slices once no point on them could expand the measured box.
  static hoverRange(stroke: FaceStroke, depth: number) {
    const {
      face,
      brush: { axes, mirror },
    } = stroke;
    if (!depth || !face.columns.length) return null;
    const layers = new FaceLayers(stroke);
    const { axis, size } = face;
    face.measure(axes[axis] ? 1 : depth);
    layers.project();
    const { min, max } = layers.changes;
    const { min: lo, max: hi } = layers.bounds;
    function step(p: number) {
      const d = (p - face.plane) * face.direction[axis] + (face.build ? 0 : 1);
      return d > 0 && d <= depth ? d : Infinity;
    }
    const u = (axis + 1) % 3,
      v = (axis + 2) % 3;
    for (let i = 0; i < size[axis]; i++) {
      const p = i % 2 ? size[axis] - 1 - (i >> 1) : i >> 1;
      if (
        p >= min[axis] &&
        p <= max[axis] &&
        min[u] <= lo[u] &&
        max[u] >= hi[u] &&
        min[v] <= lo[v] &&
        max[v] >= hi[v]
      )
        continue;
      const direct = step(p);
      const reflected = mirror[axis] ? step(size[axis] - 1 - p) : Infinity;
      const d = axes[axis] ? 1 : Math.min(direct, reflected);
      if (d !== Infinity) layers.plane(p, d, !axes[axis] && d === direct);
    }
    return layers.changes.count ? { min, max } : null;
  }

  measure(depth: number) {
    const {
      history,
      face,
      changes,
      brush: { axes, mirror },
    } = this;
    const { axis, size } = face;
    if (history[depth]) return history[depth];
    const through = axes[axis];
    face.measure(through ? 1 : depth);
    if (this.stops !== face.stops) this.project();
    const sign = face.direction[axis];
    for (let d = history.length; d <= depth; d++) {
      let changed = false;
      if (through) {
        if (d === 1) for (let p = 0; p < size[axis]; p++) changed = this.plane(p, d, false) || changed;
      } else {
        const p = face.plane + sign * (face.build ? d : d - 1);
        changed = this.plane(p, d, true);
        const other = size[axis] - 1 - p;
        if (mirror[axis] && p !== other) changed = this.plane(other, d, false) || changed;
      }
      const range: Bounds | null = changes.count
        ? { min: [...changes.min], max: [...changes.max] }
        : null;
      history.push({ count: changes.count, distance: changed ? d : history[d - 1].distance, range });
    }
    return history[depth];
  }

  // Never expose a growing mask to selection or Undo. After a reversal omit
  // entire planes added beyond the requested depth, including their mirrors.
  bits(depth: number, target?: Uint32Array) {
    const { face, changes, planeDepth } = this;
    if (target) target.set(changes.bits);
    if (changes.count === this.history[depth].count) return target ?? changes.bits;
    const result = target ?? changes.bits.slice();
    const stride = [1, face.size[0], face.size[0] * face.size[1]][face.axis];
    const length = face.size[0] * face.size[1] * face.size[2];
    for (let p = 0; p < planeDepth.length; p++) {
      if (planeDepth[p] <= depth) continue;
      for (let base = p * stride; base < length; base += stride * planeDepth.length)
        for (let i = base; i < base + stride; i++) result[i >>> 5] &= ~(1 << (i & 31));
    }
    return result;
  }

  selectionAt(depth: number) {
    const { count, range } = this.history[depth];
    if (!count || !range) return null;
    const mask = new Mask(this.face.size);
    this.bits(depth, mask.bits);
    mask.count = count;
    mask.min = [...range.min];
    mask.max = [...range.max];
    return mask.selection();
  }
}
