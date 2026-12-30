import { translate } from "../i18n/locale.ts";
// References are compiled from the same trusted Markdown as the guide.
// A URL can only select an existing reference. It cannot run a command.
import { chapters, type Chapter } from "voxelbox:manual";
import { shortcutLabel } from "../shortcut-label.ts";
import { bindingLabels } from "../bindings.ts";
import { hasKey } from "../../model/values.ts";
import {
  commandTitle,
  shortcut,
  menuCommands,
  type KeyHints,
  type Step,
  type Tour,
} from "../coach/commands.ts";
import { pathTo } from "./content.ts";
import { workshops } from "./workshops.ts";

type Destination = { page: Chapter; section: string; id: string; label: string };
const references = new Map<string, Destination[]>();
for (const page of chapters) {
  for (const { id: section, html } of [{ id: "", html: page.lead }, ...page.paragraphs]) {
    for (const match of html.matchAll(/data-doc-command="([A-Za-z0-9-]+)"[^>]*>(.*?)<\/button>/g)) {
      const id = match[1],
        label = match[2].replace(/<[^>]+>/g, "");
      const group = references.get(id) ?? [];
      group.push({ id, label: commandTitle(id, label), page, section });
      references.set(id, group);
    }
  }
}
const primary: Readonly<Partial<Record<string, string>>> = {
  face: "extrude",
  fit: "camera",
  projection: "camera",
  demo: "worlds",
  "export-video": "video",
  "rt-video": "video",
  "rt-tab-effects": "monochrome",
  "mode-render": "render",
  "mode-model": "start",
  "mode-world": "world",
  "file-keys": "shortcuts",
  "key-profile": "shortcuts",
  "timeline-toggle": "animation",
};
function target(id: string) {
  const all = references.get(id);
  if (!all) return;
  const prefer =
    primary[id] ??
    (id.startsWith("seq-")
      ? "video"
      : id.startsWith("rt-")
        ? "render"
        : id.startsWith("select-")
          ? "selection"
          : hasKey(bindingLabels, id)
            ? "brushes"
            : "");
  return (
    all.find((item) => item.page.slug === prefer) ??
    all.find((item) => item.page.slug !== "shortcuts") ??
    all[0]
  );
}

const groups: Record<string, string> = {
  tools: "brushes",
  brushes: "brushes",
  inspector: "brushes",
  palette: "palette",
  layers: "layers",
  "view-options": "camera",
  "command-console": "console",
  "render-panel": "render",
  "sequence-dialog": "video",
  "world-panel": "world",
  "layer-list": "layers",
  hotkeys: "shortcuts",
  "example-gallery": "worlds",
  "projects-dialog": "projects",
  "material-tab": "materials",
  "edit-actions": "effects",
  "selection-actions": "selection",
  "frame-strip": "animation",
  timeline: "animation",
  "file-button": "projects",
  "import-button": "exchange",
  "export-button": "exchange",
  "view-button": "shortcuts",
  "file-manual": "start",
  help: "shortcuts",
  save: "projects",
};
export function helpRoute(id: string, fallback = "") {
  const found = target(id);
  if (found)
    return (
      pathTo(found.page) +
      "?" +
      new URLSearchParams({ ...(found.section && { section: found.section }), control: id })
    );
  const slug =
    groups[id] ||
    groups[fallback] ||
    (id.startsWith("rt-") ? "render" : id.startsWith("frame-") ? "animation" : "");
  return slug ? "/docs/" + slug : "";
}
const normalize = (v: string) =>
  v
    .toLowerCase()
    .replaceAll("ё", "е")
    .replaceAll(/cmd|meta|ctrl|⌘/g, "mod")
    .replaceAll("⇧", "shift")
    .replaceAll("⌥", "alt")
    .replaceAll(/[+\s…→]/g, "");
export function matchingCommands(term: string, hints: KeyHints) {
  const q = normalize(term);
  if (!q) return [];
  const hits: (Destination & { keys: string; combo: boolean; rank: number })[] = [];
  for (const id of references.keys()) {
    const item = target(id);
    if (!item) continue;
    const keys = shortcut(id, hints),
      label = translate(item.label, id),
      text = normalize(label);
    const combo = keys.split(" / ").some((value) => normalize(value) === q);
    if (!combo && !(q.length >= 2 && text.includes(q))) continue;
    hits.push({
      ...item,
      label,
      combo,
      keys,
      rank: combo ? 0 : text === q ? 1 : text.startsWith(q) ? 2 : 3,
    });
  }
  return hits.sort((a, b) => a.rank - b.rank).slice(0, 5);
}

