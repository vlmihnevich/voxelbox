import type { Project } from "./project.ts";
import type { ModelEntry } from "./graph.ts";
import type { Point, Vec3 } from "../model/volume.ts";
import { lookup } from "./state.ts";
import { VoxelDocument } from "../model/document.ts";
import { VoxelVolume } from "../model/volume.ts";
import { occupiedBounds, extent } from "../editor/region.ts";
import { composeTrack } from "./reparent.ts";
import { add, sub, pivot, mergeBoxes, validTransform } from "./transform.ts";
import { validateGroupLinks } from "./group-links.ts";

// Every shape on a track must keep the same offset relative to its pivot.
// Tracks that share a shape need one common frame too. Find those connected
// components before touching voxel data, even when the link is transitive.
function sharedFrames(items: ModelEntry[]) {
  const links = new Map<string, string>();
  function root(id: string) {
    let parent = id;
    while (links.has(parent) && links.get(parent) !== parent) parent = lookup(links, parent);
    while (id !== parent) {
      const next = lookup(links, id);
      links.set(id, parent);
      id = next;
    }
    return parent;
  }
  for (const { node } of items) {
    const group = root(node.model);
    links.set(group, group);
    for (const key of node.shapes) links.set(root(key.model), group);
  }
  const groups = new Map<string, string[]>();
  for (const id of links.keys()) {
    const key = root(id);
    if (!groups.has(key)) groups.set(key, []);
    lookup(groups, key).push(id);
  }
  return groups.values();
}

function relativeBounds(doc: VoxelDocument) {
  const box = occupiedBounds(doc.layers.map((l) => l.volume));
  const center = pivot(doc.size);
  return box && { min: sub(box.min, center), max: sub(box.max, center) };
}
function crop(doc: VoxelDocument, origin: Point, size: Point) {
  const layers = doc.layers.map((l) => {
    if (l.locked && l.volume.count) throw Error("Снимите блокировку слоёв в модели перед подгонкой.");
    const volume = new VoxelVolume(size);
    const [a, b, c] = origin;
    l.volume.forEach((x, y, z, i) => volume.set(x - a, y - b, z - c, i));
    return { ...l, volume };
  });
  const result = new VoxelDocument(layers[0].volume, doc.palette);
  result.layers = layers;
  return result;
}
const storage = (doc: VoxelDocument) =>
  doc.layers.reduce((n, l) => n + l.volume.allocatedChunks * 608, 0);

export function fitObjects(p: Project) {
  const items = p.leaves;
  if (!items.length) return false;
  if (items.some((it) => it.locked)) throw Error("Среди выбранных моделей есть заблокированные.");
  const selected = new Set(items.map((it) => it.node.id)),
    outside = new Set<string>();
  for (const n of p.state.nodes)
    if (!selected.has(n.id)) {
      if (n.model) outside.add(n.model);
      for (const key of n.shapes) outside.add(key.model);
    }
  const models = new Map(p.state.models),
    replacement = new Map<string, string>(),
    offsets = new Map<string, Vec3>();
  let bytes = 0;
  for (const ids of sharedFrames(items)) {
    const box = mergeBoxes(
      ids.map((id) => relativeBounds(lookup(models, id))).filter((box) => box !== null),
    );
    if (!box) continue;
    const size = extent(box),
      offset = add(box.min, pivot(size));
    for (const id of ids) {
      const doc = lookup(models, id),
        origin = add(box.min, pivot(doc.size));
      if (!origin.some(Boolean) && size.every((v, i) => v === doc.size[i])) continue;
      const fitted = crop(doc, origin, size);
      const next = outside.has(id) ? p.next("m") : id;
      replacement.set(id, next);
      models.set(next, fitted);
      offsets.set(id, offset);
      bytes += Math.max(storage(doc), storage(fitted));
    }
  }
  if (!replacement.size) return false;
  const nodes = p.state.nodes.map((n) => {
    if (!n.model || !selected.has(n.id)) return n;
    const offset = offsets.get(n.model);
    if (!offset && !n.shapes.some((k) => replacement.has(k.model))) return n;
    // Multiply from the right. The local origin moves with the object at
    // each rotated key, including under animated parents. composeTrack
    // inserts keys only where integer interpolation would otherwise drift.
    const pose = offset?.some(Boolean)
      ? composeTrack(n, { r: [1, 2, 3], t: offset, keys: [] }, p.state.timeline.interpolate)
      : null;
    if (pose && (!validTransform(pose) || !pose.keys.every(validTransform)))
      throw Error("После подгонки центр модели выйдет за пределы сцены.");
    if (pose) bytes += 128 * pose.keys.length;
    return {
      ...n,
      ...pose,
      model: replacement.get(n.model) ?? n.model,
      shapes: n.shapes.map((k) =>
        replacement.has(k.model) ? { ...k, model: lookup(replacement, k.model) } : k,
      ),
    };
  });
  validateGroupLinks(nodes);
  return p.commit({ models, nodes }, [...p.selection], p.activeId, null, bytes);
}
