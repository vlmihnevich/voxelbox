import {
  mapVec3,
  VoxelVolume,
  type Point,
  type Vec3,
  type Voxel,
  type VoxelWriter,
} from "../model/volume.ts";
import type { Layer, VoxelDocument } from "../model/document.ts";
import { batch, propertyChange, type Journal, type Command, type SelectionState } from "./history.ts";
import {
  bounds,
  capture,
  fits,
  boxCommand,
  cellCommand,
  occupiedBounds,
  placedSelection,
  placementCommand,
  wrapPlacement,
  type Fragment,
  type Placement,
} from "./region.ts";
import {
  Mask,
  combine,
  connected,
  grow,
  matching,
  selected,
  type Selection,
  type CombineMode,
} from "./mask.ts";
import { naturalOrder, restoreFragment } from "./indices.ts";
import { LayerSession, validDelta } from "./layers.ts";
import { transformGrid } from "./grid-transform.ts";
import {
  flipFragment,
  rotateFragment,
  scaleFragment,
  repeatFragment,
  shearFragment,
  wrapFragment,
  turnFragment,
  diagonalFragment,
} from "./transform.ts";

type Projection = {
  box: Selection;
  key: string;
  source: VoxelVolume;
  volume: VoxelVolume;
  revision: number;
};

const validColor = (index: number) => Number.isInteger(index) && index >= 1 && index <= 255;

