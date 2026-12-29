import type { Project } from "./project.ts";
export type BooleanOperation = "union" | "intersect" | "subtract" | "replace" | "xor";
type Options = { baseId?: string; operands?: ReadonlySet<string>; keep?: boolean };
import { VoxelVolume, validSize } from "../model/volume.ts";
import { VoxelDocument } from "../model/document.ts";
import { extent } from "../editor/region.ts";
import { objectNode } from "./graph.ts";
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

export function combineObjects(
  project: Project,
  op: BooleanOperation,
  { baseId, operands, keep = false }: Options = {},
) {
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
  const box = op === "union" || op === "xor" ? mergeBoxes(items.map((it) => it.box)) : base.box;
  if (!box) return false;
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
    transformedCells(base.doc.visibleVolume, base.matrix, (x, y, z, index) => {
      let keep = true;
      for (const { volume, toLocal } of inputs) {
        const v = volume.get(...cellAt(toLocal, x, y, z));
        if ((op === "subtract" && v) || (op === "intersect" && !v)) {
          keep = false;
          break;
        }
        if (op === "replace" && v) index = v;
      }
      if (keep) out.set(x - a, y - b, z - c, index);
    });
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
    (base.node.name + " · результат").slice(0, 2048),
    add(box.min, pivot(size)),
    parent?.node.id ?? null,
  );
  if (parent) Object.assign(node, compose(inverse(parent.transform), node));
  if (!validTransform(node)) return false;
  const nodes = p.state.nodes.filter((n) => !removed.has(n.id));
  nodes.push(node);
  return p.commit({ nodes, models: retainedModels(models, nodes) }, [id], id);
}
