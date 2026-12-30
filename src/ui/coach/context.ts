// The same command id travels from an article to a control and back.
// Do not map arbitrary document ids or interpret a URL as a selector.
const direct: Readonly<Record<string, string>> = {
  save: "file-save",
  "theme-toggle": "file-appearance",
  help: "file-keys",
  "timeline-toggle": "file-timeline",
  reset: "fit",
  "ui-reset": "file-reset",
  "rt-photo": "rt-photo",
  "rt-quick-format": "rt-formats",
};
const menus: Readonly<Record<string, string>> = {
  "Размеры кадра": "rt-formats",
  "Световые схемы": "rt-schemes",
  "Обработка кадра": "rt-presets",
};
export function identify(element: Element | null): string {
  if (!element || element.closest("#manual,#coach-indicator")) return "";
  const el = element.closest<HTMLElement>(
    "[data-guide],[data-binding],[data-tool],[data-brush],[data-select],[data-quick],[data-mirror],#modes [data-mode],[role=menuitem],button,input,select,textarea,summary",
  );
  if (!el) return "";
  const d = el.dataset;
  if (d.guide) return d.guide;
  if (d.binding || d.tool || d.brush) return d.binding || d.tool || d.brush || "";
  if (d.form === "full" || d.form === "fill") return d.form === "full" ? "full" : "repaint";
  if (d.select) return d.select === "connected" ? "connected" : "select-" + d.select;
  if (d.mirror) return "mirror" + d.mirror.toUpperCase();
  if (d.mode) return "mode-" + d.mode;
  if (d.quick) return "select-" + d.quick;
  if (el.closest("#selection-actions") && d.action) return "select-" + d.action;
  if (el.closest("#camera-target")) return "camera-target";
  if (el.closest(".rt-tabs"))
    return (
      ["rt-tab-light", "rt-tab-optics", "rt-tab-effects", "rt-tab-frame"][
        [...document.querySelectorAll(".rt-tabs button")].indexOf(el)
      ] ?? ""
    );
  if (el.matches("#sequence-dialog [value=start]")) return "seq-submit";
  if (el.matches(".rt-menu-trigger")) return menus[el.getAttribute("aria-label") ?? ""] ?? "";
  const field = el.closest(".rt-field")?.querySelector("[id^=rt-]");
  return direct[el.id] || field?.id || el.id;
}
let point = false;
export function watchIntent() {
  window.addEventListener(
    "pointerover",
    () => {
      point = true;
    },
    { capture: true, passive: true },
  );
  window.addEventListener(
    "focusin",
    () => {
      point = false;
    },
    true,
  );
}
export function helpAtFocus() {
  const focus = document.activeElement;
  const hovered = [...document.querySelectorAll(":hover")].at(-1);
  const at = !point && focus && focus !== document.body ? focus : (hovered ?? focus);
  return contextFor(at);
}
export function requestHelp(id: string) {
  window.dispatchEvent(new CustomEvent("voxelbox-help", { detail: id }));
}

function nearestChapter(el: Element | null) {
  return (
    el?.closest<HTMLElement>(
      "#tools,#brushes,#inspector,#palette,#layers,#view-options,#command-console,#render-panel,#sequence-dialog,#world-panel,#hotkeys,#example-gallery,#projects-dialog,#edit-actions,#selection-actions,#timeline,#frame-strip",
    )?.id ?? ""
  );
}
function candidate(source: Element | null) {
  const target = source?.closest<HTMLElement>(
    "button,input,select,textarea,summary,[role=menuitem],label,.rt-field",
  );
  if (target instanceof HTMLLabelElement) return target.control ?? target;
  return target ?? source;
}
export function contextFor(source: Element | null) {
  const node = candidate(source);
  const fallback = nearestChapter(node);
  return { id: identify(node) || fallback, fallback };
}

// Explicit, one-shot help mode. Stop pointer and keyboard activation before
// it reaches the editor. Menu triggers stay usable for drilling down.
let cancelPicker: (() => void) | undefined;
export function inspectControl() {
  cancelPicker?.();
  const abort = new AbortController(),
    options = { capture: true, signal: abort.signal };
  const bar = document.createElement("div");
  bar.id = "inspect-hint";
  bar.setAttribute("role", "status");
  bar.innerHTML =
    'Выберите команду или поле <button type="button" aria-label="Выйти из справки">Esc</button>';
  document.body.append(bar);
  document.body.classList.add("asking-help");
  let edge: Element | null = null;
  const stop = () => {
    edge?.removeAttribute("data-asking");
    document.body.classList.remove("asking-help");
    abort.abort();
    bar.remove();
    cancelPicker = undefined;
  };
  cancelPicker = stop;
  function trigger(e: Event) {
    const el = e.target instanceof Element ? e.target : null;
    if (!el || el.closest("#main-menu button,#inspect-hint,.menu-pages")) return null;
    return candidate(el);
  }
  function active(el: Element) {
    const { id, fallback } = contextFor(el);
    stop();
    if (id) window.dispatchEvent(new CustomEvent("voxelbox-help", { detail: { id, fallback } }));
    else requestHelp("start");
  }
  window.addEventListener(
    "pointerover",
    (event) => {
      const next = trigger(event);
      if (edge === next) return;
      edge?.removeAttribute("data-asking");
      edge = next?.closest("button,input,select,textarea,summary,[role=menuitem],.rt-field") ?? null;
      edge?.setAttribute("data-asking", "");
    },
    options,
  );
  for (const name of ["pointerdown", "mousedown", "click"] as const)
    window.addEventListener(
      name,
      (event) => {
        const el = trigger(event);
        if (!el) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        if (name === "click") active(el);
      },
      options,
    );
  window.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Tab") return;
      if (event.key === "Enter" && document.activeElement) {
        event.preventDefault();
        event.stopImmediatePropagation();
        active(document.activeElement);
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopImmediatePropagation();
        stop();
      }
    },
    options,
  );
  window.addEventListener("voxelbox-coach-close", stop, options);
  bar.querySelector("button")?.addEventListener("click", stop);
}
