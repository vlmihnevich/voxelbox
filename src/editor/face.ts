import {
  mapVec3,
  chunkKey,
  EDGE,
  type Bounds,
  type Point,
  type Vec3,
  type VoxelVolume,
} from "../model/volume.ts";
import type { BrushContext, BrushVisitor } from "./brushes.ts";
import type { CellVisitor } from "./mask.ts";

export type FaceEnvelope = { count: number; distance: number; range: Bounds | null };
type Column = { point: Vec3; height: number; color: number | undefined };

// Only exposed, connected coplanar faces belong to one extrusion.
export function planarFace(
  volume: VoxelVolume,
  visible: VoxelVolume,
  start: Point,
  normal: Point,
  sameColor: boolean,
  diagonal: boolean,
  visit: CellVisitor,
  owns?: (cell: Point) => boolean,
) {
  const axis = normal.findIndex(Boolean),
    color = volume.get(...start);
  if (axis < 0 || !color) return;
  const u = (axis + 1) % 3,
    v = (axis + 2) % 3,
    w = volume.size[u],
    h = volume.size[v];
  const queue = new Uint32Array(w * h),
    seen = new Uint8Array(w * h);
  let head = 0,
    tail = 0;
  const p: Vec3 = [...start];
  function add(x: number, y: number) {
    if (x < 0 || y < 0 || x >= w || y >= h || seen[x + w * y]) return;
    seen[x + w * y] = 1;
    p[u] = x;
    p[v] = y;
    const current = volume.get(...p);
    if (
      !current ||
      (sameColor && current !== color) ||
      visible.get(...p) !== current ||
      (owns && !owns(p))
    )
      return;
    if (visible.get(p[0] + normal[0], p[1] + normal[1], p[2] + normal[2])) return;
    queue[tail++] = x + w * y;
  }
  add(start[u], start[v]);
  while (head < tail) {
    const key = queue[head++],
      x = key % w,
      y = Math.floor(key / w);
    p[u] = x;
    p[v] = y;
    visit(...p);
    add(x - 1, y);
    add(x + 1, y);
    add(x, y - 1);
    add(x, y + 1);
    if (diagonal) {
      add(x - 1, y - 1);
      add(x - 1, y + 1);
      add(x + 1, y - 1);
      add(x + 1, y + 1);
    }
  }
}

// One connected planar footprint per drag. Each column stops independently
// at the first occupied cell (build) or the first hole (erase and paint).
// Heights already inspected remain valid until the owning revision changes.
export class FaceColumns {
  readonly axis: number;
  readonly build: boolean;
  readonly direction: Vec3;
  readonly source: VoxelVolume;
  readonly keepColor: boolean;
  readonly simple: boolean;
  readonly size: Point;
  measured: number;
  stops: number;
  limit: number;
  readonly columns: Column[];
  readonly plane: number;
  readonly coverage: Uint8Array;
  step = 0;
  constructor({
    session,
    hit,
    normal,
    brush,
    tool,
  }: Pick<BrushContext, "session" | "hit" | "normal" | "brush" | "tool">) {
    const { doc, active } = session;
    const volume = active.volume,
      visible = doc.visibleVolume;
    const axis = (this.axis = normal.findIndex(Boolean));
    const build = (this.build = tool === "add");
    this.direction = mapVec3(normal, (v) => (build ? v : -v));
    this.source = build ? visible : volume;
    this.keepColor = build && !!brush.useFaceColor;
    this.simple =
      (build || tool === "erase") &&
      (!session.selection || brush.mask === "off") &&
      !brush.axes.some(Boolean) &&
      !brush.mirror.some(Boolean);
    this.size = volume.size;
    this.measured = 0;
    this.stops = 0;
    this.limit = 0;
    this.columns = [];
    if (hit && axis >= 0) {
      const sign = this.direction[axis];
      this.plane = hit[axis];
      const u = (axis + 1) % 3,
        v = (axis + 2) % 3;
      const coverage = (this.coverage = new Uint8Array(volume.size[u] * volume.size[v]));
      const start = hit[axis] + (build ? sign : 0);
      this.limit = sign > 0 ? volume.size[axis] - start : start + 1;
      const owns = doc.layers.length > 1 ? (cell: Point) => doc.owner(cell) === active : undefined;
      planarFace(
        volume,
        visible,
        hit,
        normal,
        brush.sameColor,
        brush.diagonal,
        (x, y, z) => {
          const point: Vec3 = [x, y, z];
          coverage[point[u] + volume.size[u] * point[v]] = 1;
          point[axis] = start;
          this.columns.push({
            point,
            height: this.limit,
            color: this.keepColor ? volume.get(x, y, z) : undefined,
          });
        },
        owns,
      );
    } else {
      this.plane = -1;
      this.coverage = new Uint8Array(0);
    }
  }
  contains(cell: Point) {
    if (!this.coverage.length || cell[this.axis] !== this.plane) return false;
    const u = (this.axis + 1) % 3,
      v = (this.axis + 2) % 3;
    return !!this.coverage[cell[u] + this.size[u] * cell[v]];
  }
  measure(n: number) {
    const depth = Math.max(0, Math.min(n, this.limit));
    if (depth <= this.measured) return depth;
    const sign = this.direction[this.axis],
      source = this.source;
    for (const column of this.columns) {
      if (column.height <= this.measured) continue;
      let i = this.measured;
      const p: Vec3 = [...column.point];
      while (i < depth) {
        p[this.axis] = column.point[this.axis] + sign * i;
        const count = source.chunkCount(chunkKey(p[0], p[1], p[2]));
        if (this.build ? count === 0 : count === EDGE ** 3) {
          const pos = p[this.axis] % EDGE;
          i += sign > 0 ? EDGE - pos : pos + 1;
        } else if (Boolean(source.get(...p)) === this.build) {
          column.height = i;
          this.stops++;
          break;
        } else i++;
      }
    }
    this.measured = depth;
    return depth;
  }
  visit(n: number, emit: BrushVisitor) {
    const depth = this.measure(n);
    const [dx, dy, dz] = this.direction;
    for (const {
      point: [x, y, z],
      height,
      color,
    } of this.columns) {
      for (let i = 0, len = Math.min(depth, height); i < len; i++) {
        this.step = i + 1;
        emit(x + dx * i, y + dy * i, z + dz * i, color);
      }
    }
  }
  // Large unmasked pulls need only the envelope and exact column counts for a
  // guide. Never allocate millions of instance transforms just for a preview.
  envelope(n: number): FaceEnvelope {
    const depth = this.measure(n),
      min: Vec3 = [...this.size],
      max: Vec3 = [-1, -1, -1];
    let count = 0,
      distance = 0;
    for (const { height, point } of this.columns) {
      const length = Math.min(depth, height);
      if (!length) continue;
      count += length;
      distance = Math.max(distance, length);
      for (let i = 0; i < 3; i++) {
        const last = point[i] + this.direction[i] * (length - 1);
        min[i] = Math.min(min[i], point[i], last);
        max[i] = Math.max(max[i], point[i], last);
      }
    }
    return { count, distance, range: count ? { min, max } : null };
  }
}
