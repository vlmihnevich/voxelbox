import { displayName, exampleLabel, markDefaultName } from "./i18n/examples.ts";
import type { EditorContext } from "./context.ts";
import type { WorldAction } from "./world-menus.ts";
import type { Vec3 } from "../model/volume.ts";
import type { SceneEntry, SceneNode, SceneLayer, GroupEntry } from "../scene/graph.ts";
import type { Project } from "../scene/project.ts";
import type { Objects } from "../scene/objects.ts";
import type { BooleanOperation } from "../scene/boolean.ts";
import { errorText } from "../model/values.ts";
import { lookup } from "../scene/state.ts";
type Options = Pick<EditorContext, "getProject" | "getColor" | "refresh" | "status" | "resetView"> & {
  getObjects(): Objects;
  enterModel(id?: string): void;
  chooseAll(): void;
  invert(): void;
  choose(id: string, event: MouseEvent): void;
  changeGizmo(): void;
  level(up: boolean): void;
};
type RowActions = { choose(e: MouseEvent): void; toggle(): void; lock(): void; enter?(): void };
import { icon } from "./icons.ts";
import {
  $,
  axisInputs,
  setAxes,
  press,
  input,
  select as dropdown,
  button,
  query,
  required,
  parent as parentOf,
} from "./controls.ts";
import { askSize } from "./dialogs.ts";
import { worldMenus } from "./world-menus.ts";
import { combineObjects } from "../scene/boolean.ts";
import { paintObjects } from "../scene/recolor.ts";
import { hex } from "../model/palette.ts";
import { unlocked, descendants, detachPlan } from "../scene/objects.ts";

const style = document.createElement("link");
style.rel = "stylesheet";
style.href = new URL("./world.css", import.meta.url).href;
document.head.append(style);

const action = (id: string, icon: string, title: string) =>
  `<button class="flat" id="${id}" aria-label="${title}" title="${title}"><i data-icon="${icon}"></i></button>`;
const header = (title: string, id: string, controls: [string, string, string][]) =>
  `<div class="section-heading"><h2>${title}<span id="${id}"></span></h2><div class="row">${controls
    .map((args) => action(...args))
    .join("")}</div></div>`;
const axes = (cmd: string, name: string) =>
  `<div class="world-axis-action"><span>${name}</span>${Array.from(
    "XYZ",
    (s, i) =>
      `<button data-world="${cmd}" data-axis="${i}" aria-label="${name} по ${s}" title="${name} по ${s}${cmd === "rotate" ? " на 90° · Shift в обратную сторону" : ""}">${s}</button>`,
  ).join("")}</div>`;
