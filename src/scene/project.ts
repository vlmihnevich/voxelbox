import { differs } from "./state.ts";
import type { Command } from "../editor/history.ts";
import type { Fragment } from "../editor/region.ts";
import type { SceneGraph, SceneState, SceneEntry, SceneData } from "./graph.ts";
import type { EnvironmentSource, Materials, RenderSettings } from "../model/materials.ts";
import type { CameraSnapshot } from "../model/document.ts";
import { naturalOrder, restoreFragment } from "../editor/indices.ts";
import { Journal, History, batch } from "../editor/history.ts";
import { EditorSession } from "../editor/session.ts";
import { adjustModelPivot } from "./model-pivot.ts";
import { VoxelDocument } from "../model/document.ts";
import { extent } from "../editor/region.ts";
import { evaluateGraph, initialData, validateScene, copyModel } from "./graph.ts";
import { validFrame, insertKey, sameShape } from "./frames.ts";
import { flatten } from "./volume.ts";
import { GroupLinkError, syncGroupLinks } from "./group-links.ts";

const resources = [
  "palette",
  "materials",
  "render",
  "cameras",
  "notes",
  "environment",
  "colorOrder",
] as const;
type Draft = {
  source: VoxelDocument;
  model: VoxelDocument;
  revision: number;
  frame: number;
  id: string;
};
type Clipboard = { fragment: Fragment; order: readonly number[] };
export type SelectionMode = "replace" | "add" | "subtract" | "toggle";

