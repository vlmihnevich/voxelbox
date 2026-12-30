import { names, shownName } from "../model/names.ts";
import type { Project } from "./project.ts";
import type { SceneEntry, SceneNode, SceneLayer } from "./graph.ts";
import type { Vec3, Point, Bounds } from "../model/volume.ts";
import type { Transform } from "./transform.ts";
import { differs, lookup } from "./state.ts";
import { VoxelDocument } from "../model/document.ts";
import { VoxelVolume, validSize } from "../model/volume.ts";
import { objectNode, copyModel } from "./graph.ts";
import { restoreIndices } from "./library.ts";
import {
  compose,
  inverse,
  identity,
  point,
  linear,
  rotate,
  mirror,
  around,
  add,
  sub,
  pivot,
  worldBox,
  mergeBoxes,
  centerOf,
  validTransform,
} from "./transform.ts";
import { insertKey } from "./frames.ts";
import { composeTrack } from "./reparent.ts";
import { repeatPlan, ancestors, moveToParent } from "./world-tools.ts";
import { maxNodes } from "./group-links.ts";
import { extent, visitFragment } from "../editor/region.ts";

type ObjectClipboard = {
  nodes: SceneNode[];
  models: Map<string, VoxelDocument>;
  entries: Map<string, SceneNode[]>;
  linked: boolean;
  frameOnly: boolean;
  groups: Map<string, string>;
  colorOrder: readonly number[];
};
type NodePatch = Partial<Pick<SceneNode, "name" | "layer" | "visible" | "locked">>;

export function descendants(items: readonly SceneEntry[]) {
  const result = new Set<string>();
  const visit = (it: SceneEntry) => {
    result.add(it.node.id);
    it.children.forEach(visit);
  };
  items.forEach(visit);
  return result;
}
export const unlocked = (it: SceneEntry): boolean => !it.locked && it.children.every(unlocked);
function sharedModels(project: Project) {
  // Один и тот же потомок во всех размещениях родителя не является
  // самостоятельной ссылкой модели. Отделяем его вместе с самой группой.
  const used = new Set<string>(),
    shared = new Set<string>(),
    seen = new Set<string>();
  function visit({ node, children }: SceneEntry) {
    if (node.groupRef && seen.has(node.groupRef)) return;
    if (node.groupRef) seen.add(node.groupRef);
    if (!node.model) return children.forEach(visit);
    for (const id of new Set([node.model, ...node.shapes.map((k) => k.model)])) {
      if (used.has(id)) shared.add(id);
      used.add(id);
    }
  }
  project.graph.roots.forEach(visit);
  return shared;
}

export function detachPlan(p: Project, recursive = true) {
  const shared = sharedModels(p),
    groups = new Set<string>(),
    ids = new Set<string>();
  function visit({ node, children }: SceneEntry, inside: boolean) {
    if (node.model) {
      if (inside || shared.has(node.model) || node.shapes.some((k) => shared.has(k.model)))
        ids.add(node.id);
      return;
    }
    const linked = !!node.groupRef && (p.graph.groupRefs.get(node.groupRef)?.length ?? 0) > 1;
    if (linked || (inside && node.groupRef)) groups.add(node.id);
    if (recursive) for (const child of children) visit(child, inside || linked);
  }
  for (const item of p.roots) visit(item, false);
  return { groups, ids };
}
export function retainedModels(models: Map<string, VoxelDocument>, nodes: SceneNode[]) {
  const used = new Set<string>();
  for (const n of nodes) {
    if (n.model !== null) used.add(n.model);
    for (const key of n.shapes) used.add(key.model);
  }
  if (used.size === models.size) return models;
  return new Map([...models].filter(([id]) => used.has(id)));
}
function atParent(matrix: Transform, it: SceneEntry) {
  return it.parent ? compose(inverse(it.parent.transform), matrix) : matrix;
}
const notSame = (a: Point, b: Point) => a.some((v, i) => v !== b[i]);

