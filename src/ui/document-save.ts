import type { SceneData, SceneState } from "../scene/graph.ts";
import type { VoxelDocument } from "../model/document.ts";
import type { WorkspaceView } from "../io/project.ts";
import type { PackedLayer, DocumentPacket } from "../io/document-transfer.ts";
type Snapshot = { data: SceneData & SceneState; view: WorkspaceView };
type SaveReply = { error: string } | { bytes: Uint8Array<ArrayBuffer> };
export type EncodeWorkspace = () => Uint8Array<ArrayBuffer> | Promise<Uint8Array<ArrayBuffer>>;
import { copyModel } from "../scene/graph.ts";
import { encodeWorkspace } from "../io/project.ts";
import { packLayer } from "../io/document-transfer.ts";
import { checkWorkspaceSize } from "../io/volume-budget.ts";

// Count a linked model once, a held shape or library stamp independently.
// The synchronous path avoids worker startup for a few ordinary brush edits.
function large(data: SceneData) {
  const { blocks, cells, layers } = checkWorkspaceSize(data.models.values(), data.patterns);
  return (
    cells >= 65536 ||
    blocks >= 1024 ||
    layers >= 256 ||
    data.nodes.length >= 1024 ||
    (data.environment?.bytes.length ?? 0) >= 256 * 1024
  );
}

// Capture before any await, including a user-controlled file picker. Volumes
// keep a COW index until either side edits a block. Scene properties, shared
// resources and view settings can change in place and need a private copy.
export function captureWorkspace(data: SceneData, view: WorkspaceView = {}): EncodeWorkspace {
  if (!large(data) || !globalThis.Worker || !globalThis.structuredClone) {
    const bytes = encodeWorkspace(data, view);
    return () => bytes;
  }
  const { models, patterns = [], ...resources } = data;
  const shared = structuredClone({ data: resources, view });
  const snapshot: Snapshot = {
    data: { ...shared.data, models: new Map<string, VoxelDocument>(), patterns: [] },
    view: shared.view,
  };
  for (const [id, doc] of models) snapshot.data.models.set(id, copyModel(doc));
  snapshot.data.patterns = patterns.map(({ name, sourceId, doc }) => ({
    name,
    ...(sourceId !== undefined && { sourceId }),
    doc: copyModel(doc),
  }));
  return () => encode(snapshot);
}

async function pack({ data, view }: Snapshot) {
  const transfer: ArrayBuffer[] = [];
  let last = performance.now();
  async function model(doc: VoxelDocument) {
    const layers: PackedLayer[] = [];
    for (const layer of doc.layers) {
      layers.push(packLayer(layer, transfer));
      if (performance.now() - last >= 4) {
        await new Promise((resolve) => setTimeout(resolve, 0));
        last = performance.now();
      }
    }
    return layers;
  }
  const models = new Map<string, PackedLayer[]>(),
    patterns: NonNullable<DocumentPacket["data"]["patterns"]> = [];
  for (const [id, doc] of data.models) models.set(id, await model(doc));
  for (const item of data.patterns) patterns.push({ ...item, doc: await model(item.doc) });
  return { packet: { data: { ...data, models, patterns }, view }, transfer };
}

async function encode(snapshot: Snapshot) {
  // A browser may forbid starting a worker, or fail to load its module.
  // The same snapshot remains usable even after transferring packed blocks.
  const fallback = () => encodeWorkspace(snapshot.data, snapshot.view);
  let worker: Worker;
  try {
    worker = new Worker(new URL("../io/save-worker.ts", import.meta.url), { type: "module" });
  } catch {
    return fallback();
  }
  try {
    const reply = new Promise<Uint8Array<ArrayBuffer> | null>(
      (resolve, reject: (error: unknown) => void) => {
        worker.onmessage = ({ data }: MessageEvent<SaveReply>) =>
          "error" in data ? reject(Error(data.error)) : resolve(data.bytes);
        worker.onerror = worker.onmessageerror = (event: Event) => {
          event.preventDefault();
          resolve(null);
        };
      },
    );
    const { packet, transfer } = await pack(snapshot);
    worker.postMessage(packet, transfer);
    return (await reply) ?? fallback();
  } finally {
    worker.terminate();
  }
}
