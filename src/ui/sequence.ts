import type { EditorContext } from "./context.ts";
import type { Project } from "../scene/project.ts";
import type { WorkspaceView } from "../io/project.ts";
import { errorText } from "../model/values.ts";
import { required, query, parent, $ } from "./controls.ts";
import { promptDialog } from "./dialogs.ts";
import { download } from "./download.ts";
import { imageArchive, type ArchiveStream } from "../io/sequence-zip.ts";
import { captureValues, rememberSequence } from "./capture-settings.ts";

type SequenceContext = Pick<
  EditorContext,
  "getProject" | "getMode" | "camera" | "setMode" | "refresh" | "getRender" | "status"
> & {
  getView(): WorkspaceView;
  captureRaster(): Promise<Blob>;
  playbackFrame(frame: number): void;
};

function options(p: Project, trace: boolean) {
  return promptDialog(
    "Экспорт анимации",
    "Чистые кадры без сетки, направляющих и курсора.",
    [
      ["start", "Экспортировать", "primary"],
      ["cancel", "Отмена"],
    ],
    (form) => {
      const fields = document.createElement("div");
      fields.innerHTML = `
      <label class="row">Источник<select id="seq-source"><option value="frames">Ключевые кадры</option><option value="orbit">Облёт камеры</option></select></label>
      <label class="row">Вид<select id="seq-engine"><option value="raster">Модель или мир</option><option value="trace">Трассировка путей</option></select></label>
      <label class="row">Формат<select id="seq-type"><option value="zip">Кадры PNG в ZIP</option><option value="atlas">Лист спрайтов PNG</option></select></label>
      <label class="row">Первый кадр<input id="seq-start" type="number" min="0" max="360" required></label>
      <label class="row">Последний кадр<input id="seq-end" type="number" min="0" max="360" required></label>
      <label class="row">Кадров облёта<input id="seq-count" type="number" min="1" max="3600" required></label>
      <label class="row">Поворот, °<input id="seq-angle" type="number" min="0" max="360" step="any" required></label>
      <label class="row"><input id="seq-reverse" type="checkbox">В обратную сторону</label>
      <label class="row"><input id="seq-animate" type="checkbox">Проигрывать анимацию при облёте</label>
      <label class="row" title="Писать кадры последовательно в один файл"><input id="seq-stream" type="checkbox">Потоковая запись на диск</label>
      <label class="row">Выборок на пиксель<input id="seq-samples" type="number" min="1" max="100000" required></label>
      <label class="row" title="360° охватывают весь поворот за один кадр">Угол затвора, °<input id="seq-shutter" type="number" min="0" max="360" step="any" required></label>
      <label class="row">Столбцов на листе<input id="seq-columns" type="number" min="1" max="64" value="4" required></label>
      <p class="hint" id="seq-info"></p>`;
      form.append(fields);
      const field = (id: string) => query<HTMLInputElement>(fields, "#seq-" + id);
      const select = (id: string) => query<HTMLSelectElement>(fields, "#seq-" + id);
      select("engine").value = trace ? "trace" : "raster";
      const prefs = captureValues(p);
      field("start").valueAsNumber = prefs.pt_anim_f0;
      field("end").valueAsNumber = prefs.pt_anim_f1;
      field("count").valueAsNumber = prefs.pt_spin_frames;
      field("angle").valueAsNumber = prefs.pt_spin_angle;
      field("shutter").valueAsNumber = +(prefs.pt_spin_blur * 360).toFixed(10);
      field("samples").valueAsNumber = p.doc.render.samples ?? 64;
      const read = () =>
        ({
          source: select("source").value === "orbit" ? "orbit" : "frames",
          engine: select("engine").value === "trace" ? "trace" : "raster",
          type: select("type").value === "zip" ? "zip" : "atlas",
          reverse: field("reverse").checked,
          animate: field("animate").checked,
          stream: field("stream").checked,
          start: field("start").valueAsNumber,
          end: field("end").valueAsNumber,
          count: field("count").valueAsNumber,
          angle: field("angle").valueAsNumber,
          shutter: field("shutter").valueAsNumber,
          samples: field("samples").valueAsNumber,
          columns: field("columns").valueAsNumber,
        }) as const;
      function check() {
        const v = read(),
          orbit = v.source === "orbit",
          rt = v.engine === "trace";
        for (const [id, hidden] of Object.entries({
          start: orbit && !v.animate,
          end: orbit && !v.animate,
          count: !orbit,
          angle: !orbit,
          reverse: !orbit,
          animate: !orbit,
          stream: v.type !== "zip" || !window.showSaveFilePicker || window.top !== window.self,
          samples: !rt,
          shutter: !orbit || !rt,
          columns: v.type !== "atlas",
        })) {
          parent(field(id)).hidden = hidden;
          field(id).disabled = hidden;
        }
        field("end").setCustomValidity(v.end < v.start ? "Конец не может быть меньше начала." : "");
        query(fields, "#seq-info").textContent =
          "Кадров · " +
          (orbit ? v.count : Math.max(0, v.end - v.start + 1)) +
          (rt ? " · Размер из настроек рендера" : " · Размер рабочей области") +
          (orbit && rt && field("shutter").validity.valid
            ? " · Размытие " + +(v.shutter / 3.6).toFixed(2) + "%"
            : "");
      }
      fields.oninput = check;
      check();
      return read;
    },
  );
}
function atlas(width: number, height: number, columns: number, n: number) {
  const canvas = document.createElement("canvas");
  const w = width * columns,
    h = height * Math.ceil(n / columns);
  if (w > 16384 || h > 16384 || w * h > 67108864)
    throw new Error(
      "Лист больше 64 Мп или 16 384 пикселей по стороне. Выберите ZIP или уменьшите кадры.",
    );
  canvas.width = w;
  canvas.height = h;
  return required(canvas.getContext("2d"), "контекст 2D");
}

