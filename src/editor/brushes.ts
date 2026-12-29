import type { Point, Vec3, VoxelVolume, VoxelWriter } from "../model/volume.ts";
import type { WorkPlane } from "../brush.ts";
import type { Fragment } from "./region.ts";
import type { EditorSession } from "./session.ts";
import { connected, visitSelection, selected, type CellVisitor, type CombineMode } from "./mask.ts";
import { planarFace, FaceColumns } from "./face.ts";
import { cost, sweep } from "./sweep.ts";

export type AxisFlags = [boolean, boolean, boolean];
export type BrushTool = "add" | "erase" | "paint" | "select" | "pick";
export type BrushShape =
  "voxel" | "line" | "box" | "sphere" | "ellipse" | "cylinder" | "face" | "fill" | "stamp";
export type MaskMode = "inside" | "outside" | "off";
export interface BrushPresets {
  group?: "face" | "rsel";
  faceColor?: boolean;
  faceDiagonal?: boolean;
  rselColor?: boolean;
  rselDiagonal?: boolean;
  region?: boolean;
  draw?: Exclude<BrushShape, "fill">;
  geo?: "line" | "square" | "circle";
  hollow?: boolean;
  even?: boolean;
  marquee?: "msel_rect" | "msel" | "msel_box";
  xform?: "move" | "scale" | "wrap" | "rotate";
  b_wrap_space_x?: number;
  b_wrap_space_y?: number;
  b_wrap_space_z?: number;
  previous?: Pick<Brush, "centerShape" | "equalSides" | "depth" | "taper" | "hollow" | "evenShape">;
}
export interface Brush {
  shape: BrushShape;
  gizmo: boolean;
  presets: BrushPresets;
  radius: number;
  tip: "cube" | "round";
  hollow: boolean;
  mirror: AxisFlags;
  depth: number;
  select: "box" | "marquee" | "lasso" | "brush" | "connected" | "color";
  combine: CombineMode;
  sameColor: boolean;
  diagonal: boolean;
  mask: MaskMode;
  stamp: Fragment | null;
  stampOrder?: readonly number[];
  plane?: WorkPlane | null;
  offset: Vec3;
  axes: AxisFlags;
  flatTip: boolean;
  even: boolean;
  centerShape: boolean;
  evenShape: boolean;
  equalSides: boolean;
  projectLine: boolean;
  taper: boolean;
  autoDepth: boolean;
  stampColor: boolean;
  fillScope: "region" | "all" | "face";
  useFaceColor: boolean;
  faceFirst: boolean;
  clip: boolean;
}
export interface BrushContext {
  session: EditorSession;
  brush: Brush;
  start: Point;
  end?: Point;
  normal: Point;
  hit?: Point | null;
  tool: Exclude<BrushTool, "pick">;
  color: number;
  face?: FaceColumns;
}
export type BrushVisitor = (x: number, y: number, z: number, color?: number) => void;

export { planarFace } from "./face.ts";

// A tool describes the operation. A brush describes the points visited by it.
// The same traversal drives live guides, masked selection and the actual edit.
export function newBrush(): Brush {
  return {
    shape: "voxel",
    gizmo: false,
    presets: {},
    radius: 0,
    tip: "cube",
    hollow: false,
    mirror: [false, false, false],
    depth: 1,
    select: "box",
    combine: "replace",
    sameColor: true,
    diagonal: false,
    mask: "inside",
    stamp: null,
    offset: [0, 0, 0],
    axes: [false, false, false],
    flatTip: false,
    even: false,
    centerShape: false,
    evenShape: false,
    equalSides: false,
    projectLine: false,
    taper: false,
    autoDepth: true,
    stampColor: false,
    fillScope: "region",
    useFaceColor: false,
    faceFirst: false,
    clip: true,
  };
}

