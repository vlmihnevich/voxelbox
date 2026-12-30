import { runFileAction } from "./file-commands.ts";
import type { EditorContext } from "./context.ts";
import { mapVec3, type Point, type Vec3 } from "../model/volume.ts";
import { errorText, hasKey } from "../model/values.ts";
import type { AxisFlags } from "../editor/brushes.ts";
import type { CombineMode } from "../editor/mask.ts";
import { Manipulation, type ManipulationKind } from "../editor/manipulation.ts";
import { BoxDraft, type BoxStroke } from "../editor/box-draft.ts";
import type { Vec2 } from "../view/projected-motion.ts";
import { frameControls, frameDrag, frameGuide, type Handle, type FrameAction } from "./wrap-crop.ts";
import { rotationGuide, type SpinAction } from "./rotation.ts";
import type { Guide } from "../view/guides.ts";
import { $, axisInputs, press, required, parent, input, select, button, query } from "./controls.ts";
import { icon } from "./icons.ts";
import { promptDialog } from "./dialogs.ts";
import { boxHandles, type BoxAction } from "./box-handles.ts";
import { keys } from "./bindings.ts";

type Context = Pick<
  EditorContext,
  | "canvas"
  | "camera"
  | "getSession"
  | "getProject"
  | "getMode"
  | "getTool"
  | "getColor"
  | "brush"
  | "refresh"
  | "redraw"
  | "status"
>;
type Draft = BoxDraft | Manipulation;
type State = {
  values: Vec3;
  gap: Vec3;
  both: boolean;
  origin: Vec3;
  direction?: number;
  mirror?: AxisFlags;
};
type Owner = { project: ReturnType<Context["getProject"]>; id: string; frame: number };
type AxisAction = { group: Handle; name?: string; axis: number; vector: Vec2 | undefined };
type Action = AxisAction | BoxAction | FrameAction | SpinAction;
type Drag = Action & { id: number; start: Vec2; initial: State; angle: number };

const kinds = {
  move: "Сдвиг",
  rotate: "Угол, °",
  scale: "Размер",
  repeat: "Повтор",
  wrap: "Узор",
  loop: "Цикл",
  shear: "Скос, %",
  resize: "Границы",
};
const fit = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const dot = (a: Vec2, b: Vec2) => a[0] * b[0] + a[1] * b[1];
const sub = (a: Point, b: Point): Vec2 => [a[0] - b[0], a[1] - b[1]];
const set = (
  node: Element,
  attrs: Partial<Record<"x1" | "x2" | "y1" | "y2" | "d" | "cx" | "cy" | "x" | "y", number | string>>,
) => Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, String(v)));

function buildUI(canvas: HTMLCanvasElement) {
  const open = document.createElement("button");
  open.id = "manipulate";
  open.className = "flat";
  open.append(icon("move"));
  open.title = "Преобразовать на сцене (J)";
  open.setAttribute("aria-label", open.title);
  open.setAttribute("aria-pressed", "false");
  $("transform-target").after(open);
  const root = document.createElement("div");
  root.id = "manipulator";
  root.hidden = true;
  root.innerHTML = `
    <div class="row">
      <select id="transform-kind" aria-label="Способ преобразования">${Object.entries(kinds)
        .map(([k, v]) => '<option value="' + k + '">' + v + "</option>")
        .join("")}</select>
      <select id="box-direction" hidden aria-label="Направление блока" title="Направление роста и сужения блока">${[1, -1, 2, -2, 3, -3].map((n) => '<option value="' + n + '">Рост ' + (n > 0 ? "+" : "−") + "XYZ"[Math.abs(n) - 1] + "</option>").join("")}</select>
      <span id="transform-size-label">Размер</span>
      <div id="transform-values" class="axes"></div>
      <button id="transform-commit" class="primary" title="Применить (Enter)">Готово</button>
      <button id="transform-cancel" class="flat" aria-label="Отменить преобразование" title="Отмена (Esc)"></button>
    </div>
    <div class="row" id="transform-origin" data-i18n="transform-origin" hidden><span>Начало</span><div class="axes"></div></div>
    <div class="row" id="transform-spacings" hidden><span>Интервал</span><div class="axes"></div></div>
    <div id="transform-mirrors" role="group" aria-label="Зеркальное чередование" hidden><span>Зеркало</span></div>
    <div class="row">
      <label class="row" id="transform-symmetric"><input type="checkbox" id="transform-both">В обе стороны</label>
      <span id="transform-message" role="status"></span>
    </div>`;
  parent(canvas).append(root);
  $("transform-cancel").append(icon("close"));
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.id = "model-gizmo";
  svg.innerHTML = [..."XYZ"]
    .map(
      (axis, i) =>
        `<g data-handle="${i}" style="color:var(--${axis.toLowerCase()})"><line/><path/><circle r="11"/><text>${axis}</text></g>`,
    )
    .join("");
  parent(canvas).append(svg);
  return {
    svg,
    root,
    open,
    fields: axisInputs($("transform-values"), "Значение"),
    gaps: axisInputs(required($("transform-spacings").lastElementChild), "Интервал", 0, 255),
  };
}

