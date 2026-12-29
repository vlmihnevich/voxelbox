import { hasKey } from "../model/values.ts";
import type { ParsedCommand, Scope } from "./console-context.ts";
import { settingsSchema } from "../model/materials.ts";
import { builtInShaders } from "../io/shader-library.ts";
import { shaderLibrary, shaderToken } from "./shader-library.ts";
import { actions, actionOptions, isPanelAction } from "./console-actions.ts";
import { aliasHelp } from "./console-aliases.ts";
import { brushHelp, brushOptions } from "./console-brush.ts";
import { settingNames, cameraNames } from "./console-settings.ts";
import { timelineHelp, timelineSettingNames } from "./console-timeline.ts";
import { arity, requireValue } from "./console-values.ts";

// Keep the help order stable. The default scope belongs to the command,
// with argument-dependent exceptions below.
const model = (usage = "") => ({ scope: "model", usage }) as const;
const scene = (usage = "") => ({ scope: "scene", usage }) as const;
const shared = (usage = "") => ({ scope: "shared", usage }) as const;
const single = (usage = "") => ({ scope: "single", usage }) as const;
const primitives = ["elli", "cyli", "pyra", "cone"] as const;

const definitions = {
  help: shared("[команда] · help set b_type"),
  info: shared("[colors]"),
  log: shared("[scene|colors]"),
  index: shared("[индекс]"),
  rgb: model("R G B · каналы 0–255 для выбранных цветов"),
  pal_add: model("r|g|b|h|s|v число · оттенок в градусах, остальные каналы 0–255"),
  set: shared("параметр [значение или ^] · help set"),
  pal: model(
    "sort [порядок] | fill [индекс] | grad [A B] | swap A B | set A B | bw | mac | mask | paste | paste_region",
  ),
  pal_sel: model("all|none|inv|used|sel N …|flag [1|-1]|copy|copy_region"),
  sel_col: model("[1|-1]"),
  rand: model("[первый последний]"),
  undo: single(),
  redo: single(),
  voxel: model("X Y Z [индекс, 0 удаляет]"),
  box: model("X Y Z X2 Y2 Z2 [replace|add|subtract|intersect]"),
  sel: model("all|none|invert|grow|shrink|color N|connected X Y Z [color] [26]"),
  fill: model("[индекс]"),
  paint: model("[индекс]"),
  erase: model(),
  copy: model(),
  cut: model(),
  paste: model("[X Y Z]"),
  move: model("X Y Z"),
  rot: model("x|y|z градусы"),
  flip: model("x|y|z"),
  shear: model("x|y|z наклон1 [наклон2]"),
  scale: model("множитель | X Y Z | оси множитель [оси множитель …]"),
  loop: model("X Y Z | ось шаг"),
  repeat: model("оси число"),
  size: model("X Y Z"),
  crop: model(),
  fit: model(),
  shrink: model(),
  layer: model(
    "list|new [имя]|name имя|select N|toggle N|lock|hide|solo|copy|merge|delete|paint N|order шаг",
  ),
  color: model("индекс [#RRGGBB]"),
  shell: single("[толщина]"),
  seal: single("[индекс]"),
  erode: single("[число проходов]"),
  dilate: single("[число проходов]"),
  smooth: single("[число проходов]"),
  clean: single(),
  noise: single("[масштаб] [плотность %] [зерно] [add|paint|erase|replace]"),
  terrain: single("[масштаб] [высота %] [зерно] [add|paint|erase|replace]"),
  checker: single("[масштаб] [add|paint|erase|replace]"),
  xs: single("[-cur|-prev] [-n повторы] [wave|torus|shift|highlight|custom|[набор/]имя] [аргументы]"),
  cam: shared(cameraNames.join("|") + " [число]"),
  render: shared("параметр [значение]"),
  object: scene(
    "list|select ID|toggle ID|new X Y Z|name имя|move X Y Z|rot ось градусы|flip ось|copy|link|detach|group|ungroup|fit|paint индекс [layer|selection]|union|intersect|subtract|xor|delete",
  ),
  frame: single("номер"),
  key: scene("transform|shape"),
  full: model("[индекс]"),
  zero: model(),
  rev: model(),
  x2: model(),
  xh: model(),
  sel_all: model(),
  sel_none: model(),
  sel_inv: model(),
  rot90: model("ось"),
  mir: model("[ось]"),
  dia: model("ось"),
  prim: model(primitives.join("|")),
  mask: model(),
  tex: model(),
  fractal: model(),
  flood: single("[0]"),
  dil: single(),
  ero: single(),
  maze: single("[зерно]"),
  omove: scene("ось шаг | X Y Z | g"),
  orot: scene("ось четверти"),
  oflip: scene("ось"),
  oalign: scene("ось -1|0|1"),
  onew: scene("[X Y Z]"),
  osel_all: scene("[0|1]"),
  osel_none: scene(),
  osel_inv: scene("[0|1]"),
  ogroup: scene(),
  oungroup: scene(),
  lay_vis: scene("-1 -2|-1|0|1"),
  lay_sort: scene(),
  ounion: scene(),
  osub: scene(),
  ointer: scene(),
  orep: scene(),
  odel: scene(),
  ohide: scene("-4|-3|-2|-1|0|1|2"),
  m_copy: scene(),
  m_paste: scene("[i|r|t]"),
  sort: scene(),
  osel_layer: scene("[0]"),
  ocopy: scene("[ref|frame]"),
  opaste: scene(),
  ocut: scene(),
  oref2obj: scene("[0|1]"),
  order: scene("-2|-1|+1|+2"),
  note: shared("clear"),
  mtl_reset: shared(),
  mtl_copy: shared(),
  mtl_paste: shared(),
  "/": shared("команда [аргументы]"),
};

