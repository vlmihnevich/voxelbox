import { names, shownName } from "../model/names.ts";
import type { Project } from "./project.ts";
export type BooleanOperation = "union" | "intersect" | "subtract" | "replace" | "xor";
type Options = {
  baseId?: string;
  operands?: ReadonlySet<string>;
  keep?: boolean;
  magic?: boolean;
};
import type { Bounds } from "../model/volume.ts";
import type { ModelEntry, SceneNode } from "./graph.ts";
import { VoxelVolume, validSize, mapVec3 } from "../model/volume.ts";
import { VoxelDocument } from "../model/document.ts";
import { extent } from "../editor/region.ts";
import { copyModel, objectNode } from "./graph.ts";
import { descendants, retainedModels, unlocked } from "./objects.ts";
import {
  mergeBoxes,
  pivot,
  add,
  inverse,
  compose,
  validTransform,
  cellAt,
  transformedCells,
} from "./transform.ts";

function commonBox(items: readonly ModelEntry[]): Bounds | null {
  const min = mapVec3([0, 0, 0], (_, i) => Math.max(...items.map((it) => it.box.min[i]))),
    max = mapVec3([0, 0, 0], (_, i) => Math.min(...items.map((it) => it.box.max[i])));
  return min.every((v, i) => v <= max[i]) ? { min, max } : null;
}

// Edit the visible cells of one model without flattening its layers. Later
// cutters win, as in the composed world. Undefined means a locked layer.
function cutModel(base: ModelEntry, cutters: readonly ModelEntry[], op: "subtract" | "replace") {
  const doc = copyModel(base.doc),
    layers = doc.layers.filter((l) => l.visible).reverse(),
    toLocal = inverse(base.matrix);
  let changed = false,
    locked = false;
  for (const cutter of cutters) {
    if (!commonBox([base, cutter])) continue;
    transformedCells(cutter.doc.visibleVolume, compose(toLocal, cutter.matrix), (x, y, z, color) => {
      const index = op === "subtract" ? 0 : color;
      for (const { volume, locked: fixed } of layers) {
        const old = volume.get(x, y, z);
        if (!old) continue;
        if (old !== index) {
          if (fixed) locked = true;
          else volume.set(x, y, z, index);
          changed = true;
        }
        if (op === "replace") break;
      }
    });
  }
  return locked ? undefined : { doc, changed };
}

// The MagicaVoxel form: marked cutters act on every other selected model.
// Bases stay separate and keep their node, pose, name and scene layer.
function cutObjects(
  p: Project,
  op: "subtract" | "replace",
  { baseId, operands = new Set<string>(), keep = false }: Options,
) {
  const fail = (message: string) => {
    p.linkError = message;
    return false;
  };
  if (!operands.size) return fail("Сначала отметьте резец кнопкой «В операнды» или командой ooper.");
  const cutters = p.graph.items.filter((it) => operands.has(it.node.id)),
    bases = p.leaves.filter(
      (it) => !operands.has(it.node.id) && (baseId === undefined || it.node.id === baseId),
    );
  if (!bases.length) return fail("Выберите основу, которая не отмечена как резец.");
  const available = [...bases, ...cutters].every((it) => it.visible && !it.locked);
  if (cutters.length !== operands.size || !available) return false;
  const models = new Map(p.state.models),
    changes = new Map<string, SceneNode>();
  for (const base of bases) {
    const result = cutModel(base, cutters, op);
    if (!result) return fail("Снимите блокировку слоёв в модели основы.");
    if (!result.changed) continue;
    // Other placements of a linked model must not receive this cut.
    const model = p.next("m"),
      { loopShape, ...node } = base.node;
    models.set(model, result.doc);
    changes.set(node.id, { ...node, model, shapes: [] });
  }
  if (!changes.size) return fail("Резец не меняет выбранные основы.");
  const removed = keep ? new Set<string>() : descendants(cutters),
    nodes = p.state.nodes.filter((n) => !removed.has(n.id)).map((n) => changes.get(n.id) ?? n);
  const active = bases.find((it) => it.node.id === p.activeId) ?? bases[0];
  return p.commit(
    { nodes, models: retainedModels(models, nodes) },
    [...p.selection].filter((id) => !removed.has(id)),
    active.node.id,
  );
}

