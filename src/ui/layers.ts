import { displayName, exampleLabel, markDefaultName } from "./i18n/examples.ts";
import { locale } from "./i18n/locale.ts";
import type { EditorContext, Status, Refresh } from "./context.ts";
import type { EditorSession } from "../editor/session.ts";
import type { Layer } from "../model/document.ts";
import { hex } from "../model/palette.ts";
import { $, press, input, button, parent, required } from "./controls.ts";
import { icon } from "./icons.ts";
import { layerPreviews } from "./layer-previews.ts";

function layerUnit(n: number) {
  const form = new Intl.PluralRules(locale()).select(n);
  return form === "one" ? "слой" : form === "few" ? "слоя" : "слоёв";
}
function actionName(button: HTMLElement, label: string) {
  if (button.getAttribute("aria-label") === label) return;
  button.title = label;
  button.setAttribute("aria-label", label);
}

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  parent?: HTMLElement,
) {
  const node = document.createElement(tag);
  node.className = className;
  parent?.append(node);
  return node;
}

function toggleButton(
  button: HTMLButtonElement,
  label: string,
  glyph: "eye" | "hidden" | "lock" | "unlock",
  pressed: boolean,
) {
  if (button.dataset.glyph !== glyph) {
    button.replaceChildren(icon(glyph));
    button.dataset.glyph = glyph;
  }
  if (button.title !== label) {
    button.title = label;
    button.setAttribute("aria-label", label);
  }
  press(button, pressed);
}

