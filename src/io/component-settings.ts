import { isRecord as record, isList } from "../model/values.ts";
import { isCameraSnapshot } from "../model/camera-data.ts";
import {
  isMaterialType,
  type SettingSpec,
  type RenderSettings,
  type Material,
} from "../model/materials.ts";
import type { CameraSnapshot } from "../model/document.ts";
import type { Project } from "../scene/project.ts";
import type { Command } from "../editor/history.ts";
import type { PaletteChanges } from "../editor/colors.ts";
import { allIndices, paletteCommand } from "../editor/colors.ts";
import { batch, propertyChange } from "../editor/history.ts";
import { hex } from "../model/palette.ts";
import {
  materialSchema,
  settingsSchema,
  normalizeMaterials,
  normalizeSettings,
} from "../model/materials.ts";

export const resources = ["palette", "materials", "cameras", "render", "notes"] as const;
export type Resource = (typeof resources)[number];
export type ComponentKey = Resource | "shaderPresets";
export type ShaderPreset = { name: string; labels: string[]; values: number[]; iterations: number };
export type PresetStore = { presets: ShaderPreset[] };
type ColorTable = Record<number, string>;
export type MaterialTable = Record<number, Material | null>;
export type ComponentBundle = {
  palette?: ColorTable;
  reference?: ColorTable;
  materials?: MaterialTable;
  cameras?: Record<string, CameraSnapshot>;
  notes?: string[];
  render?: Partial<RenderSettings>;
  shaderPresets?: ShaderPreset[];
};
export type ComponentSource = { palette?: ArrayLike<number> } & Partial<
  Record<Exclude<ComponentKey, "palette">, unknown>
>;
export type MatchOptions = { indices?: readonly number[]; nearest?: boolean };
const format = "voxelbox-components";
const validIndex = (i: unknown): i is number =>
  typeof i === "number" && Number.isInteger(i) && i >= 1 && i <= 255;
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

function requireValue(ok: unknown, what: string): asserts ok {
  if (!ok) throw Error("Проверьте " + what + ".");
}

function fields(value: unknown, schema: Record<string, SettingSpec>, name: string) {
  requireValue(record(value), name);
  for (const [key, v] of Object.entries(value)) {
    const field = name + " · " + key;
    requireValue(Object.hasOwn(schema, key), field);
    const spec = schema[key];
    if (spec.length === 1) requireValue(typeof v === "boolean", field);
    else if (spec.length === 2) requireValue(typeof v === "string" && spec[1].includes(v), field);
    else {
      const [, min, max, integer] = spec;
      requireValue(
        typeof v === "number" &&
          Number.isFinite(v) &&
          v >= min &&
          v <= max &&
          (!integer || Number.isInteger(v)),
        field,
      );
    }
  }
}

function cameras(value: unknown) {
  requireValue(record(value), "список камер");
  const out: Record<string, CameraSnapshot> = {};
  for (const [slot, c] of Object.entries(value)) {
    requireValue(/^\d$/.test(slot) && record(c), "номер камеры (0–9)");
    requireValue(isCameraSnapshot(c), "камеру " + slot);
    const { target, projection, extent, zoom, yaw, pitch, roll, fov } = c;
    out[slot] = { target: [...target], projection, extent, zoom, yaw, pitch, roll, fov };
    if (c.fitByHeight === true) out[slot].fitByHeight = true;
  }
  return out;
}

// Store values only. Even when a preset comes from a workspace it can never
// replace source code, launch a command or run a shader.
export function presets(value: unknown): ShaderPreset[] {
  requireValue(isList(value) && value.length <= 64, "наборы аргументов (до 64)");
  const seen = new Set<string>();
  return value.map((item) => {
    requireValue(record(item), "уникальное имя набора аргументов");
    const { name, labels, values, iterations } = item;
    requireValue(
      typeof name === "string" &&
        name.trim() &&
        name.length <= 64 &&
        !seen.has(name.trim()) &&
        Object.keys(item).every((k) => ["name", "labels", "values", "iterations"].includes(k)),
      "уникальное имя набора аргументов",
    );
    seen.add(name.trim());
    requireValue(
      isList(values) &&
        values.length <= 16 &&
        values.every(
          (n): n is number =>
            typeof n === "number" && Number.isFinite(n) && Number.isFinite(Math.fround(n)),
        ) &&
        isList(labels) &&
        labels.length === values.length &&
        labels.every((s): s is string => typeof s === "string" && s.length <= 128) &&
        typeof iterations === "number" &&
        Number.isInteger(iterations) &&
        iterations >= 1 &&
        iterations <= 64,
      "аргументы и повторы шейдера",
    );
    return { name: name.trim(), labels: [...labels], values: [...values], iterations };
  });
}

