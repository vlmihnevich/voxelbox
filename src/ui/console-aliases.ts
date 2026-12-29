import { hasKey } from "../model/values.ts";
import type { ParsedCommand } from "./console-context.ts";
import { $ } from "./controls.ts";
import { requireValue } from "./console-values.ts";

// Literal native menu events. Never interpret a user-supplied DOM path.
const menus = {
  "ui/popup_anim.hidden": [
    ["frame-edit", "frame-config"],
    ["asel", "arev", "task play"],
  ],
  "ui/popup_outline.hidden": [["object-menu"], ["sort", "oexpand", "ohide"]],
  "ui/popup_layer.hidden": [["scene-layer-menu"], ["osel_layer", "lay_sort", "lay_vis"]],
  "ui/popup_pal.hidden": [
    ["pal-more"],
    [
      "pal_sel copy",
      "pal_sel all",
      "pal_sel inv",
      "pal_sel none",
      "pal_sel flag",
      "pal sort",
      "pal paste",
      "pal mask",
      "rand",
      "sel_col",
    ],
  ],
  "ui/popup_import.hidden": [
    ["import-button", "file-button"],
    ["open", "i", "i_model"],
  ],
};

export function panelAliases(list: ParsedCommand[]) {
  const first = list[0];
  let popup: string[][] | undefined;
  if (first.name === "set" && hasKey(menus, first.args[0])) {
    const key = first.args[0],
      value = first.args[1];
    requireValue(first.args.length === 2 && value === "1", "Допустимо только закрытие меню.");
    popup = menus[key];
    list = list.slice(1);
  }

  // This exact pair is one import dialog, never a general batch of UI actions.
  const [input, pack] = list;
  if (
    list.length === 2 &&
    input.name === "i" &&
    input.args.length === 1 &&
    input.args[0] === "<drop>" &&
    pack.name === "opack" &&
    pack.args.length === 1 &&
    pack.args[0] === "loop"
  )
    list = [{ ...input, sprites: true }];

  if (!popup) return { list };
  const [triggers, allowed] = popup;
  if (list.length) {
    const action = ["task", "pal", "pal_sel"].includes(input.name)
      ? input.name + " " + input.args[0]
      : input.name;
    requireValue(list.length === 1 && allowed.includes(action), "Укажите одно действие этого меню.");
  }
  return {
    list,
    close() {
      // Use the same close path as a second click. Keep focus, aria-expanded
      // and the menu controller's active panel in sync.
      if (typeof document === "undefined") return;
      for (const id of triggers) {
        const trigger = document.getElementById(id);
        // On phones the single menu trigger owns all four pages.
        if (
          id === "file-button" &&
          document.getElementById("file-menu")?.dataset.activeMenu !== "import"
        )
          continue;
        if (trigger?.getAttribute("aria-expanded") === "true") trigger.click();
      }
    },
  };
}

export const panelSettings = ["option_import", "ui/scene.ruler", "ui/scene.cube"];
export const aliasHelp = {
  pt_mtl: "set pt_mtl _trans [0–1] · прочитать или изменить pt_trans",
  option_import: "set option_import patt_match · переключить подбор цветов штампов",
  "ui/scene.ruler": "set ui/scene.ruler · показать или скрыть линейку",
  "ui/scene.cube": "set ui/scene.cube · показать или скрыть куб видов",
};

export function switchPanelSetting(args: string[]) {
  const [key, option] = args;
  requireValue(panelSettings.includes(key));
  const match = key === "option_import";
  requireValue(match ? args.length === 2 && option === "patt_match" : args.length === 1);
  const cube = key === "ui/scene.cube";
  const field = cube ? $("view-widget", "select") : $(match ? "lib-match" : "ruler", "input");
  requireValue(field && !field.disabled, "Сейчас это действие недоступно.");
  if (cube) {
    field.value = field.value === "cube" ? "off" : "cube";
    field.dispatchEvent(new Event("change", { bubbles: true }));
  } else field.click();
  const label = match ? "Подбор цветов штампов" : cube ? "Куб видов" : "Линейка";
  return (
    label + " · " + (("checked" in field ? field.checked : field.value === "cube") ? "вкл." : "выкл.")
  );
}
