import type { RenderProgress } from "../render/progressive.ts";
import type { EnvironmentImage } from "../render/environment.ts";
import type { Material, RenderSettings } from "../model/materials.ts";
import type { renderState } from "./render-state.ts";
import type { MaterialClipboard, Status } from "./context.ts";
import { hasKey, errorText } from "../model/values.ts";
import { hex } from "../model/palette.ts";
import { element, type ControlChange } from "../render/controls.ts";
import { button } from "./render-fields.ts";
import { materialForm } from "./render-material.ts";
import { icon } from "./icons.ts";
import { renderSettings } from "./render-settings.ts";

type FormState = {
  index: number;
  selected: number;
  all?: boolean;
  palette: Uint32Array;
  material: Material;
  options: RenderSettings;
  environment: EnvironmentImage | null;
  cut: number;
};
export type RenderActions = Pick<
  ReturnType<typeof renderState>,
  "currentMaterial" | "changeMaterial" | "changeProperty" | "applyPreset"
> & {
  status: Status;
  signal: AbortSignal;
  active(): boolean;
  pause(): void;
  restart(): void;
  save(): void;
  exportVideo?(): void;
  savePhoto(): void;
  compare(cut: number, manual?: boolean): void;
  filterAuto(): boolean;
  setFilterAuto(enabled: boolean): void;
  setOIDN(enabled: boolean): void;
  currentCut(): number;
  toggleAll(): void;
  materialClipboard?: MaterialClipboard;
  changeSetting: ControlChange<keyof RenderSettings>;
  changeSun(angles: Pick<RenderSettings, "sunYaw" | "sunPitch">, preview: boolean): void;
  cancelSun(): void;
  loadHDR(file: File): void;
  resetEnvironment(reset: boolean): void;
  toggle(property: "edges" | "grid" | "ground" | "shadows" | "background"): void;
  toggleFocus(): void;
};

function bindShortcuts(
  { active, toggle, signal }: RenderActions,
  { copy, paste, resetMaterial }: Record<"copy" | "paste" | "resetMaterial", HTMLButtonElement>,
) {
  window.addEventListener(
    "keydown",
    (event) => {
      if (
        !active() ||
        !(event.ctrlKey || event.metaKey) ||
        event.defaultPrevented ||
        event.shiftKey ||
        event.altKey ||
        document.querySelector("dialog[open]") ||
        (event.target instanceof Element &&
          event.target.closest("input,select,textarea,[contenteditable]"))
      )
        return;
      const shortcuts = { KeyC: copy, KeyV: paste, KeyR: resetMaterial };
      const action = hasKey(shortcuts, event.code) ? shortcuts[event.code] : undefined;
      if (action && !action.disabled) {
        event.preventDefault();
        action.click();
      }
      const toggles = {
        KeyE: "edges",
        KeyG: "grid",
        KeyU: "ground",
        KeyW: "shadows",
        KeyB: "background",
      } as const;
      if (hasKey(toggles, event.code)) {
        event.preventDefault();
        toggle(toggles[event.code]);
      }
    },
    { signal },
  );
}

