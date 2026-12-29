import { parseJson, isRecord, isList } from "../model/values.ts";
import { isCameraSnapshot, isStoredCamera } from "../model/camera-data.ts";
import { validSize, type Point } from "../model/volume.ts";
import type { SceneData } from "../scene/graph.ts";
import type { CheckVolume } from "./volume-budget.ts";

import type { CameraSnapshot } from "../model/document.ts";

export type WorkspaceView = {
  mode?: "model" | "world";
  frame?: number;
  id?: string;
  layer?: number;
  color?: number;
  camera?: CameraSnapshot;
  orbits?: unknown;
  shaderPresets?: unknown;
  demo?: boolean;
};
export type Workspace = { data: SceneData; view: WorkspaceView; warnings?: string[] };

// Retain field order and unknown extension data across a load/save round trip.
// A malformed view preference cannot invalidate otherwise usable voxel data.
function viewSettings(input: unknown): WorkspaceView {
  if (!isRecord(input)) return {};
  const view: WorkspaceView = {};
  for (const [key, value] of Object.entries(input)) {
    switch (key) {
      case "mode":
        if (value === "model" || value === "world") view.mode = value;
        break;
      case "id":
        if (typeof value === "string") view.id = value;
        break;
      case "frame":
      case "layer":
      case "color":
        if (typeof value === "number" && Number.isInteger(value)) view[key] = value;
        break;
      case "camera":
        if (isCameraSnapshot(value)) view.camera = value;
        break;
      case "demo":
        if (typeof value === "boolean") view.demo = value;
        break;
      default:
        Object.defineProperty(view, key, {
          value,
          enumerable: true,
          configurable: true,
          writable: true,
        });
    }
  }
  return view;
}
import { VoxelDocument, layer } from "../model/document.ts";
import { VoxelVolume } from "../model/volume.ts";
import {
  normalizeMaterials,
  normalizeSettings,
  validateEnvironment,
  MAX_ENVIRONMENT_BYTES,
} from "../model/materials.ts";
import { initialData, validateScene } from "../scene/graph.ts";
import { checkWorkspaceSize, volumeBudget } from "./volume-budget.ts";

