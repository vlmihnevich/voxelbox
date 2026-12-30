import { isRecord, parseJson } from "../model/values.ts";
import { button } from "./controls.ts";
import { bindFileAction, runFileAction, fileActionEnabled, type MenuName } from "./file-commands.ts";

export type Scheme = "light" | "dark" | "system";
export type Accent = "teal" | "blue" | "violet" | "amber";
export type Appearance = { scheme: Scheme; accent: Accent };
export type MenuFocus = "first" | "last" | "pointer";
const storageKey = "voxelbox.appearance.v1";

function readAppearance(): Appearance {
  const defaults: Appearance = { scheme: "dark", accent: "teal" };
  try {
    const saved = parseJson(localStorage.getItem(storageKey) ?? "{}");
    if (!isRecord(saved)) return defaults;
    const { scheme, accent } = saved;
    return {
      scheme: scheme === "light" || scheme === "system" ? scheme : "dark",
      accent: accent === "blue" || accent === "violet" || accent === "amber" ? accent : "teal",
    };
  } catch {
    return defaults;
  }
}
export function applyAppearance(settings = readAppearance()) {
  const isDark =
    settings.scheme === "system"
      ? matchMedia("(prefers-color-scheme: dark)").matches
      : settings.scheme === "dark";
  const root = document.documentElement;
  root.classList.toggle("dark", isDark);
  root.classList.toggle("light", !isDark);
  root.dataset.accent = settings.accent;
  root.dataset.theme = settings.scheme;
  document
    .querySelector("meta[name=theme-color]")
    ?.setAttribute("content", isDark ? "#181a1f" : "#ffffff");
}
export function installAppearance(status: (message: string) => void) {
  const system = matchMedia("(prefers-color-scheme: dark)");
  let settings = readAppearance();
  function apply() {
    applyAppearance(settings);
  }
  function change(next: Appearance) {
    settings = next;
    apply();
    try {
      localStorage.setItem(storageKey, JSON.stringify(settings));
    } catch {
      status("Оформление изменено для этого окна. Сохранение настроек недоступно.");
    }
  }
  apply();
  system.addEventListener("change", () => {
    if (settings.scheme === "system") apply();
  });
  bindFileAction("file-keys", () => button("help").click());
  bindFileAction("file-save", () => button("save").click());
  bindFileAction("file-reset", () => button("ui-reset").click());
  bindFileAction("file-timeline", () => button("timeline-toggle").click());
  bindFileAction("file-appearance", () => button("theme-toggle").click());
  window.addEventListener("keydown", (event) => {
    if (
      event.key !== "F10" ||
      event.shiftKey ||
      event.metaKey ||
      event.ctrlKey ||
      event.altKey ||
      document.querySelector("dialog[open]")
    )
      return;
    event.preventDefault();
    const active = document.querySelector<HTMLButtonElement>('#main-menu button[aria-expanded="true"]');
    if (active) active.click();
    else button("file-button").focus({ preventScroll: true });
  });

  // Share one lazy boundary between the native-style menu bar and preferences.
  // Loading these controls never mounts React on the viewport or the inspectors.
  const controller = new AbortController();
  const { signal } = controller;
  let pending: { menu: MenuName | "theme"; focus: MenuFocus } | undefined;
  let loading = false;
  async function open(menu: MenuName | "theme", focus: MenuFocus) {
    pending = pending?.menu === menu ? undefined : { menu, focus };
    if (loading) return;
    loading = true;
    try {
      const { mountChrome } = await import("./editor-chrome.tsx");
      if (!pending) return;
      mountChrome({
        initial: pending.menu,
        initialFocus: pending.focus,
        settings,
        change,
        run: runFileAction,
        enabled: fileActionEnabled,
      });
      controller.abort();
    } catch {
      status("Не удалось открыть меню. Повторите попытку.");
    } finally {
      loading = false;
      pending = undefined;
    }
  }
  for (const name of ["file", "import", "export", "view", "theme"] as const) {
    const target = button(name === "theme" ? "theme-toggle" : name + "-button");
    target.addEventListener("click", (event) => void open(name, event.detail ? "pointer" : "first"), {
      signal,
    });
    target.addEventListener(
      "keydown",
      (event) => {
        if (name !== "theme" && ["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key)) {
          const items = Array.from(
            document.querySelectorAll<HTMLButtonElement>("#main-menu button"),
          ).filter((item) => item.getClientRects().length);
          const index = items.indexOf(target);
          const at =
            event.key === "Home"
              ? 0
              : event.key === "End"
                ? items.length - 1
                : (index + (event.key === "ArrowRight" ? 1 : -1) + items.length) % items.length;
          event.preventDefault();
          event.stopPropagation();
          items[at]?.focus();
          return;
        }
        if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
        event.preventDefault();
        event.stopPropagation();
        void open(name, event.key === "ArrowUp" ? "last" : "first");
      },
      { signal },
    );
  }
  window.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Escape" && pending) {
        event.preventDefault();
        event.stopImmediatePropagation();
        pending = undefined;
      }
    },
    { capture: true, signal },
  );
  document.addEventListener(
    "pointerdown",
    (event) => {
      if (!(event.target instanceof Element && event.target.closest("#main-menu,#appearance-control")))
        pending = undefined;
    },
    { capture: true, signal },
  );
}
