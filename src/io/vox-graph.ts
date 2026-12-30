import { names as newNames } from "../model/names.ts";
import type { Reader, Writer } from "./vox-binary.ts";
import type { VoxDictionary } from "../model/materials.ts";
import type { VoxelDocument } from "../model/document.ts";
import { mapVec3, type Vec3, type Point } from "../model/volume.ts";
import type { SceneLayer, SceneNode, SceneState } from "../scene/graph.ts";
import type { Timeline, TransformKey, ShapeKey } from "../scene/frames.ts";
import type { Transform } from "../scene/transform.ts";
import type { CheckVolume } from "./volume-budget.ts";
import { lookup } from "../scene/state.ts";

type NodeHeader = { id: number; attrs: VoxDictionary };
type VoxTransform = NodeHeader &
  Transform & {
    type: "nTRN";
    child: number;
    layer: number;
    keys: TransformKey[];
    localKeys?: TransformKey[];
  };
type VoxShape = NodeHeader & {
  type: "nSHP";
  model: number;
  shapes: { model: number; frame: number }[];
  local?: { model: string; shapes: ShapeKey[] };
};
type VoxGroup = NodeHeader & { type: "nGRP"; children: number[] };
export type VoxNode = VoxTransform | VoxShape | VoxGroup;
export type VoxGraph = Map<number, VoxNode>;
type KeyFields = { _t: string; _r: string; _f: number; _vb_sample?: string; _vb_hold?: string };
type GroupPlan = { children: number[] };
type FileRecord = GroupPlan | { node: SceneNode; child: number } | { shape: SceneNode };

import { check, int32 } from "./vox-binary.ts";
import { copyModel, objectNode } from "../scene/graph.ts";
import { shapeIndex, validFrame, transformAt } from "../scene/frames.ts";
import { maxNodes } from "../scene/group-links.ts";

export function integer(value: string) {
  check(/^[+-]?\d+$/.test(value), "Ожидалось целое число.");
  return int32(Number(value));
}

export function vector(value: string, count: 2): [number, number];
export function vector(value: string, count: 3): Vec3;
export function vector(value: string, count: number) {
  const values = value.trim().split(/\s+/).map(integer);
  check(values.length === count, "Неверное число координат.");
  return values;
}

export function rotationFromVox(value: string) {
  const bits = integer(value),
    a = bits & 3,
    b = (bits >> 2) & 3;
  check(bits >= 0 && bits < 128 && a !== b && a < 3 && b < 3, "Некорректный поворот.");
  return mapVec3([a, b, 3 - a - b], (axis, i) => (axis + 1) * (bits & (16 << i) ? -1 : 1));
}
export function rotationToVox(r: Point) {
  let bits = (Math.abs(r[0]) - 1) | ((Math.abs(r[1]) - 1) << 2);
  for (let i = 0; i < 3; i++) if (r[i] < 0) bits |= 16 << i;
  return String(bits);
}

function keys<T extends { frame: number | undefined }>(records: T[]) {
  if (records.length === 1 && records[0].frame === undefined) return [];
  const list = records
    .map((record, i) => ({ ...record, frame: record.frame ?? i }))
    .sort((a, b) => a.frame - b.frame);
  check(
    list.every((k, i) => validFrame(k.frame) && (!i || k.frame !== list[i - 1].frame)),
    "Недопустимый или повторный ключ анимации. Диапазон 0–360.",
  );
  return list;
}
function transform(dict: VoxDictionary) {
  return {
    t: vector(dict._t ?? "0 0 0", 3),
    r: rotationFromVox(dict._r ?? "4"),
    frame: dict._f == null ? undefined : integer(dict._f),
    hold: dict._vb_hold === "1" || dict._vb_sample === "1",
  };
}