export function line(a: Point, b: Point, visit: CellVisitor) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    dz = b[2] - a[2];
  const n = Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz));
  if (!n) return visit(...a);
  // Integer numerator ensures identical rounding at half steps in both directions.
  for (let i = 0; i <= n; i++) {
    visit(
      Math.round((a[0] * n + dx * i) / n),
      Math.round((a[1] * n + dy * i) / n),
      Math.round((a[2] * n + dz * i) / n),
    );
  }
}

export function dab(center: Point, brush: Brush, visit: CellVisitor, normal: Point = [0, 0, 1]) {
  const [x, y, z] = center,
    r = brush.radius,
    extra = Number(brush.even ?? false);
  if (!r && !extra) return visit(x, y, z);
  const flat = brush.flatTip ? normal.findIndex(Boolean) : -1;
  const round = brush.tip === "round",
    shift = extra / 2,
    radius2 = (r + shift + 0.25) ** 2;
  const end = r + extra;
  for (let k = flat === 2 ? 0 : -r; k <= (flat === 2 ? 0 : end); k++)
    for (let j = flat === 1 ? 0 : -r; j <= (flat === 1 ? 0 : end); j++)
      for (let i = flat === 0 ? 0 : -r; i <= (flat === 0 ? 0 : end); i++) {
        if (
          round &&
          (flat === 0 ? 0 : (i - shift) ** 2) +
            (flat === 1 ? 0 : (j - shift) ** 2) +
            (flat === 2 ? 0 : (k - shift) ** 2) >
            Math.max(radius2, 0.75)
        )
          continue;
        visit(x + i, y + j, z + k);
      }
}

// Axial mode extrudes the footprint through the selected model axes. Collapse
// repeated projections before expanding them, otherwise a 64³ brush spanning
// three axes could try to emit trillions of copies of the same cells.
function axisStroke(brush: Brush, size: Point, visit: BrushVisitor): BrushVisitor {
  const [a, b, c] = brush.axes ?? [];
  if (!a && !b && !c) return visit;
  const seen = new Set<number>();
  return (x, y, z, index) => {
    if (x < 0 || x >= size[0] || y < 0 || y >= size[1] || z < 0 || z >= size[2]) return;
    const key = (a ? 0 : x) | ((b ? 0 : y) << 8) | ((c ? 0 : z) << 16);
    if (seen.has(key)) return;
    seen.add(key);
    for (let k = c ? 0 : z; k < (c ? size[2] : z + 1); k++)
      for (let j = b ? 0 : y; j < (b ? size[1] : y + 1); j++)
        for (let i = a ? 0 : x; i < (a ? size[0] : x + 1); i++) visit(i, j, k, index);
  };
}
function project(volume: VoxelVolume, x: number, y: number, z: number, normal: Point, build: boolean) {
  const axis = normal.findIndex(Boolean);
  if (axis < 0) return null;
  const p: Vec3 = [x, y, z],
    step = normal[axis];
  p[axis] = step > 0 ? volume.size[axis] - 1 : 0;
  while (volume.contains(...p)) {
    if (volume.get(...p)) {
      if (build) p[axis] += step;
      return volume.contains(...p) ? p : null;
    }
    p[axis] -= step;
  }
  return null;
}

export function reflected(brush: Pick<Brush, "mirror">, size: Point, visit: BrushVisitor): BrushVisitor;
export function reflected(brush: Pick<Brush, "mirror">, size: Point, visit: VoxelWriter): VoxelWriter;
export function reflected(brush: Pick<Brush, "mirror">, size: Point, visit: VoxelWriter): VoxelWriter {
  if (!brush.mirror.some(Boolean)) return visit;
  const [mx, my, mz] = brush.mirror;
  return (x, y, z, color) => {
    const xx = size[0] - 1 - x,
      yy = size[1] - 1 - y,
      zz = size[2] - 1 - z;
    const endX = mx && xx !== x,
      endY = my && yy !== y,
      endZ = mz && zz !== z;
    for (let i = 0; i <= Number(endX); i++)
      for (let j = 0; j <= Number(endY); j++)
        for (let k = 0; k <= Number(endZ); k++) visit(i ? xx : x, j ? yy : y, k ? zz : z, color);
  };
}

