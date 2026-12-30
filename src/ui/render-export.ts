import type { Progressive, CaptureOptions } from "../render/progressive.ts";
import type { RenderPanelOptions } from "./render.ts";
import { element } from "../render/controls.ts";
import { button } from "./render-fields.ts";

type ExportOptions = Pick<RenderPanelOptions, "camera" | "status"> & {
  engine: Progressive;
  draw(): void;
  report(reason: unknown): void;
};

function downloadPNG(blob: Blob) {
  const link = document.createElement("a");
  const filename = document.getElementById("filename")?.textContent || "voxelbox";
  link.download = filename.replace(/\.[^.]+$/, "") + ".png";
  link.href = URL.createObjectURL(blob);
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

export function renderExport({ engine, camera, draw, status, report }: ExportOptions) {
  let photoJob: AbortController | undefined;

  function snapshot(filtered = false) {
    draw();
    return engine.snapshot(filtered);
  }

  async function save(filtered = false) {
    try {
      downloadPNG(await snapshot(filtered));
      status("Сохранён кадр PNG");
    } catch (reason) {
      report(reason);
    }
  }

  async function savePhoto() {
    if (photoJob || !engine.active) return;
    const dialog = element("dialog", "rt-photo-status");
    const controller = new AbortController();
    photoJob = controller;
    const paused = engine.paused;
    engine.pause(true);
    const bar = element("progress");
    const title = element("h2", "", "Подготовка фото");
    const s = engine.settings;
    const detail = element(
      "p",
      "hint",
      s.width + " × " + s.height + " px · Выборок на пиксель " + s.samples,
    );
    dialog.append(title, detail, bar);
    button(dialog, "Отменить", () => controller.abort()).dataset.i18n = "photo-cancel";
    dialog.oncancel = () => controller.abort();
    document.body.append(dialog);
    dialog.showModal();
    try {
      const { photo } = await import("../render/photo.ts");
      controller.signal.throwIfAborted();
      const blob = await photo(engine, camera, controller.signal, (value, filtering) => {
        bar.value = value;
        title.textContent =
          (filtering ? "Фильтр OIDN · " : "Съёмка фото · ") + (100 * value).toFixed(1) + "%";
      });
      downloadPNG(blob);
      status("Фото PNG сохранено");
    } catch (reason) {
      if (reason instanceof Error && reason.name === "AbortError") status("Съёмка отменена");
      else report(reason);
    } finally {
      engine.pause(paused);
      photoJob = undefined;
      dialog.close();
      dialog.remove();
    }
  }

  return {
    save: () => save(false),
    saveFiltered: () => save(true),
    savePhoto,
    snapshot,
    capture(options?: CaptureOptions) {
      draw();
      return engine.capture(options);
    },
    cancelPhoto() {
      photoJob?.abort();
    },
  };
}
