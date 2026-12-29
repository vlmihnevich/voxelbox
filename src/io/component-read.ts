import { parseJson, isRecord, isList } from "../model/values.ts";
import type { Vec3, Point } from "../model/volume.ts";
import type { SceneData } from "../scene/graph.ts";
import type { CheckVolume } from "./volume-budget.ts";
import type { SettingsOptions } from "./native-settings-read.ts";
import type { ComponentBundle, Resource } from "./component-settings.ts";

type Chunk = [string, Uint8Array];
type Report = {
  skipped: number;
  badLayers: number;
  warn(message: string): void;
  account: CheckVolume;
  add(doc: VoxelDocument): void;
};
export type Extracted = { bundle: ComponentBundle; warnings: string[]; profile?: string };
export type Recovered = Extracted | { data: SceneData; warnings: string[] };
import { Reader, Writer, readContainer } from "./vox-binary.ts";
import { decodeSceneVox } from "./vox-scene.ts";
import { readModel } from "./project.ts";
import { collectComponents, readSettings, validPalette } from "./component-settings.ts";
import { readNativeSettings } from "./native-settings-read.ts";
import { validSize, VoxelVolume } from "../model/volume.ts";
import { VoxelDocument } from "../model/document.ts";
import { defaultPalette } from "../model/palette.ts";
import { decodeColors } from "../editor/colors.ts";
import { initialData, objectNode } from "../scene/graph.ts";
import { volumeBudget } from "./volume-budget.ts";
import { readRateNote } from "./animation-rate.ts";

const isVox = (bytes: Uint8Array) => String.fromCharCode(...bytes.subarray(0, 4)) === "VOX ";
const metadata = new Map<string, Resource>([
  ["RGBA", "palette"],
  ["MATL", "materials"],
  ["MATT", "materials"],
  ["rCAM", "cameras"],
  ["rOBJ", "render"],
  ["NOTE", "notes"],
  ["IMAP", "palette"],
]);
const text = (bytes: Uint8Array) => new TextDecoder("utf-8", { fatal: true }).decode(bytes);

// Use the normal scene codec for IMAP, MATL/MATT, camera framing and notes.
// An empty model of the same extent avoids decoding millions of unrelated cells.
function resourceScene(size: Point, chunks: Chunk[]) {
  const writer = new Writer();
  writer.chunk("SIZE", size);
  writer.chunk("XYZI", 0);
  for (const [tag, data] of chunks) writer.chunk(tag, data);
  return decodeSceneVox(writer.finish(), { rawNotes: true });
}

// The reduced scene has no META. Inspect the original only for a possible
// rate note. Damaged or ambiguous metadata must not erase author text or
// prevent an unrelated palette from being read.
function unpackNotes(notes: string[], meta?: Reader | null) {
  if (notes.length !== 32 || meta === null || (meta && meta.left > 8192)) return;
  if (!meta) return readRateNote(notes);
  try {
    const fields = meta.dict();
    meta.done("META");
    return readRateNote(notes, fields);
  } catch {
    // Keep all 32 notes verbatim.
    return undefined;
  }
}

export function extractComponents(bytes: Uint8Array, options?: SettingsOptions): Extracted {
  if (!isVox(bytes)) {
    const source = text(bytes);
    const data: unknown = source.trimStart().startsWith("{") ? parseJson(source) : null;
    if (isRecord(data) && data.format !== "voxelbox-palette")
      return { bundle: readSettings(data), warnings: [] };
    if (bytes.length > 1024 * 1024) throw Error("Файл палитры или TXT MagicaVoxel больше 1 МиБ.");
    if (!data) {
      const native = readNativeSettings(source, options);
      if (native) return native;
    }
    const { colors, materials, notes } = decodeColors(source);
    const keys: Resource[] = materials ? ["palette", "materials", "notes"] : ["palette"];
    const indices = colors.map((_, i) => i + 1);
    return {
      bundle: collectComponents({ palette: [0, ...colors], materials, notes }, keys, indices),
      warnings: [],
    };
  }
  const chunks: Chunk[] = [],
    keys = new Set<Resource>();
  let size: Vec3 | undefined,
    meta: Reader | null | undefined,
    total = 0;
  for (const [tag, reader] of readContainer(bytes).blocks) {
    if (tag === "SIZE" && !size) size = [reader.int(), reader.int(), reader.int()];
    if (tag === "META") meta = meta === undefined ? reader : null;
    const resource = metadata.get(tag);
    if (!resource) continue;
    total += reader.left;
    if (total > 8 * 1024 * 1024 || chunks.length >= 4096) throw Error("Слишком много настроек в VOX.");
    chunks.push([tag, reader.data]);
    keys.add(resource);
  }
  if (!validSize(size)) throw Error("Не удалось прочитать размер модели VOX.");
  if (!keys.size) throw Error("Файл VOX не содержит отдельных компонентов.");
  const { data, warnings } = resourceScene(size, chunks);
  if (unpackNotes(data.notes, meta) && !data.notes.length) keys.delete("notes");
  if (keys.has("cameras")) {
    if (!Object.keys(data.cameras).length) keys.delete("cameras");
    else warnings.push("Кадрирование камер VOX приближённое.");
  }
  if (!keys.size) throw Error("В файле нет поддерживаемых компонентов.");
  return { bundle: collectComponents(data, [...keys]), warnings };
}