export function readNode(graph: VoxGraph, type: VoxNode["type"], reader: Reader) {
  const id = reader.int(),
    attrs = reader.dict();
  check(id >= 0 && !graph.has(id), "Некорректный или повторный номер узла.");
  let node: VoxNode;
  if (type === "nTRN") {
    const child = reader.int();
    check(reader.int() === -1, "Неверное резервное поле nTRN.");
    const layer = reader.int();
    check(layer >= -1, "Неверный номер слоя nTRN.");
    const count = reader.count(4, "nTRN");
    check(count > 0 && count <= 361, "Число кадров nTRN вне диапазона 1–361.");
    const frames = Array.from({ length: count }, () => transform(reader.dict()));
    const track = keys(frames).filter((key) => !key.hold);
    const first = track[0] ?? frames[0];
    const baseT = attrs._vb_t ?? attrs._frm_t,
      baseR = attrs._vb_r ?? attrs._frm_r;
    const t = baseT == null ? first.t : vector(baseT, 3);
    const r = baseR == null ? first.r : rotationFromVox(baseR);
    node = { type, attrs, id, child, layer, keys: track, t, r };
    if (attrs._vb_base === "1" && node.keys[0]?.frame === 0) node.keys.shift();
  } else if (type === "nGRP") {
    node = {
      type,
      attrs,
      id,
      children: Array.from({ length: reader.count(4, "nGRP") }, () => reader.int()),
    };
  } else {
    const count = reader.count(8, "nSHP");
    check(count > 0 && count <= 361, "Число кадров nSHP вне диапазона 1–361.");
    const frames = Array.from({ length: count }, () => {
      const model = reader.int(),
        fields = reader.dict();
      return { model, frame: fields._f == null ? undefined : integer(fields._f) };
    });
    const shapes = keys(frames);
    const baseModel = attrs._vb_id ?? attrs._frm_id;
    const model = baseModel == null ? (shapes[0] ?? frames[0]).model : integer(baseModel);
    node = { type, attrs, id, model, shapes };
    if (attrs._vb_base === "1" && node.shapes[0]?.frame === 0) node.shapes.shift();
  }
  graph.set(id, node);
}

export function layerFields(id: number, attrs: VoxDictionary) {
  const layer: SceneLayer = {
    id,
    name: attrs._name || newNames().layer + " " + (id + 1),
    visible: attrs._hidden !== "1",
    locked: attrs._locked === "1",
  };
  if (attrs._color != null) {
    const rgb = vector(attrs._color, 3);
    check(
      rgb.every((n) => n >= 0 && n <= 255),
      "Неверный цвет слоя.",
    );
    layer.color = (rgb[0] << 16) | (rgb[1] << 8) | rgb[2];
  }
  return layer;
}

