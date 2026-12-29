import type { RenderProgress } from "../render/progressive.ts";
import type { EnvironmentImage } from "../render/environment.ts";
import {
  isMaterialType,
  materialSchema,
  normalizeMaterial,
  supportsEmission,
  type RenderSettings,
  type SettingSpec,
  type Material,
  type MaterialType,
} from "../model/materials.ts";
import type { MaterialProperty, renderState } from "./render-state.ts";
import type { MaterialClipboard, Status } from "./context.ts";
import { query, required } from "./controls.ts";
import { hasKey, errorText } from "../model/values.ts";
import { presetsByName } from "../render/presets.ts";
import { hex } from "../model/palette.ts";
import { control, element, type Control, type ControlChange } from "../render/controls.ts";
import { button, heading, more } from "./render-fields.ts";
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
  savePhoto(): void;
  compare(cut: number, manual?: boolean): void;
  filterAuto(): boolean;
  setFilterAuto(enabled: boolean): void;
  setOIDN(enabled: boolean): void;
  currentCut(): number;
  toggleAll(): void;
  materialClipboard?: MaterialClipboard;
  changeSetting: ControlChange<keyof RenderSettings>;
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

function materialForm(root: HTMLElement, actions: RenderActions) {
  const { currentMaterial, changeMaterial, changeProperty, status } = actions;
  const clipboard = actions.materialClipboard ?? {};
  let lastMaterial: MaterialType | undefined;
  const materialFields = new Map<MaterialProperty, Control>();
  const field = (key: MaterialProperty) => required(materialFields.get(key), key);
  const materialSection = element("section", "rt-material");
  const materialHeading = heading(materialSection, "Материал");
  materialSection.setAttribute("aria-label", "Материал выбранного цвета");
  const palette = document.getElementById("palette");
  const tab = document.getElementById("material-tab");
  const badge = element("button", "rt-index flat");
  badge.type = "button";
  badge.disabled = !palette;
  badge.onclick = () => {
    if (!palette) return;
    palette.scrollIntoView({ block: "start" });
    // Keep the last row of colours visible on a short touch screen.
    palette.querySelector("#swatches")?.scrollIntoView({ block: "nearest" });
  };
  const swatch = element("i");
  const number = element("span");
  badge.append(swatch, number);
  materialHeading.append(badge);
  const edit = element("div", "rt-tools");
  const allMaterials = button(edit, "Все", actions.toggleAll);
  allMaterials.id = "rt-all-materials";
  allMaterials.className = "flat";
  allMaterials.title = "Применять ко всем 255 цветам";
  allMaterials.setAttribute("aria-label", allMaterials.title);
  const copy = button(
    edit,
    "Скопировать материал",
    () => {
      clipboard.value = currentMaterial();
      paste.disabled = false;
      status("Материал скопирован");
    },
    "copy",
    true,
  );
  const paste = button(
    edit,
    "Вставить материал",
    () => {
      if (clipboard.value) changeMaterial(clipboard.value);
    },
    "paste",
    true,
  );
  paste.disabled = !clipboard.value;
  clipboard.onCopy = () => {
    paste.disabled = false;
  };
  actions.signal?.addEventListener(
    "abort",
    () => {
      delete clipboard.onCopy;
    },
    { once: true },
  );
  const resetMaterial = button(
    edit,
    "Вернуть матовый материал",
    () => changeMaterial({ type: "diffuse" }),
    "rotate",
    true,
  );
  materialHeading.append(edit);
  const type = control(materialSection, "type", (_, value) => {
    if (isMaterialType(value)) changeMaterial({ type: value });
  });
  query(type.row, "label").textContent = "Тип материала";
  type.input.title = "Тип материала";
  materialHeading.insertBefore(type.row, edit);
  // Do not repeat the sample and index when the actual palette editor is
  // on screen. Keep a way back to it on short windows and touch layouts.
  const value = palette?.querySelector("#color-code");
  if (value) {
    const observer = new IntersectionObserver(([entry]) => {
      materialSection.classList.toggle("rt-color-in-view", entry.isIntersecting);
    });
    observer.observe(value);
    actions.signal?.addEventListener("abort", () => observer.disconnect(), { once: true });
  }
  const properties = element("div");
  materialSection.append(properties);
  const groupInfo = element("p", "hint");
  materialSection.append(groupInfo);
  const presets = more(materialSection, "Готовые материалы");
  const presetGrid = element("div", "rt-presets");
  presets.append(presetGrid);
  const choices = Object.entries(presetsByName).map(([label, material]) => ({
    choice: button(presetGrid, label, () => changeMaterial(material)),
    values: normalizeMaterial(material),
  }));
  bindShortcuts(actions, { copy, paste, resetMaterial });
  root.append(materialSection);

  return (index: number, selected: number, color: string, m: Material, all: boolean) => {
    swatch.style.background = color;
    number.textContent = selected > 1 ? "×" + selected : String(index);
    allMaterials.setAttribute("aria-pressed", String(all));
    tab?.classList.toggle("all-materials", all);
    groupInfo.hidden = selected < 2;
    if (!groupInfo.hidden)
      groupInfo.textContent =
        (all
          ? "Выбор типа или пресета заменит материалы всех 255 цветов."
          : "Выбор типа или пресета заменит все выделенные материалы.") +
        " Свойство изменится только у совместимых материалов.";
    badge.title = "К палитре · Индекс " + index + " · " + color;
    badge.setAttribute("aria-label", badge.title);
    type.update(m.type);
    const schema: Partial<Record<MaterialProperty, SettingSpec>> = materialSchema[m.type];
    const keys = Object.keys(schema).filter((key): key is MaterialProperty => hasKey(schema, key));
    for (const { choice, values } of choices) {
      const current =
        selected === 1 && m.type === values.type && keys.every((key) => m[key] === values[key]);
      choice.setAttribute("aria-pressed", String(current));
    }
    if (lastMaterial !== m.type) {
      lastMaterial = m.type;
      materialFields.clear();
      properties.replaceChildren();
      for (const key of keys) materialFields.set(key, control(properties, key, changeProperty, m.type));
    }
    for (const key of keys) field(key).update(m[key] ?? required(schema[key], key)[0]);
    if ("medium" in materialSchema[m.type]) {
      field("emission").row.hidden = !supportsEmission(m);
      field("flux").row.hidden = field("emission").row.hidden;
      field("phase").row.hidden = m.medium !== "scatter" && m.medium !== "sss";
    }
  };
}

