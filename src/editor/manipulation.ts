import { isList } from "../model/values.ts";
import {
  mapVec3,
  validSize,
  type Point,
  type Vec3,
  type VolumePatch,
  type Bounds,
} from "../model/volume.ts";
import type { Layer, VoxelDocument } from "../model/document.ts";
import {
  bounds,
  capture,
  extent,
  fits,
  occupiedBounds,
  makeFragment,
  placementCommand,
  placedSelection,
  visitFragment,
  type Fragment,
} from "./region.ts";
import type { EditorSession } from "./session.ts";
import type { Selection } from "./mask.ts";
import type { AxisFlags } from "./brushes.ts";
import { scaleFragment, wrapFragment, shearFragment } from "./transform.ts";
import { rotationSampler } from "./rotation.ts";
import { CropPreview, tileWindow } from "./wrap-crop.ts";

export type ManipulationKind =
  "move" | "rotate" | "scale" | "repeat" | "wrap" | "loop" | "shear" | "resize";
export type Frame = { origin?: Point; mirror?: AxisFlags };
type Preview = { doc: VoxelDocument; active: Layer; selection: null };

const integerVector = (v: unknown): v is Point =>
  isList(v) && v.length === 3 && [0, 1, 2].every((i) => Number.isSafeInteger(v[i]));

function copies(source: Fragment, counts: Point, gaps: Point) {
  const stride = source.size.map((n, i) => n + gaps[i]);
  const size = mapVec3(source.size, (n, i) => n + (counts[i] - 1) * stride[i]);
  if (!validSize(size) || stride.some((n) => n <= 0)) return null;
  return makeFragment(size, source.origin, source.masked, (push) => {
    visitFragment(source, (x, y, z, c) => {
      for (let k = 0; k < counts[2]; k++)
        for (let j = 0; j < counts[1]; j++)
          for (let i = 0; i < counts[0]; i++)
            push(x + i * stride[0], y + j * stride[1], z + k * stride[2], c);
    });
  });
}

