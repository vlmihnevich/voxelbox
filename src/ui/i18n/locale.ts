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
export function isLocale(value: string | null): value is Locale {
  return value !== null && Object.hasOwn(languages, value);
}
export function locale(): Locale {
  const code = typeof document === "undefined" ? null : document.documentElement.lang;
  return isLocale(code) ? code : "ru";
}
declare global {
  interface Document {
    voxelboxSource?: (node: Element, name: string) => string;
    voxelboxTranslate?: (source: string) => string;
  }
}
export function translate(source: string) {
  return typeof document === "undefined" ? source : (document.voxelboxTranslate?.(source) ?? source);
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
