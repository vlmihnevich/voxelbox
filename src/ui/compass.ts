import { locale } from "./i18n/locale.ts";
import type { CubeContext } from "./cube-widget.ts";
import type { OrbitCamera } from "../view/camera.ts";
type CompassContext = CubeContext & { camera: OrbitCamera };
import { $, input, select, parent } from "./controls.ts";
import { parseJson, isRecord } from "../model/values.ts";
import { cubeWidget } from "./cube-widget.ts";

function rulerWidget({ camera, canvas }: CompassContext) {
  const root = document.createElement("div");
  root.id = "camera-ruler";
  const bar = document.createElement("div"),
    label = document.createElement("output"),
    measure = document.createElement("span");
  bar.className = "ruler-track";
  measure.className = "ruler-measure";
  root.append(bar, label, measure);
  root.title = "Потяните для измерения на плоскости через центр камеры";
  parent(canvas).append(root);
  let drag: { start: number; current: number; left: number } | null = null;
  let lastScale: number | undefined;
  function draw() {
    if (!camera.scale || (camera.scale === lastScale && !drag)) return;
    lastScale = camera.scale;
    const unit = 110 / camera.scale,
      base = 10 ** Math.floor(Math.log10(unit));
    const size = [10, 5, 2, 1].map((n) => n * base).find((n) => n <= unit) ?? base;
    const pixels = size * camera.scale;
    bar.style.width = pixels + "px";
    bar.style.backgroundSize = pixels / 10 + "px 4px";
    const n = drag ? Math.abs(drag.current - drag.start) / camera.scale : size;
    label.value =
      (camera.projection === "ortho" ? "" : "≈ ") +
      n.toLocaleString(locale(), { maximumFractionDigits: 2 }) +
      " вокс.";
  }
  root.onpointerdown = (e) => {
    if (e.button !== 0) return;
    root.setPointerCapture(e.pointerId);
    const bounds = root.getBoundingClientRect();
    drag = { start: e.clientX, current: e.clientX, left: bounds.left };
    root.classList.add("measuring");
    measure.style.width = "0px";
    draw();
  };
  root.onpointermove = (e) => {
    if (!drag) return;
    drag.current = e.clientX;
    measure.style.left = Math.min(drag.start, drag.current) - drag.left + "px";
    measure.style.width = Math.abs(drag.current - drag.start) + "px";
    draw();
  };
  root.onpointercancel =
    root.onlostpointercapture =
    root.onpointerup =
      () => {
        drag = null;
        lastScale = 0;
        root.classList.remove("measuring");
        draw();
      };
  return { root, draw };
}
export function compass(context: CompassContext) {
  const fieldset = document.createElement("div");
  fieldset.innerHTML = `
    <label class="row">Ориентация<select id="view-widget"><option value="cube">Куб видов</option><option value="axes">Оси</option><option value="off">Скрыть</option></select></label>
    <label class="row"><input type="checkbox" id="ruler">Линейка</label>`;
  $("view-steps").innerHTML = `
    <label class="row">Шаг по XY<input type="number" min="0.01" max="100" id="xy-step" step="any" value="1"></label>
    <label class="row">Шаг по Z<input type="number" min="0.01" max="100" id="z-step" step="any" value="1"></label>`;
  $("view-camera-pane").append(fieldset);
  const cube = cubeWidget(context),
    ruler = rulerWidget(context);
  const choice = select("view-widget"),
    toggle = input("ruler");
  try {
    const stored: unknown = parseJson(localStorage.getItem("voxelbox.compass") ?? "null");
    if (isRecord(stored)) {
      if (stored.type === "axes" || stored.type === "cube" || stored.type === "off")
        choice.value = stored.type;
      toggle.checked = stored.ruler === true;
    }
  } catch {
    /* Optional settings. */
  }
  function update() {
    $("orientation").style.display = choice.value === "axes" ? "" : "none";
    cube.root.style.display = choice.value === "cube" ? "" : "none";
    ruler.root.hidden = !toggle.checked;
    context.redraw();
  }
  choice.onchange = toggle.onchange = () => {
    try {
      localStorage.setItem(
        "voxelbox.compass",
        JSON.stringify({ type: choice.value, ruler: toggle.checked }),
      );
    } catch {}
    update();
  };
  for (const id of ["xy-step", "z-step"])
    input(id).onchange = () => {
      const field = input(id);
      if (!field.validity.valid || !field.value) field.value = "1";
      context.camera[id === "xy-step" ? "xyStep" : "zStep"] = +field.value;
    };
  update();
  return () => {
    if (choice.value === "cube") cube.draw();
    if (toggle.checked) ruler.draw();
  };
}
