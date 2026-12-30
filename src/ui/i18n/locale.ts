import type { Translate } from "./messages.ts";

// The editor, handbook and menus can run in separately bundled modules.
// The document owns the active locale so all three use the same catalog.
export const languages = {
  ru: "Русский",
  en: "English",
  es: "Español",
  fr: "Français",
  de: "Deutsch",
  "zh-CN": "简体中文",
  ko: "한국어",
} as const;
export type Locale = keyof typeof languages;
export const defaultLocale: Locale = "en";
// Native option menus only support text on some platforms. The editor
// renders the matching SVG flags independently of emoji font support.
export const flags: Record<Locale, string> = {
  ru: "🇷🇺",
  en: "🇺🇸",
  es: "🇪🇸",
  fr: "🇫🇷",
  de: "🇩🇪",
  "zh-CN": "🇨🇳",
  ko: "🇰🇷",
};
export function isLocale(value: string | null): value is Locale {
  return value !== null && Object.hasOwn(languages, value);
}
export function locale(): Locale {
  const code = typeof document === "undefined" ? null : document.documentElement.lang;
  return isLocale(code) ? code : defaultLocale;
}
declare global {
  interface Document {
    voxelboxSource?: (node: Element, name: string) => string;
    voxelboxTranslate?: Translate;
  }
}
export function translate(source: string, context?: string) {
  return typeof document === "undefined"
    ? source
    : (document.voxelboxTranslate?.(source, context) ?? source);
}
export function chooseLocale(value: string) {
  if (isLocale(value)) window.dispatchEvent(new CustomEvent("voxelbox-language", { detail: value }));
}
export function subscribeLocale(update: () => void) {
  window.addEventListener("voxelbox-localized", update);
  return () => window.removeEventListener("voxelbox-localized", update);
}

// Use the untranslated attribute when constructing a new binding hint.
export function sourceAttribute(node: Element, name: string) {
  return document.voxelboxSource?.(node, name) ?? node.getAttribute(name) ?? "";
}
