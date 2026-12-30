import type { RenderSettings } from "../model/materials.ts";
import type { RenderActions } from "./render-form.ts";
import type { RenderPreset } from "./render-presets.ts";
import { actionMenus } from "./action-menu.ts";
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
export function settingsFields(root: HTMLElement, actions: RenderActions) {
  const { changeSetting, applyPreset } = actions;
  const fields = new Map<Setting, Control>();
  const field = (key: Setting) => required(fields.get(key), key);
  const settings = element("section", "rt-settings"),
    tabs = element("div", "rt-tabs");
  const { addMenu, close } = actionMenus(settings, actions.signal, actions.status);
  const pages: { tab: HTMLButtonElement; pane: HTMLDivElement; offset: number }[] = [];
  tabs.setAttribute("role", "group");
  tabs.setAttribute("aria-label", "Параметры рендера");
  query(root, ".rt-top").append(tabs);
  root.append(settings);
  function page(label: string) {
    const pane = element("div", "rt-page");
    pane.id = "rt-page-" + pages.length;
    const tab = button(tabs, label, () => {
      const active = pages.find((entry) => !entry.pane.hidden);
      if (active) active.offset = settings.scrollTop;
      for (const item of pages) {
        item.pane.hidden = item.tab !== tab;
        item.tab.setAttribute("aria-pressed", String(item.tab === tab));
      }
      settings.scrollTop = entry.offset;
    });
    tab.setAttribute("aria-controls", pane.id);
    pane.hidden = pages.length > 0;
    tab.setAttribute("aria-pressed", String(!pane.hidden));
    settings.append(pane);
    const entry = { tab, pane, offset: 0 };
    pages.push(entry);
    return pane;
  }
  function group(parent: HTMLElement, keys: Setting[], className = "rt-group") {
    const section = element("div", className);
    for (const key of keys) fields.set(key, control(section, key, changeSetting));
    parent.append(section);
    return section;
  }

  // Actions (switches, swatches, presets) are siblings of the disclosure.
  // They remain operable when its body is closed, including by keyboard.
  function section(pane: HTMLElement, label: string, open = true) {
    const region = element("section", "rt-section");
    const header = element("div", "rt-heading");
    const body = element("div", "rt-body");
    body.id = pane.id + "-section-" + pane.childElementCount;
    const toggle = button(header, label, () => {
      body.hidden = !body.hidden;
      toggle.setAttribute("aria-expanded", String(!body.hidden));
      if (!body.hidden) reveal(region);
    });
    toggle.className = "rt-disclosure";
    toggle.removeAttribute("title");
    toggle.setAttribute("aria-controls", body.id);
    toggle.setAttribute("aria-expanded", String(open));
    body.hidden = !open;
    const summary = element("span", "rt-summary");
    summary.id = body.id + "-summary";
    toggle.setAttribute("aria-describedby", summary.id);
    toggle.replaceChildren(element("span", "", label), summary);
    region.append(header, body);
    pane.append(region);
    return { toggle, header, body, summary };
  }

  function reveal(region: HTMLElement) {
    const box = region.getBoundingClientRect();
    const viewport = settings.getBoundingClientRect();
    if (box.bottom <= viewport.bottom && box.top >= viewport.top) return;
    region.scrollIntoView({ block: box.height > viewport.height ? "start" : "nearest" });
  }
  settings.addEventListener(
    "toggle",
    (event) => {
      if (event.target instanceof HTMLDetailsElement && event.target.open) reveal(event.target);
    },
    true,
  );

  function extra(parent: HTMLElement, label: string, keys: Setting[] = []) {
    const detail = more(parent, label);
    const summary = element("span", "rt-summary");
    const title = element("span", "", label);
    query(detail, "summary").replaceChildren(title, summary);
    if (keys.length) group(detail, keys);
    return { detail, title, summary };
  }

  function headerFields(parent: HTMLElement, keys: Setting[]) {
    const container = group(parent, keys, "rt-tools-inline");
    for (const key of keys) {
      const { row, input } = field(key);
      input.title = query(row, "label").textContent;
      if (input.type === "checkbox") input.setAttribute("role", "switch");
    }
    return container;
  }

  function presetsFor(
    parent: HTMLElement,
    title: string,
    label: string,
    options: Readonly<Record<string, RenderPreset>>,
  ) {
    const trigger = addMenu(
      parent,
      title,
      label,
      Object.entries(options).map(([name, preset]) => {
        const item = { label: name, run: () => applyPreset(preset) };
        if (typeof preset === "function") return { ...item, separate: true };
        return preset.width && preset.height
          ? {
              ...item,
              note: preset.width + " × " + preset.height,
              aspect: preset.width / preset.height,
            }
          : item;
      }),
    );
    trigger.dataset.guide =
      title === "Обработка кадра"
        ? "rt-presets"
        : title === "Световые схемы"
          ? "rt-schemes"
          : "rt-formats";
    return trigger;
  }

  const animation = document.getElementById("frame-render");
  addMenu(query(root, ".rt-actions"), "Другие действия рендера", "", [
    ...(animation ? [{ label: "Облёт и анимация…", run: () => animation.click() }] : []),
    { label: "Уроки рендера", run: () => window.dispatchEvent(new Event("voxelbox-recipes")) },
    {
      label: "Сбросить настройки рендера",
      separate: !!animation,
      run: () => actions.resetEnvironment(true),
    },
  ]);

  return { page, group, section, extra, headerFields, fields, field, presetsFor, close };
}

export function comparison(post: HTMLElement, onCompare: RenderActions["compare"]) {
  const compare = element("div", "rt-comparison");
  const comparisonButtons = element("div", "row segments");
  comparisonButtons.dataset.slot = "toggle-group";
  comparisonButtons.dataset.variant = "segmented";
  comparisonButtons.setAttribute("role", "group");
  comparisonButtons.setAttribute("aria-label", "Сравнение шумоподавления");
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
