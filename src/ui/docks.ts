import type { EditorContext, Refresh, Mode } from "./context.ts";
import { $, press, query } from "./controls.ts";
import { icon } from "./icons.ts";
import { renderLayers } from "./render-layers.ts";

// The same palette, ranges, keyboard focus and selection serve all modes.
// Attach the two disclosure buttons only while editing materials.
function materialPalette() {
  const palette = $("palette");
  const heading = query(palette, ":scope > .section-heading h2");
  function disclosure(id: string, controls: string, expanded: boolean) {
    const button = document.createElement("button");
    button.id = id;
    button.type = "button";
    button.setAttribute("aria-controls", controls);
    button.setAttribute("aria-expanded", String(expanded));
    button.onclick = () => {
      const open = button.getAttribute("aria-expanded") !== "true";
      button.setAttribute("aria-expanded", String(open));
      if (open) $(controls).scrollIntoView({ block: "nearest" });
    };
    return button;
  }
  const colors = disclosure("rt-palette-toggle", "swatches", true);
  const channels = disclosure("rt-channels-toggle", "color-strip", false);
  channels.textContent = "HSV";
  channels.title = "Оттенок, насыщенность и яркость";
  channels.setAttribute("aria-label", "Каналы HSV");
  return (render: boolean) => {
    if (render === colors.isConnected) return;
    if (render) {
      colors.append(...heading.childNodes);
      heading.append(colors);
      query(palette, ".color-row label").before(channels);
    } else {
      colors.replaceWith(...colors.childNodes);
      channels.remove();
    }
  };
}

// A tool, its bindings and its pressed state always belong to the same node.
// Only the host changes when the strip moves below a touch viewport.
export function workspaceDocks(
  { getMode, refresh, isWorld, getProject, status }: EditorContext,
  showTools: Refresh,
) {
  const model = $("toolbox");
  const world = query($("world-modes"), ".row");
  const scenePanel = $("world-panel");
  // These commands are at the end of the inspector. Expanding with a mouse
  // or Enter should expose the controls without losing sight of the heading.
  scenePanel.addEventListener(
    "toggle",
    (event) => {
      const section = event.target;
      if (!(section instanceof HTMLDetailsElement) || !section.matches(".world-more > details[open]"))
        return;
      const tall = section.getBoundingClientRect().height > scenePanel.getBoundingClientRect().height;
      section.scrollIntoView({ block: tall ? "start" : "nearest" });
    },
    true,
  );
  const geometry = $("rail-geometry");
  const desktop = matchMedia("(min-width: 991px)");
  const sceneLayers = renderLayers({ getProject, status, refresh });
  const resize = $("resize-gizmo");
  const manipulate = $("manipulate");
  resize.replaceChildren(icon("resize"));
  world.id = "world-actions";
  for (const button of world.children)
    button.setAttribute("aria-label", (button.textContent ?? "").trim());
  $("world-library").title = "Библиотека штампов";
  $("world-library").setAttribute("aria-label", "Библиотека штампов");
  $("world-library").className = "flat";
  $("object-menu").before($("world-library"));
  for (const [id, symbol] of [
    ["fx-filters", "filter"],
    ["fx-generators", "mesh"],
    ["fx-shaders", "terminal"],
  ]) {
    query($(id), "summary").prepend(icon(symbol));
  }

  function dock() {
    if (desktop.matches) {
      geometry.before(model, world);
      geometry.append(manipulate, resize);
    } else {
      $("inspector").prepend(model);
      $("world-modes").prepend(world);
      $("transform-target").after(manipulate);
      $("dimension-preview").after(resize);
    }
  }
  dock();
  desktop.addEventListener("change", dock);
  model.addEventListener("click", showTools);
  world.addEventListener("click", showTools);
  // Keyboard shortcuts in the world can change tools without clicking the rail.
  new MutationObserver(() => {
    if (
      getMode() === "world" &&
      world.querySelector('[aria-pressed="true"]:not([data-world-mode="move"])')
    )
      showTools();
  }).observe(world, { subtree: true, attributes: true, attributeFilter: ["aria-pressed"] });

  const displayPalette = materialPalette();
  let objects = false,
    material: HTMLElement | null = null;
  function stack() {
    const mode = getMode();
    const render = mode === "render";
    displayPalette(render);
    if (render && !material) {
      material = $("render-panel").querySelector(".rt-material");
      if (material) {
        material.id = "material-panel";
        query<HTMLDetailsElement>(material, ".rt-samples").open =
          matchMedia("(min-width: 651px)").matches;
        $("palette").after(material);
      }
    }
    if (material) material.hidden = !render;
    const scene = render && isWorld();
    const models = mode === "model" && objects;
    $("stack-tabs").hidden = mode !== "model";
    $("layers").hidden = models || mode === "world" || scene;
    $("render-layers").hidden = !scene;
    $("model-objects").hidden = !models;
    $("panel-layers").setAttribute(
      "aria-controls",
      scene ? "render-layers" : mode === "world" ? "world-layers" : render ? "layers" : "stack-tabs",
    );
    sceneLayers(scene);
    press($("layers-tab"), !models);
    press($("objects-tab"), models);
  }
  $("objects-tab").onclick = $("layers-tab").onclick = (event) => {
    objects = event.currentTarget === $("objects-tab");
    stack();
    refresh();
  };
  commandHints();
  let previous: Mode | undefined, previousWorld: boolean | undefined;
  return () => {
    if (previous !== getMode() || previousWorld !== isWorld() || (!material && previous === "render")) {
      stack();
      previous = getMode();
      previousWorld = isWorld();
    } else if (previous === "render" && previousWorld) sceneLayers(true);
  };
}