const template = `
  <section class="scene-tree">
    ${header("Объекты", "object-total", [
      ["add-object", "plus", "Создать объект"],
      ["object-menu", "more", "Меню объектов"],
    ])}
    <button id="leave-group" class="flat" title="Выйти из группы" hidden><i data-icon="prev"></i><span></span></button>
    <p id="group-link-info" class="hint"></p>
    <div id="objects"></div>
    <div class="row tree-actions">
      <button id="enter-model" title="Перейти к модели (Tab)"><span>В модель</span><kbd>Tab</kbd></button>
      ${action("select-objects", "marquee", "Выбрать все видимые объекты")}
      ${action("group", "merge", "Сгруппировать")}
      ${action("ungroup", "layers", "Разгруппировать")}
    </div>
  </section>
  <section class="object-details">
    ${header('<span id="object-kind">Свойства</span>', "object-count", [
      ["clone-object", "copy", "Независимая копия"],
      ["link-object", "repeat", "Связанный экземпляр"],
      ["remove-object", "trash", "Удалить объекты"],
    ])}
    <div class="row world-field"><label for="object-name">Имя</label><input type="text" maxlength="120" id="object-name" placeholder="Имя объекта" aria-label="Имя объекта"></div>
    <div class="row world-field"><label for="object-layer">Слой</label><select id="object-layer"></select></div>
  </section>
  <section class="world-transform">
    <div class="section-heading"><h2>Положение</h2><button id="gizmo-mode" class="flat" title="Сменить режим манипулятора"></button></div>
    <div id="world-xyz" class="axes"></div>
    ${axes("rotate", "Повернуть")}${axes("flip", "Отразить")}
    <div class="row segments world-placement">
      <button id="object-ground" title="Поставить основание на плоскость Z = 0"><i data-icon="ground"></i>На пол</button>
      <button id="object-reset" title="Сбросить ориентацию"><i data-icon="rotate"></i>Без поворота</button>
    </div>
    <div class="world-align">
      <h3>Выровнять</h3>
      <div class="row segments">
        <select id="align-axis" class="align-axis" aria-label="Ось выравнивания"><option value="0">X</option><option value="1">Y</option><option value="2">Z</option></select>
        <button id="align-min" title="По меньшей координате">Мин.</button>
        <button id="align-center" title="По центру объектов">Центр</button>
        <button id="align-max" title="По большей координате">Макс.</button>
      </div>
    </div>
  </section>
  <section class="world-more">
    <details id="object-structure"><summary>Иерархия и буфер обмена</summary>
      <div class="row">
        <span>Порядок</span>
        ${action("object-up", "up", "На уровень выше")}
        ${action("object-down", "down", "На уровень ниже")}
      </div>
      <div class="row segments">
        <button id="unlink" title="Отвязать объекты, включая все вложенные модели (Ctrl+Shift+T)">Отвязать</button>
        <button id="from-buffer" title="Создать отдельный объект из скопированных вокселей">Из буфера</button>
      </div>
      <div class="row segments">
        <button id="unlink-group" title="Отвязать состав группы, сохранив ссылки моделей (Ctrl+T)">Отделить состав группы</button>
      </div>
      <div class="row">
        <select id="object-parent" aria-label="Куда перенести объекты"></select>
        <button id="reparent" title="Перенести в группу с сохранением положения">Перенести</button>
      </div>
      <div class="row segments">
        <button id="world-copy" title="Скопировать (Ctrl+C)">Копировать</button>
        <button id="world-paste" title="Вставить в открытую группу (Ctrl+V)">Вставить</button>
      </div>
      <div class="row segments">
        <button id="world-copy-link" title="Скопировать как ссылку (Ctrl+Shift+C)">Как ссылку</button>
        <button id="world-copy-frame" title="Скопировать текущее состояние без анимации">Текущий кадр</button>
      </div>
      <div class="row segments">
        <button id="world-cut" title="Вырезать как ссылку (Ctrl+X)">Вырезать</button>
        <button id="world-hide" title="Скрыть или показать выбранные объекты (Ctrl+H)">Скрыть</button>
      </div>
      <div class="row segments">
        <button id="world-invert">Инверсия</button>
        <button id="world-clear">Снять выбор</button>
      </div>
    </details>
    <details id="world-tools"><summary>Трансформация и повтор</summary>
      <div class="row segments">
        <button id="copy-transform">Копировать</button>
        <button id="paste-transform">Вставить</button>
      </div>
      <div class="row segments">
        <button id="paste-position">Положение</button>
        <button id="paste-rotation">Поворот</button>
      </div>
      ${axes("reset", "Обнулить")}
      <div class="row"><span>Повтор</span>
        <select aria-label="Ось повтора" id="world-repeat-axis"><option value="0">X</option><option value="1">Y</option><option value="2">Z</option></select>
        <input type="number" id="world-repeat-count" min="2" max="64" value="2" aria-label="Число повторов">
      </div>
      <label class="row">Интервал<input type="number" id="world-spacing" min="-1024" max="1024" value="0"></label>
      <label class="row"><input type="checkbox" id="world-linked" checked>Связанные экземпляры</label>
      <div class="row segments"><button id="world-repeat" data-i18n="repeat-geometry">Повторить</button><button id="copy-current" title="Копия текущего кадра без анимации">Копия кадра</button></div>
      <p class="hint" id="world-help"></p>
    </details>
    <details id="world-boolean"><summary>Булевы операции<small></small></summary>
    <div class="row">
      <label for="bool-base">Основа</label>
      <select id="bool-base"></select>
    </div>
    <div class="row segments">
      <button id="mark-operands" title="Сохранить выбранные объекты для вычитания или замены цвета">В операнды</button>
      <button id="clear-operands">Сбросить</button>
    </div>
    <p class="hint" id="object-operands"></p>
    <label class="row"><input type="checkbox" id="keep-operands">Оставить операнды</label>
    <div class="world-pair">
      <button id="bool-union"><i data-icon="union"></i>Объединить</button><button id="bool-subtract"><i data-icon="subtract"></i>Вычесть</button>
      <button id="bool-intersect"><i data-icon="intersect"></i>Пересечение</button><button id="bool-replace"><i data-icon="pipette"></i>Заменить цвет</button>
    </div>
    <button id="bool-xor">Исключить пересечения</button>
    <p class="hint">Основа и операнды задают вычитание и замену цвета. Остальные операции используют всё выделение. Результат — модель текущего кадра.</p>
    </details>
  </section>`;
