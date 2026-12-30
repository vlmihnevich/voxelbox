import { translate } from "./i18n/locale.ts";
import type { EditorContext } from "./context.ts";
import type { WorkspaceView } from "../io/project.ts";
import { errorText } from "../model/values.ts";
import { required, query, $ } from "./controls.ts";
import { sequenceDialog } from "./sequence-dialog.ts";
import type { beginMovie } from "../io/video.ts";
import type { FrameSize } from "../model/frame-size.ts";
import { download } from "./download.ts";
import { imageArchive, type ArchiveStream } from "../io/sequence-zip.ts";
import { rememberSequence, movieSetup } from "./capture-settings.ts";

type SequenceContext = Pick<
  EditorContext,
  "getProject" | "getMode" | "camera" | "setMode" | "refresh" | "getRender" | "status"
> & {
  getView(): WorkspaceView;
  captureRaster(size?: FrameSize): Promise<Blob>;
  playbackFrame(frame: number): void;
};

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
export async function sequence(
  {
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
  }: SequenceContext,
  video = false,
) {
  const p = getProject(),
    view = getView(),
    frame = view.frame ?? p.doc.frame,
    pose = view.camera ?? camera.snapshot(),
    previous = getMode();
  const opts = await sequenceDialog(p, previous === "render", video);
  if (!opts || p !== getProject()) return;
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
  let movie: Awaited<ReturnType<typeof beginMovie>> | undefined;
  let archive: ReturnType<typeof imageArchive> | undefined;
  if (opts.type === "zip") {
    let stream: ArchiveStream | undefined;
    if (opts.stream && window.showSaveFilePicker && window.top === window.self) {
      const handle = await window.showSaveFilePicker({
        suggestedName: name + ".zip",
        types: [{ description: translate("Архив PNG"), accept: { "application/zip": [".zip"] } }],
      });
      stream = await handle.createWritable();
    }
    archive = imageArchive(stream);
  }
  const dialog = document.createElement("dialog");
  dialog.style.cssText = "width:min(360px,94vw);padding:20px";
  dialog.id = "sequence-progress";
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
    if (opts.type === "mp4" || opts.type === "webm") {
      const { beginMovie } = await import("../io/video.ts");
      signal.throwIfAborted();
      movie = await beginMovie({ format: opts.type, size: opts.size, fps: opts.fps });
      query(dialog, "h2").textContent =
        "Запись " + opts.type.toUpperCase() + " · " + opts.size.width + " × " + opts.size.height;
    }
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
        ? await required(getRender(), "рендер").capture(
            {
              samples: opts.samples,
              signal,
              shutter: orbit ? (Math.abs(step) * opts.shutter) / 360 : 0,
            },
            movie ? opts.size : undefined,
          )
        : await captureRaster(movie ? opts.size : undefined);
      signal.throwIfAborted();
      if (movie) {
        await movie.add(i, blob);
      } else if (archive) {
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
    if (movie) {
      counter.textContent = "Сборка видео…";
      const file = await movie.finish();
      signal.throwIfAborted();
      download(file, name + "." + opts.type);
    } else if (ctx) {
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
    await movie?.abort().catch(() => {});
    await archive?.abort().catch(() => {});
    dialog.dataset.error =
      error instanceof Error && error.name === "AbortError" ? "Экспорт остановлен" : errorText(error);
  } finally {
    dialog.close();
    dialog.remove();
    playbackFrame(frame);
    await setMode(previous);
    camera.load(pose);
    refresh();
    if (!dialog.dataset.error) {
      rememberSequence(p, opts);
      if (video && (opts.type === "webm" || opts.type === "mp4"))
        movieSetup(p, {
          format: opts.type,
          source: opts.source,
          animate: opts.animate,
          reverse: opts.reverse,
          fps: Number.isFinite(opts.fps) ? opts.fps : 24,
        });
    }
    status(
      dialog.dataset.error ||
        (movie ? "Сохранено видео " + opts.type.toUpperCase() + " · " : "Экспортировано кадров · ") +
          count,
    );
  }
}