export function sceneNodes(
  graph: VoxGraph,
  models: Map<string, VoxelDocument>,
  layers: Map<number, SceneLayer>,
  warn: (message: string) => void,
  version: number,
  checkVolume?: CheckVolume,
): SceneNode[] {
  const names = Array.from(models.keys());
  const modelName = (i: number) => {
    check(names[i] != null, "Ссылка на отсутствующую модель.");
    return names[i];
  };
  if (!layers.size) layers.set(0, layerFields(0, {}));
  const fallback = layers.keys().next().value ?? 0;
  if (!graph.size) {
    const node = objectNode("n1", names[0], fallback, newNames().model + " 1", [
      0,
      0,
      lookup(models, names[0]).size[2] >> 1,
    ]);
    if (names.length > 1) {
      check(names.length <= 361, "Слишком много кадров PACK.");
      node.shapes = names.map((model, frame) => ({ model, frame }));
      warn("Модели без графа прочитаны как последовательность кадров.");
    }
    return [node];
  }
  // XYZI is storage. Only traversing the same nSHP a second time denotes
  // another placement of the same editable shape. Independent shapes get
  // separate copy-on-write documents. Repeated keys within a track reuse
  // the same document until the project edits one of those frames.
  const used = new Set<number>(),
    shared = new Map<number, string>();
  function localShape(child: VoxShape) {
    if (child.local) return child.local;
    const local = child.attrs._vb_shared === "1" ? shared : new Map<number, string>();
    function claim(index: number) {
      if (local.has(index)) return lookup(local, index);
      let id = modelName(index);
      if (used.has(index)) {
        const source = lookup(models, id);
        const doc = copyModel(source);
        checkVolume?.(doc.visibleVolume);
        const { materials, render, cameras, notes } = source;
        Object.assign(doc, { materials, render, cameras, notes });
        id = "m" + (models.size + 1);
        models.set(id, doc);
      }
      used.add(index);
      local.set(index, id);
      return id;
    }
    const model = claim(child.model);
    const shapes = child.shapes.map((key) => ({ frame: key.frame, model: claim(key.model) }));
    return (child.local = { model, shapes });
  }
  const transforms: VoxTransform[] = [],
    childIds = new Map<number, number>();
  for (const n of graph.values()) {
    if (n.type === "nGRP") {
      // VOX 200 gives earlier instances priority. The editor and VOX 150
      // put the last instance on top. Reverse siblings at every depth.
      if (version === 200) n.children.reverse();
      for (const id of n.children) {
        check(graph.get(id)?.type === "nTRN", "В группе отсутствует дочерний nTRN.");
        childIds.set(id, (childIds.get(id) ?? 0) + 1);
      }
    } else if (n.type === "nTRN") {
      const child = graph.get(n.child);
      check(child && child.type !== "nTRN", "Отсутствует группа или форма nTRN.");
      transforms.push(n);
    } else {
      modelName(n.model);
      for (const k of n.shapes) modelName(k.model);
    }
  }
  const roots = transforms.filter((n) => !childIds.has(n.id));
  // Один nGRP может иметь несколько размещений nTRN. Унаследованный
  // повтор внутри такой группы сам по себе отдельной связью не является.
  const uses = new Map<number, number>(),
    namesByTransform = new Map<number, string>(),
    refs = new Map<number, string>();
  for (const tr of transforms)
    if (graph.get(tr.child)?.type === "nGRP")
      uses.set(tr.child, (uses.get(tr.child) ?? 0) + (childIds.get(tr.id) ?? 1));
  if (version === 200) roots.reverse();
  const nodes: SceneNode[] = [],
    stack = new Set<number>(),
    seen = new Set<number>();
  function visit(tr: VoxTransform, parent: string | null, depth: number): void {
    check(depth <= 129 && !stack.has(tr.id), "Цикл или чрезмерная глубина сцены.");
    check(nodes.length < maxNodes, "Слишком много экземпляров в сцене.");
    stack.add(tr.id);
    seen.add(tr.id);
    const child = graph.get(tr.child),
      attrs = tr.attrs;
    check(child && child.type !== "nTRN", "Отсутствует группа или форма nTRN.");
    seen.add(child.id);
    const group = child.type === "nGRP";
    // Drop only the anonymous identity wrapper around the complete VOX scene.
    const wrapper =
      depth === 0 &&
      roots.length === 1 &&
      group &&
      !attrs._name &&
      !child.attrs._name &&
      attrs._hidden !== "1" &&
      attrs._locked !== "1" &&
      (tr.layer < 0 || (tr.layer === 0 && layers.get(0)?.visible && !layers.get(0)?.locked)) &&
      !tr.keys.length &&
      tr.t.every((v) => !v) &&
      tr.r.join() === "1,2,3";
    if (!wrapper) {
      const layer = tr.layer < 0 ? fallback : tr.layer;
      if (!layers.has(layer)) {
        layers.set(layer, layerFields(layer, {}));
        warn("Восстановлены отсутствующие описания слоёв.");
      }
      const seq = nodes.length + 1;
      const name =
        namesByTransform.get(tr.id) ??
        (attrs._name ||
          child.attrs._name ||
          (group ? newNames().group : newNames().object) + " " + seq);
      namesByTransform.set(tr.id, name);
      const node = objectNode(
        "n" + seq,
        group ? null : localShape(child).model,
        layer,
        name,
        [...tr.t],
        parent,
      );
      if (group && (uses.get(child.id) ?? 0) > 1) {
        // Номер блока меняется при экспорте. Нумеруем связи в том же
        // порядке обхода, что и экземпляры, независимо от версии VOX.
        if (!refs.has(child.id)) refs.set(child.id, "g" + (refs.size + 1));
        node.groupRef = lookup(refs, child.id);
      }
      node.r = [...tr.r];
      node.visible = attrs._hidden !== "1" && child.attrs._hidden !== "1";
      node.locked = attrs._locked === "1" || child.attrs._locked === "1";
      if (attrs._loop === "1") node.loopTransform = true;
      if (!group && child.attrs._loop === "1") node.loopShape = true;
      node.keys = tr.localKeys ??= tr.keys.map((k) => ({ frame: k.frame, t: [...k.t], r: [...k.r] }));
      if (!group) node.shapes = localShape(child).shapes;
      nodes.push(node);
      parent = node.id;
    }
    if (group)
      for (const id of child.children) {
        const next = graph.get(id);
        check(next?.type === "nTRN", "В группе отсутствует дочерний nTRN.");
        visit(next, parent, depth + 1);
      }
    stack.delete(tr.id);
  }
  for (const tr of roots) visit(tr, null, 0);
  check(
    transforms.every((n) => seen.has(n.id)),
    "Цикл или недоступный узел сцены.",
  );
  if (seen.size !== graph.size) warn("Пропущены формы или группы без экземпляров.");
  return nodes;
}