// A keycap opens the live shortcut sheet. Numbers in settings, code
// examples and literal paths remain plain code.
const keyPattern =
  /^(?:(?:Ctrl|Shift|Alt|Mod)\+)*(?:F[1-9]\d?|[A-Z]|Tab|Enter|Esc|Backspace|Delete|Пробел|Page Up|Page Down|Home|End|\?|\[|\]|[,.]|[0-9])$/;
export function decorate(html: string, hints: KeyHints, tableOfDefaults: boolean) {
  const template = document.createElement("template");
  template.innerHTML = html;
  function cap(text: string, id: string, title: string) {
    const action = document.createElement("button");
    action.type = "button";
    action.className = "manual-key";
    action.dataset.shortcut = id;
    if (id) action.dataset.i18n = id;
    action.dataset.label = title;
    action.title =
      (id && hasKey(bindingLabels, id) ? "Проверить назначение" : "Найти в сочетаниях клавиш") +
      " · " +
      title;
    action.setAttribute("aria-label", action.title);
    const keyboard = document.createElement("kbd");
    keyboard.textContent = text;
    action.append(keyboard);
    return action;
  }
  for (const el of template.content.querySelectorAll("code")) {
    const word = el.textContent;
    if (el.closest("pre,button") || !keyPattern.test(word)) continue;
    const row = el.closest("p,li,tr")?.textContent ?? "";
    if (
      /^\d$/.test(word) &&
      (!/клавиш|нажмите|нажать/i.test(row) || !["5", "6", "7", "8"].includes(word))
    )
      continue;
    if (["X", "Y", "Z"].includes(word) && !row.includes("клавиш") && !row.includes("удерживайте"))
      continue;
    const key = word.replaceAll("+", " ");
    const label = key.includes("Ctrl ") ? shortcutLabel(key) : word;
    const kbd = document.createElement("kbd");
    kbd.textContent = label;
    if (tableOfDefaults && (el.closest("table") || word === "Ctrl+D" || word === "Ctrl+Shift+D"))
      el.replaceWith(kbd);
    else if (/^(Ctrl\+|F\d|Shift\+Пробел|Tab|Enter|Esc|\?)/.test(word))
      el.replaceWith(cap(label, "", word));
    else el.replaceWith(kbd);
  }
  for (const el of template.content.querySelectorAll<HTMLButtonElement>("button[data-doc-command]")) {
    const id = el.dataset.docCommand ?? "";
    const title = commandTitle(id, el.textContent);
    el.title = "Показать в редакторе · " + title;
    const path = menuCommands.get(id)?.path;
    if (path && el.textContent.includes("→")) el.textContent = path;
    const keys = shortcut(id, hints);
    if (keys) el.after(cap(keys, id, title));
    else if (hasKey(bindingLabels, id) && tableOfDefaults) el.after(cap("—", id, title));
  }
  return template.innerHTML;
}

function step(el: HTMLElement): Step {
  const id = el.dataset.docCommand ?? "";
  const title = commandTitle(id, el.textContent);
  const keys = el.nextElementSibling;
  const shortcut = keys?.matches(".manual-key") ? keys.textContent : "";
  const row = el.closest("tr");
  let description = "";
  if (row) {
    const rest = [...row.cells]
      .filter((td) => !td.contains(el))
      .map((td) => td.textContent.trim())
      .join(" · ");
    if (rest) description = id.startsWith("seq-") ? "В этом уроке выберите «" + rest + "»." : rest;
  } else {
    const parent = el.closest("p,li");
    if (parent) {
      const clone = parent.cloneNode(true);
      if (clone instanceof Element) {
        for (const key of clone.querySelectorAll(".manual-key")) key.remove();
        const list = clone.textContent.split(/(?<=[.?!])\s+(?=[А-ЯЁA-Z])/u);
        description = list.find((s) => s.includes(el.textContent)) ?? "";
      }
    }
  }
  if (description.length > 185) description = description.slice(0, 180).replace(/\s+\S*$/, "") + "…";
  return { id, title, shortcut, description };
}
export function tourFor(root: Element, chapter: string, trigger?: HTMLElement): Tour {
  const refs = [...root.querySelectorAll<HTMLElement>("button[data-doc-command]")];
  const seen = new Set<string>();
  let index = 0;
  const steps: Step[] = [];
  for (const el of refs) {
    const id = el.dataset.docCommand ?? "";
    if (!trigger && menuCommands.has(id) && !workshops[chapter]?.includes(id)) continue;
    if (seen.has(id)) {
      if (el === trigger) index = steps.findIndex((s) => s.id === id);
      continue;
    }
    seen.add(id);
    if (el === trigger) index = steps.length;
    steps.push(step(el));
  }
  if (!trigger && workshops[chapter]) {
    const order = workshops[chapter];
    const route = order.flatMap((id) => steps.filter((s) => s.id === id));
    return { steps: route, index: 0, chapter, practice: true };
  }
  return { steps, index, chapter };
}