export function renderForm(root: HTMLElement, actions: RenderActions) {
  const { status } = actions;
  let lastState: string | undefined, lastFilterMessage: string | undefined, lastCut: number | undefined;
  root.replaceChildren();
  const top = element("section", "rt-top");
  top.setAttribute("aria-label", "Трассировка путей");
  const count = element("output", "rt-count", "0");
  count.id = "rt-samples-done";
  count.setAttribute("aria-label", "Выборок на пиксель");
  const track = element("progress");
  track.setAttribute("aria-label", "Готовность кадра");
  const info = element("div", "row rt-state");
  const state = element("h2", "", "Подготовка");
  const size = element("span", "rt-size");
  info.append(state, size, count);
  const actionsRow = element("div", "row rt-actions");
  const pause = button(actionsRow, "Пауза", actions.pause);
  const restart = button(actionsRow, "Перезапустить расчёт", actions.restart, "rotate", true);
  const exportButton = button(actionsRow, "PNG", actions.save, "export");
  exportButton.title = "Сохранить текущий кадр в PNG";
  exportButton.setAttribute("aria-label", "Скачать PNG");
  exportButton.insertBefore(element("span", "", "Скачать"), exportButton.lastChild);
  exportButton.id = "rt-save";
  const error = element("p", "rt-error");
  error.id = "rt-render-error";
  error.setAttribute("role", "alert");
  top.append(info, track, actionsRow, error);
  root.append(top);
  const syncMaterial = materialForm(root, actions);
  const settings = renderSettings(root, actions);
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
    const signature = JSON.stringify([
      index,
      selected,
      all,
      color,
      material,
      options,
      environment?.name,
      environment?.width,
      environment?.height,
    ]);
    if (signature === lastState) return;
    lastState = signature;
    syncMaterial(index, selected, color, material, all);
    settings.sync(options, environment, cut);
  }

  function fail(reason: Error) {
    state.textContent = "Недоступно";
    count.textContent = "—";
    track.value = 0;
    pause.disabled = exportButton.disabled = photoButton.disabled = true;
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
    count.value = count.textContent;
    track.max = goal;
    track.value = samples;
    size.textContent = width + " × " + height;
    state.textContent = preview ? "Предпросмотр" : complete ? "Готово" : paused ? "Пауза" : "Расчёт";
    if (oidn === "working") state.textContent = "Фильтр OIDN";
    if (oidn === "ready") state.textContent += " · OIDN";
    if (root.dataset.oidn !== oidn || filterMessage !== lastFilterMessage || lastCut !== displayCut) {
      lastCut = displayCut;
      lastFilterMessage = filterMessage;
      root.dataset.oidn = oidn;
      settings.filterState(oidn, filterMessage);
    }
    if (lowPrecision) state.textContent += " · 8 бит";
    pause.textContent = paused ? "Продолжить" : "Пауза";
    pause.setAttribute("aria-label", pause.textContent);
    pause.title = pause.textContent;
    pause.disabled = capturing || (complete && !paused);
    restart.disabled = capturing;
    exportButton.disabled = capturing;
    photoButton.disabled = capturing;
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
    invalidate() {
      lastState = undefined;
    },
  };
}
