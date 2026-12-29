import type { EditorContext, Mode } from "./context.ts";
import type { OrbitCamera } from "../view/camera.ts";
import type { Guide } from "../view/guides.ts";
import type { EditorSession } from "../editor/session.ts";
import type { Brush, BrushTool } from "../editor/brushes.ts";
import { hasKey } from "../model/values.ts";
import { hex } from "../model/palette.ts";
import { extent, fits } from "../editor/region.ts";
import {
  $,
  press,
  axisInputs,
  setAxes,
  query,
  parent,
  required,
  input,
  select as dropdown,
  eventElement,
} from "./controls.ts";
import { icon, installIcons } from "./icons.ts";
import { workspaceDocks } from "./docks.ts";
import { menus } from "./menus.ts";
const placementNames = { paste: "Вставка", move: "Перенос", duplicate: "Дубликат" };

// Read camera basis vectors directly. The six axis targets share the view
// commands with the dropdown, including when the camera is rolled.
function orientationWidget(camera: OrbitCamera) {
  const root = $("orientation");
  function node<K extends keyof SVGElementTagNameMap>(name: K, attrs: Record<string, string | number>) {
    const el = document.createElementNS("http://www.w3.org/2000/svg", name);
    for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, String(value));
    return el;
  }
  const views = ["right", "back", "top", "left", "front", "bottom"];
  const parts = views.map((view, i) => {
    const axis = "XYZ"[i % 3],
      color = "var(--" + axis.toLowerCase() + ")";
    const line = node("line", {
      stroke: color,
      "stroke-width": i < 3 ? 2 : 1.4,
      opacity: i < 3 ? 1 : 0.6,
    });
    const group = node("g", {});
    const dot = node("circle", {
      class: "axis-dot",
      r: i < 3 ? 9.5 : 6,
      fill: i < 3 ? color : "var(--stage)",
      stroke: color,
    });
    const button = query(document, '[data-view="' + view + '"]');
    const title = node("title", {});
    title.textContent = button.textContent;
    dot.append(title);
    dot.onclick = () => button.click();
    group.append(dot);
    if (i < 3) {
      const text = node("text", {});
      text.textContent = axis;
      group.append(text);
    }
    root.append(line);
    return { group, line, i: i % 3, sign: i < 3 ? 1 : -1, depth: 0 };
  });
  let prev: number[] | undefined;
  return () => {
    const m = camera?.camera.matrixWorld.elements;
    if (!m || (prev && prev.every((n, i) => m[i] === n))) return;
    prev = m.slice(0, 11);
    for (const part of parts) {
      const { line, group, sign, i } = part;
      const x = m[i] * sign * 36,
        y = -m[4 + i] * sign * 36;
      part.depth = m[8 + i] * sign;
      line.setAttribute("x2", String(x));
      line.setAttribute("y2", String(y));
      group.setAttribute("transform", "translate(" + x + " " + y + ")");
    }
    parts.sort((a, b) => a.depth - b.depth);
    for (const { group } of parts) root.append(group);
  };
}

