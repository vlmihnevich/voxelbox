import { mapVec3, type Point, type Vec3 } from "../model/volume.ts";
import type { VoxelDocument, Layer } from "../model/document.ts";
import {
  isMaterialType,
  normalizeMaterials,
  type Material,
  type Materials,
} from "../model/materials.ts";
import { batch, propertyChange, type Command } from "./history.ts";
import { parseJson, isRecord, isList, hasKey } from "../model/values.ts";
import { movedOrder, naturalOrder } from "./indices.ts";
import { hex } from "../model/palette.ts";

export type ColorSpace = "hsv" | "rgb";
export type Swatch = { color: number; material?: Material };
export type PaletteChanges = { palette?: Uint32Array; materials?: Materials; notes?: string[] };
type PaletteDocument = Pick<
  VoxelDocument,
  "palette" | "materials" | "colorOrder" | "notes" | "invalidate"
> & { layers?: Layer[] };
type Indices = readonly number[];
type Permutation = Uint8Array | Indices;

export const allIndices = Object.freeze(Array.from({ length: 255 }, (_, i) => i + 1));
const validIndex = (i: number) => Number.isInteger(i) && i >= 1 && i <= 255;
const clamp = (x: number, max: number) => Math.max(0, Math.min(max, x));
const channel = (v: number) => Math.round(clamp(v, 255));
const wrap = (h: number) => ((h % 360) + 360) % 360;
const rgb = (v: number): Vec3 => [v >> 16, (v >> 8) & 255, v & 255];
const packed = ([r, g, b]: readonly number[]) => channel(r) * 65536 + channel(g) * 256 + channel(b);

export function toHSV(value: number): Vec3 {
  const [r, g, b] = rgb(value);
  const max = Math.max(r, g, b),
    min = Math.min(r, g, b),
    d = max - min;
  const sector = d === 0 ? 0 : max === r ? (g - b) / d : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [wrap(sector * 60), max ? (d / max) * 100 : 0, (max / 255) * 100];
}

export function fromHSV([h, s, v]: Point) {
  const i = wrap(h) / 60,
    c = clamp(s, 100) / 100,
    light = clamp(v, 100) * 2.55;
  return packed(
    [5, 3, 1].map((offset) => {
      const k = (i + offset) % 6;
      return light * (1 - c * clamp(Math.min(k, 4 - k), 1));
    }),
  );
}

export function adjust(value: number, space: ColorSpace, delta: Point) {
  const hsv = space === "hsv";
  const result = mapVec3(hsv ? toHSV(value) : rgb(value), (n, i) => n + delta[i]);
  return hsv ? fromHSV(result) : packed(result);
}

export function gradient(palette: Uint32Array, indices: Indices, space: ColorSpace = "rgb") {
  const out = palette.slice();
  if (indices.length < 3) return out;
  const hsv = space === "hsv",
    channels = hsv ? toHSV : rgb;
  const a = channels(palette[indices[0]]),
    b = channels(palette[indices[indices.length - 1]]);
  if (hsv) {
    if (!a[1]) a[0] = b[0];
    if (!b[1]) b[0] = a[0];
    b[0] = a[0] + wrap(b[0] - a[0] + 180) - 180;
  }
  for (let i = 1; i < indices.length - 1; i++) {
    const t = i / (indices.length - 1);
    const point = mapVec3(a, (n, j) => n + (b[j] - n) * t);
    out[indices[i]] = hsv ? fromHSV(point) : packed(point);
  }
  return out;
}

// All permutations map old palette index -> new index. Entry zero never moves.
function identity() {
  return Uint8Array.from({ length: 256 }, (_, i) => i);
}

export function swapMap(indices: Indices, delta: number) {
  if (!Number.isInteger(delta) || !indices.every((i) => validIndex(i) && validIndex(i + delta)))
    return null;
  const map = identity();
  if (!delta) return map;
  const source = new Set(indices);
  for (const i of source) {
    const dest = i + delta;
    map[i] = dest;
    // With overlapping ranges, rotate each chain instead of replacing entries.
    if (!source.has(dest)) {
      let gap = i;
      while (source.has(gap - delta)) gap -= delta;
      map[dest] = gap;
    }
  }
  return map;
}

