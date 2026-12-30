import type { Layer } from "../model/document.ts";
import type { VolumeSnapshot } from "../model/volume.ts";
import type { Pattern, SceneData } from "../scene/graph.ts";
import type { Workspace } from "./project.ts";
import type { CheckVolume } from "./volume-budget.ts";

export type Checkpoint = () => Promise<void> | void;
export type DocumentFormat = "vbox" | "vox";
type Slab = { slab: true };
export type PackedLayer = Omit<Layer, "volume"> & { chunks: VolumeSnapshot };
type PackedPattern = Omit<Pattern, "doc"> & { doc: PackedLayer[] };
type PackedScene = Omit<SceneData, "models" | "patterns"> & {
  models: Map<string, PackedLayer[]>;
  patterns?: PackedPattern[];
};
export type DocumentPacket = Omit<Workspace, "data"> & { data: PackedScene };
export type DecodedDocument = Workspace | Slab;

import { VoxelDocument } from "../model/document.ts";
import { VoxelVolume } from "../model/volume.ts";
import { decodeWorkspace } from "./project.ts";
import { decodeSceneVox } from "./vox-scene.ts";
import { volumeBudget } from "./volume-budget.ts";

export function decodeDocument(
  bytes: Uint8Array,
  format: DocumentFormat,
  checkVolume: CheckVolume = volumeBudget(),
): DecodedDocument {
  if (format === "vbox") return decodeWorkspace(bytes, { checkVolume });
  // SLAB6 also uses .vox. The existing volume importer owns that format.
  if (bytes.length >= 780 && String.fromCharCode(...bytes.subarray(0, 4)) !== "VOX ")
    return { slab: true };
  const { data, warnings } = decodeSceneVox(bytes, { checkVolume });
  return { data, warnings, view: { mode: data.nodes.length > 1 ? "world" : "model" } };
}

export function packLayer({ volume, ...layer }: Layer, transfer: ArrayBuffer[]): PackedLayer {
  const chunks = volume.copyChunks();
  if (chunks.keys.length) transfer.push(chunks.keys.buffer, chunks.cells.buffer);
  return { ...layer, chunks };
}

// Only the fresh decoder output belongs to this operation. Neither the file
// bytes nor buffers of an existing project enter the transfer list.
export function prepareDocument(
  bytes: Uint8Array,
  format: DocumentFormat,
): { result: DocumentPacket | Slab; transfer: ArrayBuffer[] } {
  const result = decodeDocument(bytes, format);
  if ("slab" in result) return { result, transfer: [] };
  return packDocument(result);
}

// Consumes a freshly decoded or generated workspace. In particular, the
// palette is transferred and the model map is drained as layers are packed.
export function packDocument(result: Workspace): { result: DocumentPacket; transfer: ArrayBuffer[] } {
  const { data } = result;
  const transfer: ArrayBuffer[] = [];
  if (data.palette.buffer instanceof ArrayBuffer) transfer.push(data.palette.buffer);
  if (data.environment?.bytes.buffer instanceof ArrayBuffer)
    transfer.push(data.environment.bytes.buffer);
  // Independent shapes may begin on the same XYZI. Structured cloning
  // preserves this reference, so send the sparse blocks just once.
  const snapshots = new WeakMap<object, VolumeSnapshot>();
  function pack(doc: VoxelDocument) {
    return doc.layers.map((layer) => {
      const { volume, ...properties } = layer;
      const chunks = snapshots.get(volume.storageIdentity);
      if (chunks) return { ...properties, chunks };
      const packed = packLayer(layer, transfer);
      snapshots.set(volume.storageIdentity, packed.chunks);
      return packed;
    });
  }
  const models = new Map<string, PackedLayer[]>();
  for (const [id, doc] of data.models) {
    models.set(id, pack(doc));
    data.models.delete(id);
  }
  const patterns = (data.patterns ?? []).map((item) => ({ ...item, doc: pack(item.doc) }));
  return { result: { ...result, data: { ...data, models, patterns } }, transfer };
}

// Consume the private message one model at a time. Release the buffers of each
// completed layer before restoring the next. The project binds resources last.
export function restoreDocument(result: DocumentPacket, checkpoint?: Checkpoint): Promise<Workspace>;
export function restoreDocument(
  result: DocumentPacket | Slab,
  checkpoint?: Checkpoint,
): Promise<DecodedDocument>;
export async function restoreDocument(
  result: DocumentPacket | Slab,
  checkpoint?: Checkpoint,
): Promise<DecodedDocument> {
  if ("slab" in result) return result;
  const { data } = result;
  const restored = new WeakMap<VolumeSnapshot, VoxelVolume>();
  async function restore(packed: PackedLayer[]) {
    const layers: Layer[] = [];
    // Pop in input order without shifting a large array on every iteration.
    packed.reverse();
    while (packed.length) {
      const layer = packed.pop();
      if (!layer) break;
      const { chunks, ...properties } = layer;
      const previous = restored.get(chunks);
      const volume = previous ? previous.clone() : await VoxelVolume.fromChunks(chunks, checkpoint);
      if (!previous) restored.set(chunks, volume);
      layers.push({ ...properties, volume });
      if (checkpoint) await checkpoint();
    }
    if (!layers.length) throw Error("В модели нет слоёв.");
    const doc = new VoxelDocument(layers[0].volume, data.palette);
    doc.layers = layers;
    return doc;
  }
  const models = new Map<string, VoxelDocument>();
  for (const [id, layers] of data.models) models.set(id, await restore(layers));
  const patterns: Pattern[] = [];
  for (const item of data.patterns ?? []) patterns.push({ ...item, doc: await restore(item.doc) });
  return { ...result, data: { ...data, models, patterns } };
}