function attributes(item: Pick<SceneLayer, "name" | "visible" | "locked">) {
  const attrs: VoxDictionary = { _name: item.name };
  if (!item.visible) attrs._hidden = "1";
  if (item.locked) attrs._locked = "1";
  return attrs;
}
function transformFields(value: Transform) {
  return { _t: value.t.join(" "), _r: rotationToVox(value.r) };
}

// A VOX reader interpolates positions even when the editor uses stepped
// playback. Hold the previous position through the last intervening frame.
function insertHolds(frames: KeyFields[]) {
  for (let i = frames.length - 1; i > 0; i--) {
    const prev = frames[i - 1],
      next = frames[i];
    if (next._f - prev._f > 1 && prev._t !== next._t)
      frames.splice(i, 0, { ...prev, _f: next._f - 1, _vb_hold: "1" });
  }
}

// The 0.99.7.2 Windows editor keeps nSHP._loop but drops nTRN._loop on
// Save As. Repeat a transform's key times explicitly in the playback range.
// Complete cycles stay sparse. At an edge, sampling the truncated interval
// avoids changing the integer poses through a second interpolation.
function extendLoop(frames: KeyFields[], node: SceneNode, timeline: Timeline) {
  if (!node.loopTransform || frames.length < 2) return;
  const first = frames[0],
    last = frames[frames.length - 1];
  if (frames.every((f) => f._t === first._t && f._r === first._r)) return;
  const period = last._f - first._f + 1;
  const sample = (frame: number) => ({
    ...transformFields(transformAt(node, frame, timeline.interpolate)),
    _f: frame,
    _vb_sample: "1",
  });
  const original = frames.slice();
  if (first._f > 0) frames.unshift(...Array.from({ length: first._f }, (_, f) => sample(f)));
  for (let offset = period; offset + first._f <= timeline.end; offset += period) {
    for (const entry of original) {
      const frame = entry._f + offset;
      if (frame > timeline.end) break;
      frames.push({ ...entry, _f: frame, _vb_sample: "1" });
    }
  }
  for (let f = frames[frames.length - 1]._f + 1; f <= timeline.end; f++) frames.push(sample(f));
}

