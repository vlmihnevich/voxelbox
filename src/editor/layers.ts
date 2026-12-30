import { names, shownName } from "../model/names.ts";
import { halve } from "./grid-transform.ts";
import { isList } from "../model/values.ts";
import { mapVec3, VoxelVolume, validSize, type Point } from "../model/volume.ts";
import { layer, type Layer, type VoxelDocument } from "../model/document.ts";
import { occupiedBounds, extent, type Placement } from "./region.ts";
import { History, propertyChange, batch, type Journal, type Command } from "./history.ts";
import { Mask, type Selection } from "./mask.ts";

type Isolation = { layer: Layer; previous: Map<Layer, boolean> };
type LayerMode = "replace" | "toggle" | "range";

export function validDelta(delta: unknown): delta is Point {
  return (
    isList(delta) && delta.length === 3 && [0, 1, 2].every((axis) => Number.isInteger(delta[axis]))
  );
}
const editable = (l: Layer) => l.visible && !l.locked;
const cost = (volume: VoxelVolume) => volume.allocatedChunks * 608;

// Insert before remaining[slot]. Only the uppermost visible unselected
// voxel at each position can compete with the merged index. Compare these
// two indices to the original composition to bound the legal insertion slots.
function mergeSlot(
  doc: VoxelDocument,
  remaining: Layer[],
  merged: VoxelVolume,
  bottom: number,
  top: number,
) {
  if (bottom === top || !merged.count) return top;
  let low = bottom,
    high = top,
    original: VoxelVolume | undefined;
  const covered = new Mask(doc.size);
  const box = occupiedBounds([merged]);
  for (let i = remaining.length - 1; i >= bottom; i--) {
    const { volume, visible } = remaining[i];
    if (!visible || !volume.count) continue;
    // Entries above the selection still occlude lower layers. Matching
    // indices also occlude lower layers, but impose no ordering constraint.
    function compare(x: number, y: number, z: number, other: number, result: number) {
      if (!other || !result || !covered.add(x, y, z) || i >= top || other === result) return;
      original ??= doc.visibleVolume;
      if (original.get(x, y, z) === result) low = Math.max(low, i + 1);
      else high = Math.min(high, i);
    }
    if (volume.count < merged.count)
      volume.forEach((x, y, z, c) => compare(x, y, z, c, merged.get(x, y, z)), box);
    else merged.forEach((x, y, z, c) => compare(x, y, z, volume.get(x, y, z), c));
    if (low > high) return -1;
    if (covered.count === merged.count) break;
  }
  return high;
}

export function recolorCommand(targets: readonly Layer[], index: number) {
  if (!Number.isInteger(index) || index < 1 || index > 255 || !targets.every(editable)) return null;
  return batch(
    targets.map(({ volume }) =>
      volume.patch((set) => {
        volume.forEach((x, y, z, old) => {
          if (index !== old) set(x, y, z, index);
        });
      }),
    ),
  );
}

