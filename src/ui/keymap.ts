import { sourceAttribute } from "./i18n/locale.ts";
import { hasKey } from "../model/values.ts";
import type { Binding } from "./bindings.ts";
export type KeyRows = Record<string, readonly (readonly [string, string])[]>;
import { $, press, select, input, required, query } from "./controls.ts";
import { bindingLabels, keys, layouts } from "./bindings.ts";
import { appleKeys, shortcutAria, shortcutLabel } from "./shortcut-label.ts";

import { binding, codeLabel, aliases } from "./binding-display.ts";
import { requestHelp } from "./coach/context.ts";
import { menuCommands } from "./coach/commands.ts";
import { icon } from "./icons.ts";

const references: Record<string, string> = {
  Отменить: "undo",
  Повторить: "redo",
  Вращение: "camera-target",
  "Сдвиг камеры": "view-settings",
  Масштаб: "zoom-value",
  "Взять цвет": "pick",
  Рендер: "mode-render",
  "Перейти из модели в мир и обратно": "mode-world",
  "Сохранить / восстановить ракурс": "slot",
  "Открыть модель в мире": "enter-model",
  Манипулятор: "manipulate",
  "Выделить слой": "select-layer",
  "Снять выделение": "select-clear",
  "Отмена / снять": "select-clear",
  "Ближайший вид по оси": "views",
  "Следующая подсказка": "file-keys",
  "Предыдущая подсказка": "file-keys",
  "Поиск в руководстве": "file-keys",
  "Выбрать слои": "layers-tab",
  "Выбор слоя": "layers-tab",
  "Воспроизведение / пауза": "frame-play",
  "Записать / удалить ключ": "frame-key",
  "Сохранить копию в библиотеке": "projects",
  Группа: "group",
  Разгруппировать: "ungroup",
  Обмен: "pal-sort",
  Градиент: "pal-gradient",
  Отвязать: "unlink",
  "Поставить на пол": "object-ground",
  "Независимая копия": "clone-object",
  Экземпляр: "link-object",
  "По цвету или связности": "connected",
};
for (const [id, item] of menuCommands) references[item.name.replace(/…$/, "")] = id;
function subject(title: string, id?: string) {
  if (!id) return title;
  const link = document.createElement("button");
  link.type = "button";
  link.className = "key-topic";
  link.title = "Найти в руководстве";
  link.dataset.guide = id;
  link.setAttribute("aria-label", "В руководстве · " + title);
  link.append(title, icon("book"));
  link.onclick = () => {
    $("hotkeys", "dialog").close();
    requestHelp(id);
  };
  return link;
}
// Platform conventions for keyboard chords. Mouse gestures and alternative
// shortcuts retain the written separator rather than becoming one chord.
const chordPattern = /^(?:(?:Ctrl|Shift|Alt) )+(?:[A-Z0-9]|F\d+|Enter)$/;
function keycaps(value: string) {
  if (value === "Двойной щелчок") return [value];
  if (chordPattern.test(value)) {
    const label = shortcutLabel(value);
    if (!appleKeys) return label.split("+");
    const suffix = label.match(/F\d+$/)?.[0];
    return suffix ? [...label.slice(0, -suffix.length), suffix] : Array.from(label);
  }
  return value
    .split(" ")
    .filter((key) => key !== "+")
    .map((key) => (key === "Ctrl" && !value.includes("ЛКМ") ? shortcutLabel(key) : key));
}
function commands(
  list: Element,
  heading: string,
  rows: readonly (readonly [string, string, string?])[],
) {
  const section = document.createElement("section"),
    h = document.createElement("h3");
  h.textContent = heading;
  section.dataset.category = heading;
  section.append(h);
  for (const [action, value, reference] of rows) {
    if (!value) continue;
    const row = document.createElement("p"),
      chord = document.createElement("span");
    const caps = keycaps(value);
    const display = caps.join(appleKeys ? "" : "+");
    chord.setAttribute("aria-label", chordPattern.test(value) ? shortcutAria(value) : value);
    for (const key of caps) {
      if (key === "/") {
        chord.append(" / ");
        continue;
      }
      const cap = document.createElement("kbd");
      cap.textContent = key;
      if (key === "ЛКМ") cap.title = "Левая кнопка мыши";
      if (key === "ПКМ") cap.title = "Правая кнопка мыши";
      if (key === "СКМ") cap.title = "Средняя кнопка мыши";
      chord.append(cap);
    }
    if (action === "Масштаб" && heading === "Работа мышью") row.dataset.i18n = "zoom-value";
    row.dataset.search = [action, display, value, caps.join(" ")].join(" ");
    row.append(
      subject(
        action,
        reference ?? (action === "Группа" && heading === "Палитра" ? "pal-select" : references[action]),
      ),
      chord,
    );
    section.append(row);
  }
  list.append(section);
}