// Apply a world-space operation to selection roots only. Conjugation by
// the parent matrix is what makes dragging a rotated group follow the mouse.
export function transformSelection(
  project: Project,
  matrix: Transform | ((it: SceneEntry) => Transform),
  { allFrames = false } = {},
) {
  const roots = project.roots;
  if (!roots.length || !roots.every(unlocked)) return false;
  const changes = new Map<string, SceneNode>();
  for (const it of roots) {
    const { node, local } = it;
    const op = typeof matrix === "function" ? matrix(it) : matrix;
    const world = compose(op, it.transform);
    const dest = atParent(world, it);
    if (!notSame(local.t, dest.t) && !notSame(local.r, dest.r)) continue;
    let next: SceneNode;
    if (allFrames)
      next = composeTrack(compose(dest, inverse(local)), node, project.state.timeline.interpolate);
    else if (project.autoKey || node.keys.length)
      next = { ...node, keys: insertKey(node.keys, { frame: project.doc.frame, ...dest }) };
    else next = { ...node, ...dest };
    if (!validTransform(next) || !next.keys.every(validTransform)) return false;
    changes.set(node.id, next);
  }
  if (!changes.size) return false;
  return project.commit({ nodes: project.state.nodes.map((n) => changes.get(n.id) ?? n) });
}

// Same convention as a model pivot: the lower of two middle cells. Unlike a
// rounded centre it does not drift when odd and even sides change places.
const anchorOf = (box: Bounds) => add(box.min, pivot(extent(box)));