export class EditorSession extends LayerSession {
  #projection: Projection | null = null;
  #placement: Placement | null = null;
  #placementOrder: readonly number[] = naturalOrder;
  clipboard: Fragment | null = null;
  anchor: Vec3 | null = null;
  anchorMode: CombineMode = "replace";
  #replaced: Selection | null = null;
  canModify?: () => boolean;
  prepareEdit?: (command: Command) => Command | null;
  get placement() {
    const p = this.#placement,
      order = this.doc.colorOrder ?? naturalOrder;
    if (p && this.#placementOrder !== order) {
      const same = p.source === p.fragment;
      p.fragment = restoreFragment(p.fragment, this.#placementOrder, order);
      if (p.mode === "move")
        p.source = same ? p.fragment : restoreFragment(p.source, this.#placementOrder, order);
      this.#placementOrder = order;
    }
    return p;
  }
  set placement(value: Placement | null) {
    this.#placement = value;
    this.#placementOrder = this.doc.colorOrder ?? naturalOrder;
  }

  constructor(doc: VoxelDocument, journal?: Journal) {
    super(doc, journal);
    this.clearSelection();
  }
  clearSelection() {
    this.selection = null;
    this.anchor = null;
    this.placement = null;
    this.#projection = null;
  }
  captureSelection(): SelectionState | null {
    return this.selection && { layer: this.active, selection: this.selection };
  }
  // A mask belongs to one layer. Never apply it to another active layer.
  restoreSelection({ layer, selection }: SelectionState) {
    if (layer === this.active) this.setSelection(selection);
  }
  override get editable() {
    return super.editable && (this.canModify?.() ?? true);
  }
  override execute(command: Command | null) {
    if (this.canModify && !this.canModify() && !command?.shared) return false;
    if (command && !command.shared && this.prepareEdit) command = this.prepareEdit(command);
    const changed = super.execute(command);
    if (
      changed &&
      command &&
      !command.shared &&
      this.placement?.mode === "move" &&
      command.chunks?.length !== 0
    )
      this.placement = null;
    return changed;
  }
  setColor(index: number, rgb: number) {
    if (!validColor(index) || !Number.isInteger(rgb) || rgb < 0 || rgb > 0xffffff) return false;
    const patch = propertyChange(this.doc.palette, index, rgb, []);
    return patch ? this.execute({ ...patch, shared: true }) : false;
  }
  write(writes: Iterable<Voxel>) {
    return this.editable && this.execute(cellCommand(this.active.volume, writes));
  }
  patch(writer: (set: VoxelWriter) => void) {
    return this.editable && this.execute(this.active.volume.patch(writer));
  }
  fill(index: number, occupiedOnly = false) {
    if (!this.selection || !this.editable || (!validColor(index) && index !== 0)) return false;
    return this.execute(boxCommand(this.active.volume, this.selection, index, occupiedOnly));
  }
  get selectionVolume() {
    const box = this.selection;
    if (!box || !this.active.visible) return null;
    const key = box.min.join() + ":" + box.max.join();
    const source = this.active.volume;
    const cached = this.#projection;
    if (!cached || cached.box !== box || cached.key !== key || cached.source !== source) {
      const volume = new VoxelVolume(this.doc.size);
      volume.project(source, box);
      this.#projection = { box, source, key, volume, revision: this.doc.revision };
      return volume;
    } else if (cached.revision !== this.doc.revision) {
      cached.volume.project(source, box, this.doc.changedChunks(cached.revision));
      cached.revision = this.doc.revision;
    }
    return cached.volume;
  }
  get selectionCount() {
    return this.selectionVolume?.count ?? 0;
  }
  isSelected(x: number, y: number, z: number) {
    return selected(this.selection, x, y, z);
  }
  setSelection(next: Selection | null, mode: CombineMode = "replace") {
    if (!this.active.visible) return false;
    this.selection = combine(this.doc.size, this.selection, next, mode);
    this.anchor = null;
    this.placement = null;
    this.#projection = null;
    return !!this.selection;
  }
  selectCorner(cell: Point, mode?: CombineMode) {
    if (!this.active.visible || !this.active.volume.contains(...cell)) return false;
    if (this.anchor) return this.selectBox(this.anchor, cell, mode ?? this.anchorMode);
    this.anchorMode = mode ?? "replace";
    this.#replaced = this.selection;
    if (this.anchorMode === "replace") this.selection = null;
    this.anchor = [...cell];
    this.placement = null;
    return true;
  }
  // Abandon an unfinished box and keep the mask it was going to replace.
  cancelCorner() {
    if (!this.anchor) return false;
    this.setSelection(this.selection ?? this.#replaced);
    this.anchor = null;
    return true;
  }
  selectBox(first: Point, last: Point, mode?: CombineMode) {
    const { volume } = this.active;
    if (!volume.contains(...first) || !volume.contains(...last)) return false;
    return this.setSelection(bounds(first, last), mode);
  }
  selectCells(cells: Iterable<Point | Voxel>, mode?: CombineMode) {
    const mask = new Mask(this.doc.size);
    for (const [x, y, z] of cells) mask.add(x, y, z);
    return this.setSelection(mask.selection(), mode);
  }
  selectAll(mode?: CombineMode) {
    return this.setSelection(
      matching(this.active.volume, () => true),
      mode,
    );
  }
  selectColor(index: number, mode?: CombineMode) {
    if (!validColor(index)) return false;
    return this.setSelection(
      matching(this.active.volume, (_x, _y, _z, i) => i === index),
      mode,
    );
  }
  selectConnected(cell: Point, mode: CombineMode = "replace", sameColor = false, diagonal = false) {
    return this.setSelection(connected(this.active.volume, cell, sameColor, diagonal), mode);
  }
  invertSelection() {
    return this.setSelection(matching(this.active.volume, (x, y, z) => !this.isSelected(x, y, z)));
  }
  growSelection(delta = 1) {
    if (!Number.isInteger(delta) || Math.abs(delta) > 256 || !delta || !this.selection) return false;
    let next: Selection | null = this.selection;
    for (let i = 0; i < Math.abs(delta) && next; i++) {
      const grown = grow(this.active.volume, next, delta > 0);
      if (grown?.mask.count === next.mask?.count && next.mask) break;
      next = grown;
    }
    return this.setSelection(next);
  }
  fragment() {
    if (!this.active.visible || !this.selection) return null;
    const fragment = capture(this.active.volume, this.selection);
    return fragment.cells.length ? fragment : null;
  }
  copy(cut = false) {
    if (cut && !this.editable) return false;
    const f = this.fragment();
    if (!f) return false;
    this.clipboard = f;
    return !cut || this.removeSelection(f);
  }
  removeSelection(fragment?: Fragment) {
    if (!this.editable) return false;
    const done = fragment
      ? this.execute(placementCommand(this.active.volume, fragment))
      : this.fill(0, true);
    if (done) this.clearSelection();
    return done;
  }
  beginDrag(cell: Point | null, cyclic = false) {
    if (!this.editable || this.placement || !cell) return false;
    const owner = this.doc.owner(cell);
    if (this.selection) {
      if (owner !== this.active || !this.isSelected(...cell)) return false;
      return this.beginPlacement("move", cyclic);
    }
    const targets = this.targets;
    if (!owner || !targets.includes(owner) || targets.some((l) => !l.visible || l.locked)) return false;
    // A single ghost shows the visible union. Commit still translates each
    // original volume independently, preserving hidden overlaps between layers.
    const volumes = targets.map((l) => l.volume);
    const box = occupiedBounds(volumes);
    if (!box) return false;
    const volume = volumes.length === 1 ? volumes[0] : new VoxelVolume(this.doc.size);
    if (volumes.length > 1) volume.compose(volumes);
    const fragment = capture(volume, box);
    if (cyclic) fragment.cyclic = true;
    this.anchor = null;
    this.placement = {
      mode: "move",
      fragment,
      source: fragment,
      origin: [...fragment.origin],
      targets,
    };
    return true;
  }
  beginPlacement(mode: Placement["mode"], cyclic = false) {
    if (!this.editable || !["move", "paste", "duplicate"].includes(mode)) return false;
    const fragment = mode === "paste" ? this.clipboard : this.fragment();
    if (!fragment) return false;
    if (cyclic && mode === "move") fragment.cyclic = true;
    const origin: Vec3 = [...fragment.origin];
    if (
      mode === "duplicate" &&
      fits(this.active.volume, fragment, [origin[0] + fragment.size[0], origin[1], origin[2]])
    )
      origin[0] += fragment.size[0];
    this.placement =
      mode === "move"
        ? { mode, fragment, origin, source: fragment }
        : { mode, fragment, origin, source: null };
    this.anchor = null;
    return true;
  }
  transformPlacement(axis: number, action: "rotate" | "flip", turns = 1) {
    const p = this.placement;
    if (!p || !this.editable) return false;
    const transform = action === "rotate" ? rotateFragment : action === "flip" ? flipFragment : null;
    const result = transform?.(p.fragment, axis, turns);
    if (!result) return false;
    p.fragment = result;
    return true;
  }
  commitPlacement() {
    const p = this.placement;
    if (!p || !this.editable || !fits(this.active.volume, p.fragment, p.origin)) return false;
    if (p.targets) {
      const targets = this.targets;
      if (targets.length !== p.targets.length || p.targets.some((l, i) => l !== targets[i]))
        return false;
      const shift = mapVec3(p.origin, (n, i) => n - p.source.origin[i]);
      if (!shift.some(Boolean)) {
        this.placement = null;
        return true;
      }
      return p.fragment.cyclic ? this.#cycleLayers(targets, shift) : this.moveLayers(shift);
    }
    const { fragment, origin } = wrapPlacement(this.doc.size, p.fragment, p.origin);
    this.execute(placementCommand(this.active.volume, p.source, fragment, origin));
    this.setSelection(placedSelection(this.doc.size, fragment, origin));
    return true;
  }
  #cycleLayers(targets: Layer[], shift: Vec3) {
    if (targets.some((l) => !l.visible || l.locked)) return false;
    const { size } = this.doc;
    const grid = bounds(
      [0, 0, 0],
      mapVec3(size, (n) => n - 1),
    );
    const command = batch(
      targets.map(({ volume }) => {
        const source = capture(volume, grid);
        const { fragment, origin } = wrapPlacement(size, { ...source, cyclic: true }, shift);
        return placementCommand(volume, source, fragment, origin);
      }),
    );
    this.execute(command);
    this.clearSelection();
    return true;
  }
  #transform(fn: (source: Fragment) => Fragment | null, delta: Point = [0, 0, 0], domain?: Selection) {
    if (!this.editable || this.placement) return false;
    const volume = this.active.volume;
    const box = this.selection ?? domain ?? occupiedBounds([volume]);
    if (!box) return false;
    const source = capture(volume, box);
    if (!source.cells.length) return false;
    const transformed = fn(source);
    const origin = mapVec3(source.origin, (n, i) => n + delta[i]);
    if (!transformed?.cells.length || !fits(volume, transformed, origin)) return false;
    const changed = this.execute(placementCommand(volume, source, transformed, origin));
    if (this.selection) this.setSelection(placedSelection(this.doc.size, transformed, origin));
    return changed;
  }
  move(delta: Point) {
    if (!validDelta(delta)) return false;
    if (this.placement) {
      this.placement.origin = mapVec3(this.placement.origin, (n, i) => n + delta[i]);
      return true;
    }
    return this.selection ? this.#transform((f) => f, delta) : this.moveLayers(delta);
  }
  rotate(axis: number, turns = 1, magic = false) {
    if (magic) return transformGrid(this, { kind: "rotate", axis, turns });
    return this.#transform((f) => rotateFragment(f, axis, turns));
  }
  rotateDegrees(axis: number, degrees: number, magic = false) {
    if (magic) return transformGrid(this, { kind: "angle", axis, degrees });
    return this.#transform((f) => turnFragment(f, axis, degrees));
  }
  shear(axis: number, first: number, second = 0, magic = false) {
    if (magic) return transformGrid(this, { kind: "shear", axis, first, second });
    return this.#transform((f) => shearFragment(f, axis, first, second));
  }
  diagonal(axis: number, magic = false) {
    if (magic) return transformGrid(this, { kind: "diagonal", axis });
    return this.#transform((f) => diagonalFragment(f, axis));
  }
  loop(delta: Point) {
    if (!validDelta(delta)) return false;
    const domain: Selection = { min: [0, 0, 0], max: mapVec3(this.doc.size, (n) => n - 1) };
    return this.#transform((f) => wrapFragment(f, delta), [0, 0, 0], domain);
  }
  flip(axis: number, magic = false) {
    if (magic) return transformGrid(this, { kind: "flip", axis });
    return this.#transform((f) => flipFragment(f, axis));
  }
  scale(factor: number | Point, magic = false) {
    if (magic) {
      const factors: Point = typeof factor === "number" ? [factor, factor, factor] : factor;
      return transformGrid(this, { kind: "scale", factors });
    }
    return this.#transform((f) => scaleFragment(f, factor));
  }
  override scaleModel(double: boolean, magic = false) {
    if (magic && this.selection)
      return double ? this.scale(2, true) : transformGrid(this, { kind: "half" });
    return super.scaleModel(double, magic);
  }
  repeat(axis: number, count: number, magic = false) {
    if (magic) {
      if (![0, 1, 2].includes(axis)) return false;
      const factors: Vec3 = [1, 1, 1];
      factors[axis] = count;
      return transformGrid(this, { kind: "repeat", factors });
    }
    return this.#transform((f) => repeatFragment(f, axis, count));
  }
}