function brushControls({ getSession, brush, refresh }: EditorContext) {
  const toggles = { "same-color": "sameColor", diagonal: "diagonal", hollow: "hollow" } as const;
  type ChoiceKey = "shape" | "tip" | "select" | "combine";
  const choices: { button: HTMLButtonElement; key: ChoiceKey; value: string }[] = [];
  const verbs = Object.fromEntries(
    [...$("tools").querySelectorAll("button")].map((button) => [
      required(button.dataset.tool),
      query(button, "span").textContent,
    ]),
  );
  // Check every literal once when attaching the event. A misspelled panel
  // identifier cannot leak an invalid brush state into the next stroke.
  function bindChoices<K extends ChoiceKey>(attribute: string, key: K, allowed: readonly Brush[K][]) {
    for (const button of $("inspector").querySelectorAll<HTMLButtonElement>(
      "[data-" + attribute + "]",
    )) {
      const value = required(
        allowed.find((item) => item === button.dataset[attribute]),
        "data-" + attribute + "=" + button.dataset[attribute],
      );
      choices.push({ button, key, value });
      button.onclick = () => {
        if (key === "select") getSession().anchor = null;
        brush[key] = value;
        refresh();
      };
    }
  }
  bindChoices("brush", "shape", [
    "voxel",
    "line",
    "box",
    "sphere",
    "cylinder",
    "ellipse",
    "face",
    "fill",
    "stamp",
  ]);
  bindChoices("tip", "tip", ["cube", "round"]);
  bindChoices("select", "select", ["box", "marquee", "lasso", "brush", "connected", "color"]);
  bindChoices("combine", "combine", ["replace", "add", "subtract", "intersect"]);
  const mirror = [...$("mirror").querySelectorAll<HTMLButtonElement>("[data-mirror]")];
  mirror.forEach(
    (btn, i) =>
      (btn.onclick = () => {
        brush.mirror[i] = !brush.mirror[i];
        refresh();
      }),
  );
  for (const [id, key] of Object.entries(toggles)) {
    $(id).onchange = () => {
      brush[key] = input(id).checked;
      refresh();
    };
  }
  for (const id of ["radius", "depth", "radius-range"]) {
    const input = $(id, "input"),
      key = id === "depth" ? "depth" : "radius";
    input.oninput = () => {
      if (!input.value || !input.validity.valid) return;
      brush[key] = input.valueAsNumber;
      refresh();
    };
    input.onchange = () => (input.valueAsNumber = brush[key]);
  }
  dropdown("mask").onchange = () => {
    const mask = dropdown("mask").value;
    if (mask === "inside" || mask === "outside" || mask === "off") brush.mask = mask;
    refresh();
  };
  const offset = axisInputs(query($("stamp-offset"), ".axes"), "Смещение", -255, 255);
  offset.forEach(
    (input, i) =>
      (input.onchange = () => {
        if (input.value && input.validity.valid) brush.offset[i] = input.valueAsNumber;
        else input.valueAsNumber = brush.offset[i];
        refresh();
      }),
  );
  function caption() {
    const action = $("brush-action");
    const shape = choices.find(
      (choice) => choice.key === "shape" && choice.value === brush.shape,
    )?.button;
    required(action.firstElementChild).textContent = shape?.textContent ?? "";
    required(action.lastElementChild).textContent = shape?.getAttribute("aria-keyshortcuts") ?? "";
  }
  window.addEventListener("voxelbox-bindings", caption);
  return (s: EditorSession, tool: BrushTool) => {
    const select = tool === "select" && !s.placement;
    const brushSelection = select && brush.select === "brush";
    const draw = (["add", "erase", "paint"].includes(tool) || brushSelection) && !s.placement;
    const connected =
      (draw && ["face", "fill"].includes(brush.shape)) || (select && brush.select === "connected");
    const radius = draw && ["voxel", "line"].includes(brush.shape);
    $("brush-panel").hidden = !draw;
    $("picker-panel").hidden = tool !== "pick" || !!s.placement;
    caption();
    if (select) {
      $("select-method").textContent =
        choices.find((choice) => choice.key === "select" && choice.value === brush.select)?.button
          .textContent ?? "";
    }
    $("brush-verb").textContent = $("active-verb").textContent = verbs[tool];
    const face = draw && brush.shape === "face";
    $("depth-label").textContent = face ? "Глубина клика" : "Глубина";
    $("face-hint").hidden = !face;
    $("select-panel").hidden = !select;
    $("brush-settings").hidden = !draw && !radius && !connected;
    $("radius-settings").hidden = !radius;
    $("mirror").hidden = !draw;
    $("mask-mode").hidden = !draw || select || !s.selection;
    dropdown("mask").value = brush.mask;
    $("connected-options").hidden = !connected;
    parent($("hollow")).hidden =
      !draw || !["box", "sphere", "cylinder", "ellipse"].includes(brush.shape);
    parent($("depth")).hidden = !draw || !["box", "sphere", "cylinder", "face"].includes(brush.shape);
    $("stamp-hint").hidden = brush.shape !== "stamp" || !!(brush.stamp || s.clipboard);
    $("stamp-offset").hidden = brush.shape !== "stamp" || !(brush.stamp || s.clipboard);
    if (!$("stamp-offset").hidden) setAxes(offset, brush.offset);
    for (const { button, key, value } of choices) press(button, brush[key] === value);
    for (const [i, button] of mirror.entries()) press(button, brush.mirror[i]);
    for (const [id, key] of Object.entries(toggles)) input(id).checked = brush[key];
    if (document.activeElement !== $("radius")) input("radius").valueAsNumber = brush.radius;
    if (document.activeElement !== $("depth")) input("depth").valueAsNumber = brush.depth;
    input("radius-range").valueAsNumber = brush.radius;
    $("radius-range").style.setProperty(
      "--value",
      (100 * brush.radius) / Number(input("radius-range").max) + "%",
    );
  };
}