// Do not replace the operation status. It returns as soon as a pointer leaves
// the control or a command is invoked. The primary tools also give a local
// label, especially useful when the dock has room only for icons.
function commandHints() {
  const status = $("command-hint");
  const tip = document.createElement("div");
  const label = document.createElement("span");
  const key = document.createElement("kbd");
  tip.id = "tool-tip";
  tip.setAttribute("role", "tooltip");
  tip.hidden = true;
  tip.append(label, key);
  document.body.append(tip);
  let active: HTMLButtonElement | undefined,
    timer: number | undefined,
    title = "";
  function clear() {
    clearTimeout(timer);
    status.hidden = tip.hidden = true;
    if (!active) return;
    if (!active.title) active.title = title;
    active.removeAttribute("aria-describedby");
    active = undefined;
  }
  function position() {
    if (!active || !active.isConnected || !active.offsetWidth) return clear();
    const box = active.getBoundingClientRect();
    tip.hidden = false;
    if (active.closest("#tool-rail")) {
      tip.style.left = box.right + 12 + "px";
      tip.style.top = box.top + (box.height - tip.offsetHeight) / 2 + "px";
      return;
    }
    const top = box.bottom + 8;
    const left = box.x + (box.width - tip.offsetWidth) / 2;
    tip.style.left = Math.max(5, Math.min(innerWidth - tip.offsetWidth - 5, left)) + "px";
    tip.style.top =
      (top + tip.offsetHeight <= innerHeight - 4 ? top : box.top - tip.offsetHeight - 8) + "px";
  }
  function show(event: PointerEvent | FocusEvent) {
    if (
      !(event.target instanceof Element) ||
      ("pointerType" in event && (event.pointerType === "touch" || event.buttons))
    )
      return;
    const button = event.target.closest<HTMLButtonElement>("button[title]");
    if (!button || button.disabled || button.closest("dialog,.popup")) return;
    if (event.type === "focusin" && !button.matches(":focus-visible")) return;
    clear();
    title = button.title;
    status.textContent = title;
    status.hidden = false;
    if (
      !button.matches(
        "[data-tool],[data-brush],[data-tip],[data-world-mode],[data-select],#selection-more,#rail-geometry button,#layers .section-heading button",
      )
    )
      return;
    active = button;
    button.removeAttribute("title");
    button.setAttribute("aria-describedby", tip.id);
    label.textContent = button.getAttribute("aria-label") || button.textContent;
    key.textContent =
      button.getAttribute("aria-keyshortcuts") ||
      (button.hasAttribute("data-world-mode") ? title.match(/\(([A-Z])\)/)?.[1] : "") ||
      "";
    key.hidden = !key.textContent;
    timer = window.setTimeout(position, event.type === "focusin" ? 0 : 300);
  }
  function leave(event: PointerEvent | FocusEvent) {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest("button");
    if (!button || (event.relatedTarget instanceof Node && button.contains(event.relatedTarget)))
      return;
    clear();
  }
  document.addEventListener("pointerover", show);
  document.addEventListener("pointerout", leave);
  document.addEventListener("focusin", show);
  document.addEventListener("focusout", leave);
  document.addEventListener("scroll", clear, true);
  document.addEventListener("pointerdown", clear);
  document.addEventListener("keydown", clear);
  window.addEventListener("blur", clear);
  window.addEventListener("resize", clear);
  window.addEventListener("voxelbox-bindings", clear);
}
