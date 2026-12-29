import type { Transform } from "../scene/transform.ts";
import type { TransformKey } from "../scene/frames.ts";
import type { SceneNode, SceneLayer } from "../scene/graph.ts";
import type { VoxelVolume } from "../model/volume.ts";
import type { ModelUsage } from "./component-transfer.ts";
export type ImportOptions = { interpolate?: boolean; frame?: number };
export type ImportSource = Omit<Awaited<ReturnType<typeof readSceneImport>>, "transfer">;
import { decodeSceneVox } from "./vox-scene.ts";
import { decodeWorkspace } from "./project.ts";
import { packScene } from "./component-transfer.ts";
import { transformAt } from "../scene/frames.ts";
import { evaluateGraph } from "../scene/graph.ts";
import { volumeBudget } from "./volume-budget.ts";

const same = (a: Transform, b: Transform) =>
  a.t.every((v, i) => v === b.t[i]) && a.r.every((v, i) => v === b.r[i]);

// Interpolation is shared by the entire project. Keep the source keys and
// synthesize only the new ones needed to match their integer-frame poses.
export function convertKeys(node: SceneNode, sourceLinear: boolean, targetLinear: boolean) {
  if (!node.keys.length || sourceLinear === targetLinear) return node.keys;
  const keys: TransformKey[] = [];
  for (const next of node.keys) {
    const prev = keys.at(-1) ?? { frame: 0, t: node.t, r: node.r };
    if (keys.length || !node.loopTransform) {
      if (sourceLinear) {
        for (let frame = prev.frame + 1; frame < next.frame; frame++) {
          const pose = transformAt(node, frame, true);
          if (!same(pose, keys.at(-1) ?? prev)) keys.push({ frame, ...pose });
        }
      } else {
        // Hold through the frame immediately before a jump. Interpolating
        // equal integers can still lose one unit after float32 truncation.
        const end = next.frame - Number(prev.t.some((n, i) => n !== next.t[i]));
        const constant = { r: prev.r, t: prev.t, keys: [prev, { ...prev, frame: end }] };
        for (let frame = prev.frame + 1; frame < end; frame++) {
          if (same(prev, transformAt(constant, frame, true))) continue;
          for (let f = prev.frame + 1; f < end; f++) keys.push({ ...prev, frame: f });
          break;
        }
        if (end < next.frame && end > prev.frame) keys.push({ ...prev, frame: end });
      }
    }
    keys.push(next);
  }
  return keys;
}

export async function readSceneImport(
  bytes: Uint8Array,
  { interpolate, frame = 0 }: ImportOptions = {},
) {
  if (typeof interpolate !== "boolean") throw Error("Не указан режим интерполяции проекта.");
  const vox = String.fromCharCode(...bytes.subarray(0, 4)) === "VOX ";
  // Count sparse blocks while the decoder builds each layer, including
  // library snapshots. File length alone is not an upper bound on memory.
  const account = volumeBudget();
  const sizes = new WeakMap<VoxelVolume, number>();
  const checkVolume = (volume: VoxelVolume) => {
    account(volume);
    sizes.set(volume, volume.allocatedChunks * 608 + 192);
  };
  const { data, warnings = [] } = (vox ? decodeSceneVox : decodeWorkspace)(bytes, { checkVolume });
  if (data.nodes.length > 4096 || data.models.size > 4096 || data.layers.length > 4096)
    throw Error("За один раз можно добавить до 4096 узлов, моделей и слоёв мира.");
  const byModel = new Map<string, ModelUsage>();
  let modelBytes = 0;
  for (const [id, model] of data.models) {
    const bytes = model.layers.reduce(
      (total, item) => total + (sizes.get(item.volume) ?? item.volume.allocatedChunks * 608 + 192),
      256,
    );
    byModel.set(id, { counts: new Uint32Array(256), bytes });
    modelBytes += bytes;
  }
  const { palette, materials, timeline, models } = data;
  const graph = evaluateGraph(data, frame);
  const members = graph.items.map((it) => ({
    id: it.node.id,
    name: it.node.name,
    depth: it.depth,
    visible: it.visible,
    model: it.model,
  }));
  const addedKeys = new Map<string, number>();
  let depth = 0,
    extra = 0,
    keys = 0;
  for (const entry of graph.byId.values()) {
    depth = Math.max(depth, entry.depth);
  }
  const layers = data.layers.map(({ id, name, visible, locked, color }) => {
    const layer: SceneLayer = { id, name, visible, locked };
    if (color != null) {
      if (!Number.isInteger(color) || color < 0 || color > 0xffffff)
        throw Error("Некорректная метка слоя.");
      layer.color = color;
    }
    return layer;
  });
  const nodes = data.nodes.map((node) => {
    const { id, parent, layer, model, name, visible, locked, t, r } = node;
    const track = convertKeys(node, timeline.interpolate, interpolate);
    keys += track.length + node.shapes.length;
    if (keys > 262144) throw Error("После согласования интерполяции слишком много ключей.");
    extra += track.length - node.keys.length;
    if (track.length !== node.keys.length) addedKeys.set(id, track.length - node.keys.length);
    const next: SceneNode = {
      id,
      parent,
      layer,
      model,
      name,
      visible,
      locked,
      t,
      r,
      keys: track.map(({ frame, t, r }) => ({ frame, t, r })),
      shapes: node.shapes.map(({ frame, model }) => ({ frame, model })),
    };
    if (node.groupRef) next.groupRef = node.groupRef;
    if (node.loopShape != null) next.loopShape = node.loopShape;
    if (node.loopTransform != null) next.loopTransform = node.loopTransform;
    return next;
  });
  const counts = new Uint32Array(256);
  const packed = await packScene(
    { palette, materials, timeline: { ...timeline, interpolate }, nodes, layers, models },
    { byModel },
  );
  for (const item of byModel.values()) for (let i = 1; i <= 255; i++) counts[i] += item.counts[i];
  const bytesUsed = modelBytes + keys * 144 + nodes.length * 256;
  const materialLoss = warnings.some((line) => /материал|альфа|MATL|MATT/i.test(line));
  return {
    ...packed,
    counts,
    byModel,
    addedKeys,
    frame,
    members,
    bytesUsed,
    depth,
    materialLoss,
    extra,
    keys,
    visible: graph.visible.length,
    objects: graph.items.length,
    warnings,
    patterns: data.patterns?.length ?? 0,
  };
}