export function combineObjects(project: Project, op: BooleanOperation, options: Options = {}) {
  const { baseId, operands, keep = false, magic = false } = options;
  project.linkError = null;
  if (magic && (op === "subtract" || op === "replace")) return cutObjects(project, op, options);
  const p = project,
    selected = p.leaves;
  const directed = op === "subtract" || op === "replace";
  const marked = directed && operands && operands.size > 0;
  const bases = marked ? selected.filter((it) => !operands.has(it.node.id)) : selected;
  const base = bases.find((it) => it.node.id === (baseId ?? p.activeId)) ?? (!baseId ? bases[0] : null);
  if (!base) return false;
  const others = marked
    ? p.graph.items.filter((it) => operands.has(it.node.id))
    : selected.filter((it) => it !== base);
  if (marked && others.length !== operands.size) return false;
  const items = marked ? [base, ...others] : selected;
  const roots = marked ? items : p.roots;
  if (
    !["union", "intersect", "subtract", "replace", "xor"].includes(op) ||
    items.length < 2 ||
    !roots.every(unlocked) ||
    !items.every((it) => it.visible)
  )
    return false;
  const common = magic && op === "intersect";
  const box =
    op === "union" || op === "xor"
      ? mergeBoxes(items.map((it) => it.box))
      : common
        ? commonBox(items)
        : base.box;
  const separate = () => {
    p.linkError = "Выбранные объекты не пересекаются.";
    return false;
  };
  if (!box) return separate();
  const size = extent(box);
  if (!validSize(size)) return false;
  const out = new VoxelVolume(size);
  const [a, b, c] = box.min;
  if (op === "union" || op === "xor") {
    for (const it of items)
      transformedCells(it.doc.visibleVolume, it.matrix, (x, y, z, index) => {
        x -= a;
        y -= b;
        z -= c;
        out.set(x, y, z, op === "xor" && out.get(x, y, z) ? 0 : index);
      });
  } else {
    const inputs = others.map((it) => ({ volume: it.doc.visibleVolume, toLocal: inverse(it.matrix) }));
    // The topmost model supplies the colour, exactly as before the operation.
    const recolor = op === "replace" || (common && items.at(-1) !== base);
    transformedCells(base.doc.visibleVolume, base.matrix, (x, y, z, index) => {
      let keep = true;
      for (const { volume, toLocal } of inputs) {
        const v = volume.get(...cellAt(toLocal, x, y, z));
        if ((op === "subtract" && v) || (op === "intersect" && !v)) {
          keep = false;
          break;
        }
        if (recolor && v) index = v;
      }
      if (keep) out.set(x - a, y - b, z - c, index);
    });
    if (common && !out.count) return separate();
  }
  const models = new Map(p.state.models),
    id = p.next("n"),
    model = p.next("m");
  models.set(model, new VoxelDocument(out, p.doc.palette));
  const removed = descendants(directed && keep ? [base] : roots);
  let parent = base.parent;
  while (parent && removed.has(parent.node.id)) parent = parent.parent;
  const node = objectNode(
    id,
    model,
    base.node.layer,
    (shownName(base.node) + names().result).slice(0, 2048),
    add(box.min, pivot(size)),
    parent?.node.id ?? null,
  );
  if (parent) Object.assign(node, compose(inverse(parent.transform), node));
  if (!validTransform(node)) return false;
  const nodes = p.state.nodes.filter((n) => !removed.has(n.id));
  nodes.push(node);
  return p.commit({ nodes, models: retainedModels(models, nodes) }, [id], id);
}