// Some readers fuse a multiply and add before truncating a float to a voxel.
// The three evaluation orders may even agree on a wrong, off-by-one
// coordinate for a stationary axis. Bake either kind of unstable interval.
function unstable(a: Point, b: Point, duration: number, bake: boolean) {
  const round = Math.fround,
    voxel = (n: number) => Math.trunc(round(n));
  for (let i = 1; i < duration; i++) {
    const fraction = round(i / duration),
      inv = round(1 - fraction);
    for (let axis = 0; axis < 3; axis++) {
      if (!bake && a[axis] !== b[axis]) continue;
      const left = inv * a[axis],
        right = fraction * b[axis];
      const ordinary = voxel(round(left) + round(right));
      if (a[axis] === b[axis] && ordinary !== a[axis]) return true;
      if (bake && (ordinary !== voxel(left + round(right)) || ordinary !== voxel(round(left) + right)))
        return true;
    }
  }
  return false;
}
function insertSamples(frames: KeyFields[], node: SceneNode, interpolate: boolean, bake: boolean) {
  for (let i = frames.length - 1; i > 0; i--) {
    const prev = frames[i - 1],
      next = frames[i],
      length = next._f - prev._f;
    if (length <= 1 || !unstable(vector(prev._t, 3), vector(next._t, 3), length, bake)) continue;
    const samples: KeyFields[] = [];
    for (let frame = prev._f + 1; frame < next._f; frame++) {
      const local = transformAt(node, frame, interpolate);
      samples.push({ ...transformFields(local), _f: frame, _vb_sample: "1" });
    }
    frames.splice(i, 0, ...samples);
  }
}

// MagicaVoxel 0.99.7.2 also addresses node chunks by their physical ordinal.
// A valid graph with interleaved, non-ordinal IDs may become empty when saved
// there. Plan in file order before writing forward references to children.
function planGraph(nodes: SceneNode[]) {
  const byParent = new Map<string | null, SceneNode[]>(),
    groups = new Map<string, number>(),
    shapes = new Map<SceneNode, number>(),
    shape = shapeIndex<SceneNode>();
  for (const node of nodes) {
    const siblings = byParent.get(node.parent);
    if (siblings) siblings.push(node);
    else byParent.set(node.parent, [node]);
  }
  const root: GroupPlan = { children: [] },
    plan: FileRecord[] = [root];
  function visit(node: SceneNode): number {
    const transform = { node, child: 0 },
      index = plan.push(transform);
    const group = node.model === null;
    const prior = group ? node.groupRef && groups.get(node.groupRef) : shapes.get(shape(node));
    if (prior) {
      transform.child = prior;
      return index;
    }
    transform.child = plan.length + 1;
    if (group) {
      if (node.groupRef) groups.set(node.groupRef, transform.child);
      const record: GroupPlan = { children: [] };
      plan.push(record);
      record.children = (byParent.get(node.id) ?? []).toReversed().map(visit);
    } else {
      shapes.set(shape(node), transform.child);
      plan.push({ shape: node });
    }
    return index;
  }
  root.children = (byParent.get(null) ?? []).toReversed().map(visit);
  return plan;
}