export function sortMap(palette: Uint32Array, indices: Indices, order = "hsv") {
  const keys = new Map(
    indices.map((i) => {
      const [h, s, v] = toHSV(palette[i]),
        [r, g, b] = rgb(palette[i]);
      return [i, { h, s, v, r, g, b }];
    }),
  );
  const sorted = [...indices];
  if (order === "reverse") sorted.reverse();
  else
    sorted.sort((a, b) => {
      let sign = 1;
      for (const c of order) {
        if (c === "-") sign = -1;
        else if (c === "+") sign = 1;
        else {
          const left = keys.get(a),
            right = keys.get(b);
          if (!left || !right || !hasKey(left, c)) continue;
          const d = left[c] - right[c];
          if (d) return sign * d;
          sign = 1;
        }
      }
      return 0;
    });
  const map = identity();
  sorted.forEach((old, i) => (map[old] = indices[i]));
  return map;
}

export function usedIndices(documents: Iterable<VoxelDocument>) {
  const flags = new Uint8Array(256);
  for (const doc of documents)
    for (const { volume } of doc.layers) volume.forEach((_x, _y, _z, i) => (flags[i] = 1));
  return allIndices.filter((i) => flags[i]);
}

export function copyColors(doc: PaletteDocument, indices: Indices): Swatch[] {
  return indices.map((i) => {
    const color = doc.palette[i],
      material = doc.materials[i];
    return material ? { color, material: { ...material } } : { color };
  });
}

export function pasteColors(doc: PaletteDocument, indices: Indices, values: readonly Swatch[]) {
  if (!values.length || !indices.length || !indices.every(validIndex)) return null;
  const targets = indices.length === 1 ? values.map((_, i) => indices[0] + i) : indices;
  if (!targets.every(validIndex) || (values.length > 1 && targets.length !== values.length))
    return null;
  const palette = doc.palette.slice(),
    materials = { ...doc.materials };
  for (const [i, index] of targets.entries()) {
    const { color, material } = values[i % values.length];
    palette[index] = color;
    if (material) materials[index] = { ...material };
    else delete materials[index];
  }
  return { palette, materials };
}

// Palette edits do not rebuild geometry. Reordering is different: the same
// one-to-one map must be applied to voxels in every layer and animation frame.
export function paletteCommand(
  doc: PaletteDocument,
  documents: Iterable<VoxelDocument>,
  changes: PaletteChanges | null,
  map?: Permutation | null,
): Command | null {
  const docs = [...new Set([doc, ...documents])];
  if (map) {
    if (
      map.length !== 256 ||
      map[0] !== 0 ||
      new Set(map).size !== 256 ||
      !allIndices.every((i) => validIndex(map[i]))
    )
      throw Error("Некорректная перестановка цветов");
    if (map.every((value, i) => value === i)) return null;
    const palette = doc.palette.slice(),
      materials: Materials = {};
    for (const i of allIndices) {
      palette[map[i]] = doc.palette[i];
      if (doc.materials[i]) materials[map[i]] = doc.materials[i];
    }
    changes = { palette, materials };
  }
  if (!changes) return null;
  const parts: (Command | null)[] = [];
  if (changes.palette) {
    const colors = changes.palette;
    if (
      colors.length !== 256 ||
      !allIndices.every((i) => Number.isInteger(colors[i]) && colors[i] >= 0 && colors[i] <= 0xffffff)
    )
      throw Error("Некорректный цвет в палитре");
    // Keep the typed array identity for existing history entries.
    for (const p of new Set(docs.map((d) => d.palette)))
      for (const i of allIndices)
        if (p[i] !== colors[i]) parts.push(propertyChange(p, i, colors[i], []));
  }
  for (const key of ["materials", "notes"] as const) {
    if (!changes[key]) continue;
    const after = JSON.stringify(changes[key]);
    for (const d of docs)
      if (JSON.stringify(d[key]) !== after) parts.push(propertyChange(d, key, changes[key], []));
  }
  if (map) {
    parts.push(propertyChange(doc, "colorOrder", movedOrder(doc.colorOrder ?? naturalOrder, map), []));
    const volumes = new Set(docs.flatMap((d) => d.layers?.map((l) => l.volume) ?? []));
    for (const volume of volumes)
      parts.push(
        volume.patch((set) => {
          volume.forEach((x, y, z, i) => {
            if (map[i] !== i) set(x, y, z, map[i]);
          });
        }),
      );
  }
  const action = batch(parts);
  if (!action) return null;
  if (docs.length === 1) return { ...action, shared: true, reordersPalette: !!map };
  // The journal invalidates the owner only. Sibling documents may have
  // cached compositions even if they are not currently visible.
  const apply = (method: "redo" | "undo") => {
    action[method]();
    for (const other of docs) if (other !== doc) other.invalidate(map ? undefined : []);
  };
  const command: Command = {
    shared: true,
    reordersPalette: !!map,
    redo: () => apply("redo"),
    undo: () => apply("undo"),
  };
  if (action.chunks !== undefined) command.chunks = action.chunks;
  if (action.bytes !== undefined) command.bytes = action.bytes;
  return command;
}