const layerTemplate = `
    ${header("Слои сцены", "scene-total", [
      ["add-scene-layer", "plus", "Добавить слой сцены"],
      ["delete-scene-layer", "trash", "Удалить слой и перенести объекты на другой"],
      ["scene-layer-menu", "more", "Меню слоёв сцены"],
    ])}
    <div id="scene-layer-list"></div>
    <div class="row"><label for="scene-layer-name">Имя</label><input type="text" id="scene-layer-name" maxlength="120" aria-label="Имя слоя сцены"><input id="scene-layer-color" type="color" aria-label="Цвет метки слоя" title="Цвет метки слоя"></div>
    <div class="row segments">
      <button id="select-on-layer">Выделить</button><button id="move-to-layer">На этот слой</button>
    </div>
    <button id="paint-world-layer" title="Изменить цвет всех занятых ячеек видимых моделей этого слоя">Перекрасить слой</button>
    <div class="row segments">
      <button id="scene-sort" class="flat">По имени</button><button id="show-all" class="flat">Показать все</button>
    </div>`;
function smallButton(symbol: string, title: string, callback: (e: MouseEvent) => void) {
  const b = document.createElement("button");
  b.className = "flat";
  b.append(icon(symbol));
  b.title = title;
  b.setAttribute("aria-label", title);
  b.onclick = callback;
  return b;
}
function rowFor(
  record: SceneNode | SceneLayer,
  kind: string,
  chosen: boolean,
  symbol: string,
  count: number | string,
  { choose, toggle, lock, enter }: RowActions,
  level = 0,
) {
  const row = document.createElement("div");
  row.className = "object-row" + (chosen ? " chosen" : "") + (record.visible ? "" : " dim");
  row.dataset.id = String(record.id);
  const select = smallButton(symbol, record.name, choose);
  select.className = "object-title";
  select.translate = exampleLabel(record);
  if ("color" in record && record.color != null)
    query<SVGSVGElement>(select, "svg").style.color = "#" + record.color.toString(16).padStart(6, "0");
  if (level) row.style.setProperty("--indent", Math.min(48, level * 16) + "px");
  press(select, chosen);
  const name = document.createElement("span");
  name.textContent = record.name;
  const badge = document.createElement("small");
  badge.textContent = String(count);
  select.append(name, badge);
  if (enter) select.ondblclick = enter;
  const eye = smallButton(
    record.visible ? "eye" : "hidden",
    (record.visible ? "Скрыть " : "Показать ") + record.name,
    toggle,
  );
  const padlock = smallButton(
    record.locked ? "lock" : "unlock",
    (record.locked ? "Разблокировать " : "Заблокировать ") + record.name,
    lock,
  );
  padlock.classList.toggle("unlocked", !record.locked);
  row.append(eye, select, padlock);
  row.dataset.kind = kind;
  return row;
}

// Scroll the tree only. Scrolling the whole inspector would move the fields
// while editing a name or switching the active object from the viewport.
function sceneList(list: HTMLElement) {
  let current: HTMLElement | undefined;
  const reveal = () => {
    if (!current || !list.clientHeight) return;
    const top = current.offsetTop;
    const bottom = top + current.offsetHeight;
    if (top < list.scrollTop) list.scrollTop = top;
    else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight;
  };
  new ResizeObserver(reveal).observe(list);
  return (rows: HTMLElement[], id: string | number | null) => {
    const scroll = list.scrollTop;
    const previous = current?.dataset.id;
    current = id == null ? undefined : rows.find((row) => row.dataset.id === String(id));
    list.replaceChildren(...rows);
    list.scrollTop = scroll;
    if (current && current.dataset.id !== previous) requestAnimationFrame(reveal);
  };
}