export function layerPanel(
  getSession: EditorContext["getSession"],
  refresh: Refresh,
  getColor: EditorContext["getColor"],
  chooseTool: EditorContext["chooseTool"],
  status: Status = () => {},
) {
  const list = $("layer-list"),
    name = input("layer-name");
  const rows = new WeakMap<Layer, ReturnType<typeof layerRow>>();
  const previews = layerPreviews(list);
  const editable = (l?: Layer) => l?.visible && !l.locked;
  let previous: Layer | undefined,
    lastOrder: Layer[] | undefined,
    drag: { layer: Layer; delta: number } | null = null,
    indicator: HTMLElement | null = null,
    conflict: { revision: number; targets: Layer[] } | null = null;
  function revealActive() {
    const row = previous && rows.get(previous)?.row;
    if (!row || !list.clientHeight) return;
    const outer = list.getBoundingClientRect(),
      inner = row.getBoundingClientRect();
    if (inner.bottom > outer.bottom || inner.top < outer.top) row.scrollIntoView({ block: "nearest" });
  }
  // Preserve native scrolling and its drag target. Platforms that conceal
  // their scrollbar get a passive indication of the current visible range.
  function markScroll() {
    const area = list.clientHeight;
    const total = list.scrollHeight;
    const needed = total > area && area && list.clientWidth === list.offsetWidth;
    const size = needed ? Math.max(10, ((area - 4) * area) / total) : 0;
    const top = needed ? 2 + ((area - size - 4) * list.scrollTop) / (total - area) : 0;
    const host = parent(list);
    host.style.setProperty("--scroll-size", size + "px");
    host.style.setProperty("--scroll-position", top + "px");
  }
  list.addEventListener("scroll", markScroll);
  // Fill the available space with whole rows. A context change can alter
  // the list height even when the window itself is unchanged.
  function fitRows() {
    const height = list.clientHeight;
    if (!height || !list.childElementCount) return;
    const min = parseFloat(getComputedStyle(list).getPropertyValue("--row-size"));
    const capacity = Math.max(1, Math.floor(height / min));
    const row =
      capacity >= list.childElementCount
        ? Math.min(Math.max(36, min), height / list.childElementCount)
        : height / capacity;
    list.style.setProperty("--row-height", row + "px");
    revealActive();
    markScroll();
  }
  new ResizeObserver(fitRows).observe(list);
  function run(action: (s: EditorSession) => boolean) {
    const result = action(getSession());
    refresh();
    return result;
  }
  $("add-layer").onclick = () =>
    run((s) => {
      if (!s.addLayer()) return false;
      markDefaultName(s.active);
      return true;
    });
  $("clone-layer").onclick = () => run((s) => s.addLayer(true));
  $("remove-layer").onclick = () => run((s) => s.removeLayer());
  $("raise").onclick = () => run((s) => s.reorder(1));
  $("lower").onclick = () => run((s) => s.reorder(-1));
  $("merge-layer").onclick = () => {
    const s = getSession();
    if (s.mergeLayers()) status("Слои объединены. Видимые цвета сохранены.");
    else {
      if (s.mergeError) conflict = { revision: s.doc.revision, targets: s.targets };
      status(s.mergeError ?? "Выберите видимые слои без блокировки.");
    }
    refresh();
  };
  $("solo-layer").onclick = () => run((s) => s.solo());
  $("paint-layer").onclick = () => {
    const n = getSession().targets.length;
    const ok = run((s) => s.recolorLayer(getColor()));
    status(
      ok
        ? n === 1
          ? "Слой перекрашен целиком"
          : "Перекрашено слоёв · " + n
        : "Цвет вокселей не изменился",
    );
  };
  $("select-layer").onclick = () => {
    chooseTool("select");
    run((s) => s.selectAll());
    status("Выбраны воксели слоя «" + getSession().active.name + "»");
  };
  name.onchange = () => {
    if (name.value !== displayName(getSession().active)) run((s) => s.rename(name.value));
    name.value = displayName(getSession().active);
  };
  // Popup Escape runs in the capture phase, before the input's own listener.
  $("layer-menu").addEventListener("panelcancel", () => {
    name.value = displayName(getSession().active);
  });
  name.onkeydown = (e) => {
    if (e.key === "Escape") name.value = displayName(getSession().active);
    if (e.key === "Enter" || e.key === "Escape") {
      e.stopPropagation();
      name.blur();
      if (!$("layer-menu").hidden) $("layer-more").click();
    }
  };

  function clearIndicator() {
    indicator?.classList.remove("drop-above", "drop-below");
    indicator = null;
  }
  // Reorder once on drop. Moving across other rows never writes to history.
  function draggableRow(row: HTMLElement, button: HTMLButtonElement, layer: Layer) {
    button.ondragstart = (e) => {
      const s = getSession();
      if (!s.selectedLayers.has(layer)) run((s) => s.selectLayer(layer));
      if (s.targets.some((l) => l.locked)) return e.preventDefault();
      if (!e.dataTransfer) return;
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", layer.name);
      drag = { layer, delta: 0 };
    };
    row.ondragover = (e) => {
      if (!drag) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
      clearIndicator();
      const { layers } = getSession().doc;
      const source = layers.indexOf(drag.layer),
        target = layers.indexOf(layer);
      const rect = row.getBoundingClientRect();
      const above = e.clientY < rect.y + rect.height / 2;
      const insertion = target + Number(above);
      drag.delta = insertion - source - Number(insertion > source);
      if (!drag.delta) return;
      indicator = row;
      row.classList.add(above ? "drop-above" : "drop-below");
    };
    row.ondragleave = (e) => {
      if (!(e.relatedTarget instanceof Node) || !row.contains(e.relatedTarget)) clearIndicator();
    };
    row.ondrop = (e) => {
      if (!drag) return;
      e.preventDefault();
      const { delta } = drag;
      drag = null;
      clearIndicator();
      if (delta && !run((s) => s.reorder(delta))) status("Группа выходит за границы списка слоёв");
    };
    button.ondragend = () => {
      drag = null;
      clearIndicator();
    };
  }

  function layerRow(layer: Layer) {
    const row = element("div", "layer-row");
    const eye = element("button", "eye", row);
    const select = element("button", "layer-select", row);
    const sample = element("span", "sample", select);
    const canvas = element("canvas", "layer-preview", sample);
    previews.watch(canvas, layer);
    const label = element("span", "name", select);
    const size = element("span", "layer-size", select);
    const lock = element("button", "lock", row);
    eye.onclick = (e) => run((s) => (e.altKey ? s.solo(layer) : s.toggle(layer)));
    lock.onclick = () => run((s) => s.lock(layer));
    let toggleClick = false;
    select.oncontextmenu = (e) => {
      if (e.ctrlKey) e.preventDefault();
    };
    select.onpointerdown = () => {
      toggleClick = false;
    };
    select.onpointerup = (e) => {
      if (!e.ctrlKey || e.shiftKey || e.button !== 0 || drag) return;
      toggleClick = true;
      run((s) => s.selectLayer(layer, "toggle"));
    };
    select.onclick = (e) => {
      if (toggleClick && e.detail) return;
      const mode = e.shiftKey ? "range" : e.ctrlKey || e.metaKey ? "toggle" : "replace";
      run((s) => s.selectLayer(layer, mode));
    };
    select.ondblclick = () => {
      if ($("layer-menu").hidden) $("layer-more").click();
      name.select();
    };
    draggableRow(row, select, layer);
    let lastLocale = "";
    let revision: number | undefined;
    function update(s: EditorSession) {
      const picked = s.selectedLayers.has(layer);
      row.classList.toggle("active", layer === s.active);
      row.classList.toggle("selected", picked);
      row.classList.toggle("invisible", !layer.visible);
      press(select, picked);
      if (revision === s.doc.revision && lastLocale === locale()) return;
      lastLocale = locale();
      label.translate = select.translate = exampleLabel(layer);
      revision = s.doc.revision;
      label.textContent = layer.name;
      select.title =
        layer.name +
        " · " +
        layer.volume.count.toLocaleString(locale()) +
        " вокс. · Двойной щелчок для переименования";
      select.setAttribute("aria-label", layer.name);
      select.draggable = !layer.locked;
      const count = layer.volume.count;
      size.textContent = count.toLocaleString(locale());
      size.title = "Вокселей на слое";
      // A representative colour, independent of the visibility of other layers.
      const first = layer.volume.occupied().next().value;
      sample.style.backgroundColor = first ? hex(s.doc.palette[first[3]]) : "transparent";
      sample.classList.toggle("empty", !first);
      previews.update(canvas, s.doc.palette);
      toggleButton(
        eye,
        (layer.visible ? "Скрыть " : "Показать ") + layer.name,
        layer.visible ? "eye" : "hidden",
        layer.visible,
      );
      toggleButton(
        lock,
        (layer.locked ? "Разблокировать " : "Заблокировать ") + layer.name,
        layer.locked ? "lock" : "unlock",
        layer.locked,
      );
    }
    return { row, update };
  }

  return (s: EditorSession) => {
    const { layers } = s.doc,
      targets = s.targets;
    const orderChanged = lastOrder !== layers;
    for (const l of layers) {
      let row = rows.get(l);
      if (!row) {
        row = layerRow(l);
        rows.set(l, row);
      }
      row.update(s);
    }
    if (orderChanged) {
      list.replaceChildren(...layers.toReversed().map((l) => required(rows.get(l)).row));
      previews.reset();
      lastOrder = layers;
    }
    const reveal = previous !== s.active || orderChanged;
    if (previous !== s.active || document.activeElement !== name) name.value = displayName(s.active);
    previous = s.active;
    if (orderChanged) fitRows();
    else if (reveal) revealActive();
    $("layer-count").textContent =
      targets.length > 1 ? targets.length + " / " + layers.length : String(layers.length);
    const fixed = targets.some((l) => l.locked);
    const blocked = !targets.every(editable);
    button("remove-layer").disabled = fixed || layers.length === targets.length;
    button("raise").disabled = fixed || targets.at(-1) === layers.at(-1);
    button("lower").disabled = fixed || targets[0] === layers[0];
    button("merge-layer").disabled =
      blocked || (targets.length === 1 && !editable(layers[layers.indexOf(s.active) - 1]));
    button("solo-layer").disabled = layers.length === 1;
    press($("solo-layer"), s.active === s.soloLayer);
    button("paint-layer").disabled = blocked || !targets.some((l) => l.volume.count);
    button("select-layer").disabled = !s.active.visible || !s.active.volume.count;
    const label = targets.length === 1 ? "Весь слой" : targets.length + " " + layerUnit(targets.length);
    const action = $("paint-layer");
    const title = required(action.lastElementChild);
    if (title.textContent !== label) title.textContent = label;
    actionName(
      action,
      (targets.length === 1
        ? "Перекрасить весь слой «" + s.active.name + "»"
        : "Перекрасить " + label + " целиком") +
        (s.selection ? " · включая воксели вне выделения" : ""),
    );
    actionName($("select-layer"), "Выделить воксели слоя «" + s.active.name + "»");
    const warning = $("layer-warning");
    if (
      conflict &&
      (s.doc.revision !== conflict.revision ||
        targets.length !== conflict.targets.length ||
        targets.some((l, i) => l !== conflict?.targets[i]))
    )
      conflict = null;
    warning.hidden = !blocked && !conflict;
    warning.textContent = !s.active.visible
      ? "Активный слой скрыт"
      : s.active.locked
        ? "Активный слой заблокирован"
        : blocked
          ? "В группе есть скрытые или заблокированные слои"
          : conflict
            ? s.mergeError
            : "";
  };
}