// During a manipulation only the temporary document is writable. Changes
// from each drag sample are calculated from the initial indexed fragment.
// Repeated input can never accumulate rounding errors in the geometry.
export class Manipulation {
  readonly session: EditorSession;
  readonly kind: ManipulationKind;
  readonly active: Layer;
  readonly selection: Selection | null;
  readonly revision: number;
  origin: Vec3;
  offset: Vec3;
  mirror: AxisFlags;
  both: boolean;
  gap: Vec3;
  box: Bounds;
  readonly base: Bounds;
  readonly size: Vec3;
  values: Vec3;
  readonly draft: CropPreview | Preview;
  readonly source?: Fragment;
  readonly rotate?: ReturnType<typeof rotationSampler>;
  valid = false;
  changed = false;
  trims = false;
  message = "";
  fragment?: Fragment;
  previewCommand: VolumePatch | null = null;
  trimmed: string[] = [];
  constructor(session: EditorSession, kind: ManipulationKind) {
    const { doc, active, selection } = session;
    this.session = session;
    this.kind = kind;
    this.active = active;
    this.selection = selection;
    this.revision = doc.revision;
    this.origin = [0, 0, 0];
    this.offset = [0, 0, 0];
    this.mirror = [false, false, false];
    this.both = false;
    this.gap = [0, 0, 0];
    const all = bounds(
      [0, 0, 0],
      mapVec3(doc.size, (n) => n - 1),
    );
    const box =
      kind === "resize"
        ? all
        : (selection ?? (kind === "loop" ? all : occupiedBounds([active.volume])));
    if (!box || session.placement || (kind !== "resize" && !session.editable))
      throw Error("Выберите непустой доступный слой или область.");
    this.box = this.base = box;
    this.size = extent(box);
    this.values = ["scale", "resize", "wrap"].includes(kind)
      ? [...this.size]
      : kind === "repeat"
        ? [1, 1, 1]
        : [0, 0, 0];
    if (kind === "resize") {
      this.draft = new CropPreview(doc);
    } else {
      this.source = capture(active.volume, box);
      if (!this.source.cells.length) throw Error("В области нет вокселей.");
      if (kind === "rotate") this.rotate = rotationSampler(this.source);
      this.draft = { ...doc.previewLayer(active), selection: null };
    }
    this.update(this.values);
  }
  matches(session: EditorSession) {
    return (
      session === this.session &&
      session.doc.revision === this.revision &&
      session.active === this.active &&
      (this.kind === "resize" || session.editable) &&
      session.selection === this.selection &&
      !session.placement
    );
  }
  get framed() {
    return this.kind === "wrap" || this.kind === "resize";
  }
  update(values: Point, both = this.both, gap: Point = this.gap, frame: Frame = {}) {
    this.values = [...values];
    this.gap = [...gap];
    this.both = both;
    this.valid = this.changed = this.trims = false;
    this.message = "Проверьте значения и границы модели.";
    const kind = this.kind,
      source = this.source;
    const validValues =
      kind === "rotate"
        ? isList(values) && values.length === 3 && values.every(Number.isFinite)
        : integerVector(values);
    const maxGap = kind === "wrap" ? 256 : 255;
    if (!validValues || !integerVector(gap) || gap.some((n) => n < 0 || n > maxGap)) return false;
    if (this.framed && !this.setFrame(frame)) return false;
    if (kind === "resize") return this.resize(values);
    if (!source) return false;
    let f: Fragment | null = source;
    if (kind === "scale") {
      if (!validSize(values)) return false;
      f = scaleFragment(
        source,
        mapVec3(values, (n, i) => n / this.size[i]),
      );
    } else if (kind === "rotate") {
      if (!this.rotate) return false;
      f = this.rotate(values);
      this.message =
        f && !f.cells.length ? "После поворота нет вокселей." : "Поворот выходит за границы модели.";
    } else if (kind === "repeat") {
      if (!validSize(values)) return false;
      f = copies(source, values, gap);
    } else if (kind === "wrap") {
      if (this.origin.some((n, i) => n < 0 || n + values[i] > this.active.volume.size[i])) {
        this.message = "Узор выходит за границы модели.";
        return false;
      }
      f = tileWindow(source, values, this.origin, gap, this.mirror);
      if (!f.cells.length) this.message = "В рамке нет вокселей узора.";
    } else if (kind === "loop") f = wrapFragment(source, values);
    else if (kind === "shear") {
      for (let axis = 0; axis < 3; axis++)
        if (values[axis]) {
          f = shearFragment(f, axis, values[axis] / 100);
          if (!f) break;
        }
    }
    if (!f?.cells.length) return false;
    if (!this.framed) {
      this.origin = mapVec3(this.base.min, (n, i) =>
        kind === "move"
          ? n + values[i]
          : n + (both || kind === "rotate" ? Math.floor((this.size[i] - f.size[i]) / 2) : 0),
      );
      const last = mapVec3(this.origin, (n, i) => n + f.size[i] - 1);
      this.box = bounds(this.origin, last);
    }
    if (!fits(this.active.volume, f, this.origin)) return false;
    this.fragment = f;
    const { doc, active } = this.draft;
    this.previewCommand?.undo();
    const next =
      (kind === "rotate" || kind === "wrap") && f === source
        ? null
        : placementCommand(active.volume, source, f, this.origin);
    next?.redo();
    doc.invalidate([...(this.previewCommand?.chunks ?? []), ...(next?.chunks ?? [])]);
    this.previewCommand = next;
    this.changed = !!next;
    this.valid = true;
    this.message = next
      ? "Enter — применить · Esc — отменить"
      : "Потяните маркер оси или задайте значения.";
    return true;
  }
  // An explicit origin moves the frame. A numeric resize without an origin
  // retains this offset, avoiding accumulated half-cell rounding on odd sizes.
  setFrame({ origin, mirror = this.mirror }: Frame) {
    if (
      !validSize(this.values) ||
      !isList(mirror) ||
      mirror.length !== 3 ||
      !mirror.every((n) => typeof n === "boolean")
    )
      return false;
    const start = mapVec3(
      this.base.min,
      (n, i) => n + (this.both ? Math.floor((this.size[i] - this.values[i]) / 2) : 0),
    );
    const next = origin === undefined ? mapVec3(start, (n, i) => n + this.offset[i]) : origin;
    if (!integerVector(next) || next.some((n) => n < -255 || n > 255)) return false;
    this.origin = [...next];
    this.offset = mapVec3(next, (n, i) => n - start[i]);
    this.mirror = [...mirror];
    this.box = bounds(
      this.origin,
      mapVec3(this.origin, (n, i) => n + this.values[i] - 1),
    );
    return true;
  }
  resize(size: Point) {
    if (!(this.draft instanceof CropPreview)) return false;
    const { error, trimmed } = this.draft.check(this.box);
    if (error !== undefined) {
      this.message = error;
      return false;
    }
    this.trimmed = trimmed;
    this.trims = !!trimmed.length;
    this.draft.show(this.box, this.trims);
    this.changed =
      size.some((n, i) => n !== this.size[i]) ||
      (this.draft.layers.length > 0 && this.origin.some(Boolean));
    this.valid = true;
    this.message = this.trims ? "Будут обрезаны воксели за рамкой." : "Изменение границ всех слоёв.";
    return true;
  }
  get preview() {
    return this.valid ? this.draft : this.session;
  }
  commit() {
    const s = this.session;
    if (!this.matches(s) || !this.valid || !this.changed) return false;
    if (this.draft instanceof CropPreview)
      return !this.draft.check(this.box).error && s.resize([...this.values], this.trims, this.origin);
    if (!this.source || !this.fragment) return false;
    const ok = s.execute(placementCommand(this.active.volume, this.source, this.fragment, this.origin));
    if (ok && this.selection) s.setSelection(placedSelection(s.doc.size, this.fragment, this.origin));
    return ok;
  }
}
