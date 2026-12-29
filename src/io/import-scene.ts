import type { Project } from "../scene/project.ts";
import type { SceneState, SceneLayer } from "../scene/graph.ts";
import type { Vec3 } from "../model/volume.ts";
import type { Checkpoint } from "./document-transfer.ts";
import type { TransferLayer } from "./component-transfer.ts";
import type { ImportSource } from "./import-scene-read.ts";
import type { ProtectedItems, ColorMode } from "./import-scene-colors.ts";
import { lookup } from "../scene/state.ts";
type Target = ReturnType<typeof importTarget>;
type Prepared = {
  target: Target;
  full: ImportSource;
  reserved: Set<number>;
  objectClipboard?: ProtectedItems["objects"];
};
export type ImportScope = "scene" | "object" | "model";
export type SceneImport = ReturnType<typeof chooseSceneImport>;
export type InsertOptions = {
  name: string;
  mode?: ColorMode;
  expand?: boolean;
  allowLoss?: boolean;
  offset?: Vec3;
};
import { paletteCommand } from "../editor/colors.ts";
import { reservedColors, planSceneColors } from "./import-scene-colors.ts";
import { unpackScene } from "./component-transfer.ts";
import { objectNode } from "../scene/graph.ts";
import { ancestors, moveToParent } from "../scene/world-tools.ts";
import { validTransform, vector } from "../scene/transform.ts";
import { transformAt } from "../scene/frames.ts";

function validateTarget(project: Project, depth: number) {
  const layer = project.state.layers.find((item) => item.id === project.layerId);
  if (!layer?.visible || layer.locked) throw Error("Выберите видимый и незаблокированный слой мира.");
  const group = project.scopeEntry;
  if (project.scope !== null && (!group || group.locked || !group.visible))
    throw Error("Открытая группа скрыта или заблокирована. Выйдите из неё или измените доступ.");
  if ((group?.depth ?? -1) + 2 + depth > 128)
    throw Error("Добавление группы превысит глубину 128. Поднимитесь на уровень выше.");
  if (project.journal.strokeOwner) throw Error("Сначала завершите текущую операцию.");
}

// Capture before asynchronous parsing, then verify again after volume assembly.
// Reading the project, including an interpolated frame, must not create a key.
export function importTarget(project: Project) {
  validateTarget(project, 0);
  const { layerId, scope, state, current } = project,
    { frame } = project.doc;
  const verify = (depth: number) => {
    validateTarget(project, depth);
    if (
      project.current !== current ||
      project.state !== state ||
      project.layerId !== layerId ||
      project.scope !== scope ||
      project.doc.frame !== frame
    )
      throw Error("Сцена или текущий кадр изменились. Выберите файл заново.");
  };
  return { project, verify, options: { interpolate: state.timeline.interpolate, frame } };
}

export async function prepareSceneImport(
  target: Target,
  source: ImportSource,
  protectedItems?: ProtectedItems,
  checkpoint?: Checkpoint,
) {
  const { project, verify } = target;
  verify(source.depth);
  if (source.data.timeline.interpolate !== project.state.timeline.interpolate)
    throw Error("Изменился режим интерполяции. Выберите файл заново.");
  // The scan may yield between layers or bands. Edit + Undo restores the
  // command pointer but a color could have been absent when its band ran.
  const revision = project.doc.revision;
  const reserved = await reservedColors(project, protectedItems, checkpoint);
  verify(source.depth);
  if (project.doc.revision !== revision)
    throw Error("Сцена изменилась во время проверки палитры. Выберите файл заново.");
  return chooseSceneImport({
    target,
    full: source,
    reserved,
    objectClipboard: protectedItems?.objects,
  });
}

// Take an ancestor path, never a flattened world. This keeps hidden parents
// hidden and preserves rotations even when the object shares a source model.
function singleObject(full: ImportSource, index: number, snapshot: boolean): ImportSource {
  const member = full.members[index],
    data = full.data;
  if (!member) throw Error("Выберите объект исходной сцены.");
  const byId = new Map(data.nodes.map((n) => [n.id, n]));
  const path = new Set<string>(),
    selectedLayers = new Set<number>(),
    selectedModels = new Set<string>();
  let keys = 0,
    extra = 0;
  for (let node = byId.get(member.id); node; node = node.parent ? byId.get(node.parent) : undefined) {
    path.add(node.id);
    selectedLayers.add(node.layer);
  }
  const nodes = data.nodes
    .filter((n) => path.has(n.id))
    .map(({ groupRef, ...node }) => {
      if (snapshot) {
        const { loopTransform, loopShape, ...rest } = node;
        if (node.model !== null) selectedModels.add(member.model);
        return {
          ...rest,
          ...transformAt(node, full.frame, data.timeline.interpolate),
          model: node.model === null ? null : member.model,
          keys: [],
          shapes: [],
        };
      }
      if (node.model !== null) selectedModels.add(node.model);
      for (const key of node.shapes) selectedModels.add(key.model);
      keys += node.keys.length + node.shapes.length;
      extra += full.addedKeys.get(node.id) ?? 0;
      return node;
    });
  const counts = new Uint32Array(256),
    models = new Map<string, TransferLayer[]>();
  let bytesUsed = keys * 144 + nodes.length * 256;
  for (const id of selectedModels) {
    const stats = lookup(full.byModel, id);
    for (let i = 1; i <= 255; i++) counts[i] += stats.counts[i];
    bytesUsed += stats.bytes;
    models.set(id, lookup(data.models, id));
  }
  const layers = data.layers.filter((layer) => selectedLayers.has(layer.id));
  return {
    ...full,
    data: { ...data, nodes, layers, models },
    bytesUsed,
    counts,
    keys,
    extra,
    objects: 1,
    visible: Number(member.visible),
    depth: member.depth,
  };
}

