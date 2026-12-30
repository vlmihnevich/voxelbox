import { translate } from "./i18n/locale.ts";
import { bindFileAction } from "./file-commands.ts";
import type { VoxelDocument } from "../model/document.ts";
import type { Material } from "../model/materials.ts";
import type { Vec3 } from "../model/volume.ts";
import type { fileActions } from "./files.ts";
import type { Status } from "./context.ts";
import { errorText } from "../model/values.ts";
import { input, query, required, $ } from "./controls.ts";
import { loadImages, type ImageImportOptions } from "../io/image-files.ts";
import { indexedDocument, indexColors } from "../io/image.ts";
import { decodeWorkspace } from "../io/project.ts";
import { decodeSceneVox } from "../io/vox-scene.ts";
import { evaluateGraph } from "../scene/graph.ts";
import { animatedProject, type AnimationFrame } from "../scene/timeline-ops.ts";
import { usedIndices } from "../editor/colors.ts";
import { promptDialog } from "./dialogs.ts";

type ImportOptions = { openProject: ReturnType<typeof fileActions>["openProject"]; status: Status };
type FrameColor = { index: number; color: number; material?: Material; offset: number; dest: number };

const buttons = [
  ["open", "Создать проект", "primary"],
  ["cancel", "Отмена"],
] as const;
const modelFile = (file: File) => /\.(vox|vbox)$/i.test(file.name);
function options(files: readonly File[], models: boolean) {
  const sheet = !models && files.length === 1;
  const message = sheet
    ? "Укажите сетку листа спрайтов. Кадры считываются слева направо, затем сверху вниз."
    : "Файлов — " +
      files.length +
      ". Кадры идут по имени файла. Каждый кадр станет независимой моделью.";
  return promptDialog("Импорт анимации", message, buttons, (form) => {
    const settings = document.createElement("div");
    settings.className = "sequence-fields";
    settings.innerHTML = `
      <label class="row">Кадров в секунду<input type="number" name="fps" value="12" min="1" max="120" required></label>
      <label class="row">Шаг ключей<input type="number" name="step" value="1" min="1" max="360" required></label>
      ${
        sheet
          ? `<label class="row">Столбцов<input type="number" name="columns" value="1" min="1" max="256" required></label>
      <label class="row">Рядов<input type="number" name="rows" value="1" min="1" max="256" required></label>`
          : ""
      }
      ${
        !models
          ? `<label class="row">Порог альфа-канала<input name="threshold" type="number" min="0" max="255" value="128" required></label>
      <label class="row"><input name="upright" type="checkbox" checked>Вертикальные спрайты</label>`
          : ""
      }
      <label class="row"><input name="reverse" type="checkbox">Обратный порядок</label>
      <p class="hint"></p>`;
    form.append(settings);
    const field = (name: string) => query<HTMLInputElement>(settings, "input[name=" + name + "]");
    function check() {
      const n = sheet ? field("columns").valueAsNumber * field("rows").valueAsNumber : files.length;
      const end = (n - 1) * field("step").valueAsNumber;
      const shortage =
        !models && n > 256
          ? "До 256 спрайтов"
          : end > 360
            ? "Последний ключ должен быть не больше 360"
            : "";
      field("step").setCustomValidity(translate(shortage));
      query(settings, "p").textContent = shortage || "Ключей — " + n + ". Диапазон 0–" + end + ".";
    }
    settings.oninput = check;
    check();
    return () => ({
      fps: field("fps").valueAsNumber,
      step: field("step").valueAsNumber,
      reverse: field("reverse").checked,
      columns: sheet ? field("columns").valueAsNumber : 1,
      rows: sheet ? field("rows").valueAsNumber : 1,
      threshold: models ? 128 : field("threshold").valueAsNumber,
      upright: !models && field("upright").checked,
    });
  });
}

async function sprites(
  files: readonly File[],
  values: NonNullable<Awaited<ReturnType<typeof options>>>,
  warnings: Set<string>,
) {
  const { columns, rows, threshold, upright } = values;
  const options: ImageImportOptions = {
    resolution: 256,
    mode: files.length === 1 ? "sheet" : "slices",
    threshold,
    columns,
    rows,
    depth: columns * rows,
  };
  const result = await loadImages(files, options, new AbortController().signal);
  if (result.quantized) warnings.add("Цвета спрайтов сведены к общей палитре из 255 цветов.");
  const [w, h, count] = result.size;
  const size: Vec3 = upright ? [w, 1, h] : [w, h, 1];
  return Array.from({ length: count }, (_, i) => {
    const indices = result.indices.subarray(w * h * i, w * h * (i + 1));
    const doc = indexedDocument({ palette: result.palette, size, indices }, "Спрайт " + (i + 1));
    return { doc };
  });
}

