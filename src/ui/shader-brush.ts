import { locale } from "./i18n/locale.ts";
import { mapVec3, type Point, type Vec3, type Bounds } from "../model/volume.ts";
import type { Vec2 } from "../view/projected-motion.ts";
import type { Guide } from "../view/guides.ts";
import type { EditorContext } from "./context.ts";
import type { EditorSession } from "../editor/session.ts";
import type { VoxelDocument, Layer } from "../model/document.ts";
import type { Selection } from "../editor/mask.ts";
import type { Project } from "../scene/project.ts";
import type { modifiers } from "./modifiers.ts";
import type { modeling } from "./editing.ts";
import type { manipulation } from "./manipulation.ts";
import { readFilterResult } from "../editor/filter-messages.ts";
import { errorText } from "../model/values.ts";
import { ShaderRegion } from "../editor/shader-region.ts";
import { bounds, extent } from "../editor/region.ts";
import { planeCell } from "../brush.ts";
import { $, axisInputs, setAxes, parent, button, query, required } from "./controls.ts";
import { icon } from "./icons.ts";

type Context = Pick<
  EditorContext,
  | "getMode"
  | "getSession"
  | "getColor"
  | "getProject"
  | "canvas"
  | "camera"
  | "brush"
  | "chooseTool"
  | "refresh"
  | "redraw"
  | "status"
> & {
  getIndices: () => number[];
  effects: Pick<ReturnType<typeof modifiers>, "liveOptions" | "stop">;
  edit: Pick<ReturnType<typeof modeling>, "locate">;
  manip: Pick<ReturnType<typeof manipulation>, "clear" | "active">;
};
type Live = {
  p: Project;
  s: EditorSession;
  layer: Layer;
  selection: Selection | null;
  revision: number;
  box: Bounds;
  id: string;
  frame: number;
  key?: string;
};
type HandleDrag = { id: number; x: number; y: number; vector: Vec2; box: Bounds };
type Capture = { axis: number; point: Vec3; box: Bounds };
type Marker = { axis: number; side: number; handle: SVGCircleElement; vector: Vec2 };

const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const boxAt = (origin: Vec3, size: Point): Bounds => ({
  min: origin,
  max: mapVec3(origin, (n, i) => n + size[i] - 1),
});
const all = (size: Point) => boxAt([0, 0, 0], size);