function hints() {
  const tool = (el: HTMLElement | null, name?: string) => {
    if (!el || !name || !hasKey(bindingLabels, name)) return;
    const code =
      keys.get(name) ||
      (keys.profile === "voxelbox" && aliases[name] && !keys.match(aliases[name]) ? aliases[name] : "");
    const label = el.querySelector("kbd");
    if (label) {
      label.hidden = !code;
      label.textContent = codeLabel(code);
    }
    el.dataset.baseTitle ??= sourceAttribute(el, "title").replace(/\s*\([^)]+\)$/, "");
    const display = binding(name);
    el.title = el.dataset.baseTitle + (display ? " (" + display + ")" : "");
    if (code) el.setAttribute("aria-keyshortcuts", codeLabel(code));
    else el.removeAttribute("aria-keyshortcuts");
  };
  for (const b of document.querySelectorAll<HTMLElement>("#tools [data-tool]")) tool(b, b.dataset.tool);
  for (const b of document.querySelectorAll<HTMLElement>("#brushes [data-brush]"))
    tool(b, b.dataset.brush);
  for (const b of document.querySelectorAll<HTMLElement>("#mirror [data-mirror]"))
    tool(b, "mirror" + b.dataset.mirror?.toUpperCase());
  tool($("reset"), "fit");
  tool($("projection"), "projection");
  tool(document.querySelector('[data-select="connected"]'), "connected");
  const clear = keys.profile === "magic" ? "Mod D" : "Escape";
  for (const target of document.querySelectorAll<HTMLElement>(
    '[data-quick="clear"], #selection-actions [data-action="clear"], button[data-action="clear"]',
  )) {
    target.title = "Снять выделение (" + shortcutLabel(clear) + ")";
    target.setAttribute("aria-keyshortcuts", shortcutAria(clear));
  }
  for (const [id, keys] of [
    ["undo", "Mod Z"],
    ["redo", "Mod Shift Z"],
    ["save", "Mod S"],
  ]) {
    const target = $(id);
    target.title = sourceAttribute(target, "aria-label") + " (" + shortcutLabel(keys) + ")";
    target.setAttribute("aria-keyshortcuts", shortcutAria(keys));
  }
}