export class Objects {
  readonly project: Project;
  // Follow MagicaVoxel: several objects or a group behave as one rigid body.
  magic = false;
  declare transform?: Transform;
  declare clipboard?: ObjectClipboard;
  constructor(project: Project) {
    this.project = project;
  }
  get box() {
    return mergeBoxes(this.project.roots.map((it) => it.box));
  }
  // The fixed point of rotations. A single model always keeps its own pivot.
  get anchor() {
    const roots = this.project.roots,
      box = this.box;
    if (!box) return null;
    if (roots.length === 1 && (roots[0].doc || !this.magic)) return roots[0].transform.t;
    return this.magic ? anchorOf(box) : centerOf(box);
  }
  // Coordinates shown for the selection and changed by numeric input.
  get position() {
    return this.magic ? this.anchor : (this.project.roots[0]?.transform.t ?? null);
  }
  change(id: string, patch: NodePatch) {
    const p = this.project,
      entry = p.graph.byId.get(id);
    if (!entry || (entry.locked && patch.locked === undefined && patch.visible === undefined))
      return false;
    if (!differs(entry.node, patch)) return false;
    return p.commit({
      nodes: p.state.nodes.map((node) => (node.id === id ? { ...node, ...patch } : node)),
    });
  }
  assign(patch: NodePatch) {
    const p = this.project,
      ids = new Set(p.selection);
    if (!ids.size || (p.selected.some((it) => it.locked) && !("visible" in patch))) return false;
    let changed = false;
    const nodes = p.state.nodes.map((n) => {
      if (!ids.has(n.id) || !differs(n, patch)) return n;
      changed = true;
      return { ...n, ...patch };
    });
    return changed && p.commit({ nodes });
  }
  toggleVisible() {
    const items = this.project.selected;
    return this.assign({ visible: !items.some((it) => it.node.visible) });
  }
  rename(prefix = "", suffix = "", name = "") {
    const p = this.project,
      items = p.selected;
    if (!items.length || items.some((it) => it.locked)) return false;
    const names = new Map<string, string>();
    for (const { node } of items) {
      const result = (prefix + (name || node.name) + suffix).trim();
      if (!result || result.length > 2048) return false;
      if (result !== node.name) names.set(node.id, result);
    }
    return (
      !!names.size &&
      p.commit({
        nodes: p.state.nodes.map((n) => (names.has(n.id) ? { ...n, name: lookup(names, n.id) } : n)),
      })
    );
  }
  sortByName() {
    const p = this.project;
    if (!p.levelItems.every(unlocked)) return false;
    const ordered = p.levelItems
      .map((it) => it.node)
      .sort((a, b) => b.name.localeCompare(a.name, "ru", { numeric: true }));
    if (ordered.every((n, i) => n === p.levelItems[i].node)) return false;
    let i = 0;
    return p.commit({ nodes: p.state.nodes.map((n) => (n.parent === p.scope ? ordered[i++] : n)) });
  }
  visibility(kind: "nodes" | "layers", action: "all" | "show" | "hide" | "solo") {
    const p = this.project,
      items = p.state[kind];
    if (!["layers", "nodes"].includes(kind) || !["all", "show", "hide", "solo"].includes(action))
      return false;
    const ids: Set<number | string> = kind === "layers" ? new Set([p.layerId]) : descendants(p.roots);
    if (!ids.size && action !== "all") return false;
    if (kind === "nodes" && (action === "show" || action === "solo"))
      for (const it of p.roots) for (const parent of ancestors(it.parent)) ids.add(parent.id);
    const changed = items.map((item) => {
      // Для изоляции достаточно скрыть корень другой ветки. Изменение
      // видимости её общих потомков скрыло бы и выбранное размещение.
      if (
        kind === "nodes" &&
        action === "solo" &&
        "parent" in item &&
        item.parent &&
        !ids.has(item.parent)
      )
        return item;
      const visible =
        action === "all" || (ids.has(item.id) ? action !== "hide" : action !== "solo" && item.visible);
      return visible === item.visible ? item : { ...item, visible };
    });
    return changed.some((n, i) => n !== items[i]) && p.commit({ [kind]: changed });
  }
  move(t: Vec3, allFrames = false) {
    return transformSelection(this.project, { r: [1, 2, 3], t }, { allFrames });
  }
  orient(axis: number, kind: "flip" | "rotate" = "rotate", turns = 1) {
    const roots = this.project.roots;
    const box = this.box,
      anchor = this.anchor;
    if (!box || !anchor) return false;
    const r = kind === "flip" ? mirror(axis) : rotate(axis, turns);
    const matrix = around(r, anchor);
    if (this.magic && !(roots.length === 1 && roots[0].doc)) {
      const turned = worldBox(compose(matrix, { ...identity(), t: box.min }), extent(box));
      matrix.t = add(matrix.t, sub(anchor, anchorOf(turned)));
    }
    return transformSelection(this.project, matrix);
  }
  resetRotation() {
    return transformSelection(this.project, (it) => around(inverse(it.transform).r, it.transform.t));
  }
  align(axis: number, side: "min" | "center" | "max" | "ground") {
    const box = this.box;
    if (!box || (this.project.roots.length < 2 && side !== "ground")) return false;
    const middle = this.magic ? anchorOf : centerOf;
    const location = (b: Bounds) =>
      side === "max" ? b.max[axis] : side === "center" ? middle(b)[axis] : b.min[axis];
    const target = side === "ground" ? 0 : location(box);
    const together = this.magic && side === "ground";
    return transformSelection(this.project, (it) => {
      const m = identity();
      m.t[axis] = target - location(together ? box : it.box);
      return m;
    });
  }
  // Set one world coordinate. A rigid selection keeps its inner distances.
  place(axis: number, value: number) {
    const anchor = this.magic ? this.anchor : null;
    return transformSelection(this.project, (it) => {
      const m = identity();
      m.t[axis] = value - (anchor ?? it.transform.t)[axis];
      return m;
    });
  }
  copyTransform() {
    const it = this.project.roots[0];
    if (!it) return false;
    this.transform = { t: [...it.transform.t], r: [...it.transform.r] };
    return true;
  }
  pasteTransform(part: "all" | "rotation" | "position" = "all") {
    const transform = this.transform;
    if (!transform) return false;
    return transformSelection(this.project, (it) => {
      const orientation = part === "position" ? it.transform.r : transform.r;
      const position = part === "rotation" ? it.transform.t : transform.t;
      return compose({ r: orientation, t: position }, inverse(it.transform));
    });
  }
  resetAxis(axis: number) {
    return this.place(axis, 0);
  }
  repeat(axis: number, count: number, spacing = 0, linked = true) {
    if (![0, 1, 2].includes(axis) || !Number.isInteger(count) || count < 2) return false;
    const copies: Vec3 = [0, 0, 0],
      gap: Vec3 = [0, 0, 0];
    copies[axis] = count - 1;
    gap[axis] = spacing;
    return this.repeatGrid(copies, gap, false, linked);
  }
  repeatGrid(copies: Point, gap: Point, both = false, linked = true) {
    const p = this.project,
      roots = p.roots;
    if (!roots.length || !roots.every(unlocked)) return false;
    const { offsets } = repeatPlan(this.box, copies, gap, both, descendants(roots).size);
    if (!offsets?.length) return false;
    return this.#insert(this.#capture(linked, false, true), offsets, true);
  }
  add(
    size: Point = [16, 16, 16],
    doc: VoxelDocument | null = null,
    name: string | null = null,
    sourceId: string | null = null,
    position: Vec3 | null = null,
    orientation: Vec3 | null = null,
  ) {
    if (!validSize(size)) return false;
    const p = this.project,
      model = sourceId ?? p.next("m"),
      id = p.next("n");
    const l = p.state.layers.find((l) => l.id === p.layerId);
    if (!l || l.locked || !l.visible) return false;
    const parent = p.scopeEntry;
    if ((parent && (parent.locked || !parent.visible)) || (sourceId && !p.state.models.has(sourceId)))
      return false;
    const t: Vec3 = position ?? [
      p.graph.box.max[0] + 2 + Math.floor(size[0] / 2),
      0,
      Math.floor(size[2] / 2),
    ];
    const local = parent ? point(inverse(parent.transform), t) : t;
    const node = objectNode(
      id,
      model,
      l.id,
      name ?? names().model + " " + (p.graph.items.length + 1),
      local,
      parent?.node.id ?? null,
    );
    if (orientation) node.r = parent ? linear(inverse(parent.transform).r, orientation) : orientation;
    if (!validTransform(node)) return false;
    const models = new Map(p.state.models);
    if (!sourceId) models.set(model, doc ?? new VoxelDocument(new VoxelVolume(size), p.doc.palette));
    return p.commit({ nodes: [...p.state.nodes, node], models }, [id], id);
  }
  fromClipboard() {
    const f = this.project.clipboard;
    if (!f) return false;
    const volume = new VoxelVolume(f.size);
    visitFragment(f, (x, y, z, c) => volume.set(x, y, z, c));
    return this.add(f.size, new VoxelDocument(volume), names().fragment);
  }
  #capture(
    linked: boolean,
    frameOnly: boolean,
    immediate = false,
    roots = this.project.roots,
  ): ObjectClipboard | false {
    const p = this.project;
    if (!roots.length) return false;
    const ids = descendants(roots),
      entries = new Map<string, SceneNode[]>();
    for (const it of roots) {
      const parents = ancestors(it.parent);
      entries.set(
        it.node.id,
        frameOnly
          ? parents.map((n) => ({ ...n, ...lookup(p.graph.byId, n.id).local, keys: [] }))
          : parents,
      );
    }
    const nodes = p.state.nodes
      .filter((n) => ids.has(n.id))
      .map((n) => {
        if (!frameOnly) return n;
        const it = lookup(p.graph.byId, n.id);
        const { groupRef, loopShape, loopTransform, ...snapshot } = n;
        return { ...snapshot, ...it.local, model: it.model ?? null, keys: [], shapes: [] };
      });
    const models = new Map<string, VoxelDocument>();
    function remember(id: string | null) {
      if (id && !models.has(id))
        models.set(
          id,
          linked || immediate ? lookup(p.state.models, id) : copyModel(lookup(p.state.models, id)),
        );
    }
    for (const n of nodes) {
      remember(n.model);
      for (const k of n.shapes) remember(k.model);
    }
    const groups = new Map<string, string>();
    if (linked && !frameOnly)
      for (const it of roots) if (!it.doc) groups.set(it.node.id, it.node.groupRef ?? p.next("g"));
    return { nodes, models, entries, linked, frameOnly, groups, colorOrder: p.colorOrder };
  }
  copy(linked = false, frameOnly = false) {
    const clip = this.#capture(linked, frameOnly);
    if (!clip) return false;
    this.clipboard = clip;
    return true;
  }
  paste(offset: Vec3 = this.magic ? [0, 0, 0] : [2, 2, 0]) {
    let clip = this.clipboard;
    if (clip?.linked && !clip.frameOnly) {
      const captured = clip;
      // В буфере ссылки поза соответствует моменту копирования, а содержимое
      // живой формы или группы берём на момент вставки. После вырезания остаётся снимок.
      const graph = this.project.graph,
        source = new Map(clip.nodes.map((n) => [n.id, n]));
      const roots = [...clip.entries.keys()].map((id) => {
        const current = graph.byId.get(id),
          ref = captured.groups.get(id);
        const original = lookup(source, id);
        if (!ref) return current?.node.model === original.model ? current : undefined;
        if (current && (!original.groupRef || current.node.groupRef === ref)) return current;
        const group = graph.groupRefs.get(ref)?.[0];
        return group && graph.byId.get(group.id);
      });
      if (roots.every((entry) => entry !== undefined) && new Set(roots).size === roots.length) {
        const live = this.#capture(true, false, true, roots);
        if (!live) return false;
        const original = new Map<string, SceneNode>();
        let i = 0;
        for (const [id, parents] of clip.entries) {
          const current = roots[i++].node;
          if (!current.model && !current.groupRef) live.groups.set(current.id, lookup(clip.groups, id));
          live.entries.set(current.id, parents);
          original.set(current.id, lookup(source, id));
        }
        live.nodes = live.nodes.map((n) => {
          const root = original.get(n.id);
          if (!root) return n;
          if (root.model) {
            const placed = { ...root, shapes: n.shapes };
            if (n.loopShape === undefined) delete placed.loopShape;
            else placed.loopShape = n.loopShape;
            return placed;
          }
          const placed = { ...n, t: root.t, r: root.r, keys: root.keys, parent: root.parent };
          if (root.loopTransform === undefined) delete placed.loopTransform;
          else placed.loopTransform = root.loopTransform;
          return placed;
        });
        clip = live;
      }
    }
    return this.#insert(clip, [offset], false);
  }
  #insert(clip: ObjectClipboard | false | undefined, offsets: Vec3[], inPlace: boolean) {
    if (!clip) return false;
    const p = this.project,
      group = p.scopeEntry;
    if (!inPlace && group && (group.locked || !group.visible)) return false;
    if (clip.nodes.length * offsets.length + p.state.nodes.length > maxNodes) {
      p.linkError = "В сцене не может быть больше 100 000 узлов.";
      return false;
    }
    const models = new Map(p.state.models);
    const uses = new Map<string, number>();
    for (const n of clip.nodes) if (n.groupRef) uses.set(n.groupRef, (uses.get(n.groupRef) ?? 0) + 1);
    const priorLinks = new Set(clip.nodes.filter((n) => n.groupRef).map((n) => n.id));
    const nodes = p.state.nodes.map((n) =>
        clip.groups.has(n.id) && !n.groupRef && !priorLinks.has(n.id)
          ? { ...n, groupRef: lookup(clip.groups, n.id) }
          : n,
      ),
      selected: string[] = [],
      to = ancestors(group);
    let active: string | undefined;
    for (const offset of offsets) {
      const refs = new Map<string, string>(),
        groups = new Map<string, string>();
      for (const [id, doc] of clip.models) {
        if (clip.linked && models.has(id)) refs.set(id, id);
        else {
          const key = clip.linked ? id : p.next("m");
          const order = clip.linked ? p.orderFor(doc) : clip.colorOrder;
          refs.set(id, key);
          models.set(key, restoreIndices(doc, order, p.colorOrder));
        }
      }
      const ids = new Map(clip.nodes.map((n) => [n.id, p.next("n")]));
      for (const source of clip.nodes) {
        let node: SceneNode = {
          ...source,
          id: lookup(ids, source.id),
          model: source.model ? lookup(refs, source.model) : null,
          parent: source.parent ? (ids.get(source.parent) ?? source.parent) : null,
          shapes: source.shapes.map((k) => ({ ...k, model: lookup(refs, k.model) })),
        };
        if (clip.groups.has(source.id)) node.groupRef = lookup(clip.groups, source.id);
        if (!clip.linked && source.groupRef) {
          if (uses.get(source.groupRef) === 1) delete node.groupRef;
          else {
            if (!groups.has(source.groupRef)) groups.set(source.groupRef, p.next("g"));
            node.groupRef = lookup(groups, source.groupRef);
          }
        }
        if (!p.state.layers.some((l) => l.id === node.layer)) node.layer = p.layerId;
        if (clip.entries.has(source.id)) {
          selected.push(node.id);
          node.name = (shownName(source) + (clip.linked ? names().link : names().copy)).slice(0, 2048);
          const parents = lookup(clip.entries, source.id);
          if (!inPlace && (parents.length !== to.length || parents.some((v, i) => v !== to[i])))
            node = moveToParent(node, parents, to, p.state.timeline.interpolate, offset);
          else {
            const parent = node.parent && p.graph.byId.get(node.parent);
            const localOffset = parent ? linear(inverse(parent.transform).r, offset) : offset;
            node = composeTrack({ ...identity(), t: localOffset }, node, p.state.timeline.interpolate);
          }
          if (!validTransform(node) || !node.keys.every(validTransform)) return false;
        }
        if (node.model) active ??= node.id;
        nodes.push(node);
      }
    }
    return p.commit({ models, nodes }, selected, active);
  }
  duplicate(linked = false, offset: Vec3 = [2, 2, 0], frameOnly = false) {
    return this.#insert(this.#capture(linked, frameOnly, true), [offset], true);
  }
  detach(recursive = true) {
    const p = this.project;
    if (!p.roots.length || !p.roots.every(unlocked)) return false;
    const { groups, ids } = detachPlan(p, recursive);
    if (!ids.size && !groups.size) return false;
    const models = new Map(p.state.models);
    const nodes = p.state.nodes.map((node) => {
      if (groups.has(node.id)) {
        const { groupRef, ...free } = node;
        return free;
      }
      if (!ids.has(node.id) || !node.model) return node;
      const refs = new Map<string, string>();
      const copy = (key: string) => {
        if (!refs.has(key)) {
          const id = p.next("m");
          refs.set(key, id);
          models.set(id, copyModel(lookup(models, key)));
        }
        return lookup(refs, key);
      };
      return {
        ...node,
        model: copy(node.model),
        shapes: node.shapes.map((k) => ({ ...k, model: copy(k.model) })),
      };
    });
    return p.commit({ models: retainedModels(models, nodes), nodes });
  }
  reparent(parentId: string | null) {
    const p = this.project,
      target = parentId === null ? null : p.graph.byId.get(parentId),
      items = p.roots;
    if (
      !items.length ||
      !items.every(unlocked) ||
      (parentId !== null &&
        (!target || target.doc || target.locked || !target.visible || descendants(items).has(parentId)))
    )
      return false;
    const to = ancestors(target),
      changes = new Map<string, SceneNode>();
    for (const it of items) {
      if (it.node.parent === parentId) continue;
      const node = moveToParent(it.node, ancestors(it.parent), to, p.state.timeline.interpolate);
      if (!validTransform(node) || !node.keys.every(validTransform)) return false;
      changes.set(node.id, node);
    }
    return !!changes.size && p.commit({ nodes: p.state.nodes.map((n) => changes.get(n.id) ?? n) });
  }
  remove() {
    const p = this.project;
    if (!p.roots.length || !p.roots.every(unlocked)) return false;
    const ids = descendants(p.roots);
    const nodes = p.state.nodes.filter((n) => !ids.has(n.id));
    const first = nodes.find((n) => n.model !== null)?.id;
    if (!first) return false;
    return p.commit({ nodes, models: retainedModels(p.state.models, nodes) }, [first], first);
  }
  reorder(step: number, toEdge = false) {
    const p = this.project,
      nodes = [...p.state.nodes];
    const it = p.roots[0];
    if (p.roots.length !== 1 || !unlocked(it)) return false;
    const siblings = nodes.filter((n) => n.parent === it.node.parent);
    const sibling = toEdge
      ? siblings.at(step > 0 ? -1 : 0)
      : siblings[siblings.indexOf(it.node) + step];
    if (!sibling || sibling === it.node || lookup(p.graph.byId, sibling.id).locked) return false;
    const i = nodes.indexOf(it.node),
      j = nodes.indexOf(sibling);
    nodes.splice(j, 0, ...nodes.splice(i, 1));
    return p.commit({ nodes });
  }
  group() {
    const p = this.project,
      items = p.roots;
    if (!items.length || !items.every((it) => it.node.parent === items[0].node.parent && unlocked(it)))
      return false;
    const id = p.next("n"),
      ids = new Set(items.map((it) => it.node.id));
    const box = this.box;
    if (!box) return false;
    const t = point(inverse(items[0].parent?.transform ?? identity()), centerOf(box));
    const group = objectNode(id, null, items[0].node.layer, names().group, t, items[0].node.parent);
    const nodes = p.state.nodes.map((n) =>
      !ids.has(n.id)
        ? n
        : { ...composeTrack(inverse(group), n, p.state.timeline.interpolate), parent: id },
    );
    nodes.splice(
      nodes.findIndex((n) => ids.has(n.id)),
      0,
      group,
    );
    return p.commit({ nodes }, [id]);
  }
  ungroup() {
    const p = this.project,
      items = p.roots;
    if (!items.length || !items.every((it) => !it.doc && unlocked(it))) return false;
    const groups = new Map(items.map((it) => [it.node.id, it]));
    const selected: string[] = [];
    const nodes = p.state.nodes
      .filter((n) => !groups.has(n.id))
      .map((n) => {
        const group = n.parent && groups.get(n.parent);
        if (!group) return n;
        selected.push(n.id);
        const moved = composeTrack(group.node, n, p.state.timeline.interpolate);
        return { ...moved, parent: group.node.parent, visible: n.visible && group.node.visible };
      });
    return p.commit({ nodes }, selected);
  }
  addLayer() {
    const p = this.project,
      id = Math.max(...p.state.layers.map((l) => l.id)) + 1;
    const l = { id, name: names().layer + " " + (id + 1), visible: true, locked: false };
    const ok = p.commit({ layers: [...p.state.layers, l] });
    if (ok) p.layerId = id;
    return ok;
  }
  layer(id: number, props: Partial<Omit<SceneLayer, "id">>) {
    const p = this.project,
      l = p.state.layers.find((layer) => layer.id === id);
    if (!l || !differs(l, props)) return false;
    return p.commit({
      layers: p.state.layers.map((other) => (other === l ? { ...l, ...props } : other)),
    });
  }
  removeLayer(id: number) {
    const p = this.project,
      layers = p.state.layers.filter((l) => l.id !== id);
    if (
      !layers.length ||
      p.state.layers.find((l) => l.id === id)?.locked ||
      layers.length === p.state.layers.length
    )
      return false;
    return p.commit({
      layers,
      nodes: p.state.nodes.map((n) => (n.layer === id ? { ...n, layer: layers[0].id } : n)),
    });
  }
}
