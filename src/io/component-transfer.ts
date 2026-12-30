import { names } from "../model/names.ts";
import { extent } from "../editor/region.ts";
import type { Selection } from "../editor/mask.ts";
import type { VoxelWriter, Point, Bounds } from "../model/volume.ts";
import type { Layer } from "../model/document.ts";
import type { Checkpoint } from "./document-transfer.ts";
import type { SceneData } from "../scene/graph.ts";

export type TransferLayer = Omit<Layer, "volume"> & { size: Point; dense: boolean; cells: Uint8Array };
export type Clip = { box: Selection; volume: VoxelVolume };
export type ModelUsage = { counts: Uint32Array; bytes: number };
type Options = {
  visible?: boolean;
  clip?: Clip;
  checkpoint?: Checkpoint;
  byModel?: Map<string, ModelUsage>;
};
export type PackedScene<T extends Pick<SceneData, "models" | "patterns"> = SceneData> = Omit<
  T,
  "models" | "patterns"
> & {
  models: Map<string, TransferLayer[]>;
};
import { VoxelVolume } from "../model/volume.ts";
import { VoxelDocument } from "../model/document.ts";

// Private VoxelVolume chunks aren't structured-cloneable. Transfer a compact
// grid or XYZI buffer per layer. Yield between bands on the UI side only.
const budget = 192 * 1024 * 1024;

export async function visitVolume(
  volume: VoxelVolume,
  record: VoxelWriter,
  checkpoint?: Checkpoint,
  box?: Bounds,
) {
  if (checkpoint && volume.count > 262144) {
    const min = box?.min ?? [0, 0, 0],
      max = box?.max ?? volume.size.map((v) => v - 1);
    for (let z = min[2]; z <= max[2]; z += 4) {
      volume.forEach(record, {
        min: [min[0], min[1], z],
        max: [max[0], max[1], Math.min(z + 3, max[2])],
      });
      await checkpoint();
    }
  } else volume.forEach(record, box);
}

export async function packScene<T extends Pick<SceneData, "models" | "patterns">>(
  data: T,
  { visible = false, clip, checkpoint, byModel }: Options = {},
) {
  const transfer: ArrayBuffer[] = [],
    models = new Map<string, TransferLayer[]>();
  // Scene VOX exports flatten each document. Keep one transferred buffer
  // for independent shapes which still share their original COW storage.
  const snapshots = visible && !clip && !byModel ? new WeakMap<object, TransferLayer>() : null;
  let total = 0;
  for (const [id, doc] of data.models) {
    const layers: TransferLayer[] = [];
    const counts = byModel?.get(id)?.counts;
    const sources = visible
      ? [
          {
            name: names().layer + " 1",
            locked: false,
            visible: true,
            volume: clip?.volume ?? doc.visibleVolume,
          },
        ]
      : doc.layers;
    for (const { volume, name, visible: shown, locked } of sources) {
      const previous = snapshots?.get(volume.storageIdentity);
      if (previous) {
        layers.push(previous);
        continue;
      }
      const box = clip?.box,
        min = box?.min ?? [0, 0, 0];
      const size = box ? extent(box) : volume.size;
      const [w, h, d] = size;
      const dense = volume.count * 4 >= w * h * d;
      const length = dense ? w * h * d : volume.count * 4;
      total += length;
      if (total > budget) throw Error("Объём данных превышает 192 МиБ. Экспортируйте модели частями.");
      const cells = new Uint8Array(length);
      let at = 0,
        count = 0;
      const record: VoxelWriter = (x, y, z, color) => {
        if (box?.mask && !box.mask.has(x, y, z)) return;
        if (counts) counts[color]++;
        x -= min[0];
        y -= min[1];
        z -= min[2];
        if (dense) cells[x + w * (y + h * z)] = color;
        else {
          cells[at++] = x;
          cells[at++] = y;
          cells[at++] = z;
          cells[at++] = color;
        }
        count++;
      };
      await visitVolume(volume, record, checkpoint, box);
      if (clip && !count) throw Error("В выделении нет вокселей.");
      transfer.push(cells.buffer);
      const packed = {
        name,
        visible: shown,
        locked,
        size,
        dense,
        cells: dense ? cells : cells.subarray(0, at),
      };
      layers.push(packed);
      snapshots?.set(volume.storageIdentity, packed);
      if (checkpoint) await checkpoint();
    }
    models.set(id, layers);
  }
  // Only document-transfer handles library stamps and their private voxel chunks.
  const { models: source, patterns, ...rest } = data;
  return { data: { ...rest, models }, transfer };
}

export async function unpackScene<
  T extends { palette: Uint32Array; models: Map<string, TransferLayer[]>; patterns?: never },
>(data: T, checkpoint?: Checkpoint, map?: Uint8Array) {
  const models = new Map<string, VoxelDocument>();
  const restored = new WeakMap<TransferLayer, VoxelVolume>();
  for (const [id, layers] of data.models) {
    let doc: VoxelDocument | undefined;
    for (const layer of layers) {
      const { name, visible, locked, size, dense, cells } = layer;
      const prior = restored.get(layer);
      const volume = prior ? prior.clone() : new VoxelVolume(size),
        [w, h] = size;
      if (!prior) restored.set(layer, volume);
      for (let base = 0; !prior && base < cells.length; base += 65536) {
        const end = Math.min(cells.length, base + 65536);
        if (dense) {
          for (let i = base; i < end; i++)
            if (cells[i])
              volume.set(
                i % w,
                Math.floor(i / w) % h,
                Math.floor(i / (w * h)),
                map ? map[cells[i]] : cells[i],
              );
        } else {
          for (let i = base; i < end; i += 4)
            volume.set(cells[i], cells[i + 1], cells[i + 2], map ? map[cells[i + 3]] : cells[i + 3]);
        }
        if (checkpoint) await checkpoint();
      }
      if (!doc) {
        doc = new VoxelDocument(volume, data.palette);
        doc.layers = [];
      }
      doc.layers.push({ name, visible, locked, volume });
    }
    if (!doc) throw Error("В модели нет слоёв.");
    models.set(id, doc);
    if (checkpoint) await checkpoint();
  }
  const { models: packed, patterns, ...rest } = data;
  return { ...rest, models };
}