export function keymap(dialog: HTMLDialogElement, fixed: KeyRows) {
  const list = $("key-list"),
    edit = $("binding-list"),
    search = input("key-search"),
    categories = $("key-categories"),
    category = select("key-category"),
    scroll = query(dialog, ".key-scroll");
  const controls = new Map<Binding, HTMLButtonElement>();
  let listening: Binding | undefined;
  const hint = "Выберите команду и нажмите новую клавишу. Backspace снимает назначение.";
  function message(text = hint, error = false) {
    $("key-status").textContent = text;
    $("key-status").classList.toggle("warning", error);
  }
  function filter() {
    const term = search.value.toLowerCase().replaceAll("+", " ").trim().replace(/\s+/g, " ");
    const searching = term.length > 0;
    categories.hidden = category.hidden = searching || !edit.hidden;
    let count = 0;
    const body = edit.hidden ? list : edit;
    for (const row of body.querySelectorAll("p")) {
      const text = [row.dataset.search, row.textContent]
        .join(" ")
        .toLowerCase()
        .replace(/\s*\+\s*/g, " ");
      // Match a chord as whole keys. "Ctrl S" must not also match "Ctrl Shift".
      row.hidden = /^(ctrl|⌘|alt|shift) /.test(term)
        ? !(" " + text + " ").includes(" " + term + " ")
        : !text.includes(term);
      if (!row.hidden) count++;
    }
    for (const section of list.querySelectorAll("section"))
      section.hidden = searching
        ? !section.querySelector("p:not([hidden])")
        : section.dataset.category !== category.value;
    for (const button of categories.querySelectorAll("button"))
      press(button, button.value === category.value);
    $("key-empty").hidden = count !== 0;
  }
  function browse() {
    scroll.scrollTop = 0;
    filter();
  }
  category.onchange = browse;
  function displayButton(action: Binding) {
    const b = required(controls.get(action), action),
      value = keys.get(action);
    b.textContent = listening === action ? "…" : value ? codeLabel(value) : "—";
    b.classList.toggle("custom", value !== (layouts[keys.profile][action] ?? ""));
    b.classList.toggle("listening", listening === action);
  }
  function cancel() {
    if (listening) {
      const name = listening;
      listening = undefined;
      displayButton(name);
    }
    message();
  }
  for (const [action, title] of Object.entries(bindingLabels)) {
    if (!hasKey(bindingLabels, action)) continue;
    const row = document.createElement("p"),
      button = document.createElement("button");
    button.dataset.binding = action;
    button.setAttribute("aria-label", "Клавиша · " + title);
    button.onclick = () => {
      cancel();
      listening = action;
      displayButton(action);
      message("«" + title + "» · Нажмите одну клавишу. Esc — отмена");
    };
    button.onblur = () => {
      if (listening === action) cancel();
    };
    row.append(subject(title, action), button);
    edit.append(row);
    controls.set(action, button);
  }
  function update() {
    cancel();
    hints();
    select("key-profile").value = keys.profile;
    list.replaceChildren();
    const assigned = [...controls.keys()].filter((name) => binding(name));
    const subset = (names: Binding[]) =>
      names.map(
        (name) =>
          [
            name === "connected" && keys.profile === "magic"
              ? "По цвету или связности"
              : bindingLabels[name],
            binding(name),
            name,
          ] as const,
      );
    const tools: Binding[] = [
      "add",
      "erase",
      "paint",
      "pick",
      "select",
      "connected",
      "voxel",
      "line",
      "box",
      "face",
      "sphere",
      "ellipse",
      "cylinder",
      "stamp",
      "fill",
    ];
    commands(list, "Инструменты", subset(assigned.filter((key) => tools.includes(key))));
    commands(list, "Кисть и вид", subset(assigned.filter((key) => !tools.includes(key))));
    for (const [heading, rows] of Object.entries(fixed)) {
      const items = rows.map(([a, b]): [string, string] => [a, b]);
      if (heading === "Работа мышью" && keys.profile === "magic") {
        for (const row of items) if (row[1] === "X + ЛКМ") row[1] = "K + ЛКМ";
        items.push(["Центр вращения", "X + ЛКМ"]);
      }
      if (heading === "Работа мышью") items.push(["Сдвиг по нормали", "Ctrl Shift Alt + ЛКМ"]);
      if (heading === "Шкала времени" && keys.profile === "magic")
        for (const row of items) if (row[1] === "K") row[1] = "F5";
      if (heading === "Штамп и маски" && keys.profile === "magic")
        for (const row of items) if (row[1] === "9 / 0") row[0] = "Поворот вокруг X";
      if (heading === "Выделение") {
        if (keys.profile === "magic") {
          for (const row of items) if (row[1] === "Esc") row[0] = "Отменить текущий жест";
          items.push(["Снять выделение", "Ctrl D"]);
        } else items.push(["Дублировать", "Ctrl D"]);
      }
      if (heading === "Мир") {
        if (keys.profile === "magic") items.push(["Снять выбор", "Ctrl D"]);
        else items.push(["Независимая копия", "Ctrl D"], ["Экземпляр", "Ctrl Shift D"]);
      }
      if (heading === "Вид и режимы" && keys.profile === "magic")
        items.push(["Оси кисти", "Ctrl 1 / 2 / 3"]);
      commands(list, heading, items);
    }
    const previous = category.value;
    categories.replaceChildren();
    category.replaceChildren();
    for (const section of list.querySelectorAll("section")) {
      const name = section.dataset.category;
      if (!name || !section.querySelector("p")) continue;
      const button = document.createElement("button");
      button.textContent = button.value = name;
      button.setAttribute("aria-controls", list.id);
      button.onclick = () => {
        category.value = name;
        browse();
      };
      categories.append(button);
      category.add(new Option(name, name, false, previous === name));
    }
    for (const action of controls.keys()) displayButton(action);
    filter();
  }
  function tab(editing: boolean) {
    cancel();
    list.hidden = editing;
    edit.hidden = $("key-settings-hint").hidden = !editing;
    press($("keys-help"), !editing);
    press($("keys-edit"), editing);
    browse();
  }
  $("keys-help").onclick = () => tab(false);
  $("keys-edit").onclick = () => tab(true);
  $("keys-reset").onclick = () => {
    keys.reset();
    message("Назначения профиля восстановлены");
  };
  select("key-profile").onchange = () => keys.setProfile(select("key-profile").value);
  search.oninput = browse;
  dialog.addEventListener("close", () => {
    if (dialog.open) return;
    search.value = "";
    tab(false);
  });
  window.addEventListener("voxelbox-bindings", update);
  window.addEventListener("voxelbox-localized", filter);
  window.addEventListener(
    "keydown",
    (e) => {
      if (!dialog.open || !listening) return;
      if (e.key === "Tab") {
        cancel();
        return;
      }
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.key === "Escape") return cancel();
      if (e.repeat || ["Meta", "Shift", "Alt", "Control"].includes(e.key)) return;
      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey)
        return message("Назначьте одну клавишу без модификаторов", true);
      const code = ["Backspace", "Delete"].includes(e.key) ? "" : e.code;
      const action = listening,
        conflict = keys.match(code);
      if (conflict && action !== conflict)
        return message("Эта клавиша уже назначена команде «" + bindingLabels[conflict] + "»", true);
      if (!keys.set(action, code))
        return message("Клавиша зарезервирована. Выберите букву, цифру 1–4 или знак.", true);
      message(bindingLabels[action] + (code ? " · " + codeLabel(code) : " · Назначение снято"));
    },
    true,
  );
  update();
}
