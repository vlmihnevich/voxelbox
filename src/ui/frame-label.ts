import { locale } from "./i18n/locale.ts";

export function formatFrames(count: number) {
  const n = new Intl.PluralRules(locale()).select(count);
  return count.toLocaleString(locale()) + (n === "one" ? " кадр" : n === "few" ? " кадра" : " кадров");
}
