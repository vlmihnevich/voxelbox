import type { Objects } from "../scene/objects.ts";
import type { Project } from "../scene/project.ts";
import type { SceneEntry } from "../scene/graph.ts";
export type WorldAction = (objects: Objects, project: Project) => boolean | void;
type Menus = {
  getProject(): Project;
  refresh(): void;
  run(op: WorldAction, message?: string, fit?: boolean): void;
  paint(scope: "selection" | "layer"): void;
};
import { $, eventElement, input } from "./controls.ts";
import { promptDialog } from "./dialogs.ts";
import { descendants } from "../scene/objects.ts";
import { fitObjects } from "../scene/fit.ts";

async function names(items: SceneEntry[]) {
  return promptDialog(
    "Переименовать объекты",
    "Выбрано объектов " + items.length + ". Оставьте поле имени пустым, чтобы сохранить прежние имена.",
    [
      ["rename", "Применить", "primary"],
      ["cancel", "Отмена"],
    ],
    (form) => {
      const fields: HTMLInputElement[] = [];
      const example = document.createElement("p");
      example.className = "hint";
      const values = () => fields.map((f) => f.value);
      const preview = () => {
        const [prefix, suffix, name] = values();
        example.textContent = "Пример · " + prefix + (name || items[0].node.name) + suffix;
      };
      for (const [id, text] of [
        ["prefix", "Префикс"],
        ["suffix", "Суффикс"],
        ["name", "Общее имя"],
      ]) {
        const label = document.createElement("label");
        label.className = "row world-rename";
        label.textContent = text;
        const input = document.createElement("input");
        input.maxLength = 120;
        input.id = "world-rename-" + id;
        input.oninput = preview;
        label.append(input);
        form.append(label);
        fields.push(input);
      }
      preview();
      form.append(example);
      return values;
    },
  );
}

function menu(id: string, actions: [string, string, () => void][]) {
  const trigger = $(id);
  const popup = document.createElement("div");
  popup.id = id + "-popup";
  popup.className = "popup menu";
  popup.setAttribute("aria-labelledby", trigger.id);
  popup.hidden = true;
  for (const [cmd, title, action] of actions) {
    const button = document.createElement("button");
    button.dataset.worldAction = cmd;
    button.textContent = title;
    button.onclick = action;
    popup.append(button);
  }
  trigger.setAttribute("aria-controls", popup.id);
  trigger.setAttribute("aria-expanded", "false");
  document.body.append(popup);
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
  const objects = menu("object-menu", [
    ["paint", "Перекрасить выбранные", () => paint("selection")],
    ["fit", "Подогнать по вокселям", () => run((_, p) => fitObjects(p), "У моделей нет лишних полей.")],
    [
      "rename",
      "Переименовать…",
      async () => {
        const p = getProject(),
          items = p.selected;
        if (!items.length) return;
        const values = await names(items);
        if (values && p === getProject())
          run((o) => o.rename(...values), "Проверьте имена и замки выбранных объектов.");
      },
    ],
    [
      "sort",
      "По имени",
      () => run((o) => o.sortByName(), "Порядок не изменился. Проверьте блокировки."),
    ],
    [
      "collapse",
      "Свернуть выбранные группы",
      () => {
        for (const id of selection()) if (!getProject().graph.byId.get(id)?.doc) collapsed.add(id);
        refresh();
      },
    ],
    ["inactive", "Свернуть невыбранные", () => fold("inactive")],
    [
      "expand",
      "Раскрыть выбранные группы",
      () => {
        for (const id of selection()) collapsed.delete(id);
        refresh();
      },
    ],
    ["expand-all", "Раскрыть всё", () => fold("all")],
    ["hide", "Скрыть с вложенными", visibility("nodes", "hide")],
    ["show", "Показать с вложенными", visibility("nodes", "show")],
    ["solo", "Скрыть остальные объекты", visibility("nodes", "solo")],
    ["show-all", "Показать все объекты", visibility("nodes", "all")],
  ]);
  const layers = menu("scene-layer-menu", [
    [
      "rename",
      "Переименовать слой",
      () => {
        const field = input("scene-layer-name");
        field.focus();
        field.select();
      },
    ],
    ["select", "Выбрать объекты слоя", () => $("select-on-layer").click()],
    ["paint", "Перекрасить слой", () => paint("layer")],
    ["sort", "По имени", () => $("scene-sort").click()],
    ["hide", "Скрыть слой", visibility("layers", "hide")],
    ["show", "Показать слой", visibility("layers", "show")],
    ["solo", "Скрыть остальные слои", visibility("layers", "solo")],
    ["show-all", "Показать все слои", visibility("layers", "all")],
  ]);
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