export function chooseSceneImport(prepared: Prepared, scope: ImportScope = "scene", index = 0) {
  if (!["scene", "object", "model"].includes(scope)) throw Error("Неизвестная область добавления.");
  const { target, full, reserved } = prepared,
    { project } = target;
  const source = scope === "scene" ? full : singleObject(full, index, scope === "model");
  target.verify(source.depth);
  const plans = {
    extend: planSceneColors(project.doc, source, reserved, "extend"),
    match: planSceneColors(project.doc, source, reserved, "match"),
  };
  const { timeline } = project.state;
  const range = {
    start: Math.min(timeline.start, source.data.timeline.start),
    end: Math.max(timeline.end, source.data.timeline.end),
  };
  const expands = scope !== "model" && (range.start !== timeline.start || range.end !== timeline.end);
  return { ...prepared, source, range, expands, plans };
}

function freshLayers(current: SceneLayer[], incoming: SceneLayer[]) {
  const used = new Set(current.map((l) => l.id)),
    ids = new Map<number, number>();
  let next = 0;
  const layers = incoming.map((layer) => {
    while (used.has(next)) next++;
    ids.set(layer.id, next);
    return { ...layer, id: next++ };
  });
  return { layers: [...current, ...layers], ids };
}

export async function insertScene(
  prepared: SceneImport,
  { name, mode = "extend", expand = false, allowLoss = false, offset = [0, 0, 0] }: InsertOptions,
  checkpoint?: Checkpoint,
) {
  const { target, source, plans, range, expands, objectClipboard } = prepared;
  const { project, verify } = target;
  verify(source.depth);
  if (!Object.hasOwn(plans, mode)) throw Error("Выберите способ переноса цветов.");
  const plan = plans[mode];
  if ((plan.loss || source.materialLoss) && !allowLoss)
    throw Error("Подтвердите замену цветов или материалов.");
  if (!name?.trim() || name.length > 2048) throw Error("Укажите имя группы.");
  if (!vector(offset)) throw Error("Введите целочисленный сдвиг от −1048576 до 1048576.");
  const state = project.state;
  // Move the wrapper alone. Each imported track, including local loops,
  // remains relative to its original parent throughout the full 0..360 range.
  const root = moveToParent(
    objectNode("group", null, project.layerId, name.trim()),
    [],
    ancestors(project.scopeEntry),
    state.timeline.interpolate,
    offset,
  );
  if (!validTransform(root) || !root.keys.every(validTransform))
    throw Error("Сдвиг группы выходит за допустимый диапазон. Измените положение.");
  const foreign = await unpackScene(source.data, checkpoint, plan.map);
  if (checkpoint) await checkpoint();
  verify(source.depth);
  const { layers, ids: layerIds } = freshLayers(state.layers, foreign.layers);
  const reserved = new Set(state.patterns.map((item) => item.sourceId));
  if (objectClipboard) for (const id of objectClipboard.models.keys()) reserved.add(id);
  const modelIds = new Map<string, string>(),
    models = new Map(state.models);
  for (const [id, doc] of foreign.models) {
    let fresh: string;
    do fresh = project.next("m");
    while (reserved.has(fresh));
    modelIds.set(id, fresh);
    models.set(fresh, doc);
  }
  root.id = project.next("n");
  const nodeIds = new Map(foreign.nodes.map((n) => [n.id, project.next("n")]));
  const groupIds = new Map<string, string>();
  const nodes = [...state.nodes, root];
  for (const node of foreign.nodes) {
    if (node.groupRef && !groupIds.has(node.groupRef)) groupIds.set(node.groupRef, project.next("g"));
    nodes.push({
      ...node,
      id: lookup(nodeIds, node.id),
      layer: lookup(layerIds, node.layer),
      ...(node.groupRef ? { groupRef: lookup(groupIds, node.groupRef) } : {}),
      parent: node.parent === null ? root.id : lookup(nodeIds, node.parent),
      model: node.model === null ? null : lookup(modelIds, node.model),
      shapes: node.shapes.map((k) => ({ frame: k.frame, model: lookup(modelIds, k.model) })),
    });
  }
  const patch: Partial<SceneState> = { layers, nodes, models };
  if (expand && expands) patch.timeline = { ...state.timeline, ...range };
  const colors = plan.changed.length ? paletteCommand(project.doc, [], plan) : null;
  const companion = {
    bytes: source.bytesUsed + (colors?.bytes ?? 256),
    redo: () => colors?.redo(),
    undo: () => colors?.undo(),
  };
  // Keep the previous active model so switching to world mode stores its
  // current view on the correct object. Select only the newly added group.
  const done = project.commit(patch, [root.id], project.activeId, companion);
  if (!done && project.linkError) throw Error(project.linkError);
  return done;
}
