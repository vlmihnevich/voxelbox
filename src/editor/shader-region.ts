import type { Bounds, Vec3, VoxelWriter } from "../model/volume.ts";
import type { Layer, VoxelDocument } from "../model/document.ts";
import { Mask, selected, type Selection, type CombineMode } from "./mask.ts";
import { reflected, type AxisFlags, type MaskMode } from "./brushes.ts";
import type { FilterData } from "./filters.ts";
import type { EditorSession } from "./session.ts";
import { extent } from "./region.ts";

function permitted(selection: Selection | null, mode: MaskMode, x: number, y: number, z: number) {
  if (!selection || mode === "off") return true;
  return selected(selection, x, y, z) === (mode === "inside");
}

// The shader sees a local volume, not the entire model. An immutable snapshot
// crosses the worker boundary. Its output can be committed either as a voxel
// command or as a non-destructive region selection.
export class ShaderRegion {
  readonly session: EditorSession;
  readonly box: Bounds;
  readonly mode: MaskMode;
  readonly active: Layer;
  readonly selection: Selection | null;
  readonly revision: number;
  readonly mirror: AxisFlags;
  readonly data: FilterData & { origin: Vec3 };
  preview?: ReturnType<VoxelDocument["previewLayer"]>;
  write?: (set: VoxelWriter) => void;
  changed = false;
  result?: Mask;
  constructor(
    session: EditorSession,
    box: Bounds,
    mode: MaskMode = "inside",
    mirror: AxisFlags = [false, false, false],
  ) {
    this.session = session;
    this.box = box;
    this.mode = mode;
    this.active = session.active;
    this.selection = session.selection;
    this.revision = session.doc.revision;
    this.mirror = [...mirror];
    const volume = this.active.volume;
    if (
      !volume.contains(...box.min) ||
      !volume.contains(...box.max) ||
      box.min.some((v, i) => v > box.max[i])
    )
      throw Error("Проверьте границы области шейдера.");
    const size = extent(box),
      [w, h, d] = size,
      [a, b, c] = box.min;
    const source = new Uint8Array(w * h * d);
    volume.forEach((x, y, z, index) => {
      source[x - a + w * (y - b + h * (z - c))] = index;
    }, box);
    this.data = { source, size, mask: null, origin: [a, b, c] };
    if (this.selection && mode !== "off") {
      const mask = (this.data.mask = new Uint8Array(source.length));
      let i = 0;
      for (let z = c; z < c + d; z++)
        for (let y = b; y < b + h; y++)
          for (let x = a; x < a + w; x++) mask[i++] = Number(permitted(this.selection, mode, x, y, z));
    }
  }
  matches(s: EditorSession) {
    return (
      this.session === s &&
      this.revision === s.doc.revision &&
      this.active === s.active &&
      this.selection === s.selection &&
      !s.placement &&
      !s.inStroke
    );
  }
  prepare(before: Uint8Array, after: Uint8Array) {
    const s = this.session;
    if (!this.matches(s)) throw Error("Модель изменилась. Повторите расчёт.");
    const {
      size: [w, h, d],
      origin: [a, b, c],
    } = this.data;
    if (before.length !== w * h * d || before.length !== after.length)
      throw Error("Некорректный ответ шейдера.");
    const result = new Mask(s.doc.size);
    this.preview = s.doc.previewLayer(s.active);
    const mirrored = this.mirror.some(Boolean);
    this.write = (set) => {
      const put = reflected({ mirror: this.mirror }, s.doc.size, (x, y, z, index: number) => {
        if (!permitted(this.selection, this.mode, x, y, z)) return;
        set(x, y, z, index);
      });
      let i = 0;
      for (let z = c; z < c + d; z++)
        for (let y = b; y < b + h; y++)
          for (let x = a; x < a + w; x++, i++) {
            if (before[i] === after[i]) continue;
            if (mirrored && !permitted(this.selection, this.mode, x, y, z)) continue;
            put(x, y, z, after[i]);
          }
    };
    const command = this.preview.active.volume.patch(this.write);
    command?.redo();
    if (command) this.preview.doc.invalidate(command.chunks);
    this.changed = !!command;
    const mark = reflected({ mirror: this.mirror }, s.doc.size, (x, y, z) => {
      if (permitted(this.selection, this.mode, x, y, z)) result.add(x, y, z);
    });
    let i = 0;
    for (let z = c; z < c + d; z++)
      for (let y = b; y < b + h; y++)
        for (let x = a; x < a + w; x++, i++) if (after[i] !== 0) mark(x, y, z);
    this.result = result;
    return this;
  }
  commit(s: EditorSession, asMask = false, combine: CombineMode = "replace") {
    if (!this.matches(s) || !this.result || !this.write) return false;
    if (asMask) return s.setSelection(this.result.selection(), combine);
    return this.changed && s.patch(this.write);
  }
}