// A shape is drawn in the plane of the clicked face. Its depth runs inward
// for an eraser/paint stroke and outward when building geometry.
export function geometryEnds(brush: Brush, start: Point, end: Point, normal: Point): [Point, Point] {
  if (
    !["box", "sphere", "ellipse", "cylinder"].includes(brush.shape) ||
    (!brush.centerShape && !brush.evenShape && !brush.equalSides)
  )
    return [start, end];
  const a: Vec3 = [...start],
    b: Vec3 = [...end];
  const length = Math.max(...end.map((n, i) => (normal[i] ? 0 : Math.abs(n - start[i]))));
  for (let i = 0; i < 3; i++) {
    if (normal[i]) continue;
    const step = end[i] >= start[i] ? 1 : -1;
    const d = brush.equalSides ? length : Math.abs(end[i] - start[i]);
    if (brush.centerShape) {
      a[i] = start[i] - d;
      b[i] = start[i] + d + Number(brush.evenShape);
    } else {
      b[i] = start[i] + step * (d + Number(brush.evenShape && d % 2 === 0));
    }
  }
  return [a, b];
}
export function brushDepth(brush: Brush, start: Point, end: Point) {
  if (brush.shape === "ellipse") return 1;
  if (brush.shape === "sphere" && brush.autoDepth)
    return Math.max(...start.map((n, i) => Math.abs(n - end[i]))) + 1;
  return brush.depth;
}
export function solid(
  brush: Brush,
  start: Point,
  end: Point,
  normal: Point,
  direction: number,
  visit: CellVisitor,
  size: Point = [Infinity, Infinity, Infinity],
) {
  [start, end] = geometryEnds(brush, start, end, normal);
  const axis = normal.findIndex(Boolean);
  if (axis === -1) return;
  const a = (axis + 1) % 3,
    b = (axis + 2) % 3;
  const x0 = Math.min(start[a], end[a]),
    y0 = Math.min(start[b], end[b]);
  const nx = Math.abs(start[a] - end[a]) + 1,
    ny = Math.abs(start[b] - end[b]) + 1;
  const { shape, hollow } = brush;
  const nz = brushDepth(brush, start, end);
  const point: Vec3 = [...start];
  const inside = (x: number, y: number, z: number) => {
    if (x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz) return false;
    if (brush.taper && (shape === "box" || shape === "cylinder")) {
      const t = (nz - z) / nz;
      const dx = Math.abs(2 * x + 1 - nx) / nx,
        dy = Math.abs(2 * y + 1 - ny) / ny;
      return shape === "box" ? Math.max(dx, dy) <= t : dx * dx + dy * dy <= t * t;
    }
    if (shape === "box") return true;
    const d2 = ((2 * x + 1 - nx) / nx) ** 2 + ((2 * y + 1 - ny) / ny) ** 2;
    return d2 + (shape === "sphere" ? ((2 * z + 1 - nz) / nz) ** 2 : 0) <= 1;
  };
  for (let z = 0; z < nz; z++) {
    point[axis] = start[axis] + z * normal[axis] * direction;
    if (point[axis] < 0 || point[axis] >= size[axis]) continue;
    for (let y = Math.max(0, -y0); y < Math.min(ny, size[b] - y0); y++) {
      point[b] = y0 + y;
      for (let x = Math.max(0, -x0); x < Math.min(nx, size[a] - x0); x++) {
        if (!inside(x, y, z)) continue;
        if (
          hollow &&
          (nx <= 1 || (inside(x - 1, y, z) && inside(x + 1, y, z))) &&
          (ny <= 1 || (inside(x, y - 1, z) && inside(x, y + 1, z))) &&
          (nz <= 1 || (inside(x, y, z - 1) && inside(x, y, z + 1))) &&
          (nx > 1 || ny > 1 || nz > 1)
        )
          continue;
        point[a] = x0 + x;
        visit(...point);
      }
    }
  }
}

