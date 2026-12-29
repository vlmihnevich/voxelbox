import type { Project } from "./project.ts";
import type { Fragment } from "../editor/region.ts";
import type { Pattern, SceneState } from "./graph.ts";
import type { Objects } from "./objects.ts";
import { mapVec3, type Vec3 } from "../model/volume.ts";
import { indexMap } from "../editor/indices.ts";
import { VoxelVolume, validSize } from "../model/volume.ts";
import { VoxelDocument } from "../model/document.ts";
import { capture, bounds, extent, visitFragment } from "../editor/region.ts";
import { copyModel } from "./graph.ts";
import { mergeBoxes } from "./transform.ts";
import { flatten } from "./volume.ts";

function fromFragment(fragment: Fragment, palette: Uint32Array) {
  const volume = new VoxelVolume(fragment.size);
  visitFragment(fragment, (x, y, z, c) => volume.set(x, y, z, c));
  return new VoxelDocument(volume, palette);
}
function remap(doc: VoxelDocument, palette: Uint32Array, match: boolean) {
  if (!match || doc.palette === palette) return copyModel(doc);
  const mapped = new Uint8Array(256);
  const copy = copyModel(doc);
  for (const { volume } of copy.layers) {
    const swap = volume.patch((set) =>
      volume.forEach((x, y, z, index) => {
        if (!mapped[index]) {
          const c = doc.palette[index];
          let min = Infinity;
          for (let i = 1; i < 256; i++) {
            const rgb = palette[i];
            const d =
              2 * ((c >> 16) - (rgb >> 16)) ** 2 +
              4 * (((c >> 8) & 255) - ((rgb >> 8) & 255)) ** 2 +
              ((c & 255) - (rgb & 255)) ** 2;
            if (d < min || (d === min && i === index)) {
              min = d;
              mapped[index] = i;
            }
            if (d === 0 && i === index) break;
          }
        }
        if (mapped[index] !== index) set(x, y, z, mapped[index]);
      }),
    );
    swap?.redo();
  }
  return copy;
}
export class PatternLibrary {
  readonly project: Project;
  constructor(project: Project) {
    this.project = project;
  }
  get items() {
    return this.project.state.patterns;
  }
  model(item: Pattern) {
    return item.sourceId ? (this.project.state.models.get(item.sourceId) ?? item.doc) : item.doc;
  }
  fromSelection() {
    const { session, doc } = this.project;
    const fragment = session.fragment();
    if (!fragment) return false;
    return this.add([{ doc: fromFragment(fragment, doc.palette), name: session.active.name }]);
  }
  fromObjects(linked = false) {
    const p = this.project,
      items = p.leaves.filter((it) => it.visible);
    if (!items.length) return false;
    if (linked)
      return this.add(
        items.map((it) => ({
          doc: copyModel(it.doc),
          name: it.node.name,
          sourceId: it.model,
        })),
      );
    const box = mergeBoxes(items.map((it) => it.box));
    if (!box || !validSize(extent(box))) return false;
    const volume = flatten(items, box);
    if (!(volume instanceof VoxelVolume)) return false;
    return this.add([{ doc: new VoxelDocument(volume, p.doc.palette), name: items[0].node.name }]);
  }
  fromModel() {
    const { session, active } = this.project;
    if (!session.doc.visibleVolume.count) return false;
    return this.add([{ doc: copyModel(session.doc), name: active.node.name }]);
  }
  fromPack(data: Pick<SceneState, "nodes" | "models">, match = true) {
    const from: Pattern[] = [];
    for (const [id, doc] of data.models) {
      if (!doc.visibleVolume.count) continue;
      from.push({
        name: data.nodes.find((n) => n.model === id)?.name ?? id,
        doc: remap(doc, this.project.doc.palette, match),
      });
    }
    return this.add(from);
  }
  add(patterns: Pattern[]) {
    const valid = patterns.filter((item) => item.doc.visibleVolume.count);
    if (!valid.length) return false;
    return this.project.commit({ patterns: [...this.items, ...valid] });
  }
  remove(item: Pattern) {
    if (!this.items.includes(item)) return false;
    return this.project.commit({ patterns: this.items.filter((v) => v !== item) });
  }
  rename(item: Pattern, value: string) {
    const name = value.trim();
    if (!name || name === item.name || !this.items.includes(item)) return false;
    return this.project.commit({
      patterns: this.items.map((it) => (it === item ? { ...it, name } : it)),
    });
  }
  stamp(item: Pattern) {
    const v = this.model(item).visibleVolume;
    return capture(
      v,
      bounds(
        [0, 0, 0],
        mapVec3(v.size, (n) => n - 1),
      ),
    );
  }
  place(
    item: Pattern,
    objects: Objects,
    linked = false,
    position: Vec3 | null = null,
    orientation: Vec3 | null = null,
  ) {
    const model = this.model(item);
    const link =
      linked && item.sourceId && this.project.state.models.get(item.sourceId) === model
        ? item.sourceId
        : null;
    return objects.add(
      model.size,
      link ? null : copyModel(model),
      item.name,
      link,
      position,
      orientation,
    );
  }
}

export function restoreIndices(
  model: VoxelDocument,
  oldOrder: readonly number[],
  currentOrder: readonly number[],
) {
  const copy = copyModel(model),
    map = indexMap(oldOrder, currentOrder);
  if (map)
    for (const { volume } of copy.layers) {
      const command = volume.patch((set) =>
        volume.forEach((x, y, z, c) => {
          if (map[c] !== c) set(x, y, z, map[c]);
        }),
      );
      command?.redo();
    }
  return copy;
}
