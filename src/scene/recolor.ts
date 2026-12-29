import type { Project } from "./project.ts";
import type { SceneNode } from "./graph.ts";
import type { VoxelDocument } from "../model/document.ts";
import type { Command } from "../editor/history.ts";
import { lookup } from "./state.ts";
import { batch } from "../editor/history.ts";
import { recolorCommand } from "../editor/layers.ts";
import { copyModel } from "./graph.ts";
import { insertKey } from "./frames.ts";
import { validateGroupLinks } from "./group-links.ts";

// An operation on a layer must never change another layer just because both
// refer to one model. Work out which source documents also have readers
// outside the edit, including references in the other shape keys.
function retained(nodes: SceneNode[], targets: Map<string, string>, frame: number) {
  const keep = new Set<string>();
  for (const n of nodes) {
    if (!n.model) continue;
    const inside = targets.has(n.id);
    if (!inside || n.shapes.length) keep.add(n.model);
    for (const key of n.shapes) if (!inside || key.frame !== frame) keep.add(key.model);
  }
  return keep;
}

function patchDocument(doc: VoxelDocument, index: number): Command | null {
  const layers = doc.layers.filter((l) => l.visible && l.volume.count);
  if (layers.some((l) => l.locked)) throw Error("В одной из моделей заблокирован видимый слой.");
  const change = recolorCommand(layers, index);
  if (!change) return null;
  return {
    ...(change.chunks && { chunks: change.chunks }),
    ...(change.bytes !== undefined && { bytes: change.bytes }),
    redo() {
      change.redo();
      doc.invalidate(change.chunks);
    },
    undo() {
      change.undo();
      doc.invalidate(change.chunks);
    },
  };
}

export function paintObjects(p: Project, index: number, scope: "layer" | "selection" = "layer") {
  if (!Number.isInteger(index) || index < 1 || index > 255 || !["layer", "selection"].includes(scope))
    throw Error("Проверьте индекс и область перекраски.");
  const items =
    scope === "selection"
      ? p.leaves.filter((it) => it.visible)
      : p.graph.visible.filter((it) => it.node.layer === p.layerId);
  if (!items.length) throw Error("Нет видимых моделей для перекраски.");
  if (items.some((it) => it.locked))
    throw Error("В группе есть заблокированные объекты. Цвет не изменён.");
  const frame = p.doc.frame,
    targets = new Map(items.map((it) => [it.node.id, it.model]));
  const keep = retained(p.state.nodes, targets, frame);
  const ids = new Map<string, string>(),
    copies = new Map<string, VoxelDocument>(),
    edits: Command[] = [];
  for (const source of new Set(targets.values())) {
    const shared = keep.has(source),
      original = lookup(p.state.models, source);
    const doc = shared ? copyModel(original) : original;
    const patch = patchDocument(doc, index);
    if (!patch) continue;
    const id = shared ? p.next("m") : source;
    if (shared) copies.set(id, doc);
    ids.set(source, id);
    edits.push(patch);
  }
  const command = batch(edits);
  if (!command) return false;
  if (!copies.size) return p.execute(command);
  const models = new Map(p.state.models);
  for (const [id, doc] of copies) models.set(id, doc);
  const nodes = p.state.nodes.map((n) => {
    const source = targets.get(n.id),
      model = source && ids.get(source);
    if (!model || source === model) return n;
    if (!n.shapes.length) return { ...n, model };
    return { ...n, shapes: insertKey(n.shapes, { frame, model }) };
  });
  // A partial edit to linked group contents would implicitly propagate
  // outside the operation. Require an explicit detach in that case.
  validateGroupLinks(nodes);
  return p.commit({ nodes, models }, [...p.selection], p.activeId, command);
}
