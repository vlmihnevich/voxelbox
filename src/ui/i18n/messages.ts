import type { Locale } from "./locale.ts";

// A control and its handbook link share a command id. Only ambiguous
// captions need an explicit key. Keep their Russian text as the fallback.
const contextualLabels = {
  "frame-width": "Ш",
  "frame-height": "В",
  "repeat-geometry": "Повторить",
  "photo-cancel": "Отменить",
  "palette-hue": "Тон",
  "select-marquee": "Рамка",
  "transform-origin": "Начало",
  "zoom-value": "Масштаб",
  "rt-bloomEnabled": "Свечение",
  "rt-sunPitch": "Высота",
  "rt-pass": "Канал",
} as const;

type Context = keyof typeof contextualLabels;
export type Catalog = Readonly<Record<string, string> & Record<`@${Context}`, string>>;
export type Translate = (source: string, context?: string) => string;

const russian = /[а-яё]/i;
const word = /[а-яё]/iu;
const normalize = (value: string) => value.trim().replace(/\s+/g, " ");

function isContext(value: string | undefined): value is Context {
  return !!value && Object.hasOwn(contextualLabels, value);
}

// Prefer a complete message. Status lines, key hints and axis labels also
// combine translated fragments with values, filenames and live key bindings.
export function translator(catalog: Catalog): Translate {
  const phrases = new Map<string, string[]>();
  for (const key of Object.keys(catalog)) {
    const first = key.match(/[а-яё]+/iu)?.[0];
    if (!first || key.length < 2) continue;
    const entries = phrases.get(first) ?? [];
    entries.push(key);
    phrases.set(first, entries);
  }
  for (const list of phrases.values()) list.sort((a, b) => b.length - a.length);
  return function translate(source: string, context?: string): string {
    if (!russian.test(source)) return source;
    const key = normalize(source);
    if (isContext(context)) {
      const label = contextualLabels[context];
      // The handbook wraps command names in a tooltip. Sliders append
      // units and an accessible role to the same short label.
      if (key === label) return source.replace(label, () => catalog[`@${context}`]);
      if (key.endsWith(" · " + label) || key.startsWith(label + ", °")) {
        return translate(source.replace(label, () => catalog[`@${context}`]));
      }
    }
    if (Object.hasOwn(catalog, key)) return source.replace(source.trim(), () => catalog[key]);
    let result = "",
      offset = 0;
    for (const match of source.matchAll(/[а-яё]+/giu)) {
      const at = match.index;
      if (at < offset) continue;
      for (const phrase of phrases.get(match[0]) ?? []) {
        const start = at - phrase.indexOf(match[0]);
        const end = start + phrase.length;
        if (start < offset || !source.startsWith(phrase, start)) continue;
        // An inserted name may follow an opening quote. Only a phrase that
        // itself ends in a letter can stop in the middle of a word.
        if (word.test(phrase.at(-1) ?? "") && word.test(source[end] ?? "")) continue;
        result += source.slice(offset, start) + catalog[phrase];
        offset = end;
        break;
      }
    }
    return result + source.slice(offset);
  };
}

const attributes = [
  "title",
  "label",
  "aria-label",
  "aria-description",
  "aria-valuetext",
  "placeholder",
  "alt",
];
// Project data, editable text, code samples and native language names keep
// their original spelling even when they happen to match a UI message.
const exclude = [
  "style",
  "script",
  "textarea",
  "pre",
  "[contenteditable]",
  '[translate="no"]',
  "#language-menu button",
  "#filename",
  "#pal-annotation",
  "#fx-args",
  "#fx-local option",
  "#preset-list option[value]:not([value=''])",
  "#leave-group span",
  "#pr-name",
  "#pr-items button",
  "#lib-items button",
  ".command-in",
  ".world-rename-form output",
  ".world-menu-label span",
].join(",");

// Panels are created by both DOM code and lazy React roots. Keep the source
// on the node, never in a reverse dictionary (multiple labels can coincide).
// Changing language only edits text and presentation attributes, preserving
// focus, the WebGL session, selections and unsaved form values.
export function bindTranslations() {
  type Entry = { source: string; shown: string };
  const originals = new WeakMap<Node, Map<string, Entry>>();
  document.voxelboxSource = (node, name) => {
    const value = node.getAttribute(name) ?? "";
    const entry = originals.get(node)?.get(name);
    return entry?.shown === value ? entry.source : value;
  };
  let t: Translate = (value) => value;
  function update(node: Text | Element, name = "") {
    const value = node instanceof Text ? node.data : node.getAttribute(name);
    const record = originals.get(node);
    if (!value) {
      record?.delete(name);
      return;
    }
    const previous = record?.get(name);
    const source = previous?.shown === value ? previous.source : value;
    if (!russian.test(source)) {
      record?.delete(name);
      return;
    }
    const owner = node instanceof Text ? node.parentElement : node;
    const scope = owner?.closest("[data-i18n],[data-doc-command]");
    const context = scope?.getAttribute("data-i18n") ?? scope?.getAttribute("data-doc-command");
    const shown = t(source, context ?? undefined);
    if (value === shown) {
      if (previous && previous.shown !== value) record?.delete(name);
      return;
    }
    const entries = record ?? new Map<string, Entry>();
    entries.set(name, { source, shown });
    originals.set(node, entries);
    if (node instanceof Text) node.data = shown;
    else node.setAttribute(name, shown);
  }
  function visit(node: Node) {
    if (node instanceof Text) {
      update(node);
      return;
    }
    if (!(node instanceof Element) || node.matches(exclude)) return;
    for (const name of attributes) if (node.hasAttribute(name)) update(node, name);
    for (const child of node.childNodes) visit(child);
  }
  const observer = new MutationObserver((changes) => {
    for (const { target, type, addedNodes, attributeName } of changes) {
      if (!target.isConnected) continue;
      if (type === "childList" && !addedNodes.length) continue;
      const element = target instanceof Element ? target : target.parentElement;
      if (element?.closest(exclude)) continue;
      if (type === "childList") {
        for (const node of addedNodes) if (node.parentNode === target) visit(node);
      } else if (target instanceof Element && attributeName) update(target, attributeName);
      else if (target instanceof Text) update(target);
    }
  });
  let active = false;
  return (code: Locale, translate: typeof t) => {
    if (!active && code === "ru") return;
    observer.disconnect();
    active = code !== "ru";
    t = translate;
    visit(document.documentElement);
    if (active)
      observer.observe(document.documentElement, {
        subtree: true,
        childList: true,
        characterData: true,
        attributeFilter: attributes,
      });
  };
}
