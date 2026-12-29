// Keep one tab stop in each toolbar. Children and pressed state can change
// when the inspector is docked, on a shortcut or after loading the renderer.
const groups = '[data-slot="toggle-group"], #world-actions, .rt-tabs';

export function installToggleGroups() {
  function items(group: Element) {
    return Array.from(group.querySelectorAll<HTMLButtonElement>(":scope > button:enabled")).filter(
      (button) => button.getClientRects().length,
    );
  }

  function current(group: Element, active: HTMLButtonElement) {
    for (const button of group.querySelectorAll<HTMLButtonElement>(":scope > button"))
      button.tabIndex = button === active ? 0 : -1;
  }

  // Resolve on Tab rather than watching the entire document for mode and layout changes.
  window.addEventListener(
    "keydown",
    (event) => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key === "Tab") {
        const root = document.querySelector("dialog[open]") ?? document;
        for (const group of root.querySelectorAll(groups)) {
          const buttons = items(group);
          const active =
            buttons.find((button) => button === document.activeElement) ??
            buttons.find((button) => button.matches('[aria-pressed="true"]')) ??
            buttons[0];
          if (active) current(group, active);
        }
        return;
      }
      const target = event.target;
      if (!(target instanceof HTMLButtonElement) || event.shiftKey) return;
      const group = target.parentElement;
      if (!group?.matches(groups)) return;
      const backward = event.key === "ArrowLeft" || event.key === "ArrowUp";
      const forward = event.key === "ArrowRight" || event.key === "ArrowDown";
      if (!backward && !forward && event.key !== "Home" && event.key !== "End") return;
      const buttons = items(group);
      const index = buttons.indexOf(target);
      if (index === -1) return;
      const next =
        event.key === "Home"
          ? 0
          : event.key === "End"
            ? buttons.length - 1
            : (index + (backward ? -1 : 1) + buttons.length) % buttons.length;
      event.preventDefault();
      event.stopPropagation();
      current(group, buttons[next]);
      buttons[next].focus();
    },
    true,
  );
}