function check(ok: unknown): asserts ok {
  if (!ok) throw new Error("Некорректный проект Voxelbox.");
}
const text = (record: unknown) => new TextEncoder().encode(JSON.stringify(record));
function parse(bytes: Uint8Array) {
  const data: unknown = parseJson(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  check(isRecord(data) && data.format === "voxelbox" && (data.version === 1 || data.version === 2));
  return data;
}
function base64(bytes: Uint8Array & { toBase64?(): string }) {
  if (bytes.toBase64) return bytes.toBase64();
  let result = "";
  for (let i = 0; i < bytes.length; i += 24576)
    result += btoa(String.fromCharCode(...bytes.subarray(i, i + 24576)));
  return result;
}
function binary(value: unknown, maxBytes: number) {
  check(
    typeof value === "string" && value.length % 4 === 0 && value.length <= 4 * Math.ceil(maxBytes / 3),
  );
  const arrays: Uint8ArrayConstructor & { fromBase64?(text: string): Uint8Array<ArrayBuffer> } =
    Uint8Array;
  const result = arrays.fromBase64
    ? arrays.fromBase64(value)
    : Uint8Array.from(atob(value), (s) => s.charCodeAt(0));
  check(result.length <= maxBytes);
  return result;
}
function cells(volume: VoxelVolume) {
  // Small edits stay inspectable as JSON. Large volumes never allocate an
  // intermediate array of millions of small objects during save/recovery.
  if (volume.count <= 4096) return { cells: [...volume.occupied()] };
  const [w, h, d] = volume.size,
    total = w * h * d;
  const dense = volume.count * 4 >= total;
  const bytes = new Uint8Array(dense ? total : volume.count * 4);
  if (dense)
    volume.forEach((x, y, z, i) => {
      bytes[x + w * (y + h * z)] = i;
    });
  else {
    let n = 0;
    volume.forEach((x, y, z, i) => {
      bytes[n++] = x;
      bytes[n++] = y;
      bytes[n++] = z;
      bytes[n++] = i;
    });
  }
  return { storage: dense ? "grid8" : "xyzi", data: base64(bytes) };
}
function restoreCells(size: Point, record: Record<string, unknown>) {
  const volume = new VoxelVolume(size);
  const [w, h, d] = size,
    total = w * h * d;
  const add = (x: number, y: number, z: number, index: number) => {
    check(index > 0 && !volume.get(x, y, z));
    volume.set(x, y, z, index);
  };
  if (record.storage === undefined) {
    check(isList(record.cells) && record.cells.length <= total);
    for (const cell of record.cells) {
      check(isList(cell) && cell.length === 4 && cell.every((n) => typeof n === "number"));
      add(cell[0], cell[1], cell[2], cell[3]);
    }
  } else {
    check(!("cells" in record));
    if (record.storage === "xyzi") {
      const data = binary(record.data, total * 4);
      check(data.length % 4 === 0);
      for (let i = 0; i < data.length; i += 4) add(data[i], data[i + 1], data[i + 2], data[i + 3]);
    } else {
      check(record.storage === "grid8");
      const data = binary(record.data, total);
      check(data.length === total);
      for (let i = 0; i < data.length; i++)
        if (data[i]) volume.set(i % w, Math.floor(i / w) % h, Math.floor(i / (w * h)), data[i]);
    }
  }
  return volume;
}
function modelData(doc: VoxelDocument) {
  return {
    size: doc.size,
    layers: doc.layers.map(({ name, visible, locked, volume }) => ({
      name,
      visible,
      locked: !!locked,
      ...cells(volume),
    })),
  };
}
export function readModel(record: unknown, palette: Uint32Array, checkVolume?: CheckVolume) {
  check(isRecord(record) && validSize(record.size) && isList(record.layers) && record.layers.length);
  const size = record.size;
  const doc = new VoxelDocument(new VoxelVolume(record.size), palette);
  doc.layers = record.layers.map((item) => {
    check(
      isRecord(item) &&
        typeof item.name === "string" &&
        item.name.trim() &&
        typeof item.visible === "boolean" &&
        (item.locked === undefined || typeof item.locked === "boolean"),
    );
    const volume = restoreCells(size, item);
    checkVolume?.(volume);
    return { ...layer(item.name, volume), visible: item.visible, locked: item.locked ?? false };
  });
  return doc;
}
function resources(data: Record<string, unknown>) {
  const { palette, notes = [], cameras = {} } = data;
  check(
    isList(palette) &&
      palette.length === 256 &&
      palette.every((n) => typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= 0xffffff),
  );
  check(isList(notes) && notes.length <= 256 && notes.every((note) => typeof note === "string"));
  check(isRecord(cameras));
  const slots: SceneData["cameras"] = {};
  for (const [id, camera] of Object.entries(cameras)) {
    check(/^\d{1,3}$/.test(id) && isStoredCamera(camera));
    slots[id] = camera;
  }
  check(data.environment == null || isRecord(data.environment));
  const environment =
    data.environment == null
      ? null
      : validateEnvironment({
          name: data.environment.name,
          bytes: binary(data.environment.data, MAX_ENVIRONMENT_BYTES),
        });
  return {
    palette: Uint32Array.from(palette),
    notes,
    cameras: slots,
    environment,
    materials: normalizeMaterials(data.materials),
    render: normalizeSettings(data.render),
  };
}
function writeResources(data: VoxelDocument | SceneData) {
  const source = data.environment && validateEnvironment(data.environment);
  return {
    palette: [...data.palette],
    notes: data.notes ?? [],
    cameras: data.cameras ?? {},
    environment: source ? { name: source.name, data: base64(source.bytes) } : undefined,
    materials: normalizeMaterials(data.materials),
    render: normalizeSettings(data.render),
  };
}

// Retain the original one-model interface for tools and v1 projects.
export function encodeProject(doc: VoxelDocument) {
  checkWorkspaceSize([doc]);
  return text({ format: "voxelbox", version: 1, ...writeResources(doc), ...modelData(doc) });
}
export function decodeProject(bytes: Uint8Array) {
  const data = parse(bytes);
  check(data.version === 1);
  const shared = resources(data);
  return Object.assign(readModel(data, shared.palette, volumeBudget()), shared);
}

export function encodeWorkspace(input: SceneData, view: WorkspaceView = {}) {
  const data = validateScene(input);
  checkWorkspaceSize(data.models.values(), data.patterns ?? []);
  return text({
    format: "voxelbox",
    version: 2,
    ...writeResources(data),
    timeline: data.timeline,
    layers: data.layers,
    nodes: data.nodes,
    patterns: (data.patterns ?? []).map(({ name, sourceId, doc }) => ({
      name,
      sourceId: sourceId && data.models.has(sourceId) ? sourceId : undefined,
      model: modelData(doc),
    })),
    models: [...data.models].map(([id, doc]) => ({ id, ...modelData(doc) })),
    view,
  });
}
export function decodeWorkspace(
  bytes: Uint8Array,
  { checkVolume = volumeBudget() }: { checkVolume?: CheckVolume } = {},
): Workspace {
  const data = parse(bytes),
    shared = resources(data);
  if (data.version === 1) {
    const doc = Object.assign(readModel(data, shared.palette, checkVolume), shared);
    return { data: initialData(doc), view: {} };
  }
  check(isList(data.models) && data.models.length);
  const models = new Map<string, VoxelDocument>();
  for (const record of data.models) {
    check(isRecord(record) && typeof record.id === "string" && !models.has(record.id));
    models.set(record.id, readModel(record, shared.palette, checkVolume));
  }
  check(data.patterns == null || isList(data.patterns));
  const patterns = (data.patterns ?? []).map((item) => {
    check(isRecord(item));
    const { name, sourceId, model } = item;
    // Older workspaces wrote null for an unlinked stamp.
    return {
      name,
      ...(sourceId == null ? {} : { sourceId }),
      doc: readModel(model, shared.palette, checkVolume),
    };
  });
  const scene = validateScene({
    ...shared,
    models,
    layers: data.layers,
    nodes: data.nodes,
    timeline: data.timeline,
    patterns,
  });
  return { data: scene, view: viewSettings(data.view) };
}