// Preserve matching original indices when possible. Different materials with
// the same RGB occupy separate slots unless the group exceeds 255 entries.
export function mergeFrameColors(frames: readonly AnimationFrame[], warnings: Set<string>) {
  const entries = new Map<string, FrameColor>(),
    records: { doc: VoxelDocument; indexes: [number, FrameColor][] }[] = [];
  for (const { doc } of frames) {
    const indexes: [number, FrameColor][] = [];
    for (const index of usedIndices([doc])) {
      const color = doc.palette[index],
        material = doc.materials?.[index];
      const key = JSON.stringify([index, color, material]);
      let entry = entries.get(key);
      if (!entry) {
        entry = { color, ...(material && { material }), index, offset: entries.size, dest: index };
        entries.set(key, entry);
      }
      indexes.push([index, entry]);
    }
    records.push({ doc, indexes });
  }
  let palette: Uint32Array = frames[0].doc.palette.slice();
  const materials = { ...frames[0].doc.materials };
  if (entries.size <= 255) {
    const free = new Set(Array.from({ length: 255 }, (_, i) => i + 1));
    for (const entry of entries.values()) {
      const dest = free.has(entry.index)
        ? entry.index
        : required(free.values().next().value, "свободный индекс");
      free.delete(dest);
      entry.dest = dest;
      palette[dest] = entry.color;
      if (entry.material) materials[dest] = entry.material;
      else delete materials[dest];
    }
  } else {
    const result = indexColors(Uint32Array.from(entries.values(), (entry) => entry.color));
    palette = result.palette;
    for (const key of Object.keys(materials)) delete materials[Number(key)];
    for (const entry of entries.values()) {
      entry.dest = result.indices[entry.offset];
      if (entry.material) materials[entry.dest] ??= entry.material;
    }
    warnings.add(
      "В наборе больше 255 разных цветов с материалами. Некоторые оттенки и материалы объединены.",
    );
  }
  for (const { doc, indexes } of records) {
    const map = new Uint8Array(256);
    let changed = false;
    for (const [source, entry] of indexes) {
      map[source] = entry.dest;
      changed ||= source !== entry.dest;
    }
    if (changed) {
      for (const { volume } of doc.layers) {
        const patch = volume.patch((set) =>
          volume.forEach((x, y, z, i) => {
            if (map[i] !== i) set(x, y, z, map[i]);
          }),
        );
        patch?.redo();
      }
      doc.invalidate();
    }
    Object.assign(doc, { palette, materials });
  }
}

async function models(files: readonly File[], warnings: Set<string>) {
  const frames: AnimationFrame[] = [];
  for (const file of files) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const loaded = /\.vox$/i.test(file.name) ? decodeSceneVox(bytes) : decodeWorkspace(bytes);
    const graph = evaluateGraph(loaded.data);
    if (graph.items.length !== 1 || loaded.data.nodes.some((n) => n.keys.length || n.shapes.length))
      throw Error(file.name + " — нужна одна статичная модель в каждом файле.");
    const { doc, transform } = graph.items[0];
    Object.assign(doc, {
      palette: loaded.data.palette,
      materials: loaded.data.materials,
      notes: loaded.data.notes,
      render: loaded.data.render,
      cameras: loaded.data.cameras,
    });
    frames.push({ doc, pose: transform });
    for (const warning of loaded.warnings ?? []) warnings.add(warning);
  }
  mergeFrameColors(frames, warnings);
  return frames;
}

export function sequenceImport({ openProject, status }: ImportOptions, ready: () => void) {
  let busy = false;
  async function importSprites(input: FileList | readonly File[]) {
    if (busy || !input?.length) return false;
    busy = true;
    try {
      const files = Array.from(input).sort((a, b) =>
        a.name.localeCompare(b.name, "ru", { numeric: true }),
      );
      const voxels = files.every(modelFile);
      if (!voxels && !files.every((file) => /\.(png|jpe?g|webp)$/i.test(file.name)))
        throw Error("Выберите изображения одного набора или только модели VOX и VBOX.");
      if (files.length > (voxels ? 361 : 256)) throw Error("Слишком много кадров в наборе.");
      const values = await options(files, voxels);
      if (!values) return false;
      status("Чтение кадров…");
      const warnings = new Set<string>();
      const frames = voxels ? await models(files, warnings) : await sprites(files, values, warnings);
      if (values.reverse) frames.reverse();
      const name = files[0].name.replace(/\.[^.]+$/, "") + " · анимация";
      const p = animatedProject(frames, { name, ...values });
      const ok = await openProject(p, name + ".vbox", { mode: "model", frame: 0 }, [...warnings]);
      if (ok) ready();
      return !!ok;
    } catch (error) {
      status("Не удалось открыть анимацию. " + errorText(error));
      return false;
    } finally {
      busy = false;
    }
  }
  const picker = input("frame-files");
  const chooseFrames = () => picker.click();
  bindFileAction("frame-import", chooseFrames);
  $("frame-open").onclick = chooseFrames;
  picker.onchange = () => {
    const files = [...(picker.files ?? [])];
    picker.value = "";
    importSprites(files);
  };
  return importSprites;
}