function guideReadout() {
  const info = $("guide-info"),
    label = $("guide-label");
  const values = [...info.querySelectorAll("b")];
  const volume = document.createElement("span");
  volume.id = "guide-volume";
  volume.hidden = true;
  info.append(volume);
  let previous = "";
  return (guide: Guide | null | undefined, s: EditorSession) => {
    if (guide?.refusal) {
      if (previous === guide.refusal) return;
      previous = guide.refusal;
      info.removeAttribute("data-extrusion");
      info.removeAttribute("data-limited");
      info.removeAttribute("data-invalid");
      info.setAttribute("data-refusal", "");
      volume.hidden = true;
      label.textContent = guide.refusal;
      info.hidden = false;
      return;
    }
    if (info.hasAttribute("data-refusal")) info.removeAttribute("data-refusal");
    const p = guide && s.placement;
    const box = guide?.box ?? guide?.range;
    const moving = p && p.mode === "move";
    const face = guide?.extrusion;
    const numbers = face
      ? face.delta
      : moving
        ? p.origin.map((n, i) => n - p.source.origin[i])
        : p
          ? p.origin
          : box
            ? extent(box)
            : null;
    const valid = !p || fits(s.active.volume, p.fragment, p.origin);
    // A live face always reports zero on returning to the starting point.
    // For a move, the unchanged position is already shown in the inspector.
    if (
      !numbers ||
      guide?.faceHover ||
      (moving && valid && numbers.every((n) => n === 0)) ||
      (!face && !p && !guide?.box && numbers.every((n) => n === 1))
    ) {
      if (!info.hidden) info.hidden = true;
      previous = "";
      return;
    }
    const title = face
      ? { add: "Выдавливание", erase: "Углубление", paint: "Окраска", select: "Выбор" }[face.tool]
      : moving
        ? "Сдвиг"
        : p
          ? "Позиция"
          : "Размер";
    const key = [title, valid, numbers.join(), face?.count, face?.headOn, face?.limited].join("/");
    if (previous === key) return;
    previous = key;
    info.hidden = false;
    info.dataset.invalid = String(!valid);
    info.toggleAttribute("data-limited", !!face?.limited);
    info.toggleAttribute("data-extrusion", !!face);
    volume.hidden = !face;
    if (face) {
      const sign = face.count ? (face.tool === "add" ? "+" : face.tool === "erase" ? "−" : "") : "";
      volume.textContent = sign + face.count.toLocaleString("ru") + " вокс.";
    }
    label.textContent = valid
      ? title + (face?.headOn ? (face.tool === "add" ? " ↑" : " ↓") : "")
      : "Вне границ";
    for (const [i, node] of values.entries())
      node.textContent = ((moving || face) && numbers[i] > 0 ? "+" : "") + numbers[i];
  };
}

