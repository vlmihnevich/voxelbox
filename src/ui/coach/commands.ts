// Labels come from the editor and its current keymap. Article text only
// supplies the surrounding explanation and which control to point at.
import { bindingLabels, keys, type Profile, type Binding } from "../bindings.ts";
import { binding } from "../binding-display.ts";
import { menus, menuNames, type MenuName } from "../file-commands.ts";
import { shortcutLabel } from "../shortcut-label.ts";
import { hasKey } from "../../model/values.ts";

export type KeyHints = { profile: Profile; labels: Readonly<Partial<Record<Binding, string>>> };
export function currentKeys(): KeyHints {
  const labels: Record<string, string> = {};
  for (const id of Object.keys(bindingLabels)) if (hasKey(bindingLabels, id)) labels[id] = binding(id);
  return { profile: keys.profile, labels };
}
type MenuInfo = { menu: MenuName; name: string; combo: string; path: string };
export const menuCommands = new Map<string, MenuInfo>();
for (const [menu, parts] of Object.entries(menus)) {
  if (!hasKey(menuNames, menu)) continue;
  for (const group of parts)
    for (const item of group) {
      const [id, name, combo = ""] = item;
      menuCommands.set(id, { menu, name, combo, path: menuNames[menu] + " → " + name });
    }
}
const fixed: Readonly<Partial<Record<string, string>>> = {
  "mode-render": "F2",
  "mode-world": "Tab",
  "mode-model": "Tab",
  "rt-save": "6",
  "save-view": "7",
  "load-view": "8",
  save: "Mod S",
  undo: "Mod Z",
  redo: "Mod Shift Z",
  "select-move": "J",
  "select-layer": "Mod A",
  "frame-play": "Shift Space",
  "frame-key": "F5",
  manipulate: "J",
  group: "Mod R",
  ungroup: "Mod Shift R",
  "object-ground": "G",
  unlink: "Mod T",
  grid: "Mod G",
  edges: "Mod E",
  shadow: "Mod W",
  ground: "Mod U",
  frame: "Mod F",
};
export function shortcut(id: string, sheet: KeyHints) {
  if (hasKey(bindingLabels, id)) return sheet.labels[id] ?? "";
  if (id === "frame-key" && sheet.profile === "voxelbox") return "K / F5";
  if (id === "clone-object" || id === "link-object")
    return sheet.profile === "voxelbox"
      ? shortcutLabel(id === "clone-object" ? "Mod D" : "Mod Shift D")
      : "";
  if (id === "select-clear") return sheet.profile === "magic" ? shortcutLabel("Mod D") : "Esc";
  const name = menuCommands.get(id)?.combo || fixed[id];
  return name ? shortcutLabel(name) : "";
}
export function commandTitle(id: string, label: string) {
  return menuCommands.get(id)?.path ?? (hasKey(bindingLabels, id) ? bindingLabels[id] : label);
}
export type Step = { id: string; title: string; description: string; shortcut: string };
export type Tour = { steps: Step[]; index: number; chapter: string; practice?: boolean };
export type GuideAction = { spotlight: Tour } | { shortcut: string; label: string };
