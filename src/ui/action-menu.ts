import type { ActionItem } from "./shadcn/action-menu.tsx";
import { icon } from "./icons.ts";

// Only import React when a menu opens. The editor chrome and inspector use
// a single lazy module in both the development server and offline build.
export function actionMenus(
  panel: HTMLElement,
  signal: AbortSignal,
  status: (message: string) => void,
) {
  let current: AbortController | undefined;
  const close = () => current?.abort();
  signal.addEventListener("abort", close, { once: true });
  panel.addEventListener("scroll", close, { signal });

  function addMenu(parent: HTMLElement, title: string, label: string, items: readonly ActionItem[]) {
    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "flat rt-menu-trigger";
    trigger.title = title;
    trigger.setAttribute("aria-label", title);
    trigger.setAttribute("aria-haspopup", "menu");
    trigger.setAttribute("aria-expanded", "false");
    trigger.append(label, icon(label ? "chevron" : "more"));
    parent.append(trigger);
    async function open(focus: "pointer" | "first" | "last") {
      const wasOpen = trigger.getAttribute("aria-expanded") === "true";
      close();
      if (wasOpen) return;
      const controller = new AbortController();
      const pending = new AbortController();
      current = controller;
      trigger.setAttribute("aria-expanded", "true");
      controller.signal.addEventListener(
        "abort",
        () => {
          pending.abort();
          trigger.setAttribute("aria-expanded", "false");
          current = undefined;
        },
        { once: true },
      );
      // If a first load races an outside click or Escape, never open a
      // menu after the user has moved on to a different control.
      document.addEventListener(
        "pointerdown",
        (event) => {
          if (!(event.target instanceof Node && trigger.contains(event.target))) controller.abort();
        },
        { signal: pending.signal },
      );
      document.addEventListener(
        "keydown",
        (event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            event.stopPropagation();
            controller.abort();
          } else if (event.key === "Tab") controller.abort();
        },
        { signal: pending.signal },
      );
      try {
        const { showActions } = await import("./editor-chrome.tsx");
        if (controller.signal.aborted) return;
        if (!trigger.getClientRects().length) return close();
        showActions(trigger, items, focus, controller);
      } catch {
        controller.abort();
        status("Не удалось открыть меню. Повторите попытку.");
      } finally {
        pending.abort();
      }
    }
    trigger.onclick = (event) => void open(event.detail ? "pointer" : "first");
    trigger.onkeydown = (event) => {
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
      event.preventDefault();
      event.stopPropagation();
      void open(event.key === "ArrowUp" ? "last" : "first");
    };
    return trigger;
  }
  return { addMenu, close };
}
