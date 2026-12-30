import { names } from "../model/names.ts";
import { isRecord, isList } from "../model/values.ts";
import type { CameraSnapshot } from "../model/document.ts";
import type { Bounds, Vec3 } from "../model/volume.ts";
import type { EnvironmentSource, Materials, RenderSettings } from "../model/materials.ts";
import type { Ray, RayHit } from "../model/raycast.ts";
import type { ShapeKey, Timeline, TransformTrack } from "./frames.ts";
import type { Transform } from "./transform.ts";
import { VoxelDocument, layer } from "../model/document.ts";
import { transformAt, shapeAt, defaultTimeline, validFrame } from "./frames.ts";
import {
  validTransform,
  compose,
  identity,
  modelTransform,
  worldBox,
  mergeBoxes,
  linear,
  inverse,
  point,
  cellAt,
} from "./transform.ts";
import { raycast } from "../model/raycast.ts";
import { GroupLinkError, maxNodes, maxDepth, validateGroupLinks } from "./group-links.ts";

type Item = { name: string; visible: boolean; locked: boolean };
export type SceneLayer = Item & { id: number; color?: number };
export type SceneNode = Item &
  TransformTrack & {
    id: string;
    model: string | null;
    layer: number;
    parent: string | null;
    shapes: ShapeKey[];
    loopShape?: boolean;
    groupRef?: string;
  };
export type ModelNode = SceneNode & { model: string };
export type GroupNode = SceneNode & { model: null };
export type Pattern = { name: string; doc: VoxelDocument; sourceId?: string };

export type SceneState = {
  nodes: SceneNode[];
  layers: SceneLayer[];
  models: Map<string, VoxelDocument>;
  timeline: Timeline;
  patterns: Pattern[];
};
type SceneStructure = Omit<SceneState, "patterns"> & { patterns?: Pattern[] };
export type SceneData = SceneStructure & {
  palette: Uint32Array;
  materials: Materials;
  render: Partial<RenderSettings>;
  cameras: Record<string, CameraSnapshot>;
  notes: string[];
  environment?: EnvironmentSource | null;
};

type Entry = {
  parent: GroupEntry | null;
  local: Transform;
  transform: Transform;
  visible: boolean;
  locked: boolean;
  depth: number;
  children: SceneEntry[];
  box: Bounds;
};
export type ModelEntry = Entry & {
  node: ModelNode;
  model: string;
  doc: VoxelDocument;
  matrix: Transform;
};
export type GroupEntry = Entry & {
  node: GroupNode;
  model?: never;
  doc?: never;
  matrix?: never;
};
export type SceneEntry = ModelEntry | GroupEntry;
export type SceneGraph = {
  byId: Map<string, SceneEntry>;
  items: ModelEntry[];
  roots: SceneEntry[];
  visible: ModelEntry[];
  box: Bounds;
  groupRefs: Map<string, SceneNode[]>;
};
export type SceneHit = RayHit & { entry: ModelEntry; world: Vec3 };

export function objectNode<M extends string | null>(
  id: string,
  model: M,
  layer: number,
  name: string,
  t: Vec3 = [0, 0, 0],
  parent: string | null = null,
): SceneNode & { model: M } {
  return {
    id,
    model,
    layer,
    name,
    t,
    parent,
    visible: true,
    locked: false,
    r: [1, 2, 3],
    keys: [],
    shapes: [],
  };
}
export function initialData(doc: VoxelDocument, name = names().model): SceneData {
  const { palette, materials, render, cameras = {}, notes = [], environment = null } = doc;
  return {
    palette,
    materials,
    render,
    cameras,
    notes,
    environment,
    timeline: defaultTimeline(),
    layers: [{ id: 0, name: names().layer + " 1", visible: true, locked: false }],
    nodes: [objectNode("n1", "m1", 0, name, [0, 0, Math.floor(doc.size[2] / 2)])],
    models: new Map([["m1", doc]]),
  };
}
export function copyModel(doc: VoxelDocument) {
  const [first, ...rest] = doc.layers;
  const copy = new VoxelDocument(first.volume.clone(), doc.palette);
  copy.layers = [first, ...rest].map((l) => ({
    ...layer(l.name, l === first ? copy.layers[0].volume : l.volume.clone()),
    visible: l.visible,
    locked: l.locked,
  }));
  return copy;
}
const validName = (n: unknown): n is string =>
  typeof n === "string" && n.length > 0 && n.length <= 2048;
