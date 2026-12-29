import { validDelta } from "./layers.ts";
import {
  mapVec3,
  validSize,
  VoxelVolume,
  type Bounds,
  type Vec3,
  type Point,
  type VolumePatch,
} from "../model/volume.ts";
import type { Layer, VoxelDocument } from "../model/document.ts";
import {
  applyBrush,
  geometryEnds,
  visitBrushSelection,
  visitWrites,
  type Brush,
  type BrushContext,
} from "./brushes.ts";
import { combine, Mask, type Selection, type CombineMode } from "./mask.ts";
import type { EditorSession } from "./session.ts";
import { BoxRows, useRows } from "./box-rows.ts";
import { bounds, extent } from "./region.ts";

export type BoxStroke = BrushContext & { area?: boolean };
type Source = BoxStroke & { end: Point };
type Preview = {
  doc: VoxelDocument;
  active: Layer;
  selection?: Selection | null;
  selectionVolume?: VoxelVolume | null;
};

function equal(
  a: Point | Uint32Array | readonly boolean[],
  b: Point | Uint32Array | readonly boolean[],
) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

// The initial stroke can be centred, clipped or drawn in reverse. Retain
// its original footprint on the first preview and on return to that state.
function initialBox({ brush, start, end, tool, normal, session, area }: Source): {
  box: Bounds;
  direction: number;
  raw?: Bounds;
} {
  if (area) return { box: bounds(start, end), direction: 3 };
  const [a, b] = geometryEnds(brush, start, end, normal);
  const axis = normal.findIndex(Boolean);
  if (axis < 0) throw Error("Выберите грань блока.");
  const sign = normal[axis] * (tool === "add" ? 1 : -1);
  const opposite: Vec3 = [...b];
  opposite[axis] = a[axis] + sign * (brush.depth - 1);
  const clip = (p: Point) => mapVec3(p, (n, i) => Math.max(0, Math.min(n, session.doc.size[i] - 1)));
  return {
    box: bounds(clip(a), clip(opposite)),
    raw: bounds(a, opposite),
    direction: sign * (axis + 1),
  };
}

// Face handles operate on the actual extents. Centre/even/equal modifiers
// have already been accounted for when converting the first drag to a box.
function asStroke(source: Source, box: Bounds, direction: number): Source {
  const axis = Math.abs(direction) - 1;
  const start: Vec3 = [...box.min],
    end: Vec3 = [...box.max],
    normal: Vec3 = [0, 0, 0];
  start[axis] = end[axis] = direction > 0 ? box.min[axis] : box.max[axis];
  normal[axis] = Math.sign(direction) * (source.tool === "add" ? 1 : -1);
  const brush = {
    ...source.brush,
    centerShape: false,
    evenShape: false,
    equalSides: false,
    depth: box.max[axis] - box.min[axis] + 1,
  };
  return { ...source, brush, start, end, normal };
}

function sameSelection(a: Selection | null, b: Selection | null) {
  if (!a || !b) return a === b;
  if (!equal(a.min, b.min) || !equal(a.max, b.max) || !!a.mask !== !!b.mask) return false;
  return !a.mask || (a.mask.count === b.mask?.count && equal(a.mask.bits, b.mask.bits));
}

// A box uses the J manipulator's local timeline, but its payload is an
// uncommitted brush stroke. No occupied source is needed to start building.
export class BoxDraft {
  readonly kind = "box";
  readonly framed = true;
  readonly session: EditorSession;
  readonly active: Layer;
  readonly selection: Selection | null;
  readonly anchor: Vec3 | null;
  readonly revision: number;
  readonly selecting: boolean;
  readonly mode: CombineMode;
  both: boolean;
  gap: Vec3;
  readonly source: Source;
  stroke: Source;
  declare readonly raw?: Bounds;
  readonly base: Bounds;
  box: Bounds;
  direction: number;
  readonly initialDirection: number;
  origin: Vec3;
  readonly size: Vec3;
  values: Vec3;
  readonly temporary: Preview;
  valid = false;
  changed = false;
  message = "";
  bits: Uint32Array | null = null;
  rows?: BoxRows;
  index = 0;
  patch: VolumePatch | null = null;
  constructor(stroke: BoxStroke, mode: CombineMode = "replace") {
    const { session, brush, tool } = stroke;

    this.session = session;
    this.active = session.active;
    this.selection = session.selection;
    this.anchor = session.anchor;
    this.revision = session.doc.revision;
    this.selecting = tool === "select";
    this.mode = mode;
    this.both = false;
    this.gap = [0, 0, 0];
    this.source = {
      ...stroke,
      start: [...stroke.start],
      end: [...(stroke.end ?? stroke.start)],
      normal: stroke.normal ? [...stroke.normal] : [0, 0, 0],
      brush: { ...brush, mirror: [...brush.mirror], axes: [...brush.axes] },
    };
    this.stroke = this.source;
    if (!this.matches(session)) throw Error("Слой недоступен для этой операции.");
    const { box, raw, direction } = initialBox(this.source);
    if (raw) this.raw = raw;
    this.base = this.box = box;
    this.direction = this.initialDirection = direction;
    this.origin = [...box.min];
    this.size = this.values = extent(box);
    this.temporary = this.selecting
      ? { doc: session.doc, active: session.active }
      : session.doc.previewLayer(this.active);
    this.update(this.size);
  }