export function writeGraph(
  writer: Writer,
  data: Pick<SceneState, "models" | "nodes" | "layers" | "timeline">,
  bake: boolean,
) {
  const plan = planGraph(data.nodes);
  // VBOX also supports linking individual documents across otherwise
  // different tracks. Preserve that explicit relationship as an extension.
  // Native nSHP records without it remain independent.
  const owners = new Map<string, SceneNode>(),
    shared = new Set<SceneNode>();
  for (const record of plan) {
    if (!("shape" in record)) continue;
    const node = record.shape;
    const ids = new Set(node.shapes.map((k) => k.model));
    if (node.model) ids.add(node.model);
    for (const id of ids) {
      const prior = owners.get(id);
      if (prior) shared.add(prior).add(node);
      owners.set(id, node);
    }
  }
  const models = new Map<string, number>(),
    storage = new Map<object, number>(),
    trackStorage = new Map<SceneNode, Set<object>>();
  let count = 0;
  for (const [id, doc] of data.models) {
    const owner = owners.get(id),
      volume = doc.visibleVolume;
    // Distinct nSHP nodes can reuse a physical XYZI, even across animation
    // tracks. Never fold two independent edits within a single track, or
    // a document explicitly shared by different VBOX tracks.
    let key: object = doc;
    if (owner && !shared.has(owner)) {
      const identity = volume.storageIdentity;
      if (!owner.shapes.length) key = identity;
      else {
        const seen = trackStorage.get(owner) ?? new Set<object>();
        if (!seen.has(identity)) key = identity;
        seen.add(identity);
        trackStorage.set(owner, seen);
      }
    }
    let index = storage.get(key);
    if (index === undefined) {
      index = count++;
      storage.set(key, index);
      writer.model(volume);
    }
    models.set(id, index);
  }
  writer.chunk("nTRN", 0, {}, 1, -1, -1, 1, {});
  function writeTransform(index: number, node: SceneNode, child: number) {
    const attrs = attributes(node);
    if (node.loopTransform) attrs._loop = "1";
    const frames: KeyFields[] = node.keys.map((key) => ({ ...transformFields(key), _f: key.frame }));
    if (frames.length) {
      // Native _frm_* fields describe an unrecorded edit. Setting them on
      // a clean export can hide moving objects and pop a discard prompt.
      attrs._vb_t = node.t.join(" ");
      attrs._vb_r = rotationToVox(node.r);
      if (!node.loopTransform && node.keys[0].frame > 0) {
        attrs._vb_base = "1";
        frames.unshift({ ...transformFields(node), _f: 0 });
      }
      extendLoop(frames, node, data.timeline);
      if (!data.timeline.interpolate) insertHolds(frames);
      // Readers interpolate even constant axes. Protect ordinary float32
      // drift by default, while leaving other sparse motion editable.
      insertSamples(frames, node, data.timeline.interpolate, bake);
    }
    const records = frames.length ? frames : [transformFields(node)];
    writer.chunk("nTRN", index, attrs, child, -1, node.layer, records.length, records);
  }
  function writeShape(child: number, node: SceneNode) {
    check(node.model, "Ссылка на отсутствующую модель.");
    const shapeAttrs: Record<string, string | number> = {},
      shape = lookup(models, node.model);
    if (node.loopShape) shapeAttrs._loop = "1";
    if (shared.has(node)) shapeAttrs._vb_shared = "1";
    const keys: [number, Record<string, number>][] = node.shapes.map(({ frame, model }) => [
      lookup(models, model),
      { _f: frame },
    ]);
    if (keys.length) {
      shapeAttrs._vb_id = shape;
      if (!node.loopShape && node.shapes[0].frame > 0) {
        shapeAttrs._vb_base = "1";
        keys.unshift([shape, { _f: 0 }]);
      }
    } else keys.push([shape, {}]);
    writer.chunk("nSHP", child, shapeAttrs, keys.length, keys);
  }
  for (let id = 1; id <= plan.length; id++) {
    const record = plan[id - 1];
    if ("children" in record) writer.chunk("nGRP", id, {}, record.children.length, record.children);
    else if ("shape" in record) writeShape(id, record.shape);
    else writeTransform(id, record.node, record.child);
  }
  for (const layer of data.layers) {
    const attrs = attributes(layer),
      rgb = layer.color;
    if (rgb != null) {
      check(Number.isInteger(rgb) && rgb >= 0 && rgb <= 0xffffff, "Неверный цвет слоя.");
      attrs._color = [rgb >> 16, (rgb >> 8) & 255, rgb & 255].join(" ");
    }
    writer.chunk("LAYR", layer.id, attrs, -1);
  }
}
