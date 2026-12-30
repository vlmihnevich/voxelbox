import { locale } from "./i18n/locale.ts";
import { translate } from "./i18n/locale.ts";
import type { EditorSession } from "../editor/session.ts";
import type { BrushTool } from "../editor/brushes.ts";
import type { Point, Vec3 } from "../model/volume.ts";
import { hasKey } from "../model/values.ts";
import type { EditorContext, Refresh, Status } from "./context.ts";
import { extent, fits } from "../editor/region.ts";
import {
  $,
  axisInputs,
  setAxes,
  input,
  select,
  button,
  required,
  query,
  eventElement,
} from "./controls.ts";
import { icon } from "./icons.ts";
import { keys } from "./bindings.ts";

const dimensions = (size: Point) => size.join(" × ");

function transformationTools(
  getSession: EditorContext["getSession"],
  refresh: Refresh,
  status: Status,
) {
  const tools = $("transform-axes");
  const actions = {
    rotate: "Поворот",
    flip: "Зеркало",
  };
  const transform = (name: string, axis: number, direction = 1) => {
    const s = getSession();
    const magic = keys.profile === "magic";
    let result: boolean;
    if (name === "move") {
      const delta: Vec3 = [0, 0, 0];
      delta[axis] = direction;
      result = s.move(delta);
    } else if (name === "scale") result = s.scale(Number(select("scale").value), magic);
    else if (name === "repeat") {
      if (!input("repeat").reportValidity() || !input("repeat").value) return;
      result = s.repeat(select("repeat-axis").selectedIndex, input("repeat").valueAsNumber, magic);
    } else if (name !== "rotate" && name !== "flip") return;
    else if (s.placement) result = s.transformPlacement(axis, name, direction);
    else if (name === "rotate") result = s.rotate(axis, direction, magic);
    else result = s.flip(axis, magic);
    status(result ? "Преобразование выполнено" : "Без изменений. Проверьте границы модели и выделение");
    refresh();
  };
  for (const [action, label] of Object.entries(actions)) {
    const row = document.createElement("div");
    row.className = "row";
    const caption = document.createElement("span");
    caption.append(icon(action), label);
    row.append(caption);
    for (const [i, axis] of Array.from("XYZ").entries()) {
      const button = document.createElement("button");
      button.dataset.transform = action;
      button.dataset.axis = String(i);
      button.textContent = axis;
      button.title =
        action === "rotate"
          ? "Повернуть вокруг " + axis + " на 90° (Shift для −90°)"
          : "Отразить по " + axis;
      button.setAttribute("aria-label", button.title);
      row.append(button);
    }
    tools.append(row);
  }
  const nudge = document.createElement("div");
  nudge.className = "row nudge";
  const caption = document.createElement("span");
  caption.append(icon("move"), "Сдвиг");
  nudge.append(caption);
  for (const [i, axis] of Array.from("XYZ").entries()) {
    const pair = document.createElement("div");
    for (const dir of [-1, 1]) {
      const button = document.createElement("button");
      button.dataset.transform = "move";
      button.dataset.axis = String(i);
      button.dataset.direction = String(dir);
      button.textContent = dir < 0 ? "−" : "+";
      button.title = "Сдвинуть по " + axis + " на " + dir + " (Shift для шага 8)";
      button.setAttribute("aria-label", button.title);
      pair.append(button);
    }
    nudge.append(pair);
  }
  tools.prepend(nudge);
  const toggle = $("transform-toggle");
  let expanded = false,
    contextual = false;
  function expand(open: boolean) {
    tools.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
  }
  toggle.onclick = () => {
    expand(!!tools.hidden);
    if (!contextual) expanded = !tools.hidden;
  };
  expand(false);
  const dims = $("dimension-toggle");
  $("dimension-preview").onclick = dims.onclick = () => {
    const panel = $("dimension-body");
    dims.setAttribute("aria-expanded", String(panel.hidden));
    panel.hidden = !panel.hidden;
  };
  $("transforms").onclick = (e) => {
    const b = eventElement(e).closest<HTMLButtonElement>("button[data-transform]");
    if (!b) return;
    const { transform: name, axis, direction } = b.dataset;
    transform(
      required(name),
      Number(axis),
      name === "move" ? Number(direction) * (e.shiftKey ? 8 : 1) : e.shiftKey ? -1 : 1,
    );
  };

  const fields = axisInputs(query($("dimensions"), ".axes"), "Размер", 1, 256);
  let lastDocSize: Point | undefined;
  function resize() {
    const s = getSession();
    if (fields.some((f) => !f.reportValidity())) return;
    const size: Vec3 = [fields[0].valueAsNumber, fields[1].valueAsNumber, fields[2].valueAsNumber];
    if (size.every((n, i) => n === s.doc.size[i])) return;
    let changed = s.resize(size);
    if (!changed && confirm(translate("Новый размер обрежет воксели. Обрезать все слои?"))) {
      changed = s.resize(size, true);
      if (!changed) status("Нельзя обрезать заблокированный слой");
    }
    if (!changed) fields.forEach((input, i) => (input.value = String(s.doc.size[i])));
    else status("Размер модели изменён");
    refresh();
  }
  for (const input of fields) {
    input.required = true;
    input.onkeydown = (e) => {
      if (e.key === "Enter") {
        e.stopPropagation();
        resize();
      }
      if (e.key === "Escape") {
        e.stopPropagation();
        input.blur();
        setAxes(fields, getSession().doc.size);
      }
    };
  }
  $("resize").onclick = resize;
  $("fit").onclick = () => {
    if (!getSession().fit()) status("Без изменений. Проверьте поля и блокировку слоёв");
    else status("Границы подогнаны по содержимому");
    refresh();
  };
  $("crop").onclick = () => {
    if (!getSession().crop()) status("Обрезка не изменила модель. Проверьте блокировку слоёв");
    else status("Все слои обрезаны по выделению");
    refresh();
  };
  return (s: EditorSession, count: number) => {
    const placing = !!s.placement;
    if (contextual !== placing) {
      contextual = placing;
      expand(contextual || expanded);
    }
    $("transform-target").textContent = placing ? "Фрагмент" : s.selection ? "Выделение" : "Слой";
    $("extra-transform").hidden = placing;
    $("dimensions").hidden = placing;
    const hasData = placing || (s.selection ? count > 0 : s.active.volume.count > 0);
    const canMove =
      placing ||
      (s.selection
        ? s.editable && hasData
        : s.targets.every((l) => l.visible && !l.locked) && s.targets.some((l) => l.volume.count));
    for (const b of $("transforms").querySelectorAll<HTMLButtonElement>("button[data-transform]"))
      b.disabled = b.dataset.transform === "move" ? !canMove : !s.editable || !hasData;
    if (s.doc.size !== lastDocSize) {
      $("dimension-preview").textContent = s.doc.size.join(" × ");
      fields.forEach((input, i) => (input.value = String(s.doc.size[i])));
      lastDocSize = s.doc.size;
    }
    button("crop").disabled = !s.selection;
    button("fit").disabled = !s.doc.layers.some((l) => l.volume.count);
  };
}

