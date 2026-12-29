import type { Vec3, Point } from "../model/volume.ts";
import type { Material, Materials, RenderSettings, VoxDictionary } from "../model/materials.ts";
import type { SceneData, SceneNode, SceneLayer } from "../scene/graph.ts";
import type { Reader } from "./vox-binary.ts";
import type { VoxNode } from "./vox-graph.ts";
import type { CheckVolume } from "./volume-budget.ts";

export type VoxScene = Omit<SceneData, "notes"> & { notes?: string[] };
type Pair = { size: Point; cells: Uint8Array };
type ReadOptions = { checkVolume?: CheckVolume; rawNotes?: boolean };
import { VoxelVolume, validSize } from "../model/volume.ts";
import { VoxelDocument } from "../model/document.ts";
import { defaultPalette } from "../model/palette.ts";
import { materialFromVox, materialToVox, settingsFromVox, settingsToVox } from "../model/materials.ts";
import { validateScene } from "../scene/graph.ts";
import { defaultTimeline } from "../scene/frames.ts";
import { readContainer, Writer, check } from "./vox-binary.ts";
import { readNode, sceneNodes, writeGraph, layerFields, vector, integer } from "./vox-graph.ts";
import { cameraFromVox, cameraToVox, emptyCameraSlot } from "./vox-camera.ts";
import { readRateNote, withRateNote } from "./animation-rate.ts";

const origin: Vec3 = [0, 0, 0];

export function encodeSceneVox(data: VoxScene, { bake = false, portableFps = false } = {}) {
  validateScene(data);
  check(data.palette?.length === 256, "Нужна индексная палитра из 256 цветов.");
  const writer = new Writer(),
    timeline = data.timeline,
    notes = portableFps ? withRateNote(data) : data.notes;
  writer.chunk("META", {
    _anim_range: timeline.start + " " + timeline.end,
    _vb_fps: timeline.fps,
    _vb_loop: Number(timeline.loop),
    _vb_interpolate: Number(timeline.interpolate),
    ...(portableFps && notes && { _vb_rate_note: notes[31] }),
  });
  for (const doc of data.models.values()) writer.model(doc.visibleVolume);
  writeGraph(writer, data, bake);
  const rgba = new Uint8Array(1024);
  for (let i = 1; i < 256; i++) {
    const color = data.palette[i];
    check(Number.isInteger(color) && color >= 0 && color <= 0xffffff, "Неверный цвет.");
    rgba.set([color >> 16, (color >> 8) & 255, color & 255, 255], 4 * (i - 1));
  }
  writer.chunk("RGBA", rgba);
  for (let i = 1; i < 256; i++) {
    const material = data.materials?.[i];
    if (material) writer.chunk("MATL", i, materialToVox(material));
  }
  if (Object.keys(data.render ?? {}).length) {
    const cameraFov = Object.values(data.cameras ?? {}).find((c) => c.projection !== "ortho")?.fov;
    for (const dict of settingsToVox(data.render, cameraFov === undefined ? {} : { cameraFov }))
      writer.chunk("rOBJ", dict);
  }
  const size = data.models.values().next().value?.size;
  check(size, "В сцене нет моделей.");
  if (Object.keys(data.cameras ?? {}).length) {
    // The native editor reuses unmentioned slots from the previous project.
    // A camera export therefore supplies all ten, with zero-radius empties.
    for (const id of Object.keys(data.cameras))
      check(/^[0-9]$/.test(id), "Номер камеры вне диапазона 0–9.");
    for (let slot = 0; slot < 10; slot++) {
      const camera = data.cameras[slot];
      writer.chunk("rCAM", slot, camera ? cameraToVox(camera, size, origin) : emptyCameraSlot);
    }
  }
  if (notes?.length) {
    check(notes.length <= 256 && notes.every((s) => typeof s === "string"), "Неверные заметки.");
    writer.chunk("NOTE", notes.length, notes);
  }
  return writer.finish();
}

function readPalette(reader: Reader, palette: Uint32Array, alpha: Uint8Array) {
  const rgba = reader.take(1024);
  for (let i = 1; i < 256; i++) {
    const j = (i - 1) * 4;
    palette[i] = (rgba[j] << 16) | (rgba[j + 1] << 8) | rgba[j + 2];
    alpha[i] = rgba[j + 3];
  }
}