// The node tree is persistent and commands replace only the changed paths.
// Volumes keep their own chunk history and shared material/colour resources.
class SceneDocument {
  #evaluated: SceneGraph | undefined;
  #volume: ReturnType<typeof flatten> | undefined;
  colorOrder: readonly number[];
  palette: Uint32Array;
  materials: Materials;
  render: Partial<RenderSettings>;
  cameras: Record<string, CameraSnapshot>;
  notes: string[];
  environment: EnvironmentSource | null;
  state: SceneState;
  revision: number;
  frame: number;
  #lastGeometry = 0;
  constructor(data: SceneData) {
    validateScene(data);
    this.colorOrder = naturalOrder;
    this.palette = data.palette;
    this.materials = data.materials ?? {};
    this.render = data.render ?? {};
    this.cameras = data.cameras ?? {};
    this.notes = data.notes ?? [];
    this.environment = data.environment ?? null;
    const { nodes, layers, models, timeline } = data;
    this.state = { nodes, layers, models, timeline, patterns: data.patterns ?? [] };
    this.revision = 0;
    this.frame = timeline.start;
  }
  bind(model: VoxelDocument) {
    const bindResource = <K extends (typeof resources)[number]>(key: K) => {
      Object.defineProperty(model, key, {
        enumerable: true,
        configurable: true,
        get: () => this[key],
        set: (value: this[K]) => {
          this[key] = value;
        },
      });
    };
    resources.forEach(bindResource);
  }
  get graph() {
    return (this.#evaluated ??= evaluateGraph(this.state, this.frame));
  }
  get size() {
    return extent(this.graph.box);
  }
  get visibleVolume() {
    return (this.#volume ??= flatten(this.graph.visible, this.graph.box));
  }
  invalidate(chunks?: readonly number[]) {
    this.revision++;
    if (chunks?.length === 0) return;
    this.#lastGeometry = this.revision;
    this.#volume = undefined;
    // A local voxel patch changes occupancy, never the graph topology, pivot
    // or model dimensions. Keep object transforms hot during continuous strokes.
    if (chunks == null) this.#evaluated = undefined;
  }
  changedChunks(revision: number) {
    return revision >= this.#lastGeometry ? new Set<number>() : null;
  }
  snapshot(): SceneState & SceneData {
    const { palette, materials, render, cameras, notes, environment } = this;
    return { ...this.state, palette, materials, render, cameras, notes, environment };
  }
}

export type { SceneDocument };
export class Project extends History<SceneDocument> {
  #id = 1;
  #sessions = new WeakMap<VoxelDocument, EditorSession>();
  #draft: Draft | undefined;
  #detachedFrame: VoxelDocument | undefined;
  #removedOrder = new WeakMap<VoxelDocument, readonly number[]>();
  selection: Set<string>;
  activeId: string;
  layerId: number;
  scope: string | null;
  autoKey: boolean;
  declare linkError?: string | null;
  orderFor(model: VoxelDocument) {
    return this.#removedOrder.get(model) ?? this.colorOrder;
  }
  #clipboard: Clipboard | undefined;
  get colorOrder() {
    return this.doc.colorOrder;
  }
  get clipboard() {
    if (!this.#clipboard) return null;
    const { fragment, order } = this.#clipboard;
    if (order !== this.colorOrder)
      this.#clipboard = {
        fragment: restoreFragment(fragment, order, this.colorOrder),
        order: this.colorOrder,
      };
    return this.#clipboard.fragment;
  }
  set clipboard(fragment: Fragment | null) {
    this.#clipboard = fragment ? { fragment, order: this.colorOrder } : undefined;
  }
  constructor(input: SceneData | VoxelDocument, name?: string) {
    const doc = new SceneDocument(input instanceof VoxelDocument ? initialData(input, name) : input);
    const journal = new Journal((owner, method, command) => {
      // A palette command remaps the active draft alongside its source.
      // Imported settings also affect it through the shared resource getters.
      const draft = this.#draft;
      if (draft && draft.revision !== draft.source.revision) {
        const settings = owner.doc === doc && command.chunks?.length === 0;
        if (
          command.shared &&
          (owner.doc === draft.model || settings) &&
          (draft.source.revision === draft.revision + 1 ||
            (method !== "execute" && command.reordersPalette))
        ) {
          draft.revision = draft.source.revision;
          if (settings) draft.model.invalidate([]);
        } else this.#draft = undefined;
      }
      // A key removed by Undo can still be in the linked object clipboard.
      // Only a permutation made by that very draft also rewrites its bytes.
      if (
        command.reordersPalette &&
        owner.doc instanceof VoxelDocument &&
        this.#removedOrder.has(owner.doc)
      )
        this.#removedOrder.set(owner.doc, this.colorOrder);
      if (owner.doc !== doc) doc.invalidate(command.chunks);
      // Undo removes a held frame's first key before the journal restores
      // its selection. Transfer only that mask to the fresh draft. A linked
      // clipboard may still own the detached document.
      const detached = this.#detachedFrame;
      this.#detachedFrame = undefined;
      if (method === "undo" && detached && owner.doc === detached) {
        const saved = owner.captureSelection?.();
        if (saved && this.#needsDraft && this.active.visible && !this.active.locked) {
          const session = this.session;
          const layer = session.doc.layers[detached.layers.indexOf(saved.layer)];
          if (layer?.visible) {
            session.selectLayer(layer);
            session.restoreSelection({ layer, selection: saved.selection });
          }
        }
      }
    });
    super(doc, journal);
    this.selection = new Set<string>();
    this.activeId = doc.graph.items[0].node.id;
    this.selection.add(this.activeId);
    this.layerId = doc.graph.items[0].node.layer;
    this.scope = null;
    this.autoKey = false;
    for (const model of this.state.models.values()) doc.bind(model);
    for (const item of this.state.patterns) doc.bind(item.doc);
  }
  get state() {
    return this.doc.state;
  }
  get graph() {
    return this.doc.graph;
  }
  get active() {
    const current = this.graph.byId.get(this.activeId);
    return current?.doc ? current : this.graph.items[0];
  }
  get heldFrame() {
    const { node } = this.active;
    return (
      (this.doc.frame !== 0 || !!node.loopShape) &&
      node.shapes.length > 0 &&
      !node.shapes.some((k) => k.frame === this.doc.frame)
    );
  }
  // Native ping-pong tracks can reuse every model on the return trip.
  // An explicit key still counts as a key, but editing it must leave the
  // corresponding frame on the other half of the track unchanged.
  get #needsDraft() {
    const { node, model } = this.active;
    return (
      this.heldFrame ||
      (node.shapes.length > 1 &&
        node.shapes.some((k) => k.frame === this.doc.frame) &&
        node.shapes.some((k) => k.frame !== this.doc.frame && k.model === model))
    );
  }
  // For a held frame or repeated key, prepare a copy-on-write document.
  // It is NOT a project model until the first non-empty edit. Scrubbing,
  // navigation, selection, palette changes and cancelled strokes add no keys.
  #editableModel() {
    const source = this.active.doc;
    if (!this.#needsDraft || this.active.locked || !this.active.visible) return source;
    if (
      this.#draft?.source === source &&
      this.#draft.revision === source.revision &&
      this.#draft.frame === this.doc.frame &&
      this.#draft.id === this.activeId
    )
      return this.#draft.model;
    const model = copyModel(source);
    this.doc.bind(model);
    this.#draft = {
      source,
      model,
      revision: source.revision,
      frame: this.doc.frame,
      id: this.activeId,
    };
    return model;
  }
  #frameCommand(model: VoxelDocument, command: Command): Command | null {
    if (this.active.doc === model) return command;
    const draft = this.#draft;
    if (!draft || draft.model !== model) return null;
    const before = this.state;
    const it = this.active,
      frame = this.doc.frame;
    const modelId = this.next("m"),
      models = new Map(before.models);
    models.set(modelId, model);
    const shapes = insertKey(it.node.shapes, { frame, model: modelId });
    const nodes = before.nodes.map((n) => (sameShape(n, it.node) ? { ...n, shapes } : n));
    const after = { ...before, models, nodes };
    if (!this.#prepare(after)) return null;
    this.#draft = undefined;
    const detach = () => {
      this.#removedOrder.set(model, this.colorOrder);
      this.doc.state = before;
      if (this.doc.frame === frame && this.activeId === draft.id) this.#detachedFrame = model;
    };
    const withFrame = (edit: Command): Command => ({
      bytes: (edit.bytes ?? 256) + nodes.length * 8 + 1024,
      redo: () => {
        edit.redo();
        this.#removedOrder.delete(model);
        this.doc.state = after;
      },
      undo: () => {
        edit.undo();
        detach();
      },
    });
    return {
      ...withFrame(command),
      compact: (parts) => {
        const merged = batch([command, ...parts.slice(1)]);
        return merged && withFrame(merged);
      },
      discardDraft: () => {
        this.#removedOrder.delete(model);
        this.doc.state = before;
        // A palette remap and its inverse invalidate the source twice.
        // Both volumes are back to their original bytes after rollback.
        draft.revision = draft.source.revision;
        this.#draft = draft;
      },
    };
  }
  get session() {
    const model = this.#editableModel();
    let session = this.#sessions.get(model);
    if (!session) {
      session = new EditorSession(model, this.journal);
      if (model !== this.active.doc) {
        const original = this.active.doc,
          previous = this.#sessions.get(original);
        if (previous)
          session.selectLayer(
            model.layers[original.layers.indexOf(previous.active)] ??
              model.layers[model.layers.length - 1],
          );
      }
      session.canModify = () =>
        this.active.visible && !this.active.locked && this.#editableModel() === model;
      session.prepareEdit = (command) => this.#frameCommand(model, command);
      session.adjustPivot = (delta) => adjustModelPivot(this, model, delta);
      Object.defineProperty(session, "clipboard", {
        get: () => this.clipboard,
        set: (value: Fragment | null) => {
          this.clipboard = value;
        },
      });
      this.#sessions.set(model, session);
    }
    return session;
  }
  get scopeEntry() {
    const entry = this.scope && this.graph.byId.get(this.scope);
    return entry && !entry.doc ? entry : null;
  }
  get levelItems() {
    return this.scopeEntry?.children ?? this.graph.roots;
  }
  enterGroup(id: string) {
    const entry = this.graph.byId.get(id);
    if (!entry || entry.doc) return false;
    this.scope = id;
    this.select(entry.children.find((it) => it.visible)?.node.id ?? entry.children[0]?.node.id);
    return true;
  }
  leaveGroup() {
    const entry = this.scopeEntry;
    if (!entry) return false;
    this.scope = entry.node.parent;
    this.select(entry.node.id);
    return true;
  }
  get selected() {
    return [...this.selection]
      .map((id) => this.graph.byId.get(id))
      .filter((entry) => entry !== undefined);
  }
  get roots() {
    return this.selected.filter((item) => {
      for (let p = item.parent; p; p = p.parent) if (this.selection.has(p.node.id)) return false;
      return true;
    });
  }
  get leaves() {
    return this.graph.items.filter((item) => {
      for (let p: SceneEntry | null = item; p; p = p.parent)
        if (this.selection.has(p.node.id)) return true;
      return false;
    });
  }
  next(prefix: string) {
    let id: string;
    do id = prefix + ++this.#id;
    while (this.state.models.has(id) || this.graph.byId.has(id) || this.graph.groupRefs.has(id));
    return id;
  }
  select(id: string | undefined, mode: SelectionMode = "replace") {
    if (this.journal.strokeOwner && !this.inStroke) this.journal.endStroke();
    if (mode === "replace") this.selection.clear();
    if (id === undefined) return;
    const e = this.graph.byId.get(id);
    if (!e) return;
    if (mode === "subtract" || (mode === "toggle" && this.selection.has(id))) this.selection.delete(id);
    else {
      this.selection.add(id);
      if (e.doc) this.activeId = id;
      this.layerId = e.node.layer;
    }
    if (!this.selection.has(this.activeId) && this.leaves.length)
      this.activeId = this.leaves[0].node.id;
  }
  setFrame(frame?: number) {
    if (!validFrame(frame) || frame === this.doc.frame) return false;
    this.journal.endStroke();
    this.#draft = undefined;
    this.doc.frame = frame;
    this.doc.invalidate();
    return true;
  }
  #prepare(next: SceneState) {
    this.linkError = null;
    try {
      if (next.nodes !== this.state.nodes && next.nodes.some((n) => n.groupRef)) {
        validateScene(next, { pendingLinks: true });
        syncGroupLinks(this.state, next, () => this.next("n"));
      }
      validateScene(next);
      return true;
    } catch (error) {
      if (!(error instanceof GroupLinkError)) throw error;
      this.linkError = error.message;
      return false;
    }
  }
  // State snapshots use structural sharing, no copies of voxel data. Undo also
  // restores the active object and the selection of a structural edit.
  commit(
    patch: Partial<SceneState>,
    selected = [...this.selection],
    active = this.activeId,
    companion: Command | null = null,
    retainedBytes = 0,
  ) {
    const prev = this.state;
    if (this.journal.strokeOwner && !this.inStroke) this.journal.endStroke();
    // A zero-effect model stroke may just have withdrawn a live shape key.
    // Never republish a structural snapshot prepared against that key.
    if (prev !== this.state) return false;
    const next = { ...prev, ...patch };
    if (!differs(prev, patch)) return false;
    if (!this.#prepare(next)) return false;
    if (
      next.models !== prev.models &&
      next.patterns.some((it) => it.sourceId && !next.models.has(it.sourceId))
    ) {
      // Once the last instance goes away, retain the latest appearance of a
      // linked library entry as an independent, editable snapshot.
      next.patterns = next.patterns.map((it) => {
        if (!it.sourceId) return it;
        const source = prev.models.get(it.sourceId);
        return source && !next.models.has(it.sourceId) ? { name: it.name, doc: copyModel(source) } : it;
      });
    }
    const before = [...this.selection],
      oldActive = this.activeId;
    if (next.patterns !== prev.patterns)
      for (const item of next.patterns) if (!prev.patterns.includes(item)) this.doc.bind(item.doc);
    if (next.models !== prev.models)
      for (const [id, doc] of next.models) if (prev.models.get(id) !== doc) this.doc.bind(doc);
    const assign = (state: SceneState, selection: string[], activeId: string) => {
      if (this.state.models !== state.models) {
        for (const [id, model] of this.state.models)
          if (state.models.get(id) !== model) this.#removedOrder.set(model, this.colorOrder);
        for (const model of state.models.values()) this.#removedOrder.delete(model);
      }
      this.doc.state = state;
      if (!state.nodes.some((n) => n.id === this.scope)) this.scope = null;
      const ids = new Set(state.nodes.map((n) => n.id));
      this.selection = new Set(selection.filter((id) => ids.has(id)));
      if (ids.has(activeId)) this.activeId = activeId;
      else {
        const first = state.nodes.find((n) => n.model !== null);
        if (!first) throw Error("Сцена без моделей.");
        this.activeId = first.id;
      }
      if (!state.layers.some((l) => l.id === this.layerId)) this.layerId = state.layers[0].id;
    };
    const bytes = prev.nodes.length * 8 + next.nodes.length * 8 + 512 + retainedBytes;
    return this.execute(
      batch([
        companion,
        {
          bytes,
          undo: () => assign(prev, before, oldActive),
          redo: () => assign(next, selected, active),
        },
      ]),
    );
  }
}
