import { hasKey } from "../model/values.ts";
import type { Binding } from "./bindings.ts";
export type KeyRows = Record<string, readonly (readonly [string, string])[]>;
import { $, press, select, input, required, query } from "./controls.ts";
import { bindingLabels, keys, layouts } from "./bindings.ts";

const mac = /Mac|iPhone|iPad/.test(navigator.platform);
const symbols: Record<string, string> = {
  Minus: "−",
  Equal: "=",
  BracketLeft: "[",
  BracketRight: "]",
  Backslash: "\\",
  Semicolon: ";",
  Quote: "'",
  Backquote: "`",
};
const codeLabel = (code: string) => symbols[code] ?? code.replace(/^(Key|Digit)/, "");
const screenKey = (key: string) => (mac && !key.includes("ЛКМ") ? key.replace("Ctrl", "⌘") : key);
const aliases: Partial<Record<Binding, string>> = { add: "KeyT", erase: "KeyR", stamp: "Digit4" };
function binding(action: Binding) {
  const code = keys.get(action);
  const labels = code ? [codeLabel(code)] : [];
  if (keys.profile === "voxelbox" && aliases[action] && !keys.match(aliases[action]))
    labels.push(codeLabel(aliases[action]));
  if (action === "fit") labels.push("5");
  return labels.join(" / ");
}

function commands(list: Element, heading: string, rows: readonly (readonly [string, string])[]) {
  const section = document.createElement("section"),
    h = document.createElement("h3");
  h.textContent = heading;
  section.append(h);
  for (const [action, value] of rows) {
    if (!value) continue;
    const row = document.createElement("p"),
      kbd = document.createElement("kbd");
    kbd.textContent = screenKey(value);
    row.append(action, kbd);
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
    el.dataset.baseTitle ??= el.title.replace(/\s*\([^)]+\)$/, "");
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
}

export function keymap(dialog: HTMLDialogElement, fixed: KeyRows) {
  const list = $("key-list"),
    edit = $("binding-list"),
    search = input("key-search");
  const controls = new Map<Binding, HTMLButtonElement>();
  let listening: Binding | undefined;
  const hint = "Нажмите на клавишу, затем введите новую. Backspace снимает назначение.";
  function message(text = hint, error = false) {
    $("key-status").textContent = text;
    $("key-status").classList.toggle("warning", error);
  }
  function filter() {
    let count = 0;
    const term = search.value.trim().toLowerCase();
    const body = edit.hidden ? list : edit;
    for (const row of body.querySelectorAll("p")) {
      row.hidden = !row.textContent.toLowerCase().includes(term);
      if (!row.hidden) count++;
    }
    for (const section of list.querySelectorAll("section"))
      section.hidden = !section.querySelector("p:not([hidden])");
    $("key-empty").hidden = count !== 0;
  }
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
    row.append(title, button);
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
      names.map((name) => [bindingLabels[name], binding(name)] as const);
    commands(list, "Инструменты", subset(assigned.slice(0, 11)));
    commands(list, "Кисть и вид", subset(assigned.slice(11)));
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
      if (heading === "Выделение")
        items.push([keys.profile === "magic" ? "Снять" : "Дублировать", "Ctrl D"]);
      if (heading === "Мир") {
        if (keys.profile === "magic") items.push(["Снять выбор", "Ctrl D"]);
        else items.push(["Независимая копия", "Ctrl D"], ["Экземпляр", "Ctrl Shift D"]);
      }
      if (heading === "Вид и режимы" && keys.profile === "magic")
        items.push(["Оси кисти", "Ctrl 1 / 2 / 3"]);
      commands(list, heading, items);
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
    query(dialog, ".key-scroll").scrollTop = 0;
    filter();
  }
  $("keys-help").onclick = () => tab(false);
  $("keys-edit").onclick = () => tab(true);
  $("keys-reset").onclick = () => {
    keys.reset();
    message("Назначения профиля восстановлены");
  };
  select("key-profile").onchange = () => keys.setProfile(select("key-profile").value);
  search.oninput = filter;
  dialog.addEventListener("close", () => {
    if (dialog.open) return;
    search.value = "";
    tab(false);
  });
  window.addEventListener("voxelbox-bindings", update);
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
