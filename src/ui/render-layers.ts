import { exampleLabel } from "./i18n/examples.ts";
import type { SceneLayer, SceneNode } from "../scene/graph.ts";
import type { EditorContext } from "./context.ts";
import { Objects } from "../scene/objects.ts";
import { $, press, query } from "./controls.ts";
import { icon } from "./icons.ts";

// A world render is a view of the complete graph. Layer visibility belongs
// to that graph, independent of the last model selected in the outliner.
export function renderLayers({
  getProject,
  refresh,
  status,
}: Pick<EditorContext, "getProject" | "refresh" | "status">) {
  const root = document.createElement("section");
  root.id = "render-layers";
  root.hidden = true;
  root.setAttribute("aria-label", "Видимость слоёв сцены");
  root.innerHTML = `
    <div class="section-heading"><h2>Слои сцены <span class="rt-layer-count"></span></h2><button class="flat">Показать все</button></div>
    <div class="rt-layer-list"></div>`;
  $("inspector-right").append(root);
  const all = query<HTMLButtonElement>(root, "button"),
    total = query(root, ".rt-layer-count"),
    list = query(root, ".rt-layer-list");
  all.onclick = () => {
    if (new Objects(getProject()).visibility("layers", "all")) refresh();
  };
  let previous: SceneLayer[] | undefined, nodes: SceneNode[] | undefined;
  function row(layer: SceneLayer, count: number) {
    const b = document.createElement("button");
    b.className = "flat";
    b.dataset.id = String(layer.id);
    const label = document.createElement("span"),
      tag = document.createElement("small");
    const mark = icon("layers");
    if (layer.color != null) mark.style.color = "#" + layer.color.toString(16).padStart(6, "0");
    label.textContent = layer.name;
    label.translate = exampleLabel(layer);
    tag.textContent = String(count);
    b.append(icon(layer.visible ? "eye" : "hidden"), mark, label, tag);
    if (layer.locked) b.append(icon("lock"));
    press(b, layer.visible);
    b.title = (layer.visible ? "Скрыть " : "Показать ") + layer.name;
    b.setAttribute("aria-label", b.title);
    b.onclick = () => {
      const p = getProject();
      if (new Objects(p).layer(layer.id, { visible: !layer.visible })) {
        refresh();
        list
          .querySelector<HTMLButtonElement>('[data-id="' + layer.id + '"]')
          ?.focus({ preventScroll: true });
        status((layer.visible ? "Скрыт слой «" : "Показан слой «") + layer.name + "»");
      }
    };
    return b;
  }
  return (scene: boolean) => {
    if (!scene) return;
    const p = getProject(),
      layers = p.state.layers;
    $("layer-count").textContent = String(layers.length);
    if (root.hidden || (previous === layers && nodes === p.state.nodes)) return;
    previous = layers;
    nodes = p.state.nodes;
    total.textContent = String(layers.length);
    const counts = new Map<number, number>();
    for (const node of nodes) if (node.model) counts.set(node.layer, (counts.get(node.layer) ?? 0) + 1);
    const scroll = list.scrollTop;
    all.disabled = layers.every((layer) => layer.visible);
    list.replaceChildren(...layers.map((l) => row(l, counts.get(l.id) ?? 0)));
    list.scrollTop = scroll;
  };
}