export function mergePresets(current: ShaderPreset[], incoming: ShaderPreset[]) {
  const byName = new Map(current.map((p) => [p.name, p]));
  for (const preset of incoming) byName.set(preset.name, preset);
  return presets([...byName.values()]);
}

function validKeys(value: unknown, keys: string[]): value is Record<string, unknown> {
  return record(value) && Object.keys(value).every((key) => keys.includes(key));
}

function checkedBundle(data: unknown): ComponentBundle {
  requireValue(
    validKeys(data, ["format", "version", "reference", ...resources, "shaderPresets"]) &&
      data.format === format &&
      data.version === 1,
    "формат настроек Voxelbox",
  );
  const out: ComponentBundle = {};
  if ("materials" in data || "palette" in data || "reference" in data) {
    const colors = data.palette ?? data.reference;
    requireValue(
      record(colors) &&
        Object.keys(colors).length &&
        "palette" in data !== "reference" in data &&
        (!("reference" in data) || "materials" in data),
      "индексы и цвета HEX",
    );
    const table: ColorTable = {};
    for (const [key, color] of Object.entries(colors)) {
      const index = Number(key);
      requireValue(
        validIndex(index) &&
          String(index) === key &&
          typeof color === "string" &&
          /^#[a-f\d]{6}$/i.test(color),
        "индексы и цвета HEX",
      );
      table[index] = color;
    }
    out[data.palette ? "palette" : "reference"] = table;
    if ("materials" in data) {
      requireValue(
        record(data.materials) && same(Object.keys(colors), Object.keys(data.materials)),
        "совпадение индексов цветов и материалов",
      );
      for (const [i, m] of Object.entries(data.materials)) {
        if (m === null) continue;
        requireValue(record(m) && isMaterialType(m.type), "тип материала " + i);
        const { type, ...params } = m;
        fields(params, materialSchema[type], "материал " + i);
      }
      const normalized = normalizeMaterials(data.materials);
      out.materials = Object.fromEntries(
        Object.keys(colors).map((i) => [i, normalized[Number(i)] ?? null]),
      );
    }
  }
  if ("render" in data) {
    fields(data.render, settingsSchema, "параметры рендера");
    out.render = normalizeSettings(data.render);
  }
  if ("cameras" in data) out.cameras = cameras(data.cameras);
  if ("notes" in data) {
    requireValue(
      isList(data.notes) &&
        data.notes.length <= 256 &&
        data.notes.every((s): s is string => typeof s === "string" && s.length <= 4096),
      "заметки палитры",
    );
    out.notes = [...data.notes];
  }
  if ("shaderPresets" in data) out.shaderPresets = presets(data.shaderPresets);
  requireValue(Object.keys(out).length, "выбор компонентов");
  return out;
}

export function collectComponents(
  source: ComponentSource,
  keys: readonly ComponentKey[],
  indices: readonly number[] = allIndices,
) {
  const data: Partial<Record<ComponentKey | "reference", unknown>> & {
    format: string;
    version: number;
  } = { format, version: 1 };
  if (keys.includes("palette") || keys.includes("materials")) {
    requireValue(
      indices.length && indices.every(validIndex) && new Set(indices).size === indices.length,
      "выбранные индексы",
    );
    const { palette, materials } = source;
    requireValue(palette, "палитру");
    const colors = Object.fromEntries(indices.map((i) => [i, hex(palette[i])]));
    data[keys.includes("palette") ? "palette" : "reference"] = colors;
    if (keys.includes("materials")) {
      requireValue(
        record(materials) && Object.keys(materials).every((i) => validIndex(+i) && String(+i) === i),
        "индексы материалов",
      );
      data.materials = Object.fromEntries(indices.map((i) => [i, materials[i] ?? null]));
    }
  }
  for (const key of ["render", "cameras", "notes", "shaderPresets"] as const)
    if (keys.includes(key)) data[key] = source[key];
  return checkedBundle(data);
}

export function encodeComponents(
  source: ComponentSource,
  keys: readonly ComponentKey[],
  indices?: readonly number[],
) {
  const settings = collectComponents(source, keys, indices);
  return JSON.stringify({ format, version: 1, ...settings }, null, 2) + "\n";
}

export function readSettings(data: unknown) {
  if (!record(data) || data.format !== "voxelbox") return checkedBundle(data);
  requireValue(
    (data.version === 1 || data.version === 2) && validPalette(data.palette),
    "формат проекта и палитру",
  );
  const keys: ComponentKey[] = resources.filter((key) => Object.hasOwn(data, key));
  const shaderPresets = record(data.view) ? data.view.shaderPresets : undefined;
  if (isList(shaderPresets) && shaderPresets.length) keys.push("shaderPresets");
  return collectComponents({ ...data, palette: data.palette, shaderPresets }, keys);
}