// Recover complete, independently verified records only. Never search for
// chunk signatures inside payload bytes or across an untrusted boundary.
function recoverVox(bytes: Uint8Array, report: Report) {
  const file = new Reader(bytes);
  if (
    file.tag() !== "VOX " ||
    ![150, 200].includes(file.int()) ||
    file.tag() !== "MAIN" ||
    file.int() !== 0
  )
    throw Error("Заголовок VOX повреждён или не поддерживается.");
  const declared = file.int();
  if (declared < 0) throw Error("Недопустимая длина MAIN.");
  if (declared !== file.left)
    report.warn("Длина MAIN не совпадает с файлом. Обработана доступная часть.");
  const reader = new Reader(file.take(Math.min(declared, file.left)));
  let size: number[] | undefined,
    rgba: Uint8Array | undefined,
    imap: Uint8Array | undefined,
    hasAlpha = false;
  const pairs: { size: Point; cells: Uint8Array }[] = [];
  while (reader.left) {
    if (reader.left < 12) {
      report.warn("Последний заголовок блока оборван.");
      break;
    }
    const tag = reader.tag(),
      length = reader.int(),
      nested = reader.int();
    if (length < 0 || nested < 0 || length + nested > reader.left) {
      report.warn("У повреждённого блока нет надёжной границы. Дальнейшее чтение остановлено.");
      break;
    }
    const part = new Reader(reader.take(length));
    reader.take(nested);
    if (nested) report.warn("Вложенные блоки пропущены.");
    if (tag === "SIZE") {
      if (size) report.skipped++;
      size = length === 12 ? [part.int(), part.int(), part.int()] : [];
    } else if (tag === "XYZI") {
      if (validSize(size) && length >= 4) {
        const count = part.int();
        if (count >= 0 && count * 4 === part.left && count <= size[0] * size[1] * size[2]) {
          if (pairs.length >= 4096) throw Error("Слишком много моделей для восстановления.");
          pairs.push({ size, cells: part.take(part.left) });
        } else report.skipped++;
      } else report.skipped++;
      size = undefined;
    } else if (tag === "RGBA") {
      if (length === 1024 && !rgba) rgba = part.data;
      else report.warn("Повторная или повреждённая палитра RGBA пропущена.");
    } else if (tag === "IMAP") {
      if (![256, 1024].includes(length) || imap) report.warn("Лишний или повреждённый IMAP пропущен.");
      else imap = part.data;
    }
  }
  if (size) report.skipped++;
  const base: Chunk[] = rgba ? [["RGBA", rgba]] : [];
  let palette = resourceScene([1, 1, 1], base).data.palette;
  const inverse = Uint8Array.from({ length: 256 }, (_, i) => i);
  if (imap) {
    try {
      palette = resourceScene([1, 1, 1], [...base, ["IMAP", imap]]).data.palette;
      const map = new Reader(imap);
      for (let i = 1; i <= 255; i++) inverse[imap.length === 256 ? imap[i - 1] : map.int()] = i;
    } catch {
      report.warn("Недопустимый IMAP. Оставлены исходные индексы цветов.");
    }
  }
  for (const pair of pairs) {
    const volume = new VoxelVolume(pair.size),
      cells = pair.cells;
    for (let i = 0; i < cells.length; i += 4) {
      const x = cells[i],
        y = cells[i + 1],
        z = cells[i + 2],
        raw = cells[i + 3];
      if (!raw || !volume.contains(x, y, z) || volume.get(x, y, z)) break;
      volume.set(x, y, z, inverse[raw]);
      if (rgba && rgba[4 * raw - 1] !== 255) hasAlpha = true;
    }
    if (volume.count * 4 === cells.length) report.add(new VoxelDocument(volume, palette));
    else report.skipped++;
  }
  if (hasAlpha) report.warn("Прозрачность RGBA не перенесена.");
  return { palette, hasPalette: !!rgba };
}

