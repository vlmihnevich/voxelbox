import type { Objects } from "../scene/objects.ts";
import { displayName } from "./i18n/examples.ts";
import type { Project } from "../scene/project.ts";
import type { SceneEntry } from "../scene/graph.ts";
export type WorldAction = (objects: Objects, project: Project) => boolean | void;
type Menus = {
  getProject(): Project;
  refresh(): void;
  run(op: WorldAction, message?: string, fit?: boolean): void;
  paint(scope: "selection" | "layer"): void;
};
import { $, button, eventElement, input, query } from "./controls.ts";
import { icon, type IconName } from "./icons.ts";
import { shortcutLabel, shortcutAria, appleKeys } from "./shortcut-label.ts";
import { promptDialog } from "./dialogs.ts";
import { descendants } from "../scene/objects.ts";
import { fitObjects } from "../scene/fit.ts";

async function names(items: SceneEntry[]) {
  const single = items.length === 1;
  return promptDialog(
    single ? "Переименовать объект" : "Переименовать объекты",
    single
      ? "Можно изменить имя целиком или добавить текст к нему."
      : "Выбрано объектов · " +
          items.length +
          ". Оставьте общее имя пустым, чтобы сохранить разные имена.",
    [
      ["rename", "Применить", "primary"],
      ["cancel", "Отмена"],
    ],
    (form) => {
      form.classList.add("world-rename-form");
      const field = (id: string, text: string) => {
        const label = document.createElement("label");
        label.className = "row world-rename";
        label.textContent = text;
        const input = document.createElement("input");
        input.maxLength = 120;
        input.id = "world-rename-" + id;
        label.append(input);
        form.append(label);
        return input;
      };
      const name = field("name", single ? "Имя" : "Общее имя");
      const prefix = field("prefix", "Префикс"),
        suffix = field("suffix", "Суффикс");
      name.placeholder = single ? displayName(items[0].node) : "Оставить прежние";
      const example = document.createElement("output");
      example.setAttribute("aria-label", "Пример имени");
      const preview = () => {
        example.textContent = prefix.value + (name.value || displayName(items[0].node)) + suffix.value;
      };
      form.oninput = preview;
      preview();
      form.append(example);
      return () => [prefix.value, suffix.value, name.value];
    },
  );
}

type MenuGroup = [
  name: string,
  items: [
    cmd: string,
    text: string,
    glyph: IconName,
    action: string | (() => void),
    shortcut?: string,
  ][],
];
type Context = {
  name: string;
  glyph: IconName;
  info?: string;
  hide: string[];
  disable: string[];
  labels?: Record<string, string>;
};

