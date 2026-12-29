import { abortReason } from "./controls.ts";
import type { EditorContext } from "./context.ts";
import type { fileActions } from "./files.ts";
import type { MeshRequest } from "../io/mesh-worker.ts";
import type { VoxelizedMesh } from "../io/mesh-voxelize.ts";
import type { PixelMode } from "../io/image.ts";
import { errorText } from "../model/values.ts";
import { input, select, button, parent, query } from "./controls.ts";

type ExchangeContext = EditorContext & {
  openDocument: ReturnType<typeof fileActions>["openDocument"];
  captureImage(): Promise<ImageBitmapSource | undefined>;
};
type MeshSource = Awaited<ReturnType<typeof meshSelection>>;
type Imported = { doc: ReturnType<typeof indexedDocument>; quantized: boolean };
type Archive = { files: File[] | null };

function imageMode(value: string): PixelMode {
  if (
    value === "sprite" ||
    value === "upright" ||
    value === "height" ||
    value === "slices" ||
    value === "sheet"
  )
    return value;
  throw Error("Неизвестный режим изображения.");
}
import { $ } from "./controls.ts";
import { icon } from "./icons.ts";
import { indexedDocument } from "../io/image.ts";
import { exportDialog } from "./exchange-export.ts";
import { loadImages, unpackSlices } from "../io/image-files.ts";
import { meshSelection } from "../io/mesh-assets.ts";

const imagePattern = /\.(png|jpg|jpeg|webp|gif|bmp)$/i;
const meshPattern = /\.(obj|ply)$/i;
const baseName = (name: string) => name.replace(/\.[^.]+$/, "").replace(/^.*[\\/]/, "") || "Импорт";
const template = `
<form>
  <h2 id="exchange-title">Импорт</h2>
  <p class="hint" id="exchange-info"></p>
  <img id="exchange-preview" alt="Первый кадр изображения" hidden>
  <fieldset id="exchange-raster">
    <label>Режим
      <select id="exchange-mode">
        <option value="sprite">Спрайт на XY</option><option value="upright">Спрайт на XZ</option>
        <option value="height">Карта высот</option><option value="slices">Стопка срезов</option>
        <option value="sheet">Лист срезов</option>
      </select>
    </label>
    <label>Порог альфа<input id="exchange-threshold" type="number" min="0" max="255" value="128" required></label>
    <label>Высота по Z<input id="exchange-height" type="number" min="1" max="256" value="32" required></label>
    <label>Столбцов<input id="exchange-columns" type="number" min="1" max="256" value="1" required></label>
    <label>Рядов<input id="exchange-rows" type="number" min="1" max="256" value="1" required></label>
    <label>Всего срезов<input id="exchange-depth" type="number" min="1" max="256" value="1" required></label>
    <label>Обратный порядок Z<input id="exchange-reverse" type="checkbox"></label>
  </fieldset>
  <fieldset id="exchange-mesh">
    <label>Вертикальная ось<select id="exchange-up"><option>Z</option><option>Y</option></select></label>
    <label>Текстуры PNG по UV<input id="exchange-textures" type="checkbox"></label>
    <label>Заполнить внутри<input id="exchange-fill" type="checkbox"></label>
    <label>Цвет без материала<input id="exchange-color" type="color" value="#d9ddd9"></label>
  </fieldset>
  <label>Длинная сторона, ячеек<input id="exchange-size" type="number" min="1" max="256" value="64" required></label>
  <p id="exchange-help" class="hint"></p>
  <p id="exchange-error" role="alert"></p>
  <div class="row"><button id="exchange-cancel" type="button">Отмена</button><button class="primary" id="exchange-submit">Открыть модель</button></div>
</form>`;

