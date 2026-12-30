import { VoxelDocument } from "../model/document.ts";
import { VoxelVolume } from "../model/volume.ts";
import { extent, occupiedBounds } from "../editor/region.ts";
import { objectNode, type SceneData } from "./graph.ts";
import { add, modelTransform, pivot, point } from "./transform.ts";

// The new drawings use local modeling layers. VOX 200 can preserve them
// as independently visible objects in the world. Keep submerged material
// as well as the visible surface and preserve the original overlap order.
export function exampleLayers(source: SceneData): SceneData {
  const [root] = source.nodes;
  const model = root?.model && source.models.get(root.model);
  if (!model || source.nodes.length !== 1 || root.keys.length || root.shapes.length)
    throw Error("Для разделения слоёв нужна одна статичная модель.");
  const scene: SceneData = {
    ...source,
    nodes: [],
    layers: [],
    models: new Map<string, VoxelDocument>(),
  };
  const matrix = modelTransform(root, model.size);
  for (const [id, layer] of model.layers.entries()) {
    const box = occupiedBounds([layer.volume]);
    if (!box) throw Error("В примере есть пустой слой «" + layer.name + "».");
    const part = new VoxelVolume(extent(box));
    const [x0, y0, z0] = box.min;
    layer.volume.forEach((x, y, z, color) => part.set(x - x0, y - y0, z - z0, color));
    const key = "layer-" + id;
    scene.models.set(key, new VoxelDocument(part, source.palette));
    const origin = point(matrix, add(box.min, pivot(part.size)));
    scene.nodes.push({ ...objectNode("n" + id, key, id, layer.name, origin), r: matrix.r });
    scene.layers.push({ id, name: layer.name, visible: layer.visible, locked: layer.locked });
  }
  return scene;
}