export function rowNotes(doc: Pick<VoxelDocument, "notes">) {
  const size = Math.max(16, doc.notes?.length ?? 0);
  return Array.from({ length: size }, (_, i) => doc.notes?.[i] ?? "");
}

export function encodeColors(doc: PaletteDocument, format: "json" | "rgb" = "json") {
  if (format === "rgb") return allIndices.map((i) => rgb(doc.palette[i]).join(" ")).join("\n") + "\n";
  return JSON.stringify(
    {
      format: "voxelbox-palette",
      version: 1,
      colors: allIndices.map((i) => hex(doc.palette[i])),
      materials: normalizeMaterials(doc.materials),
      notes: rowNotes(doc),
    },
    null,
    2,
  );
}

function parseColor(line: unknown) {
  if (typeof line === "string") {
    if (/^#?[\da-f]{6}$/i.test(line)) return parseInt(line.replace("#", ""), 16);
    const values = line.split(/[\s,]+/);
    if (values.length === 3 && values.every((v) => /^\d{1,3}$/.test(v) && Number(v) < 256))
      return packed(values.map(Number));
  }
  throw Error("Нужен цвет HEX или три канала RGB от 0 до 255");
}

export function decodeColors(text: string) {
  let list: unknown[], notes: string[] | undefined, materials: Materials | undefined;
  if (text.trimStart().startsWith("{")) {
    const data: unknown = parseJson(text);
    if (
      !isRecord(data) ||
      data.format !== "voxelbox-palette" ||
      data.version !== 1 ||
      !isList(data.colors) ||
      data.colors.length !== 255
    )
      throw Error("Ожидалась палитра Voxelbox из 255 цветов");
    if (
      !isList(data.notes) ||
      data.notes.length > 256 ||
      !data.notes.every((s) => typeof s === "string")
    )
      throw Error("Допустимо до 256 текстовых заметок");
    if (
      !isRecord(data.materials) ||
      !Object.entries(data.materials).every(
        ([i, m]) =>
          validIndex(Number(i)) && String(Number(i)) === i && isRecord(m) && isMaterialType(m.type),
      )
    )
      throw Error("Проверьте индексы и типы материалов");
    materials = normalizeMaterials(data.materials);
    notes = data.notes;
    list = data.colors;
  } else {
    list = text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    if (list.length < 1 || list.length > 255) throw Error("Ожидалось от 1 до 255 строк RGB или HEX");
  }
  return { colors: list.map(parseColor), notes, materials };
}