export function workspace(options: EditorContext & { previewColor(value: number | null): void }) {
  const { getColor, setMode, camera } = options;
  installIcons();
  menus(options);
  const renderBrush = brushControls(options);
  const orientation = orientationWidget(camera);
  const main = query(document, "main");
  const modes = [...$("modes").querySelectorAll("button")];
  const tabs = [...document.querySelectorAll<HTMLButtonElement>(".panel-switch button")];
  const modePanels = { model: "inspector", world: "world-panel", render: "render-panel" };
  const desktop = matchMedia("(min-width: 991px)");
  function panel(name: string) {
    if (main.dataset.panel !== name) {
      main.dataset.panel = name;
      $("inspector").scrollTop = 0;
      $("inspector-right").scrollTop = 0;
    }
    for (const tab of tabs) press(tab, tab.dataset.panel === name);
  }
  // The desktop layer list stays open on all three model tabs.
  desktop.addEventListener("change", () => {
    if (desktop.matches && options.getMode() === "model" && main.dataset.panel === "layers")
      panel("tools");
  });
  const showTools = () => {
    panel("tools");
    $("inspector").scrollTop = 0;
  };
  // Expanding the last visible row should reveal the newly available fields.
  // Keep a long section's heading in view and let the inspector scroll the rest.
  const inspector = $("inspector");
  function reveal(section: Element) {
    const box = section.getBoundingClientRect();
    const viewport = inspector.getBoundingClientRect();
    if (box.bottom > viewport.bottom)
      section.scrollIntoView({ block: box.height > viewport.height - 16 ? "start" : "nearest" });
  }
  inspector.addEventListener(
    "toggle",
    (event) => {
      if (event.target instanceof Element && event.target.matches("details[open]"))
        reveal(event.target);
    },
    true,
  );
  inspector.addEventListener("click", (event) => {
    const trigger = eventElement(event).closest(".disclosure, #dimension-preview");
    const section = trigger?.closest("section");
    if (section?.querySelector('.disclosure[aria-expanded="true"]')) reveal(section);
  });
  const docks = workspaceDocks(options, showTools);
  for (const button of modes)
    button.onclick = () => {
      const mode = button.dataset.mode;
      if (mode && hasKey(modePanels, mode)) setMode(mode);
      showTools();
    };
  for (const button of tabs) button.onclick = () => panel(required(button.dataset.panel));
  $("rail-color").onclick = $("quick-label").onclick = () => panel("palette");
  $("select-layer").addEventListener("click", showTools);
  $("pal-select").addEventListener("click", showTools);
  $("touch-draw").onclick = () => {
    const canvas = $("viewport"),
      button = $("touch-draw");
    const on = canvas.dataset.touchDraw !== "true";
    canvas.dataset.touchDraw = String(on);
    press(button, on);
    options.status(on ? "Перетаскивание рисует" : "Перетаскивание вращает вид");
  };
  $("focus-stage").onclick = () => {
    const focused = document.body.classList.toggle("focus");
    const button = $("focus-stage");
    press(button, focused);
    button.replaceChildren(icon(focused ? "shrink" : "expand"));
    button.title = focused ? "Показать панели" : "Скрыть панели";
    button.setAttribute("aria-label", button.title);
  };
  let previous: Mode | undefined,
    lastContext = "";
  return {
    orientation,
    showTools,
    guide: guideReadout(),
    render(s: EditorSession, tool: BrushTool, mode: Mode = "model") {
      if (previous !== mode) {
        document.body.dataset.mode = mode;
        showTools();
        for (const button of modes) press(button, button.dataset.mode === mode);
        tabs[0].setAttribute("aria-controls", modePanels[mode]);
        if (mode !== "model")
          query(tabs[0], "span").textContent = mode === "world" ? "Сцена" : "Рендер";
        $("panel-color").textContent = mode === "render" ? "Материал" : "Палитра";
        $("material-tab").setAttribute(
          "aria-controls",
          mode === "render" ? "palette material-panel" : "palette",
        );
        previous = mode;
      }
      const context = [tool, options.brush.shape, options.brush.select, s.placement?.mode].join("/");
      if (mode === "model" && context !== lastContext) {
        showTools();
        query(tabs[0], "span").textContent = s.placement
          ? placementNames[s.placement.mode]
          : tool === "select"
            ? "Выбор"
            : tool === "pick"
              ? "Пипетка"
              : "Кисть";
        $("toolbox").inert = $("rail-geometry").inert = !!s.placement;
      }
      lastContext = mode === "model" ? context : "";
      docks();
      renderBrush(s, tool);
      const paint = hex(s.doc.palette[getColor()]);
      $("rail-color").style.backgroundColor = $("quick-color").style.backgroundColor = paint;
      $("paint-layer").style.setProperty("--paint", paint);
    },
  };
}
