import { $, button, query } from "./controls.ts";
import { appleKeys, shortcutAria, shortcutLabel } from "./shortcut-label.ts";

// Only the command list is a menu. The secondary pages contain regular
// form controls, with native text editing, Tab order and selection keys.
export function paletteMenu() {
  const popup = $("pal-menu");
  const list = $("pal-commands");
  const trigger = button("pal-more");
  trigger.setAttribute("aria-haspopup", "dialog");
  const shortcuts = new Map<string, HTMLButtonElement>();
  for (const hint of list.querySelectorAll<HTMLElement>("kbd[data-key]")) {
    const key = hint.dataset.key;
    const item = hint.closest("button");
    if (!key || !item) continue;
    shortcuts.set("Key" + key, item);
    hint.dataset.slot = "menubar-shortcut";
    hint.dataset.apple = String(appleKeys);
    hint.textContent = shortcutLabel("Mod " + key);
    hint.setAttribute("aria-hidden", "true");
    item.setAttribute("aria-keyshortcuts", shortcutAria("Mod " + key));
  }

  const items = [...list.querySelectorAll<HTMLButtonElement>("button")];
  function focusItem(item: HTMLButtonElement) {
    for (const other of items) other.tabIndex = other === item ? 0 : -1;
    item.focus();
  }
  trigger.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    e.stopPropagation();
    if (popup.hidden) trigger.click();
    if (e.key === "ArrowUp") focusItem(items[items.length - 1]);
  });
  let opened: { page: HTMLElement; launcher: HTMLButtonElement } | undefined;
  function back() {
    if (!opened) return;
    const { page, launcher } = opened;
    opened = undefined;
    page.hidden = true;
    list.hidden = false;
    popup.dispatchEvent(new Event("panelresize"));
    focusItem(launcher);
  }
  for (const launcher of items) {
    launcher.tabIndex = -1;
    const target = launcher.getAttribute("aria-controls");
    if (!target) continue;
    const page = $(target);
    launcher.onclick = (event) => {
      opened = { page, launcher };
      list.hidden = true;
      page.hidden = false;
      popup.scrollTop = 0;
      page.dispatchEvent(new Event("panelopen"));
      popup.dispatchEvent(new Event("panelresize"));
      // Keyboard navigation can go straight back with Left. A pointer
      // opening the notes page can start typing immediately.
      const target = event.detail ? "input:not([hidden]), select" : ".pal-back";
      query(page, target).focus({ preventScroll: true });
    };
    query(page, ".pal-back").onclick = back;
  }
  popup.addEventListener("panelopen", () => {
    if (opened) {
      opened.page.hidden = true;
      opened = undefined;
    }
    list.hidden = false;
    popup.scrollTop = 0;
    focusItem(items[0]);
  });
  popup.addEventListener("keydown", (e) => {
    if (e.isComposing || e.defaultPrevented) return;
    // Letter and deletion shortcuts must never edit voxels behind the menu.
    if (!e.ctrlKey && !e.metaKey) e.stopPropagation();
    if (opened) {
      if (e.key === "ArrowLeft" && e.target instanceof HTMLButtonElement) {
        e.preventDefault();
        back();
      }
      return;
    }
    const mod = e.ctrlKey || e.metaKey;
    if (mod && !e.altKey && !e.shiftKey) {
      const action = shortcuts.get(e.code);
      if (!action) return;
      e.preventDefault();
      e.stopPropagation();
      if (!e.repeat) action.click();
      return;
    }
    if (mod || e.altKey || e.shiftKey) return;
    const enabled = items.filter((item) => !item.disabled);
    const active = enabled.findIndex((item) => document.activeElement === item);
    if (active === -1) return;
    if (e.key === "ArrowRight") {
      if (enabled[active].hasAttribute("aria-controls")) enabled[active].click();
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      const delta = e.key === "ArrowDown" ? 1 : -1;
      focusItem(enabled[(active + delta + enabled.length) % enabled.length]);
    } else if (e.key === "Home" || e.key === "End") {
      focusItem(enabled[e.key === "Home" ? 0 : enabled.length - 1]);
    } else return;
    e.preventDefault();
  });
}
