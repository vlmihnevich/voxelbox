import { locale, translate } from "./i18n/locale.ts";
import type { Project } from "../scene/project.ts";
import { defaultSettings } from "../model/materials.ts";
import { frameFormats, resolution, type FrameSize } from "../model/frame-size.ts";
import type { VideoFormat } from "../io/video.ts";
import { query, parent, $ } from "./controls.ts";
import { captureValues, movieSetup } from "./capture-settings.ts";
import { playbackFps } from "./console-timeline-speed.ts";
import { promptDialog } from "./dialogs.ts";
import { manualHref } from "./manual/request.ts";
import { formatFrames } from "./frame-label.ts";

type OutputType = "atlas" | "zip" | VideoFormat;
function outputType(type: string): OutputType {
  return type === "mp4" || type === "webm" || type === "atlas" ? type : "zip";
}
const layout = `
<section>
  <div class="seq-pair">
    <label>Формат<select id="seq-type">
      <optgroup label="Видео"><option value="mp4">MP4 · H.264</option><option value="webm">WebM · VP9</option></optgroup>
      <optgroup label="Изображения"><option value="zip">Кадры PNG в ZIP</option><option value="atlas">Лист спрайтов PNG</option></optgroup>
    </select></label>
    <label>Вид<select id="seq-engine"><option value="raster">Модель или мир</option><option value="trace">Трассировка путей</option></select></label>
  </div>
  <div class="seq-pair seq-size">
    <label>Размер<select id="seq-size"><option value="current">Из рендера</option></select></label>
    <label>Кадр/с<input id="seq-fps" type="number" min="1" max="120" step="any" required></label>
  </div>
  <label>Столбцов на листе<input id="seq-columns" type="number" min="1" max="64" value="4" required></label>
  <label><input id="seq-stream" type="checkbox">Потоковая запись на диск</label>
</section>
<section>
  <label>Источник<select id="seq-source"><option value="frames">Ключевые кадры</option><option value="orbit">Облёт камеры</option></select></label>
  <div class="seq-pair">
    <label>Кадров облёта<input id="seq-count" type="number" min="1" max="3600" required></label>
    <label>Поворот, °<input id="seq-angle" type="number" min="0" max="360" step="any" required></label>
  </div>
  <label><input id="seq-reverse" type="checkbox">В обратную сторону</label>
  <label><input id="seq-animate" type="checkbox">Проигрывать анимацию при облёте</label>
  <div class="seq-pair">
    <label>Первый кадр<input id="seq-start" type="number" min="0" max="360" required></label>
    <label>Последний кадр<input id="seq-end" type="number" min="0" max="360" required></label>
  </div>
</section>
<section class="seq-pair">
  <label>Выборок на пиксель<input id="seq-samples" type="number" min="1" max="100000" required></label>
  <label title="360° охватывают весь поворот за один кадр">Угол затвора, °<input id="seq-shutter" type="number" min="0" max="360" step="any" required></label>
</section>
<div class="seq-result"><i aria-hidden="true"></i><p id="seq-info"></p></div>
<p id="seq-warning" role="status"></p>`;