// A truncated .vbox may end halfway through a layer's base64 string or UTF-8
// character. Accept a prefix only at an existing, complete top-level record.
// Delimiters in quoted text are inert and JSON.parse still checks the prefix.
function workspacePrefix(bytes: Uint8Array, report: Report): unknown {
  const source = new TextDecoder("utf-8", { fatal: true }).decode(bytes, { stream: true });
  try {
    return parseJson(source);
  } catch (error) {
    const stack: string[] = [];
    let quoted = false,
      end = 0,
      suffix = "";
    for (let i = 0; i < source.length; i++) {
      const c = source[i];
      if (quoted) {
        if (c === "\\") i++;
        else if (c === '"') quoted = false;
      } else if (c === '"') quoted = true;
      else if (c === "{" || c === "[") {
        if (stack.length >= 64) break;
        stack.push(c === "{" ? "}" : "]");
      } else if (c === "}" || c === "]") {
        if (stack.pop() !== c) break;
        if (!stack.length) {
          end = i + 1;
          suffix = "";
          break;
        }
        if (stack[0] !== "}") continue;
        if (stack.length === 1) {
          end = i + 1;
          suffix = "}";
        }
        if (stack.length === 2 && stack[1] === "]" && c === "}") {
          end = i + 1;
          suffix = "]}";
        }
      }
    }
    if (!end) throw error;
    report.warn("Проект оборван или повреждён. Учтены только завершённые записи до места ошибки.");
    return parseJson(source.slice(0, end) + suffix);
  }
}

function recoverWorkspace(data: unknown, report: Report) {
  if (!isRecord(data) || data.format !== "voxelbox" || (data.version !== 1 && data.version !== 2))
    throw Error("Нужен проект Voxelbox или файл MagicaVoxel.");
  const raw = data.palette;
  const hasPalette = validPalette(raw);
  const palette = hasPalette ? Uint32Array.from(raw) : defaultPalette();
  const records = data.version === 1 ? [data] : data.models;
  for (const model of isList(records) ? records : []) {
    if (!isRecord(model) || !validSize(model.size) || !isList(model.layers)) {
      report.skipped++;
      continue;
    }
    let recovered: VoxelDocument | undefined;
    for (const layer of model.layers) {
      let doc: VoxelDocument;
      try {
        doc = readModel({ size: model.size, layers: [layer] }, palette);
      } catch {
        report.badLayers++;
        continue;
      }
      if (!recovered) {
        recovered = doc;
        report.add(doc);
      } else {
        report.account(doc.layers[0].volume);
        recovered.layers.push(doc.layers[0]);
      }
    }
    if (!recovered) report.skipped++;
  }
  return { palette, hasPalette };
}

export function recoverComponents(bytes: Uint8Array): Recovered {
  const warnings = new Set<string>(),
    models = new Map<string, VoxelDocument>();
  const report: Report = {
    skipped: 0,
    badLayers: 0,
    warn: (message) => warnings.add(message),
    account: volumeBudget(),
    add(doc) {
      if (models.size >= 4096) throw Error("Слишком много моделей для восстановления.");
      this.account(doc.layers[0].volume);
      models.set("m" + (models.size + 1), doc);
    },
  };
  const { palette, hasPalette } = isVox(bytes)
    ? recoverVox(bytes, report)
    : recoverWorkspace(workspacePrefix(bytes, report), report);
  if (report.skipped)
    warnings.add("Пропущено повреждённых моделей или неполных пар SIZE/XYZI · " + report.skipped);
  if (report.badLayers) warnings.add("Пропущено повреждённых слоёв · " + report.badLayers);
  if (!hasPalette) warnings.add("Палитра недоступна. Использована стандартная палитра VOX.");
  if (!models.size) {
    if (!hasPalette) throw Error("Нет целых моделей или пригодной палитры.");
    warnings.add("Целых моделей нет. Можно заменить только палитру текущего проекта.");
    return { bundle: collectComponents({ palette }, ["palette"]), warnings: [...warnings] };
  }
  warnings.add(
    "Модели размещены на сетке. Связи, мировые слои, анимация и прочие настройки пропущены.",
  );
  const first = models.values().next().value;
  if (!first) throw Error("Нет целых моделей.");
  const data = initialData(first);
  data.models = models;
  data.nodes = [];
  const side = Math.ceil(Math.sqrt(models.size));
  let dx = 0,
    dy = 0;
  for (const doc of models.values()) {
    dx = Math.max(dx, doc.size[0] + 2);
    dy = Math.max(dy, doc.size[1] + 2);
  }
  for (const [key, doc] of models) {
    const i = data.nodes.length;
    data.nodes.push(
      objectNode("n" + (i + 1), key, 0, "Модель " + (i + 1), [
        (i % side) * dx,
        Math.floor(i / side) * dy,
        doc.size[2] >> 1,
      ]),
    );
  }
  return { data, warnings: [...warnings] };
}