export const commands = {
  ...(Object.fromEntries(
    Object.entries(definitions).map(([name, spec]) => [name, spec.usage]),
  ) as Record<keyof typeof definitions, string>),
  ...actions,
};

export function commandScope(command: ParsedCommand): Scope {
  if (isPanelAction(command)) return "single";
  const { name, args } = command;
  if (name === "set") {
    if (args[0] === "a_time" && args.length > 1) return "single";
    if (timelineSettingNames.includes(args[0])) return "scene";
    if (/^opos_[xyz]$/.test(args[0])) return "scene";
    if (["pt_mode", "b_type", "b_mode", "b_obj"].includes(args[0])) return "single";
  }
  if (name === "pal" && args[0] === "mask") return "single";
  if (name === "color" && args.length === 1) return "shared";
  requireValue(hasKey(definitions, name));
  return definitions[name].scope;
}

export const commandOptions = {
  ...actionOptions,
  "/": Object.keys(commands).filter((key) => key !== "/"),
  prim: primitives,
  note: ["clear"],
  set: settingNames,
  cam: cameraNames,
  render: Object.keys(settingsSchema),
  help: Object.keys(commands),
  pal_add: ["r", "g", "b", "h", "s", "v"],
  pal: ["sort", "fill", "grad", "swap", "set", "mask", "bw", "mac", "paste", "paste_region"],
  pal_sel: ["all", "none", "inv", "used", "sel", "flag", "copy", "copy_region"],
  get xs() {
    return [...builtInShaders, ...shaderLibrary().names().map(shaderToken), "-n", "-cur", "-prev"];
  },
  log: ["scene", "colors"],
};

export function commandHelp(args: string[]) {
  if (args.length === 2 && args[0] === "set" && hasKey(aliasHelp, args[1])) return aliasHelp[args[1]];
  if (args.length === 2 && args[0] === "set" && timelineSettingNames.includes(args[1]))
    return timelineHelp(args[1]);
  if (args.length === 2 && args[0] === "set" && hasKey(brushOptions, args[1]))
    return brushHelp(args[1]);
  arity(args, 0, 1);
  if (!args.length) return Object.keys(commands).join(" · ");
  requireValue(hasKey(commands, args[0]), "Нет такой команды.");
  return (
    args[0] +
    " " +
    commands[args[0]] +
    (args[0] === "set"
      ? "\n" + settingNames.join(" · ") + "\n" + Object.values(aliasHelp).join("\n")
      : args[0] === "render"
        ? "\n" + Object.keys(settingsSchema).join(" · ")
        : "")
  );
}