// IMAP lists stored colour IDs in displayed order, starting with slot 1.
// Palette and MATL move forward. XYZI uses the inverse permutation.
function readMap(reader: Reader) {
  check(reader.left === 256 || reader.left === 1024, "Неверная длина IMAP.");
  const map =
    reader.left === 256 ? [...reader.take(256)] : Array.from({ length: 256 }, () => reader.int());
  check(
    map.every((v) => v >= 0 && v <= 255) && new Set(map).size === 256 && !map[255],
    "Недопустимая перестановка палитры IMAP.",
  );
  return map;
}

function legacyMaterial(reader: Reader) {
  const kind = reader.int();
  reader.take(4);
  const weight = reader.view.getFloat32(reader.at - 4, true);
  const flags = reader.int();
  const fields = ["_plastic", "_rough", "_spec", "_ior", "_att", "_flux", "_glow", "_total"];
  const dict: VoxDictionary = {
    _type: ["_diffuse", "_metal", "_glass", "_emit"][kind],
    _weight: String(weight),
  };
  check(dict._type && Number.isFinite(weight) && flags >= 0 && flags < 256, "Некорректный MATT.");
  for (let i = 0; i < fields.length; i++) {
    if (!(flags & (1 << i))) continue;
    reader.take(4);
    dict[fields[i]] = String(reader.view.getFloat32(reader.at - 4, true));
  }
  return dict;
}

function readModels(
  pairs: Pair[],
  map: number[] | undefined,
  palette: Uint32Array,
  materials: Materials,
  render: Partial<RenderSettings>,
  cameras: SceneData["cameras"],
  notes: string[],
  alpha: Uint8Array,
  warn: (message: string) => void,
  checkVolume?: CheckVolume,
) {
  const models = new Map<string, VoxelDocument>(),
    inverse = new Uint8Array(256);
  for (let i = 1; i <= 255; i++) inverse[map?.[i - 1] ?? i] = i;
  for (const { size, cells } of pairs) {
    const volume = new VoxelVolume(size);
    for (let i = 0; i < cells.length; i += 4) {
      const x = cells[i],
        y = cells[i + 1],
        z = cells[i + 2],
        raw = cells[i + 3];
      check(
        raw !== 0 && volume.contains(x, y, z) && !volume.get(x, y, z),
        "Повтор, пустой цвет или недопустимые координаты XYZI.",
      );
      volume.set(x, y, z, inverse[raw]);
      if (alpha[raw] !== 255) warn("Альфа-канал RGBA у используемых цветов не перенесён.");
    }
    checkVolume?.(volume);
    const doc = new VoxelDocument(volume, palette);
    Object.assign(doc, { materials, render, cameras, notes });
    models.set("m" + (models.size + 1), doc);
  }
  return models;
}

function timelineFromVox(
  meta: VoxDictionary | undefined,
  nodes: SceneNode[],
  hasGraph: boolean,
  noteFps?: number,
) {
  const timeline = defaultTimeline();
  if (meta?._anim_range != null) [timeline.start, timeline.end] = vector(meta._anim_range, 2);
  else
    for (const node of nodes)
      timeline.end = Math.max(
        timeline.end,
        node.keys.at(-1)?.frame ?? 0,
        node.shapes.at(-1)?.frame ?? 0,
      );
  if (meta?._vb_fps != null) timeline.fps = integer(meta._vb_fps);
  else if (noteFps != null) timeline.fps = noteFps;
  if (meta?._vb_loop != null) timeline.loop = meta._vb_loop === "1";
  timeline.interpolate = meta?._vb_interpolate == null ? hasGraph : meta._vb_interpolate === "1";
  return timeline;
}