function menu(id: string, groups: MenuGroup[], context: () => Context) {
  const trigger = button(id);
  const popup = document.createElement("div");
  popup.id = id + "-popup";
  popup.className = "popup menu world-menu";
  if (appleKeys) popup.classList.add("apple-keys");
  popup.dataset.slot = "dropdown-menu-content";
  popup.setAttribute("role", "menu");
  popup.setAttribute("aria-labelledby", trigger.id);
  popup.hidden = true;
  const caption = document.createElement("div"),
    name = document.createElement("span"),
    info = document.createElement("small");
  caption.className = "world-menu-label";
  caption.id = popup.id + "-label";
  popup.setAttribute("aria-describedby", caption.id);
  popup.append(caption);
  const controls = new Map<HTMLButtonElement, HTMLButtonElement>();
  for (const [group, items] of groups) {
    const section = document.createElement("div");
    section.setAttribute("role", "group");
    section.setAttribute("aria-label", group);
    for (const [cmd, text, glyph, action, shortcut] of items) {
      const item = document.createElement("button");
      item.type = "button";
      item.tabIndex = -1;
      item.setAttribute("role", "menuitem");
      item.dataset.slot = "dropdown-menu-item";
      item.dataset.worldAction = cmd;
      const label = document.createElement("span");
      label.textContent = text;
      item.append(icon(glyph), label);
      if (shortcut) {
        const kbd = document.createElement("kbd");
        kbd.textContent = shortcutLabel(shortcut);
        kbd.setAttribute("aria-hidden", "true");
        item.setAttribute("aria-keyshortcuts", shortcutAria(shortcut));
        item.append(kbd);
      }
      if (typeof action === "string") {
        const target = button(action);
        controls.set(item, target);
        item.onclick = () => target.click();
      } else item.onclick = action;
      section.append(item);
    }
    popup.append(section);
  }
  trigger.setAttribute("aria-haspopup", "menu");
  trigger.setAttribute("aria-controls", popup.id);
  trigger.setAttribute("aria-expanded", "false");
  document.body.append(popup);
  popup.addEventListener("panelopen", () => {
    const state = context();
    name.textContent = state.name;
    info.textContent = state.info ?? "";
    caption.replaceChildren(icon(state.glyph), name, info);
    for (const item of popup.querySelectorAll("button")) {
      const cmd = item.dataset.worldAction ?? "";
      const target = controls.get(item);
      const label = state.labels?.[cmd];
      if (label) query(item, "span").textContent = label;
      item.hidden = state.hide.includes(cmd);
      item.disabled = item.hidden || state.disable.includes(cmd) || !!target?.disabled;
    }
    popup.scrollTop = 0;
  });
  trigger.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    if (popup.hidden) trigger.click();
    const items = popup.querySelectorAll<HTMLButtonElement>("button:enabled");
    items[e.key === "ArrowDown" ? 0 : items.length - 1]?.focus();
  });
  popup.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) {
      if (e.key.length === 1) trigger.click();
      return;
    }
    // Keep scene shortcuts (including Delete and object movement) out
    // of menu navigation. Escape and vertical arrows are handled globally.
    e.stopPropagation();
    if (e.key === "Tab") {
      trigger.click();
      trigger.focus({ preventScroll: true });
    }
    if (e.key.length === 1 && e.key !== " ") {
      const items = [...popup.querySelectorAll<HTMLButtonElement>("button:enabled")];
      const start = items.findIndex((item) => item === document.activeElement) + 1;
      const ordered = [...items.slice(start), ...items.slice(0, start)];
      ordered.find((item) => item.textContent.toLowerCase().startsWith(e.key.toLowerCase()))?.focus();
    }
  });
  return (e: MouseEvent, select: () => void) => {
    e.preventDefault();
    select();
    if (popup.hidden) trigger.click();
    const { width, height } = popup.getBoundingClientRect();
    const zoom = width / popup.offsetWidth;
    const place = (point: number, viewport: number, size: number) =>
      Math.max(8, Math.min(viewport - size - 8, point)) / zoom + "px";
    popup.style.top = place(e.clientY, innerHeight, height);
    popup.style.left = place(e.clientX, innerWidth, width);
  };
}