function verify(ok: unknown, message = "Повреждена структура сцены."): asserts ok {
  if (!ok) throw new Error(message);
}
function modelMap(value: unknown): value is Map<unknown, unknown> {
  return value instanceof Map;
}
function validItem(item: unknown): item is Item & Record<string, unknown> {
  return (
    isRecord(item) &&
    validName(item.name) &&
    typeof item.visible === "boolean" &&
    typeof item.locked === "boolean"
  );
}
function checkNode(
  n: unknown,
  ids: Map<string, SceneNode>,
  layers: Set<number>,
  models: Map<unknown, unknown>,
): asserts n is SceneNode {
  verify(
    validItem(n) &&
      validName(n.id) &&
      !ids.has(n.id) &&
      typeof n.layer === "number" &&
      layers.has(n.layer) &&
      (n.model === null || models.has(n.model)) &&
      validTransform(n),
    "Некорректный объект сцены.",
  );
  verify(
    n.groupRef === undefined || (n.model === null && validName(n.groupRef)),
    "Некорректная ссылка на группу.",
  );
  verify(["loopTransform", "loopShape"].every((k) => n[k] === undefined || typeof n[k] === "boolean"));
  for (const name of ["keys", "shapes"]) {
    const keys = n[name];
    const message = "Некорректные ключи объекта.";
    verify(isList(keys), message);
    let previous = -1;
    for (const key of keys) {
      verify(
        isRecord(key) &&
          validFrame(key.frame) &&
          key.frame > previous &&
          (name === "shapes" ? n.model !== null && models.has(key.model) : validTransform(key)),
        message,
      );
      previous = key.frame;
    }
  }
}

function checkStructure(data: unknown, pendingLinks: boolean): asserts data is SceneStructure {
  verify(isRecord(data));
  const { nodes, layers, models, timeline: t } = data;
  verify(
    isList(nodes) && nodes.length && isList(layers) && layers.length && modelMap(models) && models.size,
  );
  if (nodes.length > maxNodes) throw new GroupLinkError("В сцене больше 100 000 узлов.");
  verify(
    isRecord(t) &&
      validFrame(t.start) &&
      validFrame(t.end) &&
      t.start <= t.end &&
      typeof t.fps === "number" &&
      Number.isInteger(t.fps) &&
      t.fps >= 1 &&
      t.fps <= 120 &&
      typeof t.loop === "boolean" &&
      typeof t.interpolate === "boolean",
    "Некорректный диапазон анимации.",
  );
  const layerIds = new Set<number>();
  for (const l of layers) {
    verify(
      validItem(l) &&
        typeof l.id === "number" &&
        Number.isSafeInteger(l.id) &&
        l.id >= 0 &&
        !layerIds.has(l.id),
      "Некорректный слой сцены.",
    );
    verify(
      l.color === undefined ||
        (typeof l.color === "number" &&
          Number.isInteger(l.color) &&
          l.color >= 0 &&
          l.color <= 0xffffff),
      "Некорректная метка слоя.",
    );
    layerIds.add(l.id);
  }
  for (const [id, doc] of models) verify(validName(id) && doc instanceof VoxelDocument);
  verify(
    data.patterns === undefined ||
      (isList(data.patterns) &&
        data.patterns.every(
          (item) =>
            isRecord(item) &&
            validName(item.name) &&
            item.doc instanceof VoxelDocument &&
            (item.sourceId === undefined || validName(item.sourceId)),
        )),
    "Некорректная библиотека штампов.",
  );
  const ids = new Map<string, SceneNode>();
  for (const n of nodes) {
    checkNode(n, ids, layerIds, models);
    ids.set(n.id, n);
  }
  const checked = [...ids.values()];
  verify(
    checked.some((n) => n.model !== null),
    "Сцена без моделей.",
  );
  for (const n of checked) {
    let parent = n.parent,
      depth = 0;
    while (parent !== null) {
      const group = ids.get(parent);
      if (group?.model !== null || ++depth > maxDepth)
        throw new GroupLinkError("Цикл, отсутствие родителя или превышение глубины 128.");
      if (n.groupRef && n.groupRef === group.groupRef)
        throw new GroupLinkError("Группа не может содержать ссылку на себя.");
      parent = group.parent;
    }
  }
  if (!pendingLinks) validateGroupLinks(checked);
}