export function decodeSceneVox(
  bytes: Uint8Array,
  { checkVolume, rawNotes = false }: ReadOptions = {},
): { data: SceneData; warnings: string[] } {
  const messages = new Set<string>();
  const warn = (message: string) => messages.add(message);
  const graph = new Map<number, VoxNode>(),
    layers = new Map<number, SceneLayer>(),
    pairs: Pair[] = [],
    dicts: VoxDictionary[] = [];
  const rawMaterials = new Map<number, Material>(),
    rawCameras = new Map<number, VoxDictionary>();
  const stored = defaultPalette(),
    alpha = new Uint8Array(256).fill(255);
  const single = new Set<string>();
  let size: Vec3 | undefined,
    pack: number | undefined,
    map: number[] | undefined,
    meta: VoxDictionary | undefined;
  const notes: string[] = [];
  const { version, blocks } = readContainer(bytes);
  for (const [id, reader, nested] of blocks) {
    if (["PACK", "RGBA", "IMAP", "NOTE", "META"].includes(id)) {
      check(!single.has(id), "Повтор блока " + id + ".");
      single.add(id);
    }
    if (nested) warn("Вложенные данные дополнительных блоков не перенесены.");
    switch (id) {
      case "PACK":
        pack = reader.int();
        break;
      case "SIZE":
        check(!size, "Для предыдущего SIZE отсутствует XYZI.");
        size = [reader.int(), reader.int(), reader.int()];
        check(validSize(size), "Размер модели вне диапазона 1–256.");
        break;
      case "XYZI": {
        const count = reader.count(4, id);
        check(
          size && count <= size[0] * size[1] * size[2],
          "Отсутствует SIZE или неверный размер XYZI.",
        );
        pairs.push({ size, cells: reader.take(4 * count) });
        size = undefined;
        break;
      }
      case "RGBA":
        readPalette(reader, stored, alpha);
        break;
      case "IMAP":
        map = readMap(reader);
        break;
      case "META":
        meta = reader.dict();
        if (
          Object.keys(meta).some(
            (k) =>
              !["_anim_range", "_vb_fps", "_vb_loop", "_vb_interpolate", "_vb_rate_note"].includes(k),
          )
        )
          warn("Неизвестные параметры META не перенесены.");
        break;
      case "NOTE": {
        const n = reader.count(4, id);
        if (n > 256) warn("Сохранены первые 256 заметок палитры.");
        for (let i = 0; i < n; i++) {
          const value = reader.string();
          if (i < 256) notes.push(value);
        }
        break;
      }
      case "nTRN":
      case "nGRP":
      case "nSHP":
        readNode(graph, id, reader);
        break;
      case "LAYR": {
        const index = reader.int(),
          attrs = reader.dict();
        check(index >= 0 && !layers.has(index) && reader.int() === -1, "Некорректный блок LAYR.");
        layers.set(index, layerFields(index, attrs));
        break;
      }
      case "MATL":
      case "MATT": {
        const index = reader.int();
        check(index >= 0 && index <= 256 && !rawMaterials.has(index), "Некорректный номер материала.");
        const dict = id === "MATL" ? reader.dict() : legacyMaterial(reader);
        if (id === "MATT") warn("Старые материалы MATT преобразованы приближённо.");
        if (
          dict._type &&
          !["_diffuse", "_emit", "_metal", "_plastic", "_glass", "_media", "_blend"].includes(
            dict._type,
          )
        )
          warn("Неизвестные материалы заменены диффузными.");
        rawMaterials.set(index, materialFromVox(dict));
        break;
      }
      case "rOBJ":
        dicts.push(reader.dict());
        break;
      case "rCAM": {
        const slot = reader.int();
        check(slot >= 0 && !rawCameras.has(slot), "Некорректный номер камеры.");
        rawCameras.set(slot, reader.dict());
        break;
      }
      default:
        warn("Неизвестный блок " + id + " пропущен.");
        continue;
    }
    reader.done(id);
  }
  check(
    !size && pairs.length && (pack == null || pairs.length === pack),
    "Количество моделей, SIZE и XYZI не совпадает.",
  );
  const palette = new Uint32Array(256),
    materials: Materials = {},
    cameras: SceneData["cameras"] = {};
  for (let i = 1; i <= 255; i++) {
    const raw = map?.[i - 1] ?? i,
      mat = rawMaterials.get(raw);
    palette[i] = stored[raw];
    if (mat && mat.type !== "diffuse") materials[i] = mat;
  }
  for (const [id, attrs] of rawCameras) {
    const camera = cameraFromVox(attrs, pairs[0].size, origin);
    if (camera && id <= 9) cameras[id] = camera;
    else if (id > 9 || Number(attrs._radius) > 1) warn("Часть камер не поддерживается.");
  }
  const render = settingsFromVox(dicts, { sceneLens: true });
  if (dicts.length) warn("Параметры рендера VOX преобразованы приближённо.");
  const noteFps = rawNotes ? undefined : readRateNote(notes, meta);
  const models = readModels(
    pairs,
    map,
    palette,
    materials,
    render,
    cameras,
    notes,
    alpha,
    warn,
    checkVolume,
  );
  const nodes = sceneNodes(graph, models, layers, warn, version);
  const data = validateScene({
    palette,
    materials,
    render,
    cameras,
    notes,
    layers: [...layers.values()],
    models,
    nodes,
    timeline: timelineFromVox(meta, nodes, graph.size > 0, noteFps),
  });
  return { data, warnings: [...messages] };
}
