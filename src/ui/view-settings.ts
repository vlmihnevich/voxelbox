import { defaultSettings, type RenderSettings } from "../model/materials.ts";
import { $, input, select, parent, button, press, axisInputs, setAxes } from "./controls.ts";
import { cameraSteps } from "./camera-values.ts";
import { keys } from "./bindings.ts";
import { viewTabs } from "./view-tabs.ts";
import { appleKeys, shortcutLabel, shortcutAria } from "./shortcut-label.ts";
import type { EditorContext } from "./context.ts";
type Context = Pick<
  EditorContext,
  | "viewport"
  | "camera"
  | "views"
  | "getSession"
  | "getMode"
  | "getRender"
  | "brush"
  | "refresh"
  | "redraw"
  | "status"
  | "resetView"
>;
const tints = {
  "grid-tint": "gridTint",
  "selection-tint": "selectionTint",
  "edge-tint": "edgeTint",
  "stage-tint": "stageTint",
} as const;
const toggles = {
  grid: "grid",
  ground: "ground",
  frame: "frame",
  edges: "edges",
  wire: "wire",
  shadow: "shadow",
  "bg-objects": "background",
} as const;
const traced: Partial<Record<string, "grid" | "ground" | "edges" | "shadows">> = {
  grid: "grid",
  ground: "ground",
  edges: "edges",
  shadow: "shadows",
};
const projections: Record<string, string> = {
  ortho: "Ортография",
  perspective: "Перспектива",
  free: "Свободная",
  panorama: "Панорама",
  stereo: "Стереографическая",
  fisheye: "Рыбий глаз",
};
export function viewSettings({
  viewport,
  camera,
  views,
  getSession,
  getMode,
  getRender,
  brush,
  refresh,
  redraw,
  status,
  resetView,
}: Context) {
  const inTrace = () => getMode() === "render";
  const setting = <K extends keyof RenderSettings>(key: K) =>
    getSession().doc.render[key] ?? defaultSettings[key];
  function cameraProjection() {
    if (inTrace() && setting("projection") !== "camera")
      getRender()?.setDisplay("projection", "camera");
  }
  const root = $("view-options");
  const free = document.createElement("button");
  free.id = "free-camera";
  free.textContent = "Свободная камера";
  free.title = "Полететь по сцене · WASD и Q/E";
  free.onclick = () => {
    camera.projection = "free";
    cameraProjection();
    $("viewport").focus({ preventScroll: true });
    status("Свободная камера · WASD движение, Q и E высота, ПКМ обзор");
    refresh();
  };
  $("view-menu").append(free);
  const displayKeys = { ground: "U", frame: "F", shadow: "W", wire: "M", "bg-objects": "B" };
  for (const [id, key] of Object.entries(displayKeys)) {
    const label = document.createElement("kbd");
    label.dataset.slot = "menubar-shortcut";
    label.dataset.apple = String(appleKeys);
    label.textContent = shortcutLabel("Mod " + key);
    label.setAttribute("aria-hidden", "true");
    button(id).setAttribute("aria-keyshortcuts", shortcutAria("Mod " + key));
    button(id).append(label);
  }
  root.innerHTML = `
    <div role="tablist" data-slot="tabs-list" aria-label="Настройки вида">
      <button role="tab" id="view-camera-tab" aria-controls="view-camera-pane">Камера</button>
      <button role="tab" id="view-canvas-tab" aria-controls="view-canvas-pane">Холст</button>
      <button role="tab" id="view-controls-tab" aria-controls="view-controls-pane">Управление</button>
    </div>
    <div role="tabpanel" id="view-camera-pane" aria-labelledby="view-camera-tab">
    <h2>Центр камеры</h2>
    <div class="axes" id="camera-target"></div>
    <label class="row">Поле зрения, °<input type="number" id="fov" min="1" max="170"></label>
    <details><summary>Положение и движение</summary>
      <label class="row">Азимут<input type="number" id="azimuth" min="-360" max="360"></label>
      <label class="row">Наклон<input type="number" id="pitch" min="-90" max="90"></label>
      <label class="row">Крен<input type="number" id="roll" min="-180" max="180"></label>
      <label class="row" data-i18n="zoom-value">Масштаб<input type="number" id="zoom-value" min=".01" max="256" step="any"></label>
      <label class="row">Скорость<input type="range" id="flight-speed" min="0.05" max="4" step="0.05"></label>
      <label class="row">Вращение<input type="range" id="sensitivity" min="0.1" max="3" step="0.1"></label>
      <label class="row">Шаг вправо<input type="number" id="camera-dx" min="0.01" max="10" step="any" title="Сдвиг по горизонтали для cam tx"></label>
      <label class="row">Шаг вверх<input type="number" id="camera-dy" min="0.01" max="10" step="any" title="Сдвиг по вертикали для cam ty"></label>
    </details>
    <h2 class="view-section">Ракурсы</h2>
    <div class="row segments">
      <select id="slot" aria-label="Ячейка камеры">${Array.from({ length: 10 }, (_, i) => '<option value="' + i + '">Вид ' + (i + 1) + "</option>").join("")}</select>
      <button id="save-view" title="Запомнить ракурс (7)">Сохранить</button>
      <button id="load-view" title="Вернуть ракурс (8)">Вернуть</button>
    </div>
    </div>
    <div role="tabpanel" id="view-canvas-pane" aria-labelledby="view-canvas-tab" hidden>
    <div id="raster-options"><h2>Плоскость кисти</h2>
    <div class="row segments"><select id="plane" aria-label="Плоскость">
      <option value="">Авто</option><option value="0">X</option><option value="1">Y</option><option value="2">Z</option>
    </select><input id="level" type="number" aria-label="Уровень" min="0" value="0"></div>
    <label class="row">Шаг сетки<input id="spacing" type="number" min="1" max="1024" value="1"></label>
    <h2 class="view-section">Отображение</h2>
    <label class="row"><input type="checkbox" id="ambient-occlusion">Объёмное затенение</label>
    <label class="row"><input type="checkbox" id="flat">Цвет без освещения</label>
    <details><summary>Цвет и качество вида</summary>
      <label class="row">Фон<input type="color" id="stage-tint" value="#30333a"></label>
      <label class="row">Сетка<input type="color" id="grid-tint" value="#9baac1"></label>
      <label class="row">Рёбра<input type="color" id="edge-tint" value="#151a22"></label>
      <label class="row">Выделение<input type="color" id="selection-tint" value="#66e5c6"></label>
      <label class="row"><input type="checkbox" id="fade-objects" checked>Приглушать фоновые объекты</label>
      <label class="row">Фоновые объекты<input type="range" id="background-opacity" min="0.05" max="1" step="0.01" value="0.33"></label>
      <label class="row"><input type="checkbox" id="high-dpi" checked>Высокое разрешение</label>
    </details></div></div>
    <div role="tabpanel" id="view-controls-pane" aria-labelledby="view-controls-tab" hidden>
      <h2>Шаг перемещения</h2>
      <div id="view-steps"></div>
      <div id="view-interaction"></div>
    </div>`;
  const syncTabs = viewTabs(root);
  const fields = axisInputs($("camera-target"), "Центр камеры", -100000, 100000);
  for (const [i, f] of fields.entries()) {
    f.step = "any";
    f.onchange = () => {
      if (f.value && f.validity.valid) camera.target[i] = f.valueAsNumber;
      refresh();
    };
  }
  for (const [id, field] of Object.entries(toggles))
    button(id).onclick = () => {
      if (inTrace()) {
        const key = traced[id];
        if (key) getRender()?.setDisplay(key, !setting(key));
        return;
      }
      viewport.options[field] = !viewport.options[field];
      refresh();
    };
  $("reset").onclick = () => {
    resetView();
    refresh();
  };
  for (const b of document.querySelectorAll<HTMLButtonElement>("button[data-view]"))
    b.onclick = () => {
      if (b.dataset.view) camera.setView(b.dataset.view);
      cameraProjection();
      refresh();
    };
  $("projection").onclick = () => {
    camera.projection = camera.projection === "ortho" ? "perspective" : "ortho";
    cameraProjection();
    refresh();
  };
  select("plane").onchange = input("level").onchange = () => {
    const axis = select("plane").value;
    const max = getSession().doc.size[Number(axis)] - 1;
    const level = Math.max(0, Math.min(max, Math.round(Number(input("level").value) || 0)));
    brush.plane = axis === "" ? null : { axis: Number(axis), level };
    refresh();
  };
  input("spacing").onchange = () => {
    if (input("spacing").value && input("spacing").validity.valid)
      viewport.options.spacing = +input("spacing").value;
    refresh();
  };
  input("flat").onchange = () => {
    viewport.options.unlit = input("flat").checked;
    redraw();
  };
  input("ambient-occlusion").onchange = () => {
    viewport.options.ao = input("ambient-occlusion").checked;
    redraw();
  };
  input("fade-objects").onchange = () => {
    viewport.options.fade = input("fade-objects").checked;
    refresh();
  };
  for (const axis of ["dx", "dy"] as const) {
    const field = input("camera-" + axis);
    field.onchange = () => {
      const steps = cameraSteps(camera, keys.profile === "magic");
      if (field.value && field.validity.valid) steps[axis] = field.valueAsNumber;
      field.value = String(steps[axis]);
    };
  }
  input("fov").onchange = () => {
    if (input("fov").value && input("fov").validity.valid) {
      camera.fov = +input("fov").value;
      camera.projection = "perspective";
      cameraProjection();
    }
    refresh();
  };
  for (const [id, key] of Object.entries({
    pitch: "pitch",
    azimuth: "yaw",
    roll: "roll",
    "zoom-value": "zoom",
  } as const))
    input(id).onchange = () => {
      if (input(id).value && input(id).validity.valid)
        camera[key] = Number(input(id).value) * (key === "zoom" ? 1 : Math.PI / 180);
      refresh();
    };
  const flight = input("flight-speed"),
    sensitivity = input("sensitivity"),
    opacity = input("background-opacity"),
    dpi = input("high-dpi");
  function sliderFill(field: HTMLInputElement) {
    const lower = Number(field.min),
      fraction = (field.valueAsNumber - lower) / (Number(field.max) - lower);
    field.style.setProperty("--value", 100 * fraction + "%");
  }
  for (const field of [flight, sensitivity, opacity])
    field.addEventListener("input", () => sliderFill(field));
  root.addEventListener("panelopen", () => {
    for (const field of [flight, sensitivity, opacity]) sliderFill(field);
  });
  flight.oninput = () => {
    camera.speed = flight.valueAsNumber;
  };
  sensitivity.oninput = () => {
    camera.sensitivity = sensitivity.valueAsNumber;
  };
  for (const [id, key] of Object.entries(tints)) {
    const picker = input(id);
    picker.oninput = () => {
      viewport.options[key] = parseInt(picker.value.slice(1), 16);
      if (key === "stageTint") parent($("viewport")).style.background = picker.value;
      redraw();
    };
  }
  opacity.oninput = () => {
    viewport.world.faded.opacity = opacity.valueAsNumber;
    redraw();
  };
  dpi.onchange = () => {
    viewport.renderer.setPixelRatio(dpi.checked ? Math.min(devicePixelRatio, 2) : 1);
    redraw();
  };
  $("save-view").onclick = () => {
    const s = getSession(),
      doc = s.doc;
    const view = views.snapshot();
    if (!view) return status("Не удалось сохранить положение камеры.");
    const before = doc.cameras ?? {},
      after = { ...before, [select("slot").value]: view };
    if (JSON.stringify(before) === JSON.stringify(after)) {
      status("Этот ракурс уже записан");
      return;
    }
    const saved = s.execute({
      shared: true,
      chunks: [],
      redo() {
        doc.cameras = after;
      },
      undo() {
        doc.cameras = before;
      },
    });
    status(saved ? "Ракурс сохранён в проекте" : "Ракурс не изменился");
    refresh();
  };
  $("load-view").onclick = () => {
    const saved = getSession().doc.cameras?.[select("slot").value];
    status(views.load(saved) ? "Ракурс восстановлен" : "В этой ячейке нет ракурса");
    refresh();
  };
  function sync() {
    setAxes(
      fields,
      camera.target.map((n) => +n.toFixed(2)),
    );
    input("fov").value = String(camera.fov);
    const angle = (value: number) =>
      Math.round((((((value * 180) / Math.PI + 180) % 360) + 360) % 360) - 180);
    input("roll").value = String(angle(camera.roll));
    input("azimuth").value = String(angle(camera.yaw));
    input("pitch").value = String(angle(camera.pitch));
    input("zoom-value").value = String(+camera.zoom.toFixed(3));
    input("flight-speed").value = String(camera.speed);
    input("sensitivity").value = String(camera.sensitivity);
    const rt = inTrace(),
      current = rt ? setting("projection") : "camera";
    syncTabs(rt);
    for (const [id, field] of Object.entries(toggles)) {
      const el = button(id),
        trace = traced[id];
      el.hidden = rt && !trace;
      el.disabled = rt && (!getRender() || (id === "edges" && setting("shape") !== "cube"));
      press(el, rt && trace ? !!setting(trace) : viewport.options[field]);
    }
    $("view-label").textContent =
      projections[String(current === "camera" || current === "vox" ? camera.projection : current)];
    const steps = cameraSteps(camera, keys.profile === "magic");
    for (const axis of ["dx", "dy"] as const)
      if (document.activeElement !== input("camera-" + axis))
        input("camera-" + axis).value = String(steps[axis]);
    input("fade-objects").checked = viewport.options.fade !== false;
    input("background-opacity").disabled = viewport.options.fade === false;
    for (const [id, k] of Object.entries(tints)) {
      const tint = viewport.options[k];
      if (typeof tint !== "number") continue;
      const value = "#" + tint.toString(16).padStart(6, "0");
      if (input(id).value !== value) input(id).value = value;
      if (k === "stageTint") parent($("viewport")).style.background = value;
    }
    input("spacing").value = String(viewport.options.spacing);
    input("flat").checked = viewport.options.unlit;
    input("ambient-occlusion").checked = viewport.options.ao;
    select("plane").value = String(brush.plane?.axis ?? "");
    input("level").disabled = !brush.plane;
    if (brush.plane) {
      const max = getSession().doc.size[brush.plane.axis] - 1;
      input("level").max = String(max);
      brush.plane.level = Math.min(max, brush.plane.level);
      input("level").value = String(brush.plane.level);
    }
  }
  $("view-settings").addEventListener("click", sync);
  return sync;
}