export function selectionPanel(
  getSession: EditorContext["getSession"],
  getColor: EditorContext["getColor"],
  refresh: Refresh,
  status: Status = () => {},
  beginMove: () => void,
) {
  const root = $("region-panel");
  const transform = transformationTools(getSession, refresh, status);
  const fields = axisInputs(query($("placement"), ".axes"), "Угол фрагмента");
  const more = $("selection-more");
  const extra = $("selection-extra");
  function revealExtra(open: boolean) {
    extra.hidden = !open;
    more.setAttribute("aria-expanded", String(open));
    if (open) extra.scrollIntoView({ block: "nearest" });
  }
  more.onclick = () => revealExtra(!!extra.hidden);
  const valid = (s: EditorSession) =>
    s.editable && !!s.placement && fits(s.active.volume, s.placement.fragment, s.placement.origin);
  for (const [i, input] of fields.entries()) {
    input.oninput = () => {
      const p = getSession().placement;
      if (!p) return;
      // Never feed the viewport NaN while a minus sign is being typed.
      if (Number.isSafeInteger(input.valueAsNumber)) p.origin[i] = input.valueAsNumber;
      refresh();
    };
    input.onblur = () => {
      const p = getSession().placement;
      if (p) {
        input.value = String(p.origin[i]);
        refresh();
      }
    };
    input.onkeydown = (e) => {
      if (!["Enter", "Escape"].includes(e.key)) return;
      e.stopPropagation();
      e.preventDefault();
      if (e.key === "Escape") act("cancel");
      else if (!query<HTMLButtonElement>($("placement"), "[data-action=commit]").disabled)
        act("commit");
    };
  }
  for (const [i, id] of ["z0", "z1"].entries()) {
    input(id).onchange = () => {
      const s = getSession(),
        box = s.selection;
      const z = input(id).valueAsNumber;
      if (!box || box.mask) return;
      if (Number.isInteger(z) && z >= 0 && z < s.doc.size[2]) {
        const low: Vec3 = [...box.min],
          high: Vec3 = [...box.max];
        low[2] = i ? Math.min(z, low[2]) : z;
        high[2] = i ? z : Math.max(z, high[2]);
        s.selectBox(low, high);
      }
      refresh();
    };
  }
  function act(name: string) {
    const s = getSession();
    if (s.placement && !["commit", "cancel", "clear"].includes(name)) return false;
    let ok = true;
    switch (name) {
      case "all":
        ok = s.selectAll();
        break;
      case "clear":
        s.clearSelection();
        break;
      case "invert":
        s.invertSelection();
        break;
      case "grow":
        s.growSelection(1);
        break;
      case "shrink":
        s.growSelection(-1);
        break;
      case "fill":
      case "paint":
        ok = s.fill(getColor(), name === "paint");
        if (ok) status(name === "paint" ? "Выделение перекрашено" : "Область заполнена");
        break;
      case "copy":
      case "cut":
        ok = s.copy(name === "cut");
        if (ok && s.clipboard)
          status(
            (name === "copy" ? "Скопировано " : "Вырезано ") +
              s.clipboard.cells.length.toLocaleString(locale()) +
              " вокс.",
          );
        break;
      case "delete":
        ok = s.removeSelection();
        break;
      case "paste":
      case "move":
      case "duplicate":
        ok = s.beginPlacement(name);
        if (ok) status("Enter — применить, Esc — отменить");
        break;
      case "commit":
        ok = valid(s) && s.commitPlacement();
        if (ok) status("Фрагмент размещён");
        break;
      case "cancel":
        s.placement = null;
        status("Размещение отменено");
        break;
      default:
        return false;
    }
    if (!ok)
      status(
        !s.active.visible
          ? "Активный слой скрыт"
          : s.active.locked
            ? "Слой заблокирован"
            : name === "commit"
              ? "Фрагмент выходит за границы модели"
              : name === "paste" && !s.clipboard
                ? "Сначала скопируйте воксели"
                : "Нет изменений",
      );
    refresh();
    return !!ok;
  }
  root.onclick = (e) => {
    const button = eventElement(e).closest<HTMLButtonElement>("[data-action]");
    if (button?.dataset.action) act(button.dataset.action);
  };
  const strip = $("selection-strip");
  const quickActions = Array.from(
    strip.querySelectorAll<HTMLButtonElement>("[data-quick]"),
    (button) => {
      const name = required(button.dataset.quick);
      button.onclick = () => (name === "move" ? beginMove() : act(name));
      return {
        button,
        source: query<HTMLButtonElement>(root, '[data-action="' + name + '"]'),
        placement: name === "commit" || name === "cancel",
      };
    },
  );
  const clearButtons = [
    query<HTMLButtonElement>(root, "[data-action=clear]"),
    query<HTMLButtonElement>(strip, "[data-quick=clear]"),
  ];
  function labelClear() {
    const key = keys.profile === "magic" ? "Ctrl D" : "Esc";
    for (const button of clearButtons) button.title = "Снять выделение (" + key + ")";
  }
  labelClear();
  window.addEventListener("voxelbox-bindings", labelClear);
  return {
    act,
    render(s: EditorSession, tool: BrushTool) {
      const box = s.selection,
        p = s.placement;
      const count = s.selectionCount;
      transform(s, count);
      strip.hidden = !(p || box);
      root.hidden = tool !== "select" && !p && !box;
      if (root.hidden) return;
      const invalid =
        !!p &&
        (!valid(s) ||
          fields.some(
            (input) => input === document.activeElement && !Number.isSafeInteger(input.valueAsNumber),
          ));
      const info = $("region-info");
      info.dataset.invalid = String(invalid);
      info.textContent = p
        ? invalid
          ? "Проверьте координаты и границы модели"
          : dimensions(p.fragment.size)
        : s.anchor
          ? "Укажите противоположный угол"
          : box
            ? dimensions(extent(box)) + " · " + count.toLocaleString(locale()) + " вокс."
            : "Выделите воксели на активном слое";
      $("z-range").hidden = !box || !!p || !!box?.mask;
      if (box && !$("z-range").hidden) {
        input("z0").max = input("z1").max = String(s.doc.size[2] - 1);
        input("z0").value = String(box.min[2]);
        input("z1").value = String(box.max[2]);
      }
      $("placement").hidden = !p;
      $("selection-actions").hidden = !!p;
      $("selection-options").hidden = !box;
      if (p && !extra.hidden) revealExtra(false);
      if (p) setAxes(fields, p.origin);
      const allowed = {
        all: s.active.visible && s.active.volume.count,
        clear: !!(box || s.anchor),
        invert: s.active.visible && s.active.volume.count,
        grow: !!box,
        shrink: !!box,
        fill: s.editable && box,
        copy: count,
        paste: s.clipboard && s.editable,
        cancel: true,
        commit: p && !invalid,
      };
      for (const button of root.querySelectorAll<HTMLButtonElement>("button[data-action]")) {
        const action = required(button.dataset.action);
        button.disabled = !(hasKey(allowed, action) ? allowed[action] : count && s.editable);
        if (action === "clear") button.hidden = !!p;
      }
      if (!strip.hidden) {
        $("strip-info").textContent = p
          ? invalid
            ? "Вне границ"
            : p.origin.join(" · ")
          : count.toLocaleString(locale()) + " вокс.";
        strip.dataset.invalid = String(invalid);
        for (const item of quickActions) {
          item.button.hidden = item.placement !== !!p;
          item.button.disabled = item.source.disabled;
        }
      }
    },
  };
}
