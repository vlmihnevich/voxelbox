import { $ } from "../controls.ts";
import { chooseLocale, isLocale, languages, type Locale } from "./locale.ts";
import { bindTranslations, translator } from "./messages.ts";

const key = "voxelbox.locale.v1";
const catalogs = {
  en: () => import("./en.ts"),
  es: () => import("./es.ts"),
  fr: () => import("./fr.ts"),
  de: () => import("./de.ts"),
  "zh-CN": () => import("./zh-CN.ts"),
  ko: () => import("./ko.ts"),
};
function savedLocale() {
  try {
    const saved = localStorage.getItem(key);
    if (isLocale(saved)) return saved;
  } catch {
    // Private browsing can disallow storage, including on file: URLs.
  }
  return "ru";
}

export function installLanguages() {
  const menu = $("language-menu");
  const choices = Object.entries(languages).map(([code, name]) => {
    const item = document.createElement("button");
    item.type = "button";
    item.lang = code;
    item.textContent = name;
    item.setAttribute("role", "menuitemradio");
    item.onclick = () => chooseLocale(code);
    menu.append(item);
    return item;
  });
  const render = bindTranslations();
  let request = 0;
  async function apply(code: Locale, save: boolean) {
    const current = ++request;
    const messages =
      code === "ru"
        ? null
        : await catalogs[code]().then(
            (module) => module.default,
            () => null,
          );
    if (code !== "ru" && !messages) {
      if (current === request) $("message").textContent = "Не удалось загрузить язык.";
      return;
    }
    if (current !== request) return;
    if (save) {
      try {
        localStorage.setItem(key, code);
      } catch {
        // The locale is still available for this session.
      }
    }
    const t = messages ? translator(messages) : (text: string) => text;
    document.documentElement.lang = code;
    document.voxelboxTranslate = t;
    document.documentElement.style.setProperty("--example-label", JSON.stringify(t("Пример")));
    for (const choice of choices) choice.setAttribute("aria-checked", String(choice.lang === code));
    render(code, t);
    window.dispatchEvent(new Event("voxelbox-localized"));
  }
  window.addEventListener("voxelbox-language", (event) => {
    if (!(event instanceof CustomEvent)) return;
    const data: CustomEvent<unknown> = event;
    if (typeof data.detail === "string" && isLocale(data.detail)) void apply(data.detail, true);
  });
  void apply(savedLocale(), false);
}