export function visitBrush(
  { brush, start, end = start, normal, hit, tool, session, face }: BrushContext,
  visit: BrushVisitor,
) {
  const volume = session.active.volume,
    visible = session.doc.visibleVolume;
  const emit = reflected(brush, volume.size, axisStroke(brush, volume.size, visit));
  const build = tool === "add";
  switch (brush.shape) {
    case "line":
    case "voxel": {
      const large = cost(brush, start, end) > 8000;
      const centres: Vec3[] = [];
      line(start, end, (x, y, z) => {
        const cell: Vec3 | null =
          brush.shape === "line" && brush.projectLine
            ? project(visible, x, y, z, normal, build)
            : [x, y, z];
        if (!cell) return;
        if (large) centres.push(cell);
        else dab(cell, brush, emit, normal);
      });
      if (large) sweep(volume.size, brush, normal, centres, axisStroke(brush, volume.size, visit));
      return;
    }
    case "stamp": {
      const stamp = brush.stamp ?? session.clipboard;
      if (!stamp) return;
      const anchor = end.map(
        (n, i) =>
          n +
          brush.offset[i] -
          (normal[i]
            ? normal[i] < 0 === build
              ? stamp.size[i] - 1
              : 0
            : Math.floor(stamp.size[i] / 2)),
      );
      for (const [x, y, z, index] of stamp.cells)
        emit(x + anchor[0], y + anchor[1], z + anchor[2], brush.stampColor ? undefined : index);
      return;
    }
    case "fill": {
      if (!hit) return;
      if (brush.fillScope === "all") {
        const color = volume.get(...hit);
        return volume.forEach((x, y, z, c) => {
          if (c === color) emit(x, y, z);
        });
      }
      if (brush.fillScope === "face")
        return planarFace(volume, visible, hit, normal, brush.sameColor, brush.diagonal, emit);
      const region = connected(volume, hit, brush.sameColor, brush.diagonal);
      visitSelection(region, emit);
      return;
    }
    case "face": {
      if (!hit) return;
      return (face ?? new FaceColumns({ brush, normal, hit, tool, session })).visit(brush.depth, emit);
    }
    default:
      solid(brush, start, end, normal, build ? 1 : -1, emit, volume.size);
  }
}

export function visitWrites(stroke: BrushContext, write: VoxelWriter) {
  const { session, brush, tool, color } = stroke,
    volume = session.active.volume;
  if (!session.editable) return;
  const add = tool === "add" && brush.shape !== "fill";
  const selection = session.selection;
  visitBrush(stroke, (x, y, z, index) => {
    if (!volume.contains(x, y, z)) return;
    if (selection && brush.mask !== "off" && selected(selection, x, y, z) !== (brush.mask === "inside"))
      return;
    const before = volume.get(x, y, z);
    if (add ? before : !before) return;
    const after = tool === "erase" ? 0 : (index ?? color);
    if (before !== after) write(x, y, z, after);
  });
}

export function applyBrush(stroke: BrushContext) {
  const { session } = stroke;
  if (!session.editable) return false;
  const command = session.active.volume.patch((write) => visitWrites(stroke, write));
  if (command && stroke.tool === "paint") command.preservesSelection = true;
  return session.execute(command);
}

// Selection consumes the same shape visitor, but is allowed on locked layers
// and never depends on whether a paint colour happens to match the old colour.
export function visitBrushSelection(stroke: BrushContext, visit: VoxelWriter) {
  const v = stroke.session.active.volume;
  visitBrush(stroke, (x, y, z) => {
    const c = v.get(x, y, z);
    if (c) visit(x, y, z, c);
  });
}