export function worldPanel({
  getProject,
  getObjects,
  getColor,
  refresh,
  status,
  enterModel,
  resetView,
  chooseAll,
  choose,
  invert,
  changeGizmo,
  level,
}: Options) {
  const panel = $("world-panel");
  panel.innerHTML = template;
  const details = query(panel, ".object-details"),
    position = query(panel, ".world-transform"),
    alignment = query(panel, ".world-align");
  const layers = document.createElement("section");
  layers.id = "world-layers";
  layers.innerHTML = layerTemplate;
  $("inspector-right").append(layers);
  const objectRows = sceneList($("objects"));
  const layerRows = sceneList($("scene-layer-list"));
  const xyz = axisInputs($("world-xyz"), "Мировая координата", -1048576, 1048576);
  for (const field of [input("object-name"), input("scene-layer-name"), ...xyz]) {
    let before = "";
    field.onfocus = () => {
      before = field.value;
    };
    field.onkeydown = (event) => {
      if (event.isComposing || !["Enter", "Escape"].includes(event.key)) return;
      event.preventDefault();
      if (event.key === "Escape") field.value = before;
      field.blur();
    };
  }
  const run = (op: WorldAction, message = "Операция недоступна для этих объектов", fit = false) => {
    try {
      const p = getProject();
      p.linkError = null;
      const done = op(getObjects(), p);
      if (done === false) status(p.linkError ?? message);
      else if (fit) resetView();
      refresh();
    } catch (e) {
      status(errorText(e));
    }
  };
  const bind = (id: string, op: WorldAction, message?: string, fit?: boolean) =>
    ($(id).onclick = () => run(op, message, fit));
  const collapsed = worldMenus({ getProject, refresh, run, paint });
  $("add-object").onclick = async () => {
    const size = await askSize("Новый объект", [16, 16, 16]);
    if (size) run((o) => o.add(size), "Выберите видимый незаблокированный слой", true);
  };
  bind("clone-object", (o) => o.duplicate(false));
  bind("link-object", (o) => o.duplicate(true));
  bind("remove-object", (o) => o.remove(), "В сцене должен остаться хотя бы один объект");
  bind("from-buffer", (o) => o.fromClipboard(), "Скопируйте выделение из модели", true);
  bind("group", (o) => o.group(), "Выберите объекты на одном уровне иерархии");
  bind("ungroup", (o) => o.ungroup());
  bind("unlink", (o) => o.detach(true));
  bind("unlink-group", (o) => o.detach(false));
  bind("world-copy", (o) => o.copy());
  bind("world-copy-link", (o) => o.copy(true));
  bind("world-copy-frame", (o) => o.copy(false, true));
  bind("world-paste", (o) => o.paste());
  bind("world-cut", (o) => o.copy(true) && o.remove());
  bind("world-hide", (o) => o.toggleVisible());
  bind("world-clear", (_, p) => p.selection.clear());
  bind("world-invert", () => invert());
  bind(
    "reparent",
    (o, p) => {
      const parent = dropdown("object-parent").value || null;
      if (!o.reparent(parent)) return false;
      for (
        let group = parent ? p.graph.byId.get(parent) : undefined;
        group;
        group = group.parent ?? undefined
      )
        collapsed.delete(group.node.id);
      return true;
    },
    "Выберите другую доступную группу",
  );
  bind("object-ground", (o) => o.align(2, "ground"), "Основание уже на полу");
  bind("object-reset", (o) => o.resetRotation(), "Ориентация уже сброшена");
  $("object-up").onclick = (e) => run((o) => o.reorder(1, e.shiftKey));
  $("object-down").onclick = (e) => run((o) => o.reorder(-1, e.shiftKey));
  $("object-up").title = "Выше · Shift до самого верха";
  $("object-down").title = "Ниже · Shift в самый низ";
  bind("copy-transform", (o) => o.copyTransform());
  bind("paste-transform", (o) => o.pasteTransform());
  bind("paste-position", (o) => o.pasteTransform("position"));
  bind("paste-rotation", (o) => o.pasteTransform("rotation"));
  bind("copy-current", (o) => o.duplicate(false, [2, 2, 0], true));
  bind(
    "world-repeat",
    (o) =>
      o.repeat(
        +dropdown("world-repeat-axis").value,
        input("world-repeat-count").valueAsNumber,
        input("world-spacing").valueAsNumber,
        input("world-linked").checked,
      ),
    "Проверьте число повторов, интервал и блокировки.",
    true,
  );
  $("leave-group").onclick = () => level(true);
  $("enter-model").onclick = () => level(false);
  $("select-objects").onclick = () => chooseAll();
  $("gizmo-mode").onclick = changeGizmo;
  input("object-name").onchange = () => {
    const value = input("object-name").value.trim();
    if (value === displayName(getProject().active.node)) return;
    if (value) run((o) => o.assign({ name: value }));
    else refresh();
  };
  dropdown("object-layer").onchange = () =>
    run((o) => o.assign({ layer: Number(dropdown("object-layer").value) }));
  xyz.forEach(
    (field, axis) =>
      (field.onchange = () => {
        if (!field.value || !field.validity.valid) {
          refresh();
          return;
        }
        const from = getObjects().position;
        if (!from) return;
        const delta: Vec3 = [0, 0, 0];
        delta[axis] = field.valueAsNumber - from[axis];
        run((o) => o.move(delta), "Положение не изменилось");
      }),
  );
  for (const b of panel.querySelectorAll<HTMLButtonElement>("button[data-world]"))
    b.onclick = (e) =>
      run((o) =>
        b.dataset.world === "reset"
          ? o.resetAxis(Number(b.dataset.axis))
          : o.orient(
              Number(b.dataset.axis),
              b.dataset.world === "flip" ? "flip" : "rotate",
              e.shiftKey ? -1 : 1,
            ),
      );
  const operands = new Set<string>();
  let operandProject: Project | undefined, preferredBase: string | undefined;
  $("mark-operands").onclick = () => {
    operands.clear();
    for (const it of getProject().leaves) operands.add(it.node.id);
    preferredBase = undefined;
    refresh();
    status("Теперь выберите основу для вычитания или замены цвета.");
  };
  $("clear-operands").onclick = () => {
    operands.clear();
    preferredBase = undefined;
    refresh();
  };
  dropdown("bool-base").onchange = () => {
    preferredBase = dropdown("bool-base").value;
    refresh();
  };
  function combine(op: BooleanOperation) {
    const p = getProject(),
      { magic } = getObjects();
    // The console can change selection and combine within the same stroke,
    // before the base selector has rendered the new list of objects.
    if (p !== operandProject || (op !== "subtract" && op !== "replace"))
      return combineObjects(p, op, { magic });
    const base = p.leaves.find((it) => it.node.id === preferredBase && !operands.has(it.node.id));
    return combineObjects(p, op, {
      ...(base && { baseId: base.node.id }),
      operands,
      keep: input("keep-operands").checked,
      magic,
    });
  }
  for (const op of ["union", "subtract", "intersect", "replace", "xor"] as const)
    bind(
      "bool-" + op,
      () => combine(op),
      "Проверьте видимость и блокировки объектов. Размер результата не больше 256³.",
    );
  for (const side of ["min", "center", "max"] as const)
    bind("align-" + side, (o) => o.align(+dropdown("align-axis").value, side), "Объекты уже выровнены");
  bind("add-scene-layer", (o, p) => {
    const changed = o.addLayer();
    const layer = p.state.layers.find((l) => l.id === p.layerId);
    if (changed && layer) markDefaultName(layer);
    return changed;
  });
  bind("delete-scene-layer", (o, p) => o.removeLayer(p.layerId));
  bind("scene-sort", (_, p) => {
    const layers = p.state.layers.toSorted((a, b) =>
      a.name.localeCompare(b.name, "ru", { numeric: true }),
    );
    if (layers.some((l, i) => l !== p.state.layers[i])) return p.commit({ layers });
    return;
  });
  bind("move-to-layer", (o, p) => o.assign({ layer: p.layerId }));
  function paint(scope: "selection" | "layer") {
    run((_, p) => {
      if (!paintObjects(p, getColor(), scope)) return false;
      const subject = scope === "selection" ? "Выбранные модели" : "Модели слоя";
      status(subject + " перекрашены · индекс " + getColor());
      return true;
    }, "Цвет вокселей не изменился");
  }
  $("paint-world-layer").onclick = () => paint("layer");
  bind("show-all", (_, p) => {
    if (p.state.layers.every((l) => l.visible) && p.state.nodes.every((n) => n.visible)) return;
    const show = <T extends { visible: boolean }>(item: T) =>
      item.visible ? item : { ...item, visible: true };
    return p.commit({ layers: p.state.layers.map(show), nodes: p.state.nodes.map(show) });
  });
  input("scene-layer-color").onchange = () =>
    run((o, p) =>
      o.layer(p.layerId, { color: parseInt(input("scene-layer-color").value.slice(1), 16) }),
    );
  input("scene-layer-name").onchange = () => {
    const name = input("scene-layer-name").value.trim();
    if (name) run((o, p) => o.layer(p.layerId, { name }));
    else refresh();
  };
  $("select-on-layer").onclick = () => {
    const p = getProject();
    const id = p.layerId;
    p.selection.clear();
    for (const n of p.state.nodes) if (n.layer === id) p.select(n.id, "add");
    refresh();
  };
  let prev: readonly unknown[] | undefined;
  function render(mode: "move" | "rotate") {
    const p = getProject(),
      graph = p.graph;
    $("paint-world-layer").style.setProperty("--chip", hex(p.doc.palette[getColor()]));
    const roots = p.roots,
      obj = roots[0],
      editable = !!obj && roots.every(unlocked);
    // После переноса из группы (или отмены такого переноса) выделение
    // должно оставаться доступным в дереве открытого уровня.
    let scope = p.scopeEntry;
    for (const it of roots) {
      if (!scope) break;
      const parents = new Set<GroupEntry>();
      for (let parent = it.parent; parent; parent = parent.parent) parents.add(parent);
      while (scope && !parents.has(scope)) scope = scope.parent;
    }
    p.scope = scope?.node.id ?? null;
    const selected = p.selected,
      single = selected.length === 1,
      leaves = p.leaves;
    const canCombine = leaves.length > 1 && editable && leaves.every((it) => it.visible);
    if (p !== operandProject) collapsed.clear();
    if (p !== operandProject || [...operands].some((id) => !graph.byId.get(id)?.doc)) {
      operands.clear();
      preferredBase = undefined;
      operandProject = p;
    }
    const { magic, position: origin } = getObjects();
    const bases = leaves.filter((it) => !operands.has(it.node.id));
    const preferred = bases.find((it) => it.node.id === preferredBase);
    const base = preferred ?? bases.find((it) => it.node.id === p.activeId) ?? bases[0];
    const others = operands.size
      ? [...operands].map((id) => lookup(graph.byId, id))
      : magic
        ? []
        : leaves.filter((it) => it !== base);
    const title = (it: SceneEntry) => it.node.name + " · " + it.node.id;
    function objectOption(it: SceneEntry) {
      const option = new Option(title(it), it.node.id);
      option.translate = exampleLabel(it.node);
      return option;
    }
    dropdown("bool-base").replaceChildren(...bases.map(objectOption));
    dropdown("bool-base").disabled = !base;
    if (base) dropdown("bool-base").value = base.node.id;
    if (magic && bases.length > 1) {
      dropdown("bool-base").prepend(new Option("Все основы · " + bases.length, ""));
      if (!preferred) dropdown("bool-base").value = "";
    }
    button("mark-operands").disabled = !leaves.length || !editable || leaves.some((it) => !it.visible);
    button("clear-operands").disabled = !operands.size;
    $("object-operands").textContent = !others.length
      ? magic
        ? "Для вычитания и замены отметьте резец."
        : "Выберите объекты для операции."
      : (operands.size ? "Закреплено " : "Операндов ") +
        others.length +
        " · " +
        others.slice(0, 3).map(title).join(", ") +
        (others.length > 3 ? "…" : "") +
        (!base ? ". Выберите основу." : "");
    $("object-operands").title = others.map(title).join("\n");
    query($("world-boolean"), "small").textContent = operands.size ? "± " + operands.size : "";
    $("object-total").textContent = String(graph.items.length);
    $("object-count").textContent = selected.length > 1 ? String(selected.length) : "";
    $("scene-total").textContent = String(p.state.layers.length);
    const counts = new Map<number, number>(),
      usage = new Map<string, number>();
    const placements = (it: SceneEntry) =>
      it.node.groupRef ? (graph.groupRefs.get(it.node.groupRef)?.length ?? 0) : 0;
    for (const n of p.state.nodes) counts.set(n.layer, (counts.get(n.layer) ?? 0) + 1);
    for (const it of graph.items) usage.set(it.model, (usage.get(it.model) ?? 0) + 1);
    const marker = [
      p.state,
      graph,
      p.layerId,
      p.scope,
      [...p.selection].join(","),
      [...operands].join(","),
      [...collapsed].join(","),
    ];
    if (!prev || prev.some((n, i) => n !== marker[i])) {
      const rows: HTMLElement[] = [];
      function visit(it: SceneEntry) {
        const n = it.node;
        const count = it.doc
          ? (usage.get(it.model) ?? 0) > 1
            ? "×" + usage.get(it.model)
            : ""
          : placements(it) > 1
            ? "×" + placements(it)
            : it.children.length;
        const row = rowFor(
          n,
          "object",
          p.selection.has(n.id),
          it.doc ? "cube" : "layers",
          count,
          {
            choose: (e) => choose(n.id, e),
            enter: it.doc
              ? () => enterModel(n.id)
              : () => {
                  p.enterGroup(n.id);
                  refresh();
                },
            toggle: () => run((o) => o.change(n.id, { visible: !n.visible })),
            lock: () => run((o) => o.change(n.id, { locked: !n.locked })),
          },
          it.depth,
        );
        row.classList.toggle("operand", operands.has(n.id));
        if (!it.doc) {
          if (placements(it) > 1) {
            row.dataset.linked = "true";
            query(row, "small").title = "Связанных размещений группы · " + placements(it);
          }
          const folded = collapsed.has(n.id);
          const fold = smallButton(
            folded ? "next" : "down",
            (folded ? "Раскрыть " : "Свернуть ") + n.name,
            () => {
              if (folded) collapsed.delete(n.id);
              else collapsed.add(n.id);
              refresh();
            },
          );
          fold.setAttribute("aria-expanded", String(!folded));
          required(row.firstElementChild).after(fold);
          required(row.lastElementChild).before(
            smallButton("next", "Войти в группу " + n.name, () => {
              p.enterGroup(n.id);
              refresh();
            }),
          );
        }
        rows.push(row);
        if (!collapsed.has(n.id)) it.children.toReversed().forEach(visit);
      }
      [...p.levelItems].reverse().forEach(visit);
      $("leave-group").hidden = !p.scopeEntry;
      query($("leave-group"), "span").textContent = p.scopeEntry ? displayName(p.scopeEntry.node) : "";
      objectRows(rows, single ? obj.node.id : null);
      layerRows(
        p.state.layers.map((l) =>
          rowFor(l, "layer", l.id === p.layerId, "layers", counts.get(l.id) ?? 0, {
            choose: () => {
              p.layerId = l.id;
              refresh();
            },
            toggle: () => run((o) => o.layer(l.id, { visible: !l.visible })),
            lock: () => run((o) => o.layer(l.id, { locked: !l.locked })),
          }),
        ),
        p.layerId,
      );
      dropdown("object-layer").replaceChildren(
        ...p.state.layers.map((l) => {
          const option = new Option(l.name, String(l.id));
          option.translate = exampleLabel(l);
          return option;
        }),
      );
      if (selected.some((it) => it.node.layer !== obj.node.layer)) {
        const mixed = new Option("Разные слои", "");
        mixed.disabled = true;
        dropdown("object-layer").prepend(mixed);
      }
      const excluded = descendants(roots);
      const destinations = [...graph.byId.values()].filter(
        (it) => !it.doc && it.visible && !it.locked && !excluded.has(it.node.id),
      );
      const parent = dropdown("object-parent"),
        previous = parent.value;
      parent.replaceChildren(new Option("Корень сцены", ""), ...destinations.map(objectOption));
      if (destinations.some((it) => it.node.id === previous)) parent.value = previous;
      else if (destinations.length && roots.every((it) => !it.parent)) parent.selectedIndex = 1;
      prev = marker;
    }
    const activeLayer = p.state.layers.find((l) => l.id === p.layerId);
    // F1 also invokes the fold commands when the menu is closed.
    const menu = $("object-menu-popup");
    if (menu.hidden)
      for (const b of menu.querySelectorAll("button"))
        b.disabled = ["collapse", "expand"].includes(b.dataset.worldAction ?? "") && !obj;
    if (document.activeElement !== input("object-name"))
      input("object-name").value = single ? displayName(obj.node) : "";
    if (document.activeElement !== input("scene-layer-name"))
      input("scene-layer-name").value = activeLayer ? displayName(activeLayer) : "";
    dropdown("object-layer").value = $("object-layer", "select").options[0]?.disabled
      ? ""
      : String(obj?.node.layer ?? "");
    input("object-name").disabled = !single || !editable;
    const group = single && !obj.doc;
    details.hidden = position.hidden = !obj;
    alignment.hidden = roots.length < 2;
    $("object-kind").textContent = group ? "Группа" : single ? "Свойства" : "Выбрано";
    parentOf(input("object-name")).hidden = !single;
    $("ungroup").hidden = !obj || roots.some((it) => it.doc);
    button("enter-model").disabled = !group && (!p.active?.visible || p.active.locked);
    query($("enter-model"), "span").textContent = group ? "В группу" : "В модель";
    query($("enter-model"), "kbd").hidden = group;
    $("enter-model").title = group ? "Войти в группу" : "Перейти к модели (Tab)";
    input("scene-layer-color").value =
      "#" + (activeLayer?.color ?? 0x858d9b).toString(16).padStart(6, "0");
    for (const id of ["paste-transform", "paste-position", "paste-rotation"])
      (id === "object-layer" ? dropdown(id) : button(id)).disabled =
        !editable || !getObjects().transform;
    button("copy-transform").disabled = !obj;
    button("world-repeat").disabled = button("copy-current").disabled = !editable;
    const detachable = detachPlan(p);
    const linked = roots.some((it) => placements(it) > 1);
    let source = scope;
    while (source && placements(source) < 2) source = source.parent;
    $("group-link-info").textContent = source
      ? "Изменения внутри группы видны во всех размещениях · " + placements(source)
      : linked
        ? "У связанных групп общий состав и отдельное положение."
        : "";
    button("unlink-group").disabled = !editable || !linked || roots.some((it) => it.doc);
    button("unlink").disabled = !editable || (!detachable.groups.size && !detachable.ids.size);
    button("reparent").disabled = dropdown("object-parent").disabled =
      !editable || (dropdown("object-parent").length === 1 && roots.every((it) => !it.parent));
    for (const id of ["world-copy", "world-copy-link", "world-copy-frame", "world-hide", "world-clear"])
      (id === "object-layer" ? dropdown(id) : button(id)).disabled = !obj;
    button("world-cut").disabled = !editable || leaves.length === graph.items.length;
    button("world-paste").disabled = !getObjects().clipboard || !!p.scopeEntry?.locked;
    $("world-hide").textContent = selected.some((it) => it.node.visible) ? "Скрыть" : "Показать";
    button("ungroup").disabled = !editable || roots.some((it) => it.doc);
    button("from-buffer").disabled = !p.clipboard;
    button("object-up").disabled = !single || !editable;
    button("object-down").disabled = !single || !editable;
    $("gizmo-mode").textContent = mode === "rotate" ? "Поворот 90°" : "Сдвиг";
    $("world-help").textContent =
      mode === "rotate"
        ? "Щёлкните по оси. С Shift поворот в обратную сторону."
        : "Тяните за ось или за сам объект. Shift создаёт связанный экземпляр.";
    button("delete-scene-layer").disabled = p.state.layers.length <= 1 || !!activeLayer?.locked;
    for (const id of [
      "remove-object",
      "group",
      "object-layer",
      "object-ground",
      "object-reset",
      "move-to-layer",
    ])
      (id === "object-layer" ? dropdown(id) : button(id)).disabled = !editable;
    for (const id of ["clone-object", "link-object"])
      (id === "object-layer" ? dropdown(id) : button(id)).disabled = !obj;
    for (const b of panel.querySelectorAll<HTMLButtonElement>("[data-world]")) b.disabled = !editable;
    for (const op of ["union", "xor", "intersect"]) button("bool-" + op).disabled = !canCombine;
    button("bool-subtract").disabled = button("bool-replace").disabled =
      !base?.visible || base.locked || !others.length || others.some((it) => it.locked || !it.visible);
    for (const b of panel.querySelectorAll<HTMLButtonElement | HTMLSelectElement>('[id^="align-"]'))
      b.disabled = !editable || roots.length < 2;
    setAxes(xyz, origin ?? [0, 0, 0]);
    xyz.forEach((f) => (f.disabled = !editable));
  }
  return { render, combine };
}