export function validateScene<T>(data: T, { pendingLinks = false } = {}): T & SceneStructure {
  checkStructure(data, pendingLinks);
  return data;
}

function isModel(node: SceneNode): node is ModelNode {
  return node.model !== null;
}
function isGroup(node: SceneNode): node is GroupNode {
  return node.model === null;
}

// Evaluate the graph once per revision. Model geometry stays shared even
// when placed many times, animated or nested under a rotated group.
export function evaluateGraph(data: SceneStructure, frame = 0): SceneGraph {
  const byId = new Map<string, SceneEntry>(),
    children = new Map<string | null, SceneNode[]>(),
    items: ModelEntry[] = [],
    groupRefs = new Map<string, SceneNode[]>();
  const layers = new Map(data.layers.map((l) => [l.id, l]));
  for (const node of data.nodes) {
    const siblings = children.get(node.parent);
    if (siblings) siblings.push(node);
    else children.set(node.parent, [node]);
    if (node.groupRef) {
      const instances = groupRefs.get(node.groupRef);
      if (instances) instances.push(node);
      else groupRefs.set(node.groupRef, [node]);
    }
  }
  function evaluate(node: SceneNode, parent: GroupEntry | null): SceneEntry {
    const layer = layers.get(node.layer);
    verify(layer, "Некорректный слой сцены.");
    const local = transformAt(node, frame, data.timeline.interpolate);
    const transform = compose(parent?.transform ?? identity(), local);
    const visible = node.visible && layer.visible && (parent?.visible ?? true);
    const locked = node.locked || layer.locked || !!parent?.locked;
    const common = {
      parent,
      local,
      transform,
      visible,
      locked,
      depth: parent ? parent.depth + 1 : 0,
      children: [],
    };
    if (isModel(node)) {
      const model = shapeAt(node, frame);
      const doc = data.models.get(model);
      verify(doc, "Некорректный объект сцены.");
      const matrix = modelTransform(transform, doc.size);
      const entry: ModelEntry = {
        node,
        ...common,
        model,
        doc,
        matrix,
        box: worldBox(matrix, doc.size),
      };
      byId.set(node.id, entry);
      items.push(entry);
      return entry;
    }
    verify(isGroup(node));
    const entry: GroupEntry = { node, ...common, box: { min: transform.t, max: transform.t } };
    byId.set(node.id, entry);
    entry.children = (children.get(node.id) ?? []).map((n) => evaluate(n, entry));
    entry.box = mergeBoxes(entry.children.map((it) => it.box)) ?? entry.box;
    return entry;
  }
  const roots = (children.get(null) ?? []).map((node) => evaluate(node, null));
  const visible = items.filter((it) => it.visible);
  const box: Bounds = mergeBoxes(visible.map((it) => it.box)) ?? { min: [0, 0, 0], max: [0, 0, 0] };
  return { byId, items, roots, visible, box, groupRefs };
}
export function pickObject(graph: Pick<SceneGraph, "visible">, ray: Ray) {
  let best: SceneHit | null = null;
  for (const entry of graph.visible) {
    const local = inverse(entry.matrix);
    const hit = raycast(
      entry.doc.visibleVolume,
      point(local, ray.origin),
      linear(local.r, ray.direction),
    );
    if (hit && (!best || hit.t <= best.t)) {
      best = {
        ...hit,
        entry,
        normal: linear(entry.matrix.r, hit.normal),
        world: cellAt(entry.matrix, ...hit.cell),
      };
    }
  }
  return best;
}