export function sequenceDialog(p: Project, trace: boolean, video: boolean) {
  return promptDialog(
    "Экспорт анимации",
    "",
    [
      ["start", "Экспортировать", "primary"],
      ["cancel", "Отмена"],
    ],
    (form, host) => {
      host.id = "sequence-dialog";
      host.removeAttribute("style");
      const help = document.createElement("a");
      help.textContent = "Как выбрать формат";
      help.title = "Открыть руководство в новой вкладке";
      help.rel = "noopener";
      help.target = "_blank";
      help.href = manualHref("video");
      query(form, "h2").append(help);
      const fields = document.createElement("div");
      fields.className = "seq-options";
      fields.innerHTML = layout;
      form.append(fields);
      const field = (id: string) => query<HTMLInputElement>(fields, "#seq-" + id);
      const select = (id: string) => query<HTMLSelectElement>(fields, "#seq-" + id);
      const info = query(fields, "#seq-info");
      const warning = query(fields, "#seq-warning");
      const preview = query(fields, ".seq-result i");
      const prefs = captureValues(p);
      const source = select("source"),
        engine = select("engine"),
        type = select("type"),
        size = select("size");
      for (const format of frameFormats)
        size.add(new Option(format.label + "  ·  " + format.width + " × " + format.height, format.id));
      const render = { ...defaultSettings, ...p.doc.render };
      const stage = $("viewport", "canvas");
      const [w, h] = resolution(render, stage.clientWidth, stage.clientHeight);
      const current: FrameSize = { width: Math.max(2, w - (w % 2)), height: Math.max(2, h - (h % 2)) };
      size.options[0].textContent = "Из рендера · " + current.width + " × " + current.height;
      const last = video ? movieSetup(p) : undefined;
      source.value =
        last?.source ??
        (video && !p.state.nodes.some((node) => node.keys.length || node.shapes.length)
          ? "orbit"
          : "frames");
      type.value = video ? (last?.format ?? "mp4") : "zip";
      engine.value = trace ? "trace" : "raster";
      field("fps").valueAsNumber =
        last?.fps ?? (source.value === "orbit" ? 24 : playbackFps(p.state.timeline));
      field("start").valueAsNumber = prefs.pt_anim_f0;
      field("end").valueAsNumber = prefs.pt_anim_f1;
      field("count").valueAsNumber =
        video && !last && prefs.pt_spin_frames === 36 ? 120 : prefs.pt_spin_frames;
      field("angle").valueAsNumber = prefs.pt_spin_angle;
      field("reverse").checked = last?.reverse ?? false;
      field("animate").checked = last?.animate ?? false;
      field("shutter").valueAsNumber = +(prefs.pt_spin_blur * 360).toFixed(10);
      field("samples").valueAsNumber = video ? Math.min(24, render.samples) : render.samples;
      function read() {
        const dimensions = frameFormats.find((fmt) => fmt.id === size.value) ?? current;
        return {
          source: source.value === "orbit" ? "orbit" : "frames",
          engine: engine.value === "trace" ? "trace" : "raster",
          type: outputType(type.value),
          size: { width: dimensions.width, height: dimensions.height },
          fps: field("fps").valueAsNumber,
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
        } as const;
      }
      let serial = 0,
        checked = "";
      async function check() {
        const v = read(),
          orbit = v.source === "orbit",
          rt = v.engine === "trace";
        const movie = v.type === "mp4" || v.type === "webm";
        const submit = query<HTMLButtonElement>(form, "button[value=start]");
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
          size: !movie,
          fps: !movie,
        })) {
          const el = field(id);
          parent(el).hidden = hidden;
          el.disabled = hidden;
        }
        field("end").setCustomValidity(
          v.end < v.start ? translate("Конец не может быть меньше начала.") : "",
        );
        const count = orbit ? v.count : Math.max(0, v.end - v.start + 1);
        const { width, height } = v.size;
        const duration = Number.isFinite(count / v.fps)
          ? (count / v.fps)
              .toLocaleString(locale(), {
                style: "unit",
                unit: "second",
                unitDisplay: "short",
                maximumFractionDigits: 2,
              })
              .replace(/[\u00a0\u202f]/g, " ")
          : "—";
        const details = [
          ...(movie ? [width + " × " + height, duration] : []),
          formatFrames(count || 0),
          ...(movie ? [] : [rt ? "Размер из настроек рендера" : "Размер рабочей области"]),
          ...(orbit && rt && field("shutter").validity.valid
            ? ["Размытие " + +(v.shutter / 3.6).toFixed(2) + "%"]
            : []),
        ];
        info.textContent = details.join("  ·  ");
        preview.hidden = !movie;
        preview.style.width = (24 * width) / Math.max(width, height) + "px";
        preview.style.height = (24 * height) / Math.max(width, height) + "px";
        // Blur on a number input can fire 'change' between pointerdown
        // and click on Export. Only recheck a genuinely different codec.
        const signature = [v.type, width, height, v.fps].join("/");
        if (signature === checked) return;
        checked = signature;
        const token = ++serial;
        warning.textContent = "";
        submit.disabled = false;
        if (v.type !== "mp4" && v.type !== "webm") return;
        if (!field("fps").validity.valid) return;
        submit.disabled = true;
        try {
          const { supported } = await import("../io/video.ts");
          if (token !== serial || !form.isConnected) return;
          const available = await supported({ format: v.type, size: v.size, fps: v.fps });
          if (token !== serial || !form.isConnected) return;
          submit.disabled = !available;
          if (!available)
            warning.textContent =
              "Этот браузер не может записать " +
              v.type.toUpperCase() +
              " с такими параметрами. Попробуйте другой формат, меньший размер или кадры PNG в ZIP.";
        } catch {
          if (token === serial)
            warning.textContent = "Запись видео недоступна. Можно экспортировать кадры PNG в ZIP.";
        }
      }
      fields.oninput = check;
      fields.onchange = check;
      // promptDialog appends the action row after building the fields.
      queueMicrotask(check);
      return read;
    },
  );
}
