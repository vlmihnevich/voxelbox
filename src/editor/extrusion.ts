import { mapVec3, type Bounds, type Vec3, type VolumePatch } from "../model/volume.ts";
import type { Layer } from "../model/document.ts";
import type { EditorSession } from "./session.ts";
import { FaceColumns, type FaceEnvelope } from "./face.ts";
import { applyBrush, visitWrites, visitBrushSelection, type BrushContext } from "./brushes.ts";
import { FaceLayers, type FaceStroke } from "./face-layers.ts";
import { Mask, type Selection, type CombineMode, type CellVisitor } from "./mask.ts";
import { columnBits, fullBox } from "./face-bits.ts";

export type FaceMeasure = FaceEnvelope & { delta: Vec3; tool: BrushContext["tool"]; axis: number };
type FacePreview = Pick<EditorSession, "doc" | "active" | "selection" | "selectionVolume">;

const meshBudget = 220000;
const broadFace = 16384;

// A face drag owns one immutable source, one cached traversal, and one
// temporary layer. Neither the project's undo stack nor its autosave should
// ever observe an intermediate mouse position.
export class FaceDraft {
  readonly layer: Layer;
  readonly revision: number;
  readonly selection: Selection | null;
  readonly stroke: FaceStroke;
  readonly face: FaceColumns;
  readonly uniform: number | null;
  readonly canBox: boolean;
  readonly copies: number;
  readonly selecting: boolean;
  preview: FacePreview | null;
  request: number;
  readonly first: number;
  lastDepth?: number;
  result?: FaceMeasure;
  solid: number | null = null;
  mask: Selection | null = null;
  layers?: FaceLayers;
  temporary?: FacePreview;
  patch: VolumePatch | null = null;
  constructor(stroke: BrushContext) {
    const { session: s, brush, tool } = stroke;
    this.layer = s.active;
    this.revision = s.doc.revision;
    this.selection = s.selection;
    const face = new FaceColumns(stroke);
    this.stroke = {
      ...stroke,
      face,
      brush: { ...brush, mirror: [...brush.mirror], axes: [...brush.axes] },
    };
    this.face = face;
    const original = face.columns[0]?.color;
    this.uniform = face.keepColor
      ? face.columns.every((column) => column.color === original)
        ? (original ?? null)
        : null
      : tool === "erase"
        ? 0
        : stroke.color;
    this.canBox =
      face.build &&
      !!this.uniform &&
      (!s.selection || brush.mask === "off") &&
      !brush.axes.some(Boolean);
    this.copies = 1 << brush.mirror.filter(Boolean).length;
    this.selecting = tool === "select";
    this.preview = null;
    this.request = brush.depth;
    this.first = brush.faceFirst ? brush.depth : 0;
  }

  matches(s: EditorSession) {
    return (
      this.stroke.session === s &&
      this.layer === s.active &&
      this.selection === s.selection &&
      this.revision === s.doc.revision &&
      !s.placement &&
      (this.selecting ? s.active.visible : s.editable)
    );
  }

  move(steps: number) {
    const travel = this.face.build ? steps : -steps;
    this.request = this.first ? Math.max(1, this.first + travel) : Math.max(0, travel);
  }

  get depth() {
    return Math.min(this.request, this.face.limit);
  }

  get useLayers() {
    const { brush, face } = this.stroke;
    return (
      !face.simple &&
      this.depth > 0 &&
      (brush.axes.some(Boolean) ||
        (this.canBox && face.columns.length >= broadFace) ||
        this.depth * face.columns.length * this.copies > meshBudget)
    );
  }

  measure(): FaceMeasure {
    const { stroke, face } = this;
    const { session: s, brush, tool } = stroke;
    const depth = this.depth;
    if (this.lastDepth === depth && this.result) return this.result;
    this.lastDepth = depth;
    brush.depth = depth;
    const estimated = face.simple ? face.envelope(depth) : null;
    this.preview = null;
    this.solid = null;
    this.mask = null;
    let count = 0,
      distance = 0,
      range: Bounds | null = null;
    if (
      estimated &&
      (estimated.count > meshBudget ||
        (this.canBox && estimated.count >= broadFace && fullBox(estimated)))
    ) {
      ({ count, distance, range } = estimated);
    } else if (this.useLayers) {
      this.layers ??= new FaceLayers(stroke);
      ({ count, distance, range } = this.layers.measure(depth));
      if (this.selecting) this.mask = this.layers.selectionAt(depth);
      // A small irregular mirrored face still gets the exact mesh.
      if (
        this.canBox &&
        (depth >= this.layers.coveredAt || !fullBox({ count, range })) &&
        depth * face.columns.length * this.copies <= meshBudget
      ) {
        this.preview = this.updateSurface(null);
      }
    } else if (depth > 0 && (estimated?.count ?? 1) > 0) {
      // The mask deduplicates overlapping mirrors. For a normal build or
      // erase we can take the exact totals directly from the column heights.
      const touched = estimated ? null : new Mask(s.doc.size);
      const visit: CellVisitor = (x, y, z) => {
        touched?.add(x, y, z);
        distance = Math.max(distance, face.step);
      };
      if (this.selecting && touched) {
        visitBrushSelection(stroke, visit);
        this.mask = touched.selection();
        range = this.mask;
        count = touched.count;
      } else {
        this.preview = this.updateSurface(touched ? visit : null);
        if (estimated) ({ count, distance, range } = estimated);
        else if (touched) {
          count = touched.count;
          range = touched.selection();
        }
      }
    }
    if (
      this.canBox &&
      !this.preview &&
      depth < (this.layers?.coveredAt ?? Infinity) &&
      fullBox({ count, range })
    )
      this.solid = this.uniform;
    const delta = mapVec3(face.direction, (a) => a * distance || 0);
    this.result = { count, distance, range, delta, tool, axis: face.axis };
    return this.result;
  }

  updateSurface(visit: CellVisitor | null) {
    const { session: s } = this.stroke;
    if (!this.temporary) {
      this.temporary = {
        ...s.doc.previewLayer(this.layer),
        selection: this.selection,
        selectionVolume: s.selectionVolume,
      };
    }
    const { doc, active } = this.temporary;
    const previous = this.patch;
    previous?.undo();
    this.patch = active.volume.patch((set) =>
      visitWrites(this.stroke, (x, y, z, c) => {
        visit?.(x, y, z);
        set(x, y, z, c);
      }),
    );
    this.patch?.redo();
    doc.invalidate([...(previous?.chunks ?? []), ...(this.patch?.chunks ?? [])]);
    return this.temporary;
  }

  commit(s: EditorSession, mode?: CombineMode) {
    if (!this.matches(s) || !this.depth) return false;
    this.stroke.brush.depth = this.depth;
    if (this.selecting) {
      this.measure();
      return this.mask ? s.setSelection(this.mask, mode) : false;
    }
    // Overlapping, differently coloured copies depend on traversal order.
    const large = this.face.simple && this.depth * this.face.columns.length >= broadFace;
    if (this.uniform != null && (this.useLayers || large)) {
      const result = this.measure();
      if (!result.count) return false;
      // After reversing a solid mirrored drag, filling rows of its proven
      // box avoids copying and trimming the previous (larger) volume.
      const layers = this.layers;
      const bits =
        !layers || large || (layers.changes.count > result.count && fullBox(result))
          ? columnBits(this.face, this.depth, result)
          : layers.bits(this.depth);
      const command = this.layer.volume.patchMask(bits, this.uniform);
      if (command && this.stroke.tool === "paint") command.preservesSelection = true;
      return s.execute(command);
    }
    return applyBrush(this.stroke);
  }
}