// Brush evaluation is cancellable. A new box, iteration count or colour drops
// the previous worker, including messages already queued by the browser.
export function shaderBrush(context: Context) {
  const {
    getMode,
    getSession,
    getColor,
    getIndices,
    getProject,
    canvas,
    camera,
    brush,
    chooseTool,
    refresh,
    redraw,
    status,
    effects,
    edit,
    manip,
  } = context;
  const bar = document.createElement("div");
  bar.id = "shader-brush";
  bar.hidden = true;
  bar.innerHTML = `
    <div class="row"><strong>Шейдер</strong>
      <button id="shader-domain" title="Сбросить область до границ модели">Весь объём</button>
      <button id="shader-code">Код</button>
      <button id="shader-to-mask" title="Выделить непустые ячейки результата">В маску</button>
      <button id="shader-apply" title="Применить шейдер (Enter)" class="primary">Готово</button>
      <button id="shader-close" class="flat" title="Отмена (Esc)" aria-label="Закрыть шейдер"></button>
    </div>
    <div class="shader-grid"><div><b>Начало</b><div id="shader-origin" class="axes"></div></div>
      <div><b>Размер</b><div id="shader-extent" class="axes"></div></div></div>
    <details id="live-params"><summary>Аргументы и повторы</summary><div id="live-args"></div></details>
    <div id="live-state" role="status"></div>`;
  parent(canvas).append(bar);
  $("shader-close").append(icon("close"));
  const origin = axisInputs($("shader-origin"), "Начало расчёта", 0, 255);
  const size = axisInputs($("shader-extent"), "Размер расчёта", 1, 256);
  const controls = [...origin, ...size];
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.id = "shader-handles";
  svg.style.display = "none";
  parent(canvas).append(svg);
  let live: Live | null = null,
    worker: Worker | null = null,
    delay: number | undefined,
    timeout: number | undefined,
    version = 0,
    rendered: ShaderRegion | null = null,
    drag: HandleDrag | null = null,
    capture: Capture | null = null,
    lastBounds: { doc: VoxelDocument; box: Bounds } | undefined;
  const text = $("live-state"),
    apply = button("shader-apply"),
    mask = button("shader-to-mask");
  function kill() {
    version++;
    clearTimeout(delay);
    clearTimeout(timeout);
    worker?.terminate();
    worker = null;
  }
  function clear() {
    if (bar.contains(document.activeElement)) canvas.focus({ preventScroll: true });
    kill();
    live = drag = capture = rendered = null;
    bar.hidden = true;
    document.body.classList.remove("shader-active");
    svg.style.display = "none";
    redraw();
  }
  function message(str: string, error = false) {
    text.textContent = str;
    text.title = str;
    text.dataset.invalid = String(error);
    apply.disabled = !rendered?.changed;
    mask.disabled = !rendered?.result?.count;
  }
  function configKey() {
    return [getColor(), ...getIndices(), brush.mask, ...brush.mirror, ...brush.axes].join("/");
  }
  function matches() {
    const p = getProject(),
      s = getSession();
    return (
      live &&
      getMode() === "model" &&
      p === live.p &&
      s === live.s &&
      !s.placement &&
      s.active === live.layer &&
      s.doc.revision === live.revision &&
      p.activeId === live.id &&
      p.doc.frame === live.frame &&
      s.selection === live.selection
    );
  }
  function schedule(immediate = false) {
    if (!live) return;
    kill();
    rendered = null;
    live.key = configKey();
    setAxes(origin, live.box.min);
    setAxes(size, extent(live.box));
    redraw();
    const fields = bar.querySelectorAll("input");
    if ([...fields].some((f) => !f.value || !f.validity.valid)) {
      message("Проверьте числовые поля.", true);
      return;
    }
    message("Расчёт области…");
    const id = version;
    delay = window.setTimeout(
      () => {
        if (!live || id !== version || !matches()) return;
        const fail = (reason: string) => {
          if (version !== id) return;
          kill();
          rendered = null;
          message(reason, true);
          redraw();
        };
        try {
          const region = new ShaderRegion(live.s, live.box, brush.mask, brush.mirror);
          const { data } = region;
          const options = {
            ...effects.liveOptions(),
            origin: data.origin,
            palette: live.s.doc.palette,
            indices: getIndices(),
            frame: live.frame,
            frameCount: live.p.state.timeline.end - live.p.state.timeline.start + 1,
          };
          worker = new Worker(new URL("../editor/filters-worker.ts", import.meta.url), {
            type: "module",
          });
          worker.onmessage = (event: MessageEvent<unknown>) => {
            if (version !== id || !matches()) return;
            try {
              const data = readFilterResult(event.data);
              rendered = region.prepare(data.before, data.after);
              kill();
              message(
                (rendered.changed ? "Готово" : "Без изменений") +
                  " · " +
                  required(rendered.result).count.toLocaleString(locale()) +
                  " ячеек · Потяните за маркер или нарисуйте область",
              );
              redraw();
            } catch (error) {
              fail(errorText(error));
            }
          };
          worker.onerror = (e) => fail(e.message || "Не удалось запустить обработчик шейдера.");
          timeout = window.setTimeout(() => fail("Превышено время расчёта. Слой не затронут."), 15000);
          worker.postMessage(
            { data, options },
            data.mask ? [data.source.buffer, data.mask.buffer] : [data.source.buffer],
          );
        } catch (e) {
          fail(errorText(e));
        }
      },
      immediate ? 0 : 90,
    );
  }
  function begin() {
    if (getMode() !== "model") return;
    const s = getSession(),
      p = getProject();
    if (s.placement || !s.editable || s.inStroke) {
      status("Активный слой недоступен.");
      return;
    }
    for (const f of $("fx-dialog").querySelectorAll<HTMLInputElement>('input[type="number"]')) {
      f.required = true;
      if (!f.reportValidity()) return;
    }
    effects.stop();
    manip.clear();
    $("fx-dialog", "dialog").close();
    const initial = lastBounds?.doc === s.doc ? lastBounds.box : (s.selection ?? all(s.doc.size));
    const box = bounds(initial.min, initial.max);
    live = {
      p,
      s,
      layer: s.active,
      selection: s.selection,
      revision: s.doc.revision,
      box,
      id: p.activeId,
      frame: p.doc.frame,
    };
    bar.hidden = false;
    svg.style.display = "";
    document.body.classList.add("shader-active");
    for (let i = 0; i < 3; i++) {
      origin[i].max = String(s.doc.size[i] - 1);
      size[i].max = String(s.doc.size[i]);
    }
    const labels = [...$("fx-args").children, parent($("fx-passes"))];
    $("live-args").replaceChildren(
      ...labels.map((label) => {
        const next = label.cloneNode(true);
        if (!(next instanceof Element)) throw Error("Не найдено поле параметра.");
        const f = query<HTMLInputElement>(next, "input"),
          original = query<HTMLInputElement>(label, "input");
        if (original.id === "fx-passes") f.id = "live-passes";
        f.value = original.value;
        f.required = true;
        f.oninput = () => {
          original.value = f.value;
          original.dispatchEvent(new Event("input", { bubbles: true }));
          schedule();
        };
        return next;
      }),
    );
    canvas.focus({ preventScroll: true });
    schedule(true);
  }
  function finish(asMask: boolean) {
    if (!rendered || !matches()) return;
    const selected = rendered.commit(getSession(), asMask, brush.combine);
    clear();
    if (asMask) chooseTool("select");
    status(asMask ? "Маска по результату шейдера" : selected ? "Шейдер применён" : "Нет изменений");
    refresh();
  }
  function change() {
    if (!live) return;
    live.box = boxAt(
      mapVec3(live.box.min, (_, i) => origin[i].valueAsNumber),
      mapVec3(live.box.max, (_, i) => size[i].valueAsNumber),
    );
    if ([...live.box.min, ...live.box.max].some((n) => !Number.isInteger(n))) {
      live.box = all(live.s.doc.size);
      kill();
      rendered = null;
      message("Введите целые координаты и размеры.", true);
      return;
    }
    schedule();
  }
  for (const field of controls) field.oninput = change;
  const startButton = document.createElement("button");
  startButton.id = "fx-live";
  startButton.textContent = "На сцене";
  startButton.title = "Изменяйте область и аргументы до применения";
  startButton.onclick = begin;
  $("fx-cancel").after(startButton);
  $("shader-domain").onclick = () => {
    if (!live) return;
    live.box = all(live.s.doc.size);
    schedule(true);
  };
  $("shader-code").onclick = () => {
    if (!live) return;
    lastBounds = { doc: live.s.doc, box: live.box };
    clear();
    $("fx-open").click();
  };
  $("shader-close").onclick = clear;
  apply.onclick = () => finish(false);
  mask.onclick = () => finish(true);
  window.addEventListener(
    "keydown",
    (e) => {
      if (!live || document.querySelector("dialog[open]")) return;
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        clear();
        return;
      }
      if (e.key === "Enter") {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (e.shiftKey) mask.click();
        else apply.click();
        return;
      }
      if (
        !(e.target instanceof Element) ||
        (!bar.contains(e.target) && !e.target.closest("input,textarea,select"))
      )
        e.stopImmediatePropagation();
    },
    true,
  );

  const wh = (): Vec2 => [canvas.clientWidth, canvas.clientHeight];
  const screen = (p: Point) => camera.screen(p, ...wh());
  const marks: Marker[] = [];
  for (let axis = 0; axis < 3; axis++)
    for (const side of [-1, 1]) {
      const handle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      const title = document.createElementNS("http://www.w3.org/2000/svg", "title");
      title.textContent =
        (side < 0 ? "Начало " : "Конец ") + "XYZ"[axis] + " · Shift симметрично · Ctrl сдвиг";
      handle.append(title);
      handle.style.fill = "var(--" + "xyz"[axis] + ")";
      const marker: Marker = { axis, side, handle, vector: [0, 0] };
      handle.setAttribute("r", side > 0 ? "7" : "5");
      handle.dataset.axis = String(axis);
      handle.dataset.side = String(side);
      handle.onpointerdown = (e) => {
        if (!live || e.button !== 0 || drag) return;
        e.preventDefault();
        handle.setPointerCapture(e.pointerId);
        drag = {
          id: e.pointerId,
          x: e.clientX,
          y: e.clientY,
          vector: marker.vector,
          box: live.box,
        };
      };
      handle.onpointermove = (e) => {
        if (!live || drag?.id !== e.pointerId) return;
        const {
          box,
          vector: [x, y],
        } = drag;
        const n = Math.round(
          ((e.clientX - drag.x) * x + (e.clientY - drag.y) * y) / Math.max(0.01, x * x + y * y),
        );
        const limit = live.s.doc.size[axis] - 1;
        const min: Vec3 = [...box.min],
          max: Vec3 = [...box.max];
        if (e.ctrlKey || e.metaKey) {
          const d = clamp(n, -min[axis], limit - max[axis]);
          min[axis] += d;
          max[axis] += d;
        } else if (e.shiftKey) {
          const d = clamp(
            side * n,
            -Math.floor((max[axis] - min[axis]) / 2),
            Math.min(min[axis], limit - max[axis]),
          );
          min[axis] -= d;
          max[axis] += d;
        } else if (side > 0) max[axis] = clamp(max[axis] + n, min[axis], limit);
        else min[axis] = clamp(min[axis] + n, 0, max[axis]);
        live.box = { min, max };
        schedule();
      };
      handle.onlostpointercapture = handle.onpointerup = () => {
        drag = null;
      };
      marks.push(marker);
      svg.append(handle);
    }
  function draw() {
    if (!live) return;
    const { min, max } = live.box;
    const center = mapVec3(min, (n, i) => (n + max[i] + 1) / 2),
      p = screen(center);
    for (const marker of marks) {
      const { axis, side, handle } = marker;
      const v: Vec3 = [...center];
      v[axis]++;
      const q = screen(v);
      const vec = (marker.vector = [q[0] - p[0], q[1] - p[1]]);
      const length = Math.hypot(...vec);
      handle.style.display = length < camera.scale * 0.07 ? "none" : "";
      v[axis] = side < 0 ? min[axis] : max[axis] + 1;
      const edge = screen(v),
        d = Math.max(24, Math.hypot(edge[0] - p[0], edge[1] - p[1]));
      handle.setAttribute(
        "cx",
        String(clamp(p[0] + (vec[0] / (length || 1)) * side * d, 10, canvas.clientWidth - 10)),
      );
      handle.setAttribute(
        "cy",
        String(
          clamp(
            p[1] + (vec[1] / (length || 1)) * side * d,
            46,
            canvas.clientHeight - bar.offsetHeight - 30,
          ),
        ),
      );
    }
  }
  function start(pos: Vec2) {
    const hit = edit.locate(pos, "select");
    if (!hit || !live) return;
    const axis = hit.normal.findIndex(Boolean);
    if (axis < 0) return;
    capture = { axis, point: hit.cell, box: live.box };
  }
  function move(pos: Vec2) {
    if (!capture || !live) return;
    const { point, axis } = capture;
    const dest = planeCell(camera.ray(...pos, ...wh()), axis, point[axis] + 0.5);
    if (!dest) return;
    const size = live.s.doc.size;
    const box = bounds(
      point,
      mapVec3(dest, (v, i) => clamp(v, 0, size[i] - 1)),
    );
    box.min[axis] = capture.box.min[axis];
    box.max[axis] = capture.box.max[axis];
    live.box = box;
    schedule();
  }
  function end() {
    capture = null;
  }
  return {
    get active() {
      return !!live;
    },
    get session() {
      return rendered?.preview;
    },
    get guide(): Guide {
      return { box: live?.box ?? null, cells: [], hideCursor: true };
    },
    clear,
    draw,
    start,
    drag: move,
    end,
    cancel: clear,
    tap() {},
    render() {
      if (!live) return;
      if (!matches() || manip.active) clear();
      else if (live.key !== configKey()) schedule();
    },
  };
}