// Snapshot and restore all navigation state even when rendering is cancelled.
// Batch mode never changes the user's project settings, camera slots or history.
export async function sequence({
  getProject,
  getView,
  getMode,
  camera,
  setMode,
  refresh,
  captureRaster,
  getRender,
  status,
  playbackFrame,
}: SequenceContext) {
  const p = getProject(),
    view = getView(),
    frame = view.frame ?? p.doc.frame,
    pose = view.camera ?? camera.snapshot(),
    previous = getMode();
  const opts = await options(p, previous === "render");
  if (!opts) return;
  const trace = opts.engine === "trace",
    orbit = opts.source === "orbit";
  const count = orbit ? opts.count : opts.end - opts.start + 1;
  const name =
    ($("filename").textContent || "voxelbox").replace(/\.vbox$/i, "") +
    (orbit ? "-orbit" : "-animation");
  const controller = new AbortController(),
    { signal } = controller;
  const arc = ((opts.reverse ? -1 : 1) * opts.angle * Math.PI) / 180;
  const step = arc / (opts.angle === 360 ? count : Math.max(1, count - 1));
  let archive: ReturnType<typeof imageArchive> | undefined;
  if (opts.type === "zip") {
    let stream: ArchiveStream | undefined;
    if (opts.stream && window.showSaveFilePicker && window.top === window.self) {
      const handle = await window.showSaveFilePicker({
        suggestedName: name + ".zip",
        types: [{ description: "Архив PNG", accept: { "application/zip": [".zip"] } }],
      });
      stream = await handle.createWritable();
    }
    archive = imageArchive(stream);
  }
  const dialog = document.createElement("dialog");
  dialog.style.cssText = "width:min(360px,94vw);padding:20px";
  dialog.innerHTML =
    '<h2>Экспорт кадров</h2><p></p><progress style="width:100%"></progress><div class="row" style="margin-top:14px"><button>Остановить</button></div>';
  const cancel = (e: Event) => {
    e.preventDefault();
    controller.abort();
  };
  query<HTMLButtonElement>(dialog, "button").onclick = dialog.oncancel = cancel;
  const progress = query<HTMLProgressElement>(dialog, "progress");
  const counter = query(dialog, "p");
  progress.max = count;
  document.body.append(dialog);
  dialog.showModal();
  try {
    let ctx: CanvasRenderingContext2D | undefined;
    const columns = Math.min(count, opts.columns);
    if (trace && previous !== "render") await setMode("render");
    if (!trace && previous === "render") await setMode("return");
    for (let i = 0; i < count; i++) {
      signal.throwIfAborted();
      counter.textContent = "Кадр " + (i + 1) + " из " + count;
      if (orbit) {
        camera.yaw = pose.yaw + step * i;
        if (opts.animate)
          playbackFrame(opts.start + Math.floor((i * (opts.end - opts.start + 1)) / count));
      } else playbackFrame(opts.start + i);
      const blob = trace
        ? await required(getRender(), "рендер").capture({
            samples: opts.samples,
            signal,
            shutter: orbit ? (Math.abs(step) * opts.shutter) / 360 : 0,
          })
        : await captureRaster();
      signal.throwIfAborted();
      if (archive) {
        await archive.add(orbit ? i : opts.start + i, blob);
      } else {
        const bmp = await createImageBitmap(blob);
        try {
          ctx ??= atlas(bmp.width, bmp.height, columns, count);
          ctx.drawImage(bmp, (i % columns) * bmp.width, Math.floor(i / columns) * bmp.height);
        } finally {
          bmp.close();
        }
      }
      progress.value = i + 1;
    }
    signal.throwIfAborted();
    if (ctx) {
      const canvas = ctx.canvas;
      const result = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!result) throw new Error("Не удалось создать лист кадров.");
      signal.throwIfAborted();
      download(result, name + ".png");
    } else {
      const blob = await required(archive, "архив кадров").finish();
      if (blob) download(blob, name + ".zip", "application/zip");
    }
  } catch (error) {
    await archive?.abort().catch(() => {});
    dialog.dataset.error =
      error instanceof Error && error.name === "AbortError" ? "Экспорт остановлен" : errorText(error);
  } finally {
    dialog.close();
    dialog.remove();
    p.setFrame(frame);
    await setMode(previous);
    camera.load(pose);
    refresh();
    if (!dialog.dataset.error) rememberSequence(p, opts);
    status(dialog.dataset.error || "Экспортировано кадров · " + count);
  }
}
