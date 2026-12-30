import { locale } from "./i18n/locale.ts";
import type { EditorContext, Mode } from "./context.ts";
import { parseJson, isRecord } from "../model/values.ts";
type Size = { scale?: number; right?: number };
import { $, button, parent, query } from "./controls.ts";

const preference = "voxelbox.layout";
const bound = (x: number, min: number, max: number) => Math.max(min, Math.min(max, x));

function saved(): Size {
  try {
    const data: unknown = parseJson(localStorage.getItem(preference) ?? "{}");
    const values: Size = {};
    if (isRecord(data))
      for (const key of ["scale", "right"] as const) {
        const n = data[key];
        if (typeof n === "number" && Number.isFinite(n)) values[key] = n;
      }
    return values;
  } catch {
    return {};
  }
}

// Zoom UI chrome independently of the canvas. Pointer coordinates and the
// camera always use unscaled CSS pixels, including at fractional UI sizes.
export function panelLayout({ getMode, status, refresh, resetView, canvas }: EditorContext) {
  const main = query(document, "main");
  let config = saved(),
    pending: { id: number; x: number; width: number } | undefined,
    active: { mode: Mode; right: number; scale: number; largest: number; limit: number };
  const root = $("view-controls-pane");
  const group = document.createElement("details");
  group.innerHTML = `
    <summary>Интерфейс</summary>
    <div class="row">
      <button id="ui-smaller" aria-label="Уменьшить интерфейс">−</button>
      <output id="ui-scale"></output>
      <button id="ui-larger" aria-label="Увеличить интерфейс">+</button>
      <button id="ui-reset" title="Сбросить вид и расположение панелей (F12)">Сбросить</button>
    </div>
    <p class="hint" id="ui-size-info">Потяните за край панели. Двойной щелчок возвращает исходную ширину.</p>`;
  root.append(group);
  function persist() {
    try {
      localStorage.setItem(preference, JSON.stringify(config));
    } catch {
      /* Optional preference. */
    }
  }
  const desktop = () => innerWidth > 990;
  const min = 264,
    max = 520,
    base = 304;
  function apply() {
    const w = innerWidth;
    const mode = getMode();
    const largest = desktop() ? bound(Math.floor(((w - 465) / (min + 52)) * 8) / 8, 1, 1.75) : 1;
    const scale = desktop() ? bound(config.scale ?? 1, 0.75, largest) : 1;
    const rail = mode === "render" ? 0 : 52;
    const limit = bound(Math.floor((w - 420) / scale - rail), min, max);
    const right = bound(config.right ?? base, min, limit);
    active = { mode, right, scale, largest, limit };
    if (desktop()) main.style.setProperty("--right", Math.round(right * scale) + "px");
    else main.style.removeProperty("--right");
    document.body.style.setProperty("--vb-scale", String(scale));
    $("ui-scale", "output").value = (scale * 100).toLocaleString(locale()) + " %";
    button("ui-smaller").disabled = !desktop() || scale <= 0.75;
    button("ui-larger").disabled = !desktop() || scale >= largest;
    $("ui-size-info").textContent = desktop()
      ? "Потяните за край панели. Двойной щелчок возвращает исходную ширину."
      : "На узких экранах масштаб подбирается автоматически.";
    grip.setAttribute("aria-valuenow", String(Math.round(right)));
    grip.setAttribute("aria-valuemax", String(limit));
  }
  const grip = document.createElement("div");
  grip.className = "panel-grip";
  grip.dataset.side = "right";
  grip.tabIndex = 0;
  grip.setAttribute("role", "separator");
  grip.setAttribute("aria-orientation", "vertical");
  grip.setAttribute("aria-label", "Ширина инспектора");
  grip.setAttribute("aria-valuemin", String(min));
  grip.title = "Изменить ширину · Двойной щелчок для сброса";
  function set(value: number) {
    config.right = bound(value, min, active.limit);
    apply();
  }
  grip.onpointerdown = (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    grip.setPointerCapture(e.pointerId);
    pending = { id: e.pointerId, x: e.clientX, width: active.right };
  };
  grip.onpointermove = (e) => {
    if (pending?.id === e.pointerId) set(pending.width - (e.clientX - pending.x) / active.scale);
  };
  grip.onpointerup = grip.onlostpointercapture = (e) => {
    if (pending?.id !== e.pointerId) return;
    pending = undefined;
    persist();
  };
  grip.onpointercancel = () => {
    if (pending) set(pending.width);
    pending = undefined;
  };
  function resetWidth() {
    delete config.right;
    apply();
    persist();
  }
  grip.ondblclick = resetWidth;
  grip.onkeydown = (e) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      e.stopPropagation();
      set(active.right + (e.key === "ArrowLeft" ? 1 : -1) * (e.shiftKey ? 1 : 12));
      persist();
    }
    if (e.key === "Home") resetWidth();
  };
  parent(canvas).append(grip);
  function scale(step: number) {
    if (!desktop()) return;
    config.scale = bound(active.scale + step, 0.75, active.largest);
    apply();
    persist();
    status("Масштаб интерфейса · " + $("ui-scale", "output").value);
  }
  function reset() {
    config = {};
    if (document.body.classList.contains("focus")) $("focus-stage").click();
    apply();
    persist();
    resetView();
    refresh();
    status("Ракурс и размеры панелей сброшены");
  }
  button("ui-smaller").onclick = () => scale(-0.125);
  button("ui-larger").onclick = () => scale(0.125);
  $("ui-reset").onclick = reset;
  window.addEventListener("resize", apply);
  window.addEventListener("keydown", (e) => {
    if (
      e.defaultPrevented ||
      document.querySelector("dialog[open]") ||
      (e.target instanceof Element && e.target.closest("input,textarea,select,[contenteditable]"))
    )
      return;
    if (e.code === "F12" && !e.altKey) {
      e.preventDefault();
      reset();
    }
    if (
      (e.ctrlKey || e.metaKey) &&
      !e.altKey &&
      desktop() &&
      ["Equal", "Minus", "NumpadAdd", "NumpadSubtract"].includes(e.code)
    ) {
      e.preventDefault();
      scale(e.code === "Equal" || e.code === "NumpadAdd" ? 0.125 : -0.125);
    }
  });
  apply();
  return () => {
    if (getMode() !== active.mode) apply();
  };
}
