import {
  isMaterialType,
  materialSchema,
  normalizeMaterial,
  supportsEmission,
  type SettingSpec,
  type Material,
  type MaterialType,
} from "../model/materials.ts";
import { hasKey } from "../model/values.ts";
import { presetsByName } from "../render/presets.ts";
import { control, element, type Control } from "../render/controls.ts";
import { query, required } from "./controls.ts";
import { button, heading, more } from "./render-fields.ts";
import type { MaterialProperty } from "./render-state.ts";
import type { RenderActions } from "./render-form.ts";

export function materialForm(root: HTMLElement, actions: RenderActions) {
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
  badge.onclick = (event) => {
    if (!palette) return;
    palette.querySelector<HTMLButtonElement>('#rt-palette-toggle[aria-expanded="false"]')?.click();
    palette.scrollIntoView({ block: "start" });
    // Keep the last row of colours visible on a short touch screen.
    palette.querySelector("#swatches")?.scrollIntoView({ block: "nearest" });
    if (!event.detail) palette.querySelector<HTMLButtonElement>(".pal-current")?.focus();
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
  actions.signal.addEventListener(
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
    actions.signal.addEventListener("abort", () => observer.disconnect(), { once: true });
  }
  const groupInfo = element("p", "hint rt-scope");
  groupInfo.setAttribute("role", "status");
  materialSection.append(groupInfo);
  // Keep all eight samples in the same positions when switching types.
  // Only the properties below them have a variable number of rows.
  const presets = more(materialSection, "Готовые материалы");
  presets.className = "rt-samples";
  const activePreset = element("span", "rt-summary");
  query(presets, "summary").append(activePreset);
  const presetGrid = element("div", "rt-presets");
  presetGrid.setAttribute("role", "group");
  presetGrid.setAttribute("aria-label", "Готовые материалы");
  presetGrid.dataset.slot = "toggle-group";
  presets.append(presetGrid);
  const choices = Object.entries(presetsByName).map(([label, material]) => ({
    choice: button(presetGrid, label, () => changeMaterial(material)),
    values: normalizeMaterial(material),
  }));
  const properties = element("div", "rt-properties");
  materialSection.append(properties);
  const medium = more(materialSection, "Среда");
  medium.className = "rt-medium";
  const description = element("span", "rt-summary");
  query(medium, "summary").append(description);
  const inside = element("div");
  medium.append(inside);
  for (const section of [presets, medium]) {
    section.addEventListener("toggle", () => {
      if (section.open && section.contains(document.activeElement))
        section.scrollIntoView({ block: "nearest" });
    });
  }
  root.append(materialSection);

  function sync(index: number, selected: number, color: string, m: Material, all: boolean) {
    swatch.style.background = color;
    number.textContent = selected > 1 ? "×" + selected : String(index);
    allMaterials.setAttribute("aria-pressed", String(all));
    tab?.classList.toggle("all-materials", all);
    groupInfo.hidden = selected < 2;
    if (!groupInfo.hidden) {
      const scope = all ? "всем 255 цветам" : "выбранным цветам (" + selected + ")";
      const text =
        "Тип и образец применятся к " + scope + ". Свойства изменятся только у совместимых материалов.";
      if (groupInfo.textContent !== text) groupInfo.textContent = text;
    }
    badge.title = "К палитре · Индекс " + index + " · " + color;
    badge.setAttribute("aria-label", badge.title);
    type.update(m.type);
    const schema: Partial<Record<MaterialProperty, SettingSpec>> = materialSchema[m.type];
    const keys = Object.keys(schema).filter((key): key is MaterialProperty => hasKey(schema, key));
    let presetName = "";
    for (const { choice, values } of choices) {
      const current =
        selected === 1 && m.type === values.type && keys.every((key) => m[key] === values[key]);
      choice.setAttribute("aria-pressed", String(current));
      if (current) presetName = choice.textContent;
    }
    if (activePreset.textContent !== presetName) activePreset.textContent = presetName;
    if (lastMaterial !== m.type) {
      lastMaterial = m.type;
      materialFields.clear();
      properties.replaceChildren();
      inside.replaceChildren();
      medium.hidden = m.type !== "glass" && m.type !== "blend";
      for (const key of keys) {
        const inMedium =
          !medium.hidden && ["density", "medium", "phase", "emission", "flux"].includes(key);
        const item = control(inMedium ? inside : properties, key, changeProperty, m.type);
        if (key === "medium") query(item.row, "label").textContent = "Режим";
        materialFields.set(key, item);
      }
      if (!medium.hidden) inside.prepend(field("medium").row);
    }
    for (const key of keys) field(key).update(m[key] ?? required(schema[key], key)[0]);
    if ("medium" in materialSchema[m.type]) {
      const mode = field("medium").input;
      if (mode instanceof HTMLSelectElement && !medium.hidden)
        description.textContent = mode.selectedOptions[0]?.textContent ?? "";
      field("emission").row.hidden = !supportsEmission(m);
      field("flux").row.hidden = field("emission").row.hidden;
      field("phase").row.hidden = m.medium !== "scatter" && m.medium !== "sss";
    }
  }
  return { sync, copy, paste, resetMaterial };
}