export abstract class LayerSession extends History<VoxelDocument> {
  adjustPivot?: (delta: Point) => Command | null;
  active: Layer;
  selectedLayers: Set<Layer>;
  rangeAnchor: Layer;
  isolation: Isolation | null = null;
  mergeError: string | null = null;
  selection: Selection | null = null;
  abstract get placement(): Placement | null;
  abstract set placement(value: Placement | null);
  abstract clearSelection(): void;
  constructor(doc: VoxelDocument, journal?: Journal) {
    super(doc, journal);
    const active = doc.layers.at(-1);
    if (!active) throw Error("В документе нет слоёв.");
    this.active = active;
    this.selectedLayers = new Set([this.active]);
    this.rangeAnchor = this.active;
  }
  get editable() {
    return editable(this.active);
  }
  get soloLayer() {
    return this.isolation?.layer ?? null;
  }
  get targets() {
    return this.doc.layers.filter((l) => this.selectedLayers.has(l));
  }
  selectLayer(l: Layer, mode: LayerMode = "replace") {
    const layers = this.doc.layers;
    if (!layers.includes(l)) return false;
    if (mode === "toggle") {
      if (this.selectedLayers.has(l)) {
        if (this.selectedLayers.size === 1) return false;
        this.selectedLayers.delete(l);
        if (l === this.active) l = this.targets.at(-1) ?? this.active;
        else l = this.active;
      } else this.selectedLayers.add(l);
    } else if (mode === "range") {
      const a = layers.indexOf(this.rangeAnchor),
        b = layers.indexOf(l);
      this.selectedLayers = new Set(layers.slice(Math.min(a, b), Math.max(a, b) + 1));
    } else this.selectedLayers = new Set([l]);
    if (mode !== "range") this.rangeAnchor = l;
    this.active = l;
    this.clearSelection();
    return true;
  }
  setLayers(next: Layer[], active: Layer, selected = [active]) {
    if (!next.includes(active)) return false;
    const old = this.doc.layers,
      previous = this.active,
      oldSelection = this.targets;
    const isolation = this.isolation;
    const temporary = isolation && new Map(old.map((l) => [l, l.visible]));
    const apply = (layers: Layer[], current: Layer, picked: Layer[], solo: Isolation | null) => {
      if (isolation && temporary) {
        const visible = solo ? temporary : isolation.previous;
        for (const l of layers) l.visible = visible.get(l) ?? l.visible;
      }
      this.doc.layers = layers;
      this.active = this.rangeAnchor = current;
      this.selectedLayers = new Set(picked);
      this.isolation = solo;
      this.clearSelection();
    };
    const removed = old.filter((l) => !next.includes(l));
    return this.execute({
      bytes: removed.reduce((total, l) => total + cost(l.volume), 256),
      redo: () => apply(next, active, selected, null),
      undo: () => apply(old, previous, oldSelection, isolation),
    });
  }
  addLayer(copy = false) {
    const layers = this.doc.layers;
    const fresh = copy
      ? this.targets.map((l) => layer(shownName(l) + names().layerCopy, l.volume.clone()))
      : [layer(names().layer + " " + (layers.length + 1), new VoxelVolume(this.doc.size))];
    const after = copy ? (this.targets.at(-1) ?? this.active) : this.active;
    return this.setLayers(
      layers.toSpliced(layers.indexOf(after) + 1, 0, ...fresh),
      fresh[fresh.length - 1],
      fresh,
    );
  }
  removeLayer() {
    if (this.targets.some((l) => l.locked)) return false;
    const layers = this.doc.layers,
      at = layers.indexOf(this.active);
    const next = layers.filter((l) => !this.selectedLayers.has(l));
    if (!next.length) return false;
    return this.setLayers(next, next[Math.min(at, next.length - 1)]);
  }
  reorder(delta: number) {
    if (!Number.isInteger(delta) || !delta) return false;
    const layers = this.doc.layers,
      next = new Array<Layer>(layers.length),
      targets = this.targets;
    for (const l of targets) {
      const i = layers.indexOf(l) + delta;
      if (l.locked || i < 0 || i >= layers.length) return false;
      next[i] = l;
    }
    let cursor = 0;
    for (const l of layers) {
      if (this.selectedLayers.has(l)) continue;
      while (next[cursor]) cursor++;
      next[cursor] = l;
    }
    return this.setLayers(next, this.active, targets);
  }
  rename(name: string) {
    return !!name.trim() && this.execute(propertyChange(this.active, "name", name.trim(), []));
  }
  toggle(l = this.active) {
    if (!this.doc.layers.includes(l)) return false;
    const result = this.execute(
      batch([propertyChange(l, "visible", !l.visible), propertyChange(this, "isolation", null, [])]),
    );
    if (l === this.active) this.clearSelection();
    return result;
  }
  lock(l = this.active) {
    if (!this.doc.layers.includes(l)) return false;
    if (l === this.active) this.placement = null;
    return this.execute(propertyChange(l, "locked", !l.locked, []));
  }
  solo(l = this.active) {
    const layers = this.doc.layers;
    if (!layers.includes(l)) return false;
    const previous = this.isolation?.previous ?? new Map(layers.map((v) => [v, v.visible]));
    const restore = this.soloLayer === l;
    const changes = layers.map((v) =>
      propertyChange(v, "visible", restore ? (previous.get(v) ?? v.visible) : v === l),
    );
    if (!changes.some(Boolean) && !this.isolation) return false;
    changes.push(propertyChange(this, "isolation", restore ? null : { layer: l, previous }, []));
    this.clearSelection();
    return this.execute(batch(changes));
  }
  mergeLayers() {
    this.mergeError = null;
    const layers = this.doc.layers,
      targets = this.targets;
    if (targets.length === 1) {
      const at = layers.indexOf(this.active);
      if (!at) return false;
      targets.unshift(layers[at - 1]);
    }
    if (!targets.every(editable)) return false;
    const volume = new VoxelVolume(this.doc.size);
    volume.compose(targets.map((l) => l.volume));
    const chosen = new Set(targets);
    const next = layers.filter((l) => !chosen.has(l));
    const bottom = layers.indexOf(targets[0]);
    const top = layers.indexOf(targets[targets.length - 1]) + 1 - targets.length;
    const slot = mergeSlot(this.doc, next, volume, bottom, top);
    if (slot < 0) {
      this.mergeError = "Слияние изменит видимые цвета. Выберите соседние слои.";
      return false;
    }
    const merged = layer(targets[0].name, volume);
    next.splice(slot, 0, merged);
    return this.setLayers(next, merged);
  }
  recolorLayer(index: number) {
    const action = recolorCommand(this.targets, index);
    if (action) action.preservesSelection = true;
    return this.execute(action);
  }
  moveLayers(delta: Point) {
    const targets = this.targets;
    if (!validDelta(delta) || !delta.some(Boolean) || !targets.every(editable)) return false;
    const box = occupiedBounds(targets.map((l) => l.volume));
    if (!box || delta.some((n, i) => n + box.min[i] < 0 || n + box.max[i] >= this.doc.size[i]))
      return false;
    const [a, b, c] = delta;
    const command = batch(
      targets.map(({ volume }) =>
        volume.patch((set) => {
          volume.forEach((x, y, z) => set(x, y, z, 0));
          volume.forEach((x, y, z, index) => set(x + a, y + b, z + c, index));
        }),
      ),
    );
    if (!this.execute(command)) return false;
    this.clearSelection();
    return true;
  }
  fit() {
    const box = occupiedBounds(this.doc.layers.map((l) => l.volume));
    return !!box && this.resize(extent(box), false, box.min);
  }
  crop() {
    return !!this.selection && this.resize(extent(this.selection), true, this.selection.min);
  }
  scaleModel(double: boolean, fromContent = false) {
    const size = mapVec3(this.doc.size, (n) => (double ? n * 2 : Math.ceil(n / 2)));
    if (
      !validSize(size) ||
      size.every((n, i) => n === this.doc.size[i]) ||
      this.doc.layers.some((l) => l.locked && l.volume.count)
    )
      return false;
    const changes: (Command | null)[] = [];
    let bytes = 0;
    const low = !double && fromContent && occupiedBounds(this.doc.layers.map((l) => l.volume));
    const offset: Point = low ? mapVec3(low.min, (n) => n & 1) : [0, 0, 0];
    for (const l of this.doc.layers) {
      const next = new VoxelVolume(size);
      if (!double)
        halve(l.volume, offset, size, [0, 0, 0], (x, y, z, index) => next.set(x, y, z, index));
      else
        l.volume.forEach((x, y, z, index) => {
          for (let i = 0; i < 8; i++)
            next.set(x * 2 + (i & 1), y * 2 + ((i >> 1) & 1), z * 2 + (i >> 2), index);
        });
      changes.push(propertyChange(l, "volume", next));
      bytes += Math.max(cost(l.volume), cost(next));
    }
    changes.push(propertyChange(this.doc, "size", Object.freeze(size)));
    const command = batch(changes);
    if (!command) return false;
    command.bytes = bytes;
    if (!this.execute(command)) return false;
    this.clearSelection();
    return true;
  }
  resize(size: Point, trim = false, cropOrigin?: Point) {
    const origin: Point = cropOrigin ?? [0, 0, 0];
    if (!validSize(size) || !validDelta(origin)) return false;
    const moving = origin.some(Boolean);
    if (!moving && size.every((n, i) => n === this.doc.size[i])) return false;
    const [a, b, c] = origin,
      changes: (Command | null)[] = [];
    // A crop names a region in the old grid. Plain dimension edits keep
    // their existing pivot semantics, including on animated shape drafts.
    if (cropOrigin && this.adjustPivot) {
      const delta = mapVec3(size, (n, i) => origin[i] + (n >> 1) - (this.doc.size[i] >> 1));
      if (delta.some(Boolean)) {
        const pose = this.adjustPivot(delta);
        if (!pose) return false;
        changes.push(pose);
      }
    }
    let bytes = 0;
    // Build all replacements before changing the document or any layer.
    for (const l of this.doc.layers) {
      if (l.locked && moving && l.volume.count) return false;
      const next = new VoxelVolume(size);
      l.volume.forEach((x, y, z, index) => {
        if (next.contains(x - a, y - b, z - c)) next.set(x - a, y - b, z - c, index);
      });
      if (next.count !== l.volume.count && (!trim || l.locked)) return false;
      changes.push(propertyChange(l, "volume", next));
      bytes += cost(l.volume);
    }
    changes.push(propertyChange(this.doc, "size", Object.freeze([...size] as const)));
    const command = batch(changes);
    if (!command) return false;
    command.bytes = bytes + (command.bytes ?? 0);
    if (!this.execute(command)) return false;
    this.clearSelection();
    return true;
  }
}