function meshJob(request: { archive: File }): Promise<Archive>;
function meshJob(
  request: Exclude<MeshRequest, { archive: File }>,
  signal: AbortSignal,
): Promise<VoxelizedMesh>;
function meshJob(request: MeshRequest, signal?: AbortSignal) {
  return new Promise<Archive | VoxelizedMesh>((resolve, reject: (error: unknown) => void) => {
    const worker = new Worker(new URL("../io/mesh-worker.ts", import.meta.url), { type: "module" });
    const cancel = () => {
      worker.terminate();
      if (signal) reject(abortReason(signal));
    };
    signal?.addEventListener("abort", cancel, { once: true });
    const finish = () => {
      signal?.removeEventListener("abort", cancel);
      worker.terminate();
    };
    worker.onmessage = ({ data }: MessageEvent<Archive | VoxelizedMesh | { error: string }>) => {
      finish();
      if ("error" in data) reject(new Error(data.error));
      else resolve(data);
    };
    worker.onerror = () => {
      finish();
      reject(new Error("Не удалось вокселизировать файл."));
    };
    worker.postMessage(request);
  });
}

function fileInput(id: string, accept: string, load: (files: File[]) => void) {
  const input = document.createElement("input");
  Object.assign(input, { id, type: "file", hidden: true, multiple: true, accept });
  document.body.append(input);
  input.onchange = () => {
    const files = Array.from(input.files ?? []);
    input.value = "";
    if (files.length) load(files);
  };
  return input;
}

function extraButton(after: string, id: string, label: string, extension: string, symbol: string) {
  const b = document.createElement("button");
  b.id = id;
  const kbd = document.createElement("kbd");
  kbd.textContent = extension;
  b.append(icon(symbol), label, kbd);
  $(after).after(b);
  return b;
}