export function worldMenus({ getProject, refresh, run, paint }: Menus) {
  const collapsed = new Set<string>();
  const visibility = (kind: "layers" | "nodes", action: "hide" | "show" | "solo" | "all") => () =>
    run((o) => o.visibility(kind, action), "Видимость не изменилась.");
  const selection = () => descendants(getProject().roots);
  function fold(action: "inactive" | "all") {
    const p = getProject(),
      selected = selection();
    collapsed.clear();
    for (const it of p.roots)
      for (let parent = it.parent; parent; parent = parent.parent) selected.add(parent.node.id);
    if (action === "inactive")
      for (const it of p.graph.byId.values())
        if (!it.doc && !selected.has(it.node.id)) collapsed.add(it.node.id);
    refresh();
  }
  const objects = menu(
    "object-menu",
    [
      [
        "Свойства",
        [
          [
            "rename",
            "Переименовать…",
            "rename",
            async () => {
              const p = getProject(),
                items = p.selected;
              if (!items.length) return;
              $("object-menu").focus({ preventScroll: true });
              const values = await names(items);
              if (values && p === getProject())
                run((o) => o.rename(...values), "Проверьте имена и замки выбранных объектов.");
            },
          ],
          ["paint", "Перекрасить выбранные", "fill", () => paint("selection")],
          [
            "fit",
            "Подогнать по вокселям",
            "focus",
            () => run((_, p) => fitObjects(p), "У моделей нет лишних полей."),
          ],
        ],
      ],
      [
        "Копии и ссылки",
        [
          ["copy", "Копировать", "copy", "world-copy", "Ctrl C"],
          ["copy-link", "Копировать ссылку", "link", "world-copy-link", "Ctrl Shift C"],
          ["paste", "Вставить", "paste", "world-paste", "Ctrl V"],
          ["detach-group", "Отделить состав", "layers", "unlink-group", "Ctrl T"],
          ["detach", "Отвязать", "unlink", "unlink", "Ctrl Shift T"],
        ],
      ],
      [
        "Видимость",
        [
          ["hide", "Скрыть выбранные", "hidden", visibility("nodes", "hide")],
          ["show", "Показать выбранные", "eye", visibility("nodes", "show")],
          ["solo", "Скрыть остальные объекты", "solo", visibility("nodes", "solo")],
          ["show-all", "Показать все объекты", "world", visibility("nodes", "all")],
        ],
      ],
      [
        "Иерархия",
        [
          [
            "sort",
            "Сортировать по имени",
            "sortName",
            () => run((o) => o.sortByName(), "Порядок не изменился. Проверьте блокировки."),
          ],
          [
            "collapse",
            "Свернуть выбранные группы",
            "chevronRight",
            () => {
              for (const id of selection())
                if (!getProject().graph.byId.get(id)?.doc) collapsed.add(id);
              refresh();
            },
          ],
          [
            "expand",
            "Раскрыть выбранные группы",
            "chevron",
            () => {
              for (const id of selection()) collapsed.delete(id);
              refresh();
            },
          ],
          ["inactive", "Свернуть невыбранные", "shrink", () => fold("inactive")],
          ["expand-all", "Раскрыть все группы", "expand", () => fold("all")],
        ],
      ],
    ],
    () => {
      const p = getProject(),
        chosen = p.selected,
        first = chosen[0];
      const hide: string[] = [],
        disable: string[] = [];
      const groups = chosen.some((it) => !it.doc);
      if (!chosen.length) disable.push("rename", "paint", "fit", "hide", "show", "solo");
      else if (!groups) {
        if (chosen.every((it) => it.node.visible)) hide.push("show");
        if (chosen.every((it) => !it.node.visible)) hide.push("hide");
      }
      if (chosen.some((it) => it.locked)) disable.push("rename", "paint", "fit");
      if (!p.leaves.some((it) => it.visible)) disable.push("paint");
      if (!groups) hide.push("expand", "collapse");
      if (!p.state.nodes.some((n) => !n.model)) hide.push("inactive", "expand-all");
      if (button("unlink").disabled) hide.push("detach");
      if (button("unlink-group").disabled) hide.push("detach-group");
      const count =
        chosen.length === 1
          ? first.doc
            ? p.graph.items.filter((it) => it.model === first.model).length
            : first.node.groupRef
              ? p.graph.groupRefs.get(first.node.groupRef)?.length
              : 0
          : 0;
      return {
        name:
          chosen.length === 1
            ? displayName(first.node)
            : chosen.length
              ? "Выбрано объектов · " + chosen.length
              : "Объекты сцены",
        glyph: chosen.length !== 1 ? "world" : first.doc ? "cube" : "layers",
        labels: {
          hide: groups ? "Скрыть с вложенными" : "Скрыть выбранные",
          show: groups ? "Показать с вложенными" : "Показать выбранные",
        },
        info: count && count > 1 ? "Связано · " + count : "",
        hide,
        disable,
      };
    },
  );
  const layers = menu(
    "scene-layer-menu",
    [
      [
        "Свойства",
        [
          [
            "rename",
            "Переименовать слой",
            "rename",
            () => {
              const field = input("scene-layer-name");
              field.focus();
              field.select();
            },
          ],
          ["select", "Выбрать объекты слоя", "marquee", "select-on-layer"],
          ["move", "Перенести выбранные сюда", "layers", "move-to-layer"],
          ["paint", "Перекрасить слой", "layer-paint", () => paint("layer")],
        ],
      ],
      [
        "Видимость",
        [
          ["hide", "Скрыть слой", "hidden", visibility("layers", "hide")],
          ["show", "Показать слой", "eye", visibility("layers", "show")],
          ["solo", "Скрыть остальные слои", "solo", visibility("layers", "solo")],
          ["show-all", "Показать все слои", "layers", visibility("layers", "all")],
        ],
      ],
      ["Порядок", [["sort", "Сортировать по имени", "sortName", "scene-sort"]]],
    ],
    () => {
      const p = getProject(),
        layer = p.state.layers.find((l) => l.id === p.layerId);
      const count = p.state.nodes.filter((n) => n.layer === p.layerId).length;
      const disable: string[] = [];
      if (!count || !layer?.visible || layer.locked) disable.push("paint");
      if (p.selected.every((it) => it.node.layer === p.layerId)) disable.push("move");
      return {
        name: layer ? displayName(layer) : "Слой сцены",
        glyph: "layers",
        info: "Объектов · " + count,
        hide: [layer?.visible ? "show" : "hide"],
        disable,
      };
    },
  );
  $("objects").oncontextmenu = (e) => {
    const id = eventElement(e).closest<HTMLElement>(".object-row")?.dataset.id;
    if (id)
      objects(e, () => {
        const p = getProject();
        if (!p.selection.has(id)) {
          p.select(id);
          refresh();
        }
      });
  };
  $("scene-layer-list").oncontextmenu = (e) => {
    const id = eventElement(e).closest<HTMLElement>(".object-row")?.dataset.id;
    if (id)
      layers(e, () => {
        getProject().layerId = Number(id);
        refresh();
      });
  };
  return collapsed;
}