export function validPalette(value: unknown): value is number[] {
  return (
    isList(value) &&
    value.length === 256 &&
    value.every((n) => typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= 0xffffff)
  );
}

function distance(a: number, b: number) {
  return (
    ((a >> 16) - (b >> 16)) ** 2 +
    (((a >> 8) & 255) - ((b >> 8) & 255)) ** 2 +
    ((a & 255) - (b & 255)) ** 2
  );
}

// Resolve against the unchanged target palette. Exact index ties must survive
// when the same RGB belongs to both an emitter and an ordinary material.
export function matches(
  palette: Uint32Array,
  colors?: ColorTable,
  selected?: readonly number[],
  nearest = false,
  materials?: MaterialTable,
) {
  // Native material files have only indices. Never invent reference RGBs.
  if (!colors && nearest) throw Error("Подбор по RGB требует палитры в исходном файле.");
  const source = colors ?? materials;
  requireValue(source, "наличие цветов или материалов");
  const entries = Object.keys(source).map(Number);
  const targets = selected ?? entries;
  requireValue(targets.length && targets.every(validIndex), "выбор цветов");
  const rgb: Record<number, number> | undefined = colors
    ? Object.fromEntries(entries.map((i) => [i, parseInt(colors[i].slice(1), 16)]))
    : undefined;
  const positional = !nearest && targets.some((i) => !Object.hasOwn(source, i));
  if (positional && entries.length !== targets.length && entries.length !== 1)
    throw Error(
      "Выберите столько же цветов, сколько в файле" + (colors ? ", или включите подбор по RGB." : "."),
    );
  return targets.map((to, ordinal) => {
    let from = positional ? entries[ordinal % entries.length] : to;
    if (nearest && rgb) {
      let min = Infinity;
      for (const i of entries) {
        const d = distance(palette[to], rgb[i]);
        if (d < min || (d === min && i === to)) {
          min = d;
          from = i;
        }
      }
    }
    return { to, from, color: rgb?.[from] };
  });
}

// The palette object is shared across the project and retained by older
// commands. Mutate entries via paletteCommand, never replace the typed array.
export function componentCommand(
  project: Project,
  store: PresetStore,
  bundle: ComponentBundle,
  keys: readonly ComponentKey[],
  { indices, nearest }: MatchOptions = {},
): Command | null {
  const doc = project.doc;
  requireValue(keys.length && keys.every((k) => Object.hasOwn(bundle, k)), "доступные компоненты");
  const parts: (Command | null)[] = [],
    changes: PaletteChanges = {};
  if (keys.includes("palette") || keys.includes("materials")) {
    const pairs = matches(
      doc.palette,
      bundle.palette ?? bundle.reference,
      indices,
      nearest,
      bundle.materials,
    );
    if (keys.includes("palette")) changes.palette = doc.palette.slice();
    if (keys.includes("materials")) changes.materials = { ...doc.materials };
    for (const { to, from, color } of pairs) {
      if (changes.palette && color !== undefined) changes.palette[to] = color;
      if (changes.materials) {
        const material = bundle.materials?.[from];
        if (material) changes.materials[to] = { ...material };
        else delete changes.materials[to];
      }
    }
  }
  if (keys.includes("notes") && bundle.notes) changes.notes = bundle.notes;
  if (
    changes.materials &&
    same(normalizeMaterials(changes.materials), normalizeMaterials(doc.materials))
  )
    delete changes.materials;
  parts.push(paletteCommand(doc, [], changes));
  if (keys.includes("render") && bundle.render && !same(normalizeSettings(doc.render), bundle.render))
    parts.push(propertyChange(doc, "render", bundle.render, []));
  if (keys.includes("cameras")) {
    const next = cameras(bundle.cameras);
    if (!same(cameras(doc.cameras), next)) parts.push(propertyChange(doc, "cameras", next, []));
  }
  if (keys.includes("shaderPresets") && bundle.shaderPresets) {
    const next = mergePresets(store.presets, bundle.shaderPresets);
    if (!same(next, store.presets)) parts.push(propertyChange(store, "presets", next, []));
  }
  const command = batch(parts);
  if (!command) return null;
  // Material/render cache owners include hidden and linked models as well.
  const run = (method: "redo" | "undo") => {
    command[method]();
    for (const model of project.state.models.values()) model.invalidate([]);
    for (const item of project.state.patterns) item.doc.invalidate([]);
  };
  return {
    shared: true,
    chunks: [],
    bytes: (command.bytes ?? 256) + 2 * JSON.stringify(bundle).length,
    redo: () => run("redo"),
    undo: () => run("undo"),
  };
}