export function exchange({
  getProject,
  getSession,
  getVolume,
  openDocument,
  captureImage,
  canvas,
  download,
  status,
  refresh,
}: ExchangeContext) {
  const dialog = document.createElement("dialog");
  dialog.id = "exchange-dialog";
  dialog.setAttribute("aria-labelledby", "exchange-title");
  dialog.innerHTML = template;
  document.body.append(dialog);
  const ref = (key: string) => $("exchange-" + key);
  const field = (key: string) => input("exchange-" + key);
  const number = (key: string) => field(key).valueAsNumber;
  const form = query<HTMLFormElement>(dialog, "form");
  let importing = false;

  function prompt(files: File[], mesh: MeshSource | null) {
    const file = files[0];
    const sheet = /-z(\d+)-(\d+)x(\d+)\.png$/i.exec(file.name);
    const abort = new AbortController();
    form.reset();
    button("exchange-submit").disabled = false;
    button("exchange-submit").textContent = "Открыть модель";
    ref("error").textContent = "";
    ref("title").textContent = mesh ? "Вокселизация модели" : "Импорт изображения";
    ref("info").textContent =
      file.name +
      (files.length > 1 ? " · " + files.length + " срезов" : "") +
      (mesh?.materials ? " + " + mesh.materials.name : "") +
      (mesh?.textures.length
        ? " + " + (mesh.textures.length === 1 ? mesh.textures[0].name : mesh.textures.length + " PNG")
        : "");
    field("size").required = !mesh?.scale;
    field("size").placeholder = mesh?.scale ? "Авто" : "";
    field("size").value = mesh?.scale ? "" : mesh ? "64" : "256";
    select("exchange-up").value = mesh?.up ?? "Z";
    parent(field("textures")).hidden = !mesh?.mapped;
    field("textures").checked = !!mesh?.mapped;
    $("exchange-mesh", "fieldset").hidden = $("exchange-mesh", "fieldset").disabled = !mesh;
    $("exchange-raster", "fieldset").hidden = $("exchange-raster", "fieldset").disabled = !!mesh;
    select("exchange-mode").value = files.length > 1 ? "slices" : sheet ? "sheet" : "sprite";
    for (const option of select("exchange-mode").options)
      option.disabled = files.length > 1 ? option.value !== "slices" : option.value === "slices";
    const preview = $("exchange-preview", "img");
    preview.hidden = !!mesh;
    if (!mesh) preview.src = URL.createObjectURL(file);
    if (sheet) {
      field("depth").value = sheet[1];
      field("columns").value = sheet[2];
      field("rows").value = sheet[3];
    }
    function sync() {
      const mode = select("exchange-mode").value;
      const show = (on: boolean, ...ids: string[]) => {
        for (const id of ids) field(id).disabled = parent(field(id)).hidden = !on;
      };
      show(mode === "height", "height");
      show(mode === "sheet", "columns", "rows", "depth");
      show(mode === "slices" || mode === "sheet", "reverse");
      if (mesh) {
        const enabled = field("textures").checked;
        if (mesh.scale) field("size").placeholder = enabled ? "Авто" : "64";
        const scale =
          mesh.scale && enabled
            ? "Авто · шаг " + mesh.scale + " для сетки с палитрой, до 256 ячеек. "
            : "";
        const hint = !enabled
          ? "Цвет вершин имеет приоритет над Kd из MTL. Для сплошного объёма нужна замкнутая оболочка."
          : mesh.textures.length
            ? "Цвет вершин имеет приоритет над PNG. Прозрачные пиксели пропускаются."
            : "Для map_Kd выберите вместе с OBJ и MTL текстуру PNG или отключите текстуры.";
        ref("help").textContent = scale + hint;
        return;
      }
      ref("help").textContent =
        mode === "height"
          ? "Яркость задаёт высоту. Чёрные и прозрачные пиксели остаются пустыми."
          : mode === "slices"
            ? "По имени файла с учётом чисел. Первый срез находится на Z = 0."
            : mode === "sheet"
              ? "Срезы читаются слева направо и сверху вниз, начиная с Z = 0."
              : "Прозрачные пиксели пропускаются. Крупные изображения уменьшаются без размытия.";
    }
    select("exchange-mode").onchange = sync;
    field("textures").onchange = sync;
    field("columns").onchange = field("rows").onchange = () => {
      field("depth").valueAsNumber = Math.min(256, number("columns") * number("rows"));
    };
    sync();
    return new Promise<Imported | undefined>((resolve) => {
      function close(result?: Imported) {
        dialog.close();
        abort.abort();
        if (!mesh) {
          URL.revokeObjectURL(preview.src);
          preview.removeAttribute("src");
        }
        resolve(result);
      }
      button("exchange-cancel").onclick = () => close();
      dialog.oncancel = (event) => {
        event.preventDefault();
        close();
      };
      form.onsubmit = async (e) => {
        e.preventDefault();
        button("exchange-submit").disabled = true;
        button("exchange-submit").textContent = "Преобразование…";
        ref("error").textContent = "";
        try {
          const options = {
            ...(mesh?.scale !== undefined && { step: mesh.scale }),
            useTextures: field("textures").checked,
            fill: field("fill").checked,
            up: select("exchange-up").value === "Y" ? "y" : "z",
            fallback: parseInt(field("color").value.slice(1), 16),
            mode: imageMode(select("exchange-mode").value),
            height: number("height"),
            threshold: number("threshold"),
            reverse: field("reverse").checked,
            columns: number("columns"),
            rows: number("rows"),
            depth: number("depth"),
          } as const;
          const data = mesh
            ? await meshJob(
                {
                  file: mesh.file,
                  textures: mesh.textures,
                  ...(mesh.materials && { materials: mesh.materials }),
                  options: {
                    ...options,
                    resolution: mesh.scale && !field("size").value ? "auto" : number("size"),
                  },
                },
                abort.signal,
              )
            : await loadImages(files, { ...options, resolution: number("size") }, abort.signal);
          if (!dialog.open) return;
          const doc = indexedDocument(data, baseName(file.name).slice(0, 80));
          close({ doc, quantized: data.quantized });
        } catch (error) {
          if (abort.signal.aborted) return;
          ref("error").textContent = errorText(error);
          button("exchange-submit").disabled = false;
          button("exchange-submit").textContent = "Открыть модель";
        }
      };
      dialog.showModal();
      ref(mesh ? "size" : "mode").focus();
    });
  }

  async function importFiles(list: ArrayLike<File>) {
    if (importing || !list.length) return false;
    importing = true;
    try {
      let files = Array.from(list);
      if (files.reduce((n, f) => n + f.size, 0) > 100 * 1024 * 1024)
        throw new Error("Выберите файлы суммарным размером до 100 МБ.");
      const name = baseName(files[0].name);
      if (files.length === 1 && /\.(xyz|qb|xraw|vox|slab)$/i.test(files[0].name)) {
        const { decodeQB, decodeSlab, decodeXRaw, decodeXYZ } = await import("../io/volume-formats.ts");
        const file = files[0],
          extension = file.name.split(".").at(-1)?.toLowerCase();
        if (extension === "xyz")
          return await openDocument(decodeXYZ(await file.text()), name + ".vbox");
        const bytes = new Uint8Array(await file.arrayBuffer());
        const doc =
          extension === "qb"
            ? decodeQB(bytes)
            : extension === "xraw"
              ? decodeXRaw(bytes)
              : decodeSlab(bytes);
        return await openDocument(doc, name + ".vbox");
      }
      if (files.length === 1 && /\.zip$/i.test(files[0].name)) {
        const result = await meshJob({ archive: files[0] });
        files = result.files ?? (await unpackSlices(files[0]));
      }
      const mesh = files.some((f) => meshPattern.test(f.name)) ? await meshSelection(files) : null;
      if (mesh) {
        files = [mesh.file];
      } else {
        if (!files.every((f) => imagePattern.test(f.name)))
          throw new Error("Выберите изображение, срезы, OBJ или PLY.");
        if (files.length > 256) throw new Error("Максимум 256 срезов по Z.");
        files.sort((a, b) => a.name.localeCompare(b.name, "ru", { numeric: true }));
      }
      const result = await prompt(files, mesh);
      if (!result) return false;
      if (!(await openDocument(result.doc, (mesh ? baseName(mesh.file.name) : name) + ".vbox")))
        return false;
      refresh();
      status(
        "Импортировано " +
          result.doc.visibleVolume.count.toLocaleString("ru") +
          " вокселей" +
          (result.quantized ? " · Цвета сведены к 255 оттенкам" : ""),
      );
      return true;
    } catch (error) {
      status(errorText(error));
      return false;
    } finally {
      importing = false;
    }
  }

  const images = fileInput("image-files", ".png,.jpg,.jpeg,.webp,.gif,.bmp,.zip", importFiles);
  const models = fileInput(
    "mesh-files",
    ".obj,.mtl,.png,.zip,.ply,.qb,.xraw,.slab,.vox,.xyz",
    importFiles,
  );
  $("import-image").onclick = () => images.click();
  $("import-image").title = "Спрайт, карта высот, стопка срезов или ZIP с PNG";
  $("import-obj").onclick = () => models.click();
  $("import-obj").replaceChildren(icon("mesh"), "Модель или объём…");
  $("import-obj").title = "OBJ с MTL и PNG вместе или в ZIP, PLY, QB, XRAW, SLAB6 или XYZ";
  $("export-slices").replaceChildren(icon("layers"), "Лист срезов");
  const more = extraButton("export-slices", "export-more", "Другие форматы…", "", "sliders");
  more.title = "Снимок JPEG, область экспорта, QB, XRAW, SLAB6, спрайты и сетки";
  const openExport = exportDialog({
    getProject,
    getVolume,
    getSession,
    download,
    status,
    captureImage,
    canvas,
  });
  return { importFiles, openExport };
}
