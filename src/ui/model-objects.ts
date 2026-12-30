import { displayName, exampleLabel } from "./i18n/examples.ts";
import type { EditorContext } from "./context.ts";
import type { SceneGraph, SceneEntry } from "../scene/graph.ts";
import type { Project } from "../scene/project.ts";
export type ModelOperation = (objects: Objects) => boolean;
type ModelOptions = Pick<EditorContext, "getProject" | "status" | "refresh" | "setMode"> & {
  openModel(id: string | null, operation?: ModelOperation): void;
};
import { Objects } from "../scene/objects.ts";
import { $, press, input } from "./controls.ts";
import { icon } from "./icons.ts";
import { askSize } from "./dialogs.ts";

// A second view of the same scene, not a second object selection. Artists can
// jump directly between models without a round trip through the world editor.
export function modelObjects({ getProject, status, refresh, openModel, setMode }: ModelOptions) {
  const root = document.createElement("section");
  root.id = "model-objects";
  root.hidden = true;
  root.setAttribute("aria-label", "Объекты сцены");
  root.innerHTML = `
    <div class="section-heading model-object-tools">
      <button class="flat" id="model-tree-world" title="Открыть мир">В мир</button>
      <span class="row">
        <button class="flat" id="model-tree-add" title="Создать объект" aria-label="Создать объект"></button>
        <button class="flat" id="model-tree-copy" title="Дублировать модель" aria-label="Дублировать модель"></button>
        <button class="flat" id="model-tree-remove" title="Удалить выбранное" aria-label="Удалить выбранное"></button>
      </span>
    </div>
    <div id="model-object-list"></div>
    <div class="row"><input type="text" id="model-object-name" maxlength="120" aria-label="Название объекта"></div>`;
  $("inspector-right").append(root);
  const list = $("model-object-list"),
    name = input("model-object-name");
  $("model-tree-world").prepend(icon("world"));
  $("model-tree-add").append(icon("plus"));
  $("model-tree-copy").append(icon("copy"));
  $("model-tree-remove").append(icon("trash"));
  $("model-tree-world").onclick = () => setMode("world");
  let previous: { graph: SceneGraph; id: string } | undefined, entries: Project | undefined;
  const collapsed = new Set<string>();
  const run = (fn: (o: Objects, p: Project) => boolean) => {
    const p = getProject();
    const done = fn(new Objects(p), p);
    if (done === false)
      status(p.linkError || "Операция недоступна. Проверьте состав выбора и блокировки.");
    refresh();
    return done;
  };
  $("model-tree-add").onclick = async () => {
    const size = await askSize("Новый объект", [16, 16, 16]);
    if (size) openModel(null, (o) => o.add(size));
  };
  // The model inspector highlights only the active object. Do not let a
  // previous world selection silently widen a copy or deletion.
  function applyToActive(action: ModelOperation) {
    openModel(null, (o) => {
      const p = getProject();
      p.select(p.active.node.id);
      return action(o);
    });
  }
  $("model-tree-copy").onclick = () => applyToActive((o) => o.duplicate(false));
  $("model-tree-remove").onclick = () => applyToActive((o) => o.remove());
  name.onchange = () => {
    const text = name.value.trim();
    if (text === displayName(getProject().active.node)) return;
    if (text) run((o, p) => o.change(p.active.node.id, { name: text }));
    else name.value = displayName(getProject().active.node);
  };
  name.onkeydown = (e) => {
    if (e.key === "Escape") name.value = displayName(getProject().active.node);
    if (["Enter", "Escape"].includes(e.key)) {
      e.stopPropagation();
      e.preventDefault();
      name.blur();
    }
  };
  function button(symbol: string, title: string, fn: (e: MouseEvent) => void) {
    const el = document.createElement("button");
    el.className = "flat";
    el.title = title;
    el.setAttribute("aria-label", title);
    el.append(icon(symbol));
    el.onclick = fn;
    return el;
  }
  function row(item: SceneEntry, uses: ReadonlyMap<string, number>) {
    const p = getProject(),
      n = item.node;
    const el = document.createElement("div"),
      group = !item.doc;
    el.className =
      "object-row" + (n.id === p.activeId ? " chosen active" : "") + (item.visible ? "" : " dim");
    el.dataset.object = n.id;
    el.style.setProperty("--depth", String(item.depth));
    const eye = button(
      n.visible ? "eye" : "hidden",
      (n.visible ? "Скрыть " : "Показать ") + n.name,
      () => run((o) => o.change(n.id, { visible: !n.visible })),
    );
    const lock = button(
      n.locked ? "lock" : "unlock",
      (n.locked ? "Разблокировать " : "Заблокировать ") + n.name,
      () => run((o) => o.change(n.id, { locked: !n.locked })),
    );
    const select = button(group ? "layers" : "cube", n.name, (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) {
        p.select(n.id, e.shiftKey ? "add" : "toggle");
        setMode("world");
        return;
      }
      if (group) {
        if (collapsed.has(n.id)) collapsed.delete(n.id);
        else collapsed.add(n.id);
        previous = undefined;
        refresh();
      } else if (item.visible && !item.locked) openModel(n.id);
      else status("Покажите объект и снимите блокировку в мире.");
    });
    select.className = "object-title";
    select.translate = exampleLabel(n);
    press(select, n.id === p.activeId);
    if (group) select.setAttribute("aria-expanded", String(!collapsed.has(n.id)));
    const title = document.createElement("span");
    title.textContent = n.name;
    select.append(title);
    const tag = document.createElement("small");
    tag.textContent = group
      ? String(item.children.length)
      : (uses.get(item.model) ?? 0) > 1
        ? "×" + uses.get(item.model)
        : "";
    select.append(tag);
    el.append(eye, select, lock);
    return el;
  }
  return () => {
    const p = getProject(),
      graph = p.graph;
    const count = $("model-object-count");
    count.textContent = String(graph.items.length);
    if (entries !== p) {
      collapsed.clear();
      entries = p;
      previous = undefined;
    }
    if (root.hidden) return;
    if (document.activeElement !== name) name.value = displayName(p.active.node);
    name.disabled = p.active.locked;
    $("model-tree-remove", "button").disabled = p.active.locked || graph.items.length === 1;
    $("model-tree-copy", "button").disabled = p.active.locked;
    if (previous?.graph === graph && previous.id === p.activeId) return;
    const scroll = list.scrollTop,
      rows: HTMLElement[] = [],
      uses = new Map<string, number>();
    for (const item of graph.items) uses.set(item.model, 1 + (uses.get(item.model) ?? 0));
    const visit = (item: SceneEntry) => {
      rows.push(row(item, uses));
      if (!collapsed.has(item.node.id))
        for (let i = item.children.length - 1; i >= 0; i--) visit(item.children[i]);
    };
    for (let i = graph.roots.length - 1; i >= 0; i--) visit(graph.roots[i]);
    list.replaceChildren(...rows);
    list.scrollTop = scroll;
    if (previous?.id !== p.activeId)
      list.querySelector(".active")?.scrollIntoView({ block: "nearest" });
    previous = { graph, id: p.activeId };
  };
}