export function renderForm(root: HTMLElement, actions: RenderActions) {
  const { status } = actions;
  let lastMaterial: string | undefined, lastOptions: string | undefined;
  let lastFilterMessage: string | undefined, lastCut: number | undefined;
  root.replaceChildren();
  const top = element("section", "rt-top");
  top.setAttribute("aria-label", "Трассировка путей");
  const count = element("button", "rt-count", "0");
  count.type = "button";
  count.id = "rt-samples-done";
  count.title = "Изменить число выборок на пиксель";
  count.setAttribute("aria-controls", "rt-samples");
  const track = element("progress");
  track.setAttribute("aria-label", "Готовность кадра");
  const info = element("div", "row rt-state");
  const state = element("h2", "", "Подготовка");
  const size = element("span", "rt-size");
  info.append(state, size, count);
  const actionsRow = element("div", "row rt-actions");
  const playback = element("div", "rt-playback");
  actionsRow.append(playback);
  const pause = button(playback, "Пауза", actions.pause);
  const pauseLabel = element("span", "", "Пауза");
  pause.replaceChildren(icon("pause"), pauseLabel);
  const restart = button(playback, "Перезапустить расчёт", actions.restart, "rotate", true);
  restart.classList.remove("flat");
  restart.append(element("span", "", "Пересчитать"));
  const exportButton = button(actionsRow, "PNG", actions.save, "download");
  exportButton.title = "Сохранить текущий кадр в PNG";
  exportButton.setAttribute("aria-label", "Скачать PNG");
  exportButton.className = "primary";
  exportButton.id = "rt-save";
  if (actions.exportVideo) {
    const video = button(actionsRow, "Видео", actions.exportVideo, "film");
    video.id = "rt-video";
    video.title = "Видео и анимация";
  }
  const error = element("p", "rt-error");
  error.id = "rt-render-error";
  error.setAttribute("role", "alert");
  top.append(info, track, actionsRow, error);
  root.append(top);
  const materials = materialForm(root, actions);
  bindShortcuts(actions, materials);
  const settings = renderSettings(root, actions);
  count.onclick = settings.editSamples;
  const { photoButton, selectFocus, environmentError } = settings;

  function sync({
    index,
    selected,
    all = false,
    palette,
    material,
    options,
    environment,
    cut,
  }: FormState) {
    const color = hex(palette[index]);
    const selection = JSON.stringify([index, selected, all, color, material]);
    if (lastMaterial !== selection) {
      lastMaterial = selection;
      materials.sync(index, selected, color, material, all);
    }
    const lighting = JSON.stringify([
      options,
      environment?.name,
      environment?.width,
      environment?.height,
    ]);
    if (lastOptions !== lighting) {
      lastOptions = lighting;
      settings.sync(options, environment, cut);
    }
  }

  function fail(reason: Error) {
    state.textContent = "Недоступно";
    count.textContent = "—";
    track.value = 0;
    pause.hidden = true;
    restart.disabled = false;
    exportButton.disabled = photoButton.disabled = true;
    root.dataset.samples = "0";
    report(reason);
  }

  function progress({
    samples,
    goal,
    paused,
    width,
    height,
    preview,
    lowPrecision,
    capturing,
    oidn,
    filterMessage,
    displayCut,
  }: RenderProgress) {
    const complete = samples >= goal;
    error.textContent = "";
    count.textContent = samples + " / " + goal;
    track.max = goal;
    track.value = samples;
    const pixels = width + " × " + height;
    if (size.textContent !== pixels) size.textContent = pixels;
    let message = preview ? "Превью" : complete ? "Готово" : paused ? "Пауза" : "Расчёт";
    if (oidn === "working") message = "Фильтр OIDN";
    if (oidn === "ready") message += " · OIDN";
    if (root.dataset.oidn !== oidn || filterMessage !== lastFilterMessage || lastCut !== displayCut) {
      lastCut = displayCut;
      lastFilterMessage = filterMessage;
      root.dataset.oidn = oidn;
      settings.filterState(oidn, filterMessage);
    }
    if (lowPrecision) message += " · 8 бит";
    if (state.textContent !== message) state.textContent = message;
    const hint = message + " · " + pixels + " px";
    if (info.title !== hint) info.title = hint;
    const label = paused ? "Продолжить" : "Пауза";
    if (pauseLabel.textContent !== label) {
      pauseLabel.textContent = label;
      pause.replaceChildren(icon(paused ? "play" : "pause"), pauseLabel);
      pause.setAttribute("aria-label", label);
      pause.title = label;
    }
    const finished = complete && !paused && !preview;
    if (pause.hidden !== finished) pause.hidden = finished;
    for (const control of [pause, restart, exportButton, photoButton, count]) {
      if (control.disabled !== capturing) control.disabled = capturing;
    }
    root.dataset.samples = String(samples);
  }

  function report(reason: unknown) {
    if (reason instanceof Error && reason.name === "AbortError") return;
    error.textContent = errorText(reason) || "Не удалось рассчитать кадр.";
    status(error.textContent);
  }
  return {
    sync,
    progress,
    fail,
    report,
    selectFocus,
    checkRange: settings.checkRange,
    environmentError,
    stop: settings.stop,
    invalidate() {
      lastMaterial = lastOptions = undefined;
    },
  };
}
