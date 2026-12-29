import type { RenderSettings } from "../model/materials.ts";
import type { RenderActions } from "./render-form.ts";
import type { RenderPreset } from "./render-presets.ts";
import { query, required } from "./controls.ts";
import { control, element, type Control } from "../render/controls.ts";
import { icon, type IconName } from "./icons.ts";

type Setting = keyof RenderSettings;

export function button(
  parent: HTMLElement,
  label: string,
  action: () => void,
  symbol?: IconName,
  iconOnly = false,
) {
  const b = element("button", iconOnly ? "flat" : "", iconOnly ? "" : label);
  b.title = label;
  b.type = "button";
  b.setAttribute("aria-label", label);
  if (symbol) b.prepend(icon(symbol));
  b.onclick = action;
  parent.append(b);
  return b;
}

export function heading(parent: HTMLElement, label: string) {
  const row = element("div", "section-heading");
  row.append(element("h2", "", label));
  parent.append(row);
  return row;
}

export function more(parent: HTMLElement, title: string) {
  const details = element("details");
  details.append(element("summary", "", title));
  parent.append(details);
  return details;
}

// Tabs and groups share the same controls across mode and dock changes.
export function settingsFields(root: HTMLElement, { changeSetting, applyPreset }: RenderActions) {
  const fields = new Map<Setting, Control>();
  const field = (key: Setting) => required(fields.get(key), key);
  const settings = element("section", "rt-settings"),
    tabs = element("div", "rt-tabs");
  const pages: { tab: HTMLButtonElement; pane: HTMLDivElement }[] = [];
  tabs.setAttribute("role", "group");
  tabs.setAttribute("aria-label", "Параметры рендера");
  query(root, ".rt-top").append(tabs);
  root.append(settings);
  function page(label: string) {
    const pane = element("div", "rt-page");
    pane.id = "rt-page-" + pages.length;
    const tab = button(tabs, label, () => {
      for (const item of pages) {
        item.pane.hidden = item.tab !== tab;
        item.tab.setAttribute("aria-pressed", String(item.tab === tab));
      }
      root.scrollTop = 0;
    });
    tab.setAttribute("aria-controls", pane.id);
    pane.hidden = pages.length > 0;
    tab.setAttribute("aria-pressed", String(!pane.hidden));
    settings.append(pane);
    pages.push({ tab, pane });
    return pane;
  }
  function group(parent: HTMLElement, name: string, keys: Setting[]) {
    const section = element("div", "rt-group");
    if (name) section.append(element("h3", "", name));
    for (const key of keys) fields.set(key, control(section, key, changeSetting));
    parent.append(section);
    return section;
  }
  function source(parent: HTMLElement, key: "ground" | "sun") {
    const color = key === "sun" ? "sunColor" : "groundColor";
    const header = group(parent, "", [key, color]);
    header.classList.add("rt-source");
    const { row, input } = field(color);
    row.title = query(row, "label").textContent;
    input.title = row.title;
  }
  function presetsFor(
    parent: HTMLElement,
    title: string,
    options: Readonly<Record<string, RenderPreset>>,
  ) {
    const list = more(parent, title);
    const grid = element("div", "rt-presets");
    list.append(grid);
    for (const [name, values] of Object.entries(options)) button(grid, name, () => applyPreset(values));
  }
  return { page, group, source, fields, field, presetsFor };
}

export function comparison(post: HTMLElement, onCompare: RenderActions["compare"]) {
  const compare = element("div", "rt-comparison");
  const comparisonButtons = element("div", "row segments");
  const cut = element("input");
  cut.type = "range";
  cut.min = "1";
  cut.max = "99";
  cut.value = "50";
  cut.hidden = true;
  cut.setAttribute("aria-label", "Разделитель до и после шумоподавления");
  cut.oninput = () => onCompare(cut.valueAsNumber / 100);
  function select(value: number | null) {
    const index = value === 1 ? 0 : value === 0 ? 1 : 2;
    for (const b of comparisonButtons.children)
      b.setAttribute("aria-pressed", String(b === comparisonButtons.children[index]));
    cut.hidden = index !== 2;
  }
  for (const [label, value] of [
    ["До", 1],
    ["После", 0],
    ["Сравнить", null],
  ] as const) {
    button(comparisonButtons, label, () => {
      select(value);
      onCompare(value ?? cut.valueAsNumber / 100);
    });
  }
  compare.append(comparisonButtons, cut);
  post.append(compare);
  return (s: RenderSettings, cutValue: number, oidn: boolean) => {
    const visible = !compare.hidden;
    compare.hidden = !oidn && (s.denoise === 0 || !["beauty", "clay", "ao"].includes(s.pass));
    if (!compare.hidden) select(cutValue);
    else if (visible && cutValue) onCompare(0, false);
  };
}