// Only real pointer handles capture drags. The rest of the drawing surface
// remains available for orbit, pan and zoom while a draft is active.
export function manipulation({
  canvas,
  camera,
  getSession,
  getProject,
  getMode,
  getTool,
  getColor,
  brush,
  refresh,
  redraw,
  status,
}: Context) {
  const { svg, root, open, fields, gaps } = buildUI(canvas);
  const kind = select("transform-kind"),
    direction = select("box-direction"),
    both = input("transform-both"),
    info = $("transform-message");
  const handles = [...svg.querySelectorAll<Handle>("g[data-handle]")];
  const guide = rotationGuide(canvas, camera, svg, handles, updateMessage);
  const arrows = frameGuide(canvas, svg, handles, updateMessage);
  const box = boxHandles(canvas, camera, svg, root, updateMessage);
  const frame = frameControls(root, (axis) => {
    if (draft?.kind !== "wrap") return;
    const mirror: AxisFlags = [...draft.mirror];
    mirror[axis] = !mirror[axis];
    draft.update(draft.values, draft.both, draft.gap, { mirror, origin: draft.origin });
    updateFields(true);
    remember();
  });
  let draft: Draft | null = null,
    drag: Drag | null = null,
    owner: Owner | null = null,
    changes: State[] = [],
    cursor = 0;
  function matches() {
    const p = getProject();
    return (
      !!draft &&
      !!owner &&
      p === owner.project &&
      owner.frame === p.doc.frame &&
      owner.id === p.activeId &&
      getMode() === "model" &&
      (draft.kind !== "box" ||
        (brush.gizmo &&
          getTool() === draft.source.tool &&
          (draft.source.area
            ? brush.select === "box"
            : brush.shape === "box" && (!draft.selecting || brush.select === "brush")))) &&
      draft.matches(getSession())
    );
  }
  function clear() {
    if (root.contains(document.activeElement)) canvas.focus({ preventScroll: true });
    release();
    guide.enable(false);
    arrows.enable(false);
    box.enable(false);
    frame.enable(null);
    drag = draft = owner = null;
    changes = [];
    root.hidden = true;
    svg.style.display = "none";
    document.body.classList.remove("manipulating");
    document.body.classList.remove("box-draft");
    press(open, false);
    syncHistory();
  }
  function state() {
    if (!draft) throw Error("Нет активного преобразования.");
    const item: State = {
      values: [...draft.values],
      both: draft.both,
      gap: [...draft.gap],
      origin: [...draft.origin],
    };
    if (draft.framed) {
      if (draft.kind === "box") item.direction = draft.direction;
      else item.mirror = [...draft.mirror];
    }
    return item;
  }
  function updateMessage(hover?: string) {
    if (!draft) return;
    let text = draft.message;
    if (draft.kind === "rotate" && draft.valid) {
      const target = drag?.name ?? hover;
      const angle =
        drag && "spin" in drag ? " " + Number(((drag.angle * 180) / Math.PI).toFixed(1)) + "°" : "";
      if (target) text = target + angle + " · Shift 5° · Shift+Alt 15°";
      else if (!draft.changed) text = "Кольцо — экран · Дуги — оси · Внутри — трекбол";
    } else if (draft.kind === "box") {
      const target = drag?.name ?? hover;
      if (draft.valid && target) text = target + " · Shift — в обе стороны";
    } else if (draft.framed && draft.valid && !draft.trims) {
      const target = drag?.name ?? hover;
      if (target) text = target + " · Shift — симметричный размер";
      else if (!draft.changed) text = "Стержень — размер · Наконечник — сдвиг";
    }
    if (info.textContent !== text) info.textContent = text;
  }
  function updateFields(force = false) {
    if (!draft) return;
    for (const [i, field] of fields.entries()) {
      if (force || (document.activeElement !== field && draft.valid))
        field.value = String(display(draft.values[i]));
      if (force || document.activeElement !== gaps[i]) gaps[i].value = String(draft.gap[i]);
    }
    both.checked = draft.both;
    if (draft.kind === "box") direction.value = String(draft.direction);
    frame.show(draft, force);
    updateMessage();
    info.dataset.alert = String(!draft.valid || (draft.kind !== "box" && draft.trims));
    button("transform-commit").disabled = !draft.valid || !draft.changed;
    syncHistory();
    redraw();
  }
  const display = (n: number) => (Number.isFinite(n) ? Number(n.toFixed(2)) : "");
  function remember() {
    if (!draft) return;
    const next = state();
    if (!draft.valid || JSON.stringify(next) === JSON.stringify(changes[cursor])) return;
    changes.splice(cursor + 1);
    changes.push(next);
    if (changes.length > 100) changes.shift();
    cursor = changes.length - 1;
    syncHistory();
  }
  function pending() {
    return !!draft && (!draft.valid || JSON.stringify(state()) !== JSON.stringify(changes[cursor]));
  }
  function canStep(redo: boolean) {
    if (!draft) return false;
    return redo ? cursor < changes.length - 1 : !!drag || cursor > 0 || pending();
  }
  function syncHistory() {
    const session = getSession();
    button("undo").disabled = draft ? !canStep(false) : !session.undoStack.length;
    button("redo").disabled = draft ? !canStep(true) : !session.redoStack.length;
  }
  function step(redo: boolean) {
    if (!draft || !canStep(redo) || !matches()) return false;
    if (drag) {
      rollback();
      return true;
    }
    if (!redo && !draft.valid) {
      restore(changes[cursor]);
      return true;
    }
    if (!redo && pending()) remember();
    cursor = fit(cursor + (redo ? 1 : -1), 0, changes.length - 1);
    restore(changes[cursor]);
    return true;
  }
  function begin(
    mode: ManipulationKind | "box",
    gap?: Point,
    stroke?: BoxStroke,
    combination?: CombineMode,
  ) {
    try {
      release();
      const project = getProject();
      owner = { project, frame: project.doc.frame, id: project.activeId };
      const drawing = mode === "box";
      draft = drawing
        ? new BoxDraft(required(stroke), combination)
        : new Manipulation(getSession(), mode);
      if (drawing && !matches()) throw Error("Изменилась цель кисти. Повторите протяжку.");
      if (mode === "wrap" && gap && !draft.update(draft.values, false, gap)) throw Error(draft.message);
      kind.hidden = drawing;
      direction.hidden = !drawing;
      if (!drawing) kind.value = mode;
      changes = [state()];
      cursor = 0;
      root.hidden = false;
      svg.style.display = "";
      document.body.classList.add("manipulating");
      document.body.classList.toggle("box-draft", drawing);
      press(open, !drawing);
      $("transform-symmetric").hidden = !["repeat", "scale", "resize", "wrap", "box"].includes(mode);
      $("transform-spacings").hidden = mode !== "repeat" && mode !== "wrap";
      guide.enable(mode === "rotate");
      arrows.enable(draft.framed && !drawing);
      box.enable(drawing);
      frame.enable(draft);
      const positive = draft.framed || mode === "scale" || mode === "repeat";
      for (const [i, f] of fields.entries()) {
        gaps[i].max = mode === "wrap" ? "256" : "255";
        required(parent(f).firstChild).textContent = (mode === "move" ? "Δ" : "") + "XYZ"[i];
        f.setAttribute(
          "aria-label",
          (draft.framed ? "Размер " : mode === "move" ? "Сдвиг по " : "Значение ") + "XYZ"[i],
        );
        f.title = draft.framed
          ? "Размер по " + "XYZ"[i] + " в вокселях"
          : mode === "move"
            ? "Сдвиг относительно исходного положения"
            : "";
        f.step = mode === "rotate" ? "any" : "1";
        f.min = String(mode === "rotate" ? -360 : positive ? 1 : -512);
        f.max = String(
          drawing ? draft.session.doc.size[i] : mode === "rotate" ? 360 : positive ? 256 : 512,
        );
      }
      updateFields(true);
      canvas.focus({ preventScroll: true });
      return true;
    } catch (e) {
      clear();
      status(errorText(e));
      return false;
    }
  }
  function toggle() {
    if (draft) cancel();
    else begin("move");
  }
  function cancel() {
    const drawing = draft?.kind === "box";
    clear();
    refresh();
    status(drawing ? "Правка блока отменена" : "Преобразование отменено");
  }
  async function commit() {
    if (!draft?.valid || !draft.changed) return;
    const current = draft;
    if (drag) {
      release();
      remember();
      updateFields(true);
    }
    if (
      draft.kind !== "box" &&
      draft.trims &&
      !(await promptDialog(
        "Обрезать слои?",
        "Будут удалены воксели за рамкой. Действие можно отменить.\n\nЗатронутые слои — " +
          draft.trimmed
            .slice(0, 4)
            .map((n) => "«" + n + "»")
            .join(", ") +
          (draft.trimmed.length > 4 ? " и ещё " + (draft.trimmed.length - 4) : "") +
          ".",
        [
          ["trim", "Обрезать", "primary"],
          ["cancel", "Отмена"],
        ],
      ))
    )
      return;
    if (draft !== current) return;
    const ok = matches() && draft.commit();
    clear();
    refresh();
    status(
      ok
        ? current.kind === "box"
          ? current.selecting
            ? "Выделение изменено"
            : "Блок применён"
          : "Преобразование применено"
        : "Не удалось применить преобразование",
    );
  }
  open.onclick = toggle;
  const resize = document.createElement("button");
  resize.className = "flat";
  resize.id = "resize-gizmo";
  resize.title = "Подогнать границы на сцене";
  resize.setAttribute("aria-label", resize.title);
  resize.append(icon("move"));
  $("resize").before(resize);
  resize.onclick = () => begin("resize");
  $("transform-commit").onclick = commit;
  $("transform-cancel").onclick = cancel;
  kind.onchange = () => {
    if (hasKey(kinds, kind.value)) begin(kind.value);
  };
  direction.onchange = () => {
    if (draft?.kind !== "box") return;
    draft.update(draft.values, draft.both, draft.gap, {
      origin: draft.origin,
      direction: Number(direction.value),
    });
    updateFields();
    remember();
  };
  for (const field of [...fields, ...gaps, ...frame.origins, both]) {
    field.oninput = () => {
      // Keep unedited angles at gesture precision, including near a pole.
      if (!draft) return;
      const current = draft;
      const values = mapVec3(current.values, (n, i) =>
        field !== fields[i] && display(n) === fields[i].valueAsNumber ? n : fields[i].valueAsNumber,
      );
      const gap = mapVec3(draft.gap, (_, i) => gaps[i].valueAsNumber);
      const inputs = [...fields, ...gaps];
      if (draft.framed) inputs.push(...frame.origins);
      if (!inputs.every((f) => f.value && f.validity.valid)) values[0] = NaN;
      const entered = draft.framed
        ? mapVec3(draft.origin, (_, i) => frame.origins[i].valueAsNumber)
        : null;
      const frameChange = entered?.some((n, i) => n !== current.origin[i])
        ? { origin: entered }
        : undefined;
      draft.update(values, both.checked, gap, frameChange);
      updateFields();
    };
    field.onchange = () => {
      if (draft) remember();
    };
  }
  function draw() {
    if (!draft) return;
    if (draft.kind === "box") return box.draw(draft.box);
    const { min, max } = draft.kind === "rotate" ? draft.base : draft.box;
    const center = min.map((n, i) => (n + max[i] + 1) / 2);
    const project = (p: readonly number[]) => camera.screen(p, canvas.clientWidth, canvas.clientHeight);
    const base = project(center);
    if (draft.kind === "rotate") return guide.draw(base, draft.size, draft.valid);
    const edge = draft.framed ? 24 : 16;
    const top = draft.framed
      ? canvas.clientWidth < 420
        ? 24
        : canvas.clientWidth >= 720
          ? 85
          : 57
      : 54;
    const bottom = draft.framed ? root.offsetTop - 24 : canvas.clientHeight - 104;
    for (const [i, group] of handles.entries()) {
      const end = [...center];
      end[i]++;
      const unit = sub(project(end), base),
        size = Math.hypot(...unit);
      const pos = [...center];
      pos[i] = max[i] + 1;
      const tip = project(pos),
        radius = fit(
          Math.hypot(...sub(tip, base)) + 24,
          64,
          Math.min(canvas.clientWidth, canvas.clientHeight) * 0.34,
        );
      const dx = unit[0] / (size || 1),
        dy = unit[1] / (size || 1);
      const x = fit(base[0] + dx * radius, edge, canvas.clientWidth - edge),
        y = fit(base[1] + dy * radius, top, bottom);
      const hidden = size < camera.scale * 0.07 || base[2] < -1 || base[2] > 1;
      group.style.display = hidden ? "none" : "";
      group.vector = unit;
      if (hidden) continue;
      const [line, path, dot, text] = group.children;
      set(line, { x1: base[0], y1: base[1], x2: x, y2: y });
      set(dot, { cx: x, cy: y });
      set(text, { x, y });
      if (draft.framed) arrows.arrow(i, base, x, y);
      else set(path, { d: "" });
    }
  }
  function capture(e: PointerEvent, action: Action) {
    const { group } = action;
    e.preventDefault();
    e.stopImmediatePropagation();
    canvas.focus({ preventScroll: true });
    group.setPointerCapture(e.pointerId);
    group.classList.add("active");
    if ("part" in action) group.dataset.action = action.part;
    drag = {
      angle: 0,
      id: e.pointerId,
      start: [e.clientX, e.clientY],
      initial: state(),
      ...action,
    };
  }
  function release() {
    if (!drag) return;
    const { id, group } = drag;
    drag = null;
    group.classList.remove("active");
    delete group.dataset.action;
    if (group.hasPointerCapture(id)) group.releasePointerCapture(id);
  }
  function restore(s: State) {
    if (!draft) return;
    draft.update(s.values, s.both, s.gap, s);
    updateFields(true);
  }
  function rollback() {
    if (!drag) return;
    const { initial } = drag;
    release();
    restore(initial);
  }
  for (const [axis, group] of handles.entries()) {
    group.onpointerdown = (e) => {
      if (!draft || drag || e.button !== 0) return;
      capture(e, { group, axis, vector: group.vector });
    };
  }
  // The guide is transparent to camera gestures. Only intercept a primary
  // press inside its disc. The SVG owns capture until this gesture ends.
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      if (
        !draft ||
        (!draft.framed && draft.kind !== "rotate") ||
        drag ||
        e.button !== 0 ||
        !e.isPrimary
      )
        return;
      if (!draft.values.every(Number.isFinite)) return;
      const action =
        draft.kind === "box"
          ? box.start(e)
          : draft.framed
            ? arrows.start(e)
            : guide.start(e, draft.values);
      if (!action) return;
      capture(e, action);
      if ("spin" in action) move(e);
    },
    true,
  );
  svg.onpointermove = move;
  function move(e: PointerEvent) {
    if (!draft || drag?.id !== e.pointerId) return;
    const { initial, start } = drag;
    if ("spin" in drag) {
      const { values, angle } = drag.spin(e);
      drag.angle = angle;
      const previous = draft.values;
      if (values.every((n, i) => n === previous[i])) return;
      draft.update(values);
      updateFields(true);
      return;
    }
    const { axis } = drag;
    const vector = "vector" in drag ? drag.vector : undefined;
    const d: Vec2 = [e.clientX - start[0], e.clientY - start[1]];
    const steps = vector ? dot(d, vector) / Math.max(0.001, dot(vector, vector)) : 0;
    if ("part" in drag) {
      const next =
        "boxMove" in drag
          ? drag.boxMove(initial, draft.session.doc.size, d, e.shiftKey)
          : frameDrag(initial, axis, drag.part, steps, e.shiftKey);
      if (!next) return;
      if (next.values[axis] === draft.values[axis] && next.origin[axis] === draft.origin[axis]) return;
      draft.update(next.values, initial.both, initial.gap, { origin: next.origin });
      updateFields(true);
      return;
    }
    const values: Vec3 = [...initial.values];
    const symmetric = initial.both || (e.shiftKey && ["scale", "repeat"].includes(draft.kind));
    if (draft.kind === "rotate") {
      const step = e.shiftKey ? (e.altKey ? 15 : 5) : 1;
      values[axis] += Math.round((d[0] - d[1]) / step) * step;
    } else if (draft.kind === "repeat") {
      values[axis] += Math.round(steps / (draft.size[axis] + initial.gap[axis])) * (symmetric ? 2 : 1);
    } else if (draft.kind === "shear") values[axis] += Math.round((100 * steps) / draft.size[axis]);
    else values[axis] += Math.round(steps) * (symmetric ? 2 : 1);
    values[axis] = fit(values[axis], +fields[axis].min, +fields[axis].max);
    if (values[axis] === draft.values[axis] && symmetric === draft.both) return;
    draft.update(values, symmetric, initial.gap);
    updateFields(true);
  }
  svg.onpointerup = (e) => {
    if (drag?.id !== e.pointerId) return;
    release();
    remember();
    updateFields(true);
  };
  svg.onlostpointercapture = svg.onpointercancel = (e) => {
    if (drag?.id === e.pointerId) rollback();
  };
  window.addEventListener("blur", rollback);
  window.addEventListener(
    "keydown",
    (e) => {
      if (e.defaultPrevented || document.querySelector("dialog[open]")) return;
      if (!draft) return;
      if (e.target instanceof Element && e.target.closest("#command-console")) return;
      const handled = (fn: () => void) => {
        e.preventDefault();
        e.stopImmediatePropagation();
        fn();
      };
      if (e.code === "F1") return handled(() => runFileAction("console-toggle"));
      if (e.key === "Enter" && document.getElementById("command-console")?.hidden === false)
        return handled(() => query<HTMLInputElement>($("command-console"), "input").focus());
      if (e.key === "Tab" && e.target === canvas)
        return handled(() => (draft?.kind === "box" ? direction : kind).focus({ preventScroll: true }));
      if (e.target === kind && !e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown"))
        return handled(() => {
          const index = fit(
            kind.selectedIndex + (e.key === "ArrowUp" ? -1 : 1),
            0,
            kind.options.length - 1,
          );
          if (index === kind.selectedIndex) return;
          const value = kind.options[index].value;
          if (hasKey(kinds, value)) begin(value);
          kind.focus({ preventScroll: true });
        });
      if (e.key === "Escape") return handled(cancel);
      if (e.key === "Enter") return handled(commit);
      if ((e.ctrlKey || e.metaKey) && ["KeyY", "KeyZ"].includes(e.code))
        return handled(() => step(e.shiftKey || e.code === "KeyY"));
      if (
        draft.kind === "box" &&
        !drag &&
        !e.altKey &&
        !e.ctrlKey &&
        !e.metaKey &&
        [
          "voxel",
          "box",
          "line",
          "face",
          "stamp",
          "sphere",
          "ellipse",
          "cylinder",
          "fill",
          "paint",
          "add",
          "erase",
          "pick",
          "select",
          "connected",
        ].includes(keys.match(e.code) ?? "")
      )
        return;
      if (
        !(e.target instanceof Node && root.contains(e.target)) &&
        !["Shift", "Control", "Meta", "Alt"].includes(e.key)
      )
        handled(() => {});
    },
    true,
  );
  clear();
  return {
    get active() {
      return !!draft;
    },
    get session() {
      return draft?.preview;
    },
    get guide(): Guide {
      const box = draft?.kind === "rotate" && draft.valid ? null : (draft?.box ?? null);
      return { box, hideCursor: true, cells: [] };
    },
    beginBox: (stroke: BoxStroke, mode?: CombineMode) => begin("box", undefined, stroke, mode),
    get canUndo() {
      return canStep(false);
    },
    get canRedo() {
      return canStep(true);
    },
    undo: () => step(false),
    redo: () => step(true),
    begin,
    clear,
    draw,
    render() {
      const session = getSession();
      if (draft && !matches()) clear();
      if (draft?.kind === "box" && draft.sync(brush, getColor())) updateFields();
      open.disabled =
        !!session.placement ||
        !session.editable ||
        (!session.active.volume.count && !session.selectionCount);
    },
  };
}
