import { $, button } from "./controls.ts";

// The popup owns its tabs, while controls remain attached to their owners
// for hotkeys and console commands even when their pane is not displayed.
export function viewTabs(root: HTMLElement) {
  const entries = ["camera", "canvas", "controls"].map((id) => ({
    trigger: button("view-" + id + "-tab"),
    pane: $("view-" + id + "-pane"),
  }));
  function activate(current: (typeof entries)[number], focus: boolean) {
    for (const entry of entries) {
      const selected = entry === current;
      entry.pane.hidden = !selected;
      entry.trigger.setAttribute("aria-selected", String(selected));
      entry.trigger.tabIndex = selected ? 0 : -1;
    }
    root.scrollTop = 0;
    root.dispatchEvent(new Event("panelresize"));
    if (focus) current.trigger.focus({ preventScroll: true });
  }
  for (const entry of entries) {
    entry.trigger.onclick = () => activate(entry, true);
    entry.trigger.onkeydown = (event) => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      event.stopPropagation();
      const available = entries.filter((item) => !item.trigger.hidden);
      const i = available.indexOf(entry);
      const next =
        event.key === "Home"
          ? 0
          : event.key === "End"
            ? available.length - 1
            : (i + available.length + (event.key === "ArrowLeft" ? -1 : 1)) % available.length;
      activate(available[next], true);
    };
  }
  activate(entries[0], false);
  return (trace: boolean) => {
    const canvas = entries[1];
    if (canvas.trigger.hidden === trace) return;
    canvas.trigger.hidden = trace;
    if (trace && !canvas.pane.hidden) activate(entries[0], false);
  };
}
