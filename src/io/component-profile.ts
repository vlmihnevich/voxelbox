import { mapVec3, type Point } from "../model/volume.ts";
import type { Project } from "../scene/project.ts";
import type { SceneEntry } from "../scene/graph.ts";
import type { Clip } from "./component-transfer.ts";
import type { VoxScene } from "./vox-scene.ts";
import type { Resource } from "./component-settings.ts";

export type ProfileScope = "scene" | "selected" | "model" | "mask";
import { resources } from "./component-settings.ts";
import { initialData } from "../scene/graph.ts";
import { descendants } from "../scene/objects.ts";
import { inverse, modelTransform } from "../scene/transform.ts";
import { transformCamera } from "../view/viewpoints.ts";
import { encodeSceneVox } from "./vox-scene.ts";
import { blocks } from "./vox-binary.ts";
import { animated } from "./animation-rate.ts";

export function profileAnimated(project: Project, scope: ProfileScope) {
  if (scope === "scene") return project.state.nodes.some(animated);
  if (scope !== "selected") return false;
  return project.leaves.some((leaf) => {
    for (let p: SceneEntry | null = leaf; p; p = p.parent) if (animated(p.node)) return true;
    return false;
  });
}

function selection(project: Project) {
  // Keep every ancestor transform, including its complete animation, but no
  // siblings. A selected group includes its subtree, even its hidden objects.
  const keep = descendants(project.roots),
    ids = new Set<string>(),
    layers = new Set<number>();
  for (const leaf of project.leaves) {
    for (let p: SceneEntry | null = leaf; p; p = p.parent) keep.add(p.node.id);
    ids.add(leaf.node.model);
    for (const shape of leaf.node.shapes) ids.add(shape.model);
  }
  if (!ids.size) throw Error("Выберите в мире хотя бы один объект с моделью.");
  const state = project.state;
  // У двух выбранных фрагментов группы могут быть разные наборы потомков.
  // Только целые ветки имеют право ссылаться на общее определение nGRP.
  const partial = new Set<string>();
  for (const n of state.nodes)
    if (!keep.has(n.id) && n.parent && keep.has(n.parent)) {
      for (let it: SceneEntry | null | undefined = project.graph.byId.get(n.parent); it; it = it.parent)
        partial.add(it.node.id);
    }
  const nodes = state.nodes
    .filter((n) => keep.has(n.id))
    .map((n) => {
      if (!n.groupRef || !partial.has(n.id)) return n;
      const { groupRef, ...independent } = n;
      return independent;
    });
  for (const node of nodes) layers.add(node.layer);
  return {
    nodes,
    layers: state.layers.filter((l) => layers.has(l.id)),
    timeline: state.timeline,
    models: new Map([...state.models].filter(([id]) => ids.has(id))),
  };
}

export function profileScene(
  project: Project | Pick<Project, "active" | "doc">,
  scope: ProfileScope,
  keys: readonly Resource[] = resources,
): { data: VoxScene; clip?: Clip } {
  const { doc, active } = project;
  let data: ReturnType<typeof selection>,
    clip: Clip | undefined,
    cameras = doc.cameras;
  if (scope === "selected" && "state" in project) data = selection(project);
  else if (scope === "scene" && "state" in project) {
    const { nodes, layers, timeline, models } = project.state;
    data = { nodes, layers, timeline, models };
  } else if (scope === "model" || scope === "mask") {
    if (scope === "mask") {
      if (!("session" in project)) throw Error("Не задана модель для выделения.");
      const { session } = project;
      const box = session.selection;
      if (!box || !session.active.visible)
        throw Error("Сначала выделите воксели видимого активного слоя.");
      clip = { box, volume: session.active.volume };
    }
    const min = clip?.box.min ?? [0, 0, 0];
    const size: Point = clip ? mapVec3(clip.box.max, (x, i) => x - min[i] + 1) : active.doc.size;
    data = initialData(active.doc, active.node.name);
    const node = data.nodes[0];
    node.t = [0, 0, size[2] >> 1];
    // Camera slots live in world coordinates. Follow the model into its
    // canonical local frame, including a cropped selection's offset.
    if (keys.includes("cameras")) {
      const matrix = modelTransform(node, size);
      matrix.t = mapVec3(matrix.t, (x, i) => x - min[i]);
      const local: typeof cameras = {};
      for (const [id, c] of Object.entries(cameras)) {
        const camera = transformCamera(transformCamera(c, inverse(active.matrix)), matrix);
        if (!camera) throw Error("Проверьте камеру " + id + ".");
        local[id] = camera;
      }
      cameras = local;
    }
  } else throw Error("Неизвестная область экспорта VOX.");
  const output: VoxScene = {
    ...data,
    palette: doc.palette.slice(),
    materials: keys.includes("materials") ? doc.materials : {},
    cameras: keys.includes("cameras") ? cameras : {},
    render: keys.includes("render") ? doc.render : {},
  };
  if (keys.includes("notes")) output.notes = doc.notes;
  else delete output.notes;
  return clip ? { data: output, clip } : { data: output };
}

export function encodeProfile(
  data: VoxScene,
  { bake = false, palette = true, portableFps = false } = {},
) {
  const bytes = encodeSceneVox(data, { bake, portableFps });
  if (palette) return bytes;
  // Exclude the actual optional block. Emitting neutral colors instead would
  // still override a reader's default palette. Work on our own output only.
  for (const [id, reader] of blocks(bytes)) {
    if (id !== "RGBA") continue;
    const start = reader.data.byteOffset - bytes.byteOffset;
    const length = bytes.length - reader.left - 12;
    bytes.copyWithin(start - 12, start + reader.left);
    new DataView(bytes.buffer).setInt32(16, length - 20, true);
    return bytes.subarray(0, length);
  }
  throw Error("Не удалось исключить палитру.");
}