  matches(session: EditorSession) {
    return (
      this.session === session &&
      this.active === session.active &&
      this.selection === session.selection &&
      this.anchor === session.anchor &&
      this.revision === session.doc.revision &&
      !session.placement &&
      (this.selecting ? session.active.visible : session.editable)
    );
  }

  sync(brush: Brush, color: number) {
    if (this.source.area) return false;
    const b = this.source.brush;
    if (
      this.source.color === color &&
      b.mask === brush.mask &&
      b.hollow === brush.hollow &&
      b.taper === brush.taper &&
      equal(b.mirror, brush.mirror) &&
      equal(b.axes, brush.axes)
    )
      return false;
    this.source.color = color;
    Object.assign(b, {
      mask: brush.mask,
      hollow: brush.hollow,
      taper: brush.taper,
      mirror: [...brush.mirror],
      axes: [...brush.axes],
    });
    if (this.valid) this.update(this.values, this.both, this.gap, { origin: this.origin });
    return true;
  }

  update(
    values: Point,
    both = this.both,
    _gap: Point = this.gap,
    { origin, direction = this.direction }: { origin?: Point; direction?: number } = {},
  ) {
    this.values = [...values];
    this.valid = this.changed = false;
    this.message = "Проверьте размер и начало блока.";
    if (!this.matches(this.session)) return false;
    if (!validSize(values) || !Number.isInteger(direction) || !direction || Math.abs(direction) > 3)
      return false;
    const previous = extent(this.box);
    if (origin === undefined) {
      origin = mapVec3(this.box.min, (n, i) => {
        const change = previous[i] - values[i];
        if (both)
          return (
            n +
            Math.floor((this.size[i] - values[i]) / 2) -
            Math.floor((this.size[i] - previous[i]) / 2)
          );
        return direction === -(i + 1) ? n + change : n;
      });
    }
    if (
      !validDelta(origin) ||
      values.some((n, i) => origin[i] < 0 || n + origin[i] > this.session.doc.size[i])
    ) {
      this.message = "Блок выходит за границы модели.";
      return false;
    }
    this.both = both;
    this.direction = direction;
    this.origin = [...origin];
    this.box = bounds(
      origin,
      mapVec3(origin, (n, i) => n + values[i] - 1),
    );
    const original =
      equal(this.origin, this.base.min) &&
      equal(this.size, values) &&
      this.direction === this.initialDirection;
    this.stroke =
      original || this.source.area ? this.source : asStroke(this.source, this.box, this.direction);
    this.bits = null;
    if (!this.source.area && useRows(this.session.doc.size, values, this.stroke.brush)) {
      this.rows ??= new BoxRows(this.session);
      this.bits = this.rows.writes(
        original && this.raw ? this.raw : this.box,
        this.stroke.brush,
        this.stroke.tool,
      );
    }
    if (this.selecting) this.previewSelection();
    else this.previewEdit();
    this.valid = true;
    this.message = this.changed
      ? "Стрелка — сдвиг · Квадрат — размер"
      : "Без изменений. Передвиньте рамку или измените размер.";
    return true;
  }

  previewSelection() {
    const temp = this.temporary;
    let target: Selection | null = this.box;
    if (!this.source.area) {
      const mask = new Mask(temp.doc.size);
      const bits = this.bits;
      if (bits) {
        const [w, h] = temp.doc.size;
        this.active.volume.forEach((x, y, z) => {
          const i = x + w * (y + h * z);
          if (bits[i >>> 5] & (1 << (i & 31))) mask.add(x, y, z);
        });
      } else visitBrushSelection(this.stroke, (x, y, z) => mask.add(x, y, z));
      target = mask.selection();
    }
    const selection = combine(temp.doc.size, this.selection, target, this.mode);
    temp.selection = selection;
    temp.selectionVolume = selection ? new VoxelVolume(temp.doc.size) : null;
    if (selection) temp.selectionVolume?.project(this.active.volume, selection);
    this.changed = !sameSelection(selection, this.selection);
  }

  previewEdit() {
    const { doc, active } = this.temporary;
    const { tool, color } = this.stroke;
    const previous = this.patch;
    previous?.undo();
    this.index = tool === "erase" ? 0 : color;
    this.patch = this.bits
      ? active.volume.patchMask(this.bits, this.index)
      : active.volume.patch((set) => visitWrites(this.stroke, set));
    this.patch?.redo();
    doc.invalidate([...(previous?.chunks ?? []), ...(this.patch?.chunks ?? [])]);
    this.changed = !!this.patch;
  }

  get preview() {
    return this.valid ? this.temporary : this.session;
  }
  commit() {
    const s = this.session;
    if (!this.valid || !this.changed || !this.matches(s)) return false;
    if (this.selecting) {
      s.setSelection(this.temporary.selection ?? null);
      return true;
    }
    if (this.bits) {
      const command = this.active.volume.patchMask(this.bits, this.index);
      if (command && this.source.tool === "paint") command.preservesSelection = true;
      return s.execute(command);
    }
    return applyBrush(this.stroke);
  }
}
