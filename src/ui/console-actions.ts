import { runFileAction, type FileCommand } from "./file-commands.ts";
import type { ConsoleContext, ParsedCommand } from "./console-context.ts";
import { nativeProfiles, type NativeProfile } from "../io/native-settings.ts";
import { hasKey } from "../model/values.ts";
import { defaultSettings } from "../model/materials.ts";
import { $ } from "./controls.ts";
import { paletteSlot } from "./palette-presets.ts";
import { panelSettings, switchPanelSetting } from "./console-aliases.ts";
import { arity, int, numeric, requireValue } from "./console-values.ts";

// Dialogs, playback, navigation and tasks own their transactions. These
// commands may only run alone. Only literal identifiers reach the UI.
const formats = {
  obj: "obj",
  ply: "ply",
  mc: "mc",
  xraw: "xraw",
  slab: "slab",
  qb: "qb",
  iso: "iso",
  "2d": "planar",
  slice: "slices",
  pcl: "xyz",
  cube: "cubes",
  jpeg: "jpeg",
} as const;
const profiles = Object.values(nativeProfiles);
const folds = { "-2": "inactive", "-1": "collapse", 2: "expand", 3: "expand-all" };
const selections = { all: "frame-select-all", inv: "frame-invert", none: "frame-clear" };
export const actionOptions = {
  o: ["vox", ...Object.keys(formats)],
  i_comp: profiles,
  o_comp: profiles,
  snap: ["scene"],
  i_pal: ["sel", "open"],
  opack: ["xform"],
  asel: Object.keys(selections),
  aset: ["global", "loop"],
  astep: ["time", "key"],
  task: ["play", "stop", "photo", "spin", "anim"],
  denoise: ["exec", "save", "close"],
  cmd: ["undo", "redo", "undo_brush", "redo_brush", "console"],
  ui: ["inc", "dpi"],
};
export const actions = {
  new: "",
  dup: "",
  del: "· выбрать проект в библиотеке",
  open: "",
  save: "",
  saveas: "",
  name: "[имя без пути]",
  recover: "",
  i: '[<drop>] · i "<drop>" | opack loop открывает импорт кадров в новый проект',
  i_model: "",
  o: "[" + actionOptions.o.join("|") + "]",
  i_comp: profiles.join("|"),
  o_comp: profiles.join("|"),
  i_patt: "",
  i_pal: "[sel] или open 0|1|2|3",
  o_pal: "",
  xs_load: "",
  onewpatt: "",
  s_patt: "[1]",
  snap: "[scene]",
  cmd: actionOptions.cmd.join("|"),
  reset: "",
  ui: "inc -0.125|+0.125 или ui dpi · высокое разрешение вида",
  olevel: "-2|-1|+1",
  oexpand: "-2|-1|2|3",
  ooper: "",
  asel: actionOptions.asel.join("|"),
  arev: "",
  aadd: "",
  adel: "",
  astep: "time -1|+1 или key -2|-1|+1|+2",
  aset: "loop|global",
  opack: '[xform] · для спрайтов используйте i "<drop>" | opack loop',
  ounpack: "",
  task: actionOptions.task.join("|"),
  ibl: "",
  denoise: "exec [intel_oidn] | close | save",
};

const paletteButtons = {
  pal: { paste: "pal-paste-hex", paste_region: "pal-paste" },
  pal_sel: { copy: "pal-copy-hex", copy_region: "pal-copy-group" },
};
export function isPanelAction({ name, args }: ParsedCommand) {
  return (
    Object.hasOwn(actions, name) ||
    (name === "set" && panelSettings.includes(args[0])) ||
    (hasKey(paletteButtons, name) && Object.hasOwn(paletteButtons[name], args[0]))
  );
}

function menuCommand(id: FileCommand, message: string) {
  requireValue(runFileAction(id), "Действие меню сейчас недоступно.");
  return message;
}

function click(button: string | HTMLElement | null, message?: string) {
  const target = typeof button === "string" ? document.getElementById(button) : button;
  requireValue(target && !target.matches(":disabled"), "Сейчас это действие недоступно.");
  target.click();
  return message ?? true;
}

function timeline(
  ctx: ConsoleContext,
  name: "astep" | "asel" | "aset" | "aadd" | "adel" | "arev" | "opack" | "ounpack",
  args: string[],
) {
  const { time } = ctx;
  const [action, step] = args;
  let delta = 0;
  if (name === "astep") {
    arity(args, 2);
    requireValue(actionOptions.astep.includes(action), actions.astep);
    const max = action === "time" ? 1 : 2;
    delta = int(step, -max, max);
    requireValue(delta, actions.astep);
  } else if (name === "asel" || name === "aset" || name === "opack") {
    arity(args, 1, ...(name === "opack" ? [0] : []));
    requireValue(!args.length || actionOptions[name].includes(action), actions[name]);
  } else arity(args, 0);
  time.show();
  switch (name) {
    case "astep":
      if (action === "time") time.seek(ctx.getProject().doc.frame + delta);
      else if (!time.seekKey(Math.sign(delta), Math.abs(delta) === 2)) return false;
      return "Кадр " + ctx.getProject().doc.frame;
    case "asel":
      requireValue(hasKey(selections, action));
      click(selections[action]);
      return $("frame-selected").textContent ?? "";
    case "aset":
      return click(action === "loop" ? "frame-loop" : "frame-scope");
    case "aadd":
      requireValue(time.addCurrent(), "Выберите объект без блокировки.");
      return "Ключ на кадре " + ctx.getProject().doc.frame;
    case "adel":
      requireValue(time.deleteCurrent(), "На этом кадре нет доступных ключей.");
      return true;
    case "arev":
      requireValue(time.reverse(), "Выберите несколько ключей. Проверьте блокировки и совпадения.");
      return true;
    case "opack":
      requireValue(ctx.getProject().selected.length > 1, "Выберите несколько моделей.");
      return click("frame-pack", "Укажите шаг и подтвердите упаковку моделей.");
    case "ounpack":
      return click("frame-unpack", "Подтвердите преобразование ключей в объекты.");
  }
}

function task(ctx: ConsoleContext, args: string[]) {
  arity(args, 1);
  const [action] = args;
  requireValue(actionOptions.task.includes(action), actions.task);
  switch (action) {
    case "play":
      ctx.time.show();
      return click("frame-play");
    case "stop":
      ctx.time.stop();
      if (ctx.getMode() === "render") ctx.getRender()?.pause();
      return true;
    case "photo":
      requireValue(
        ctx.getMode() === "render" && $("rt-photo") && !$("rt-photo").hidden,
        "Откройте рендер и задайте размер фото, например set pt_image 640 480.",
      );
      return click("rt-photo", "Запрошен расчёт фото PNG");
    case "anim":
    case "spin": {
      click("frame-render");
      const source = $("seq-source", "select");
      requireValue(source, "Не удалось открыть экспорт анимации.");
      source.value = action === "spin" ? "orbit" : "frames";
      $("seq-engine", "select").value = "trace";
      source.dispatchEvent(new Event("input", { bubbles: true }));
      return "Проверьте параметры и подтвердите экспорт анимации.";
    }
    default:
      throw Error(actions.task);
  }
}

function denoise(ctx: ConsoleContext, args: string[]) {
  arity(args, 1, 2);
  const [action, method] = args;
  requireValue(actionOptions.denoise.includes(action), actions.denoise);
  requireValue(args.length === 1 || (action === "exec" && method === "intel_oidn"), actions.denoise);
  const renderer = ctx.getRender?.();
  requireValue(ctx.getMode() === "render" && renderer, "Сначала откройте рендер.");
  const render = ctx.getProject().doc.render;
  if (method === "intel_oidn") {
    return renderer.setOIDN(true).then(() => "Open Image Denoise · расчёт на WebGPU");
  }
  if (action === "close") {
    const close = () => {
      renderer.setDisplay("denoise", 0);
      return "Фильтр шума выключен";
    };
    return renderer.oidn ? renderer.setOIDN(false).then(close) : close();
  }
  requireValue(
    ["beauty", "clay", "ao"].includes(render.pass ?? defaultSettings.pass),
    "Фильтр доступен для проходов beauty, clay и ao.",
  );
  const strength = render.denoise ?? defaultSettings.denoise;
  if (action === "save") {
    requireValue(strength > 0 || (renderer.oidn && render.pass !== "ao"), "Включите фильтр шума.");
    requireValue(!$("rt-save", "button").disabled, "Сейчас это действие недоступно.");
    return renderer.saveFiltered().then(() => "Запрошен текущий кадр PNG");
  }
  const enable = () => {
    if (!strength) renderer.setDisplay("denoise", defaultSettings.denoise);
    renderer.applyFilter();
    return "Встроенный фильтр шума · " + (strength || defaultSettings.denoise);
  };
  return renderer.oidn ? renderer.setOIDN(false).then(enable) : enable();
}

function oneOf(args: string[], options: readonly string[]) {
  arity(args, 0, 1);
  requireValue(!args.length || options.includes(args[0]));
}

export function runAction(ctx: ConsoleContext, { name, args, sprites }: ParsedCommand) {
  const [arg] = args;
  switch (name) {
    case "set":
      return switchPanelSetting(args);
    case "pal":
    case "pal_sel":
      arity(args, 1);
      {
        const buttons = paletteButtons[name];
        const key = Object.entries(buttons).find(([k]) => k === arg)?.[1];
        requireValue(key);
        return click(
          key,
          arg.endsWith("_region") ? "Буфер группы цветов" : "Запрошен обмен HEX через системный буфер.",
        );
      }
    case "cmd":
      arity(args, 1);
      requireValue(actionOptions.cmd.includes(arg), actions.cmd);
      if (arg === "console") return ctx.closeConsole();
      if (arg === "undo_brush" || arg === "redo_brush") {
        requireValue(ctx.manip?.active, "Нет открытого черновика преобразования.");
        const undo = arg === "undo_brush";
        requireValue(
          undo ? ctx.manip.undo() : ctx.manip.redo(),
          undo ? "Больше нечего отменить." : "Больше нечего повторить.",
        );
        return undo ? "Шаг черновика отменён" : "Шаг черновика повторён";
      }
      return arg === "undo" ? ctx.getSession().undo() : ctx.getSession().redo();
    case "ui":
      if (arg === "dpi") {
        arity(args, 1);
        click("high-dpi");
        return "Высокое разрешение вида · " + ($("high-dpi", "input").checked ? "вкл." : "выкл.");
      }
      arity(args, 2);
      requireValue(arg === "inc" && Math.abs(numeric(args[1])) === 0.125, actions.ui);
      click(Number(args[1]) < 0 ? "ui-smaller" : "ui-larger");
      return "Масштаб интерфейса · " + $("ui-scale", "output").value;
    case "oexpand": {
      arity(args, 1);
      const level = int(arg);
      requireValue(hasKey(folds, level), actions.oexpand);
      requireValue(ctx.getMode() === "world", "Сначала откройте мир.");
      return click(
        document.querySelector<HTMLButtonElement>(
          '#object-menu-popup [data-world-action="' + folds[level] + '"]',
        ),
      );
    }
    case "olevel": {
      arity(args, 1);
      const level = int(arg);
      requireValue([-2, -1, 1].includes(level), actions.olevel);
      if (ctx.getMode() === "world") {
        ctx.world.level(level === -1);
        return true;
      }
      requireValue(level !== 1, "Сначала откройте мир.");
      return Promise.resolve(ctx.setMode(ctx.getMode() === "render" ? "return" : "world")).then(
        () => true,
      );
    }
    case "asel":
    case "aset":
    case "astep":
    case "aadd":
    case "adel":
    case "arev":
    case "opack":
    case "ounpack":
      return timeline(ctx, name, args);
    case "task":
      return task(ctx, args);
    case "denoise":
      return denoise(ctx, args);
    case "ibl":
      oneOf(args, ["<null>", "[[<null>]]"]);
      requireValue(ctx.getMode() === "render", "Сначала откройте рендер.");
      return click("rt-hdr", "Выберите панораму HDR");
    case "snap":
      oneOf(args, actionOptions.snap);
      if (arg) return menuCommand("export-png", "Запрошен снимок сцены PNG");
      ctx.closeConsole();
      return menuCommand("capture-window", "Запрошен снимок окна PNG");
    case "name":
      arity(args, 0, 1);
      return "Имя для сохранения · " + ctx.files.suggestName(arg);
    case "open":
    case "i":
    case "i_model":
      oneOf(args, ["<drop>"]);
      if (sprites)
        return menuCommand(
          "frame-import",
          "Выберите кадры для нового проекта с повтором воспроизведения.",
        );
      if (name === "open") return menuCommand("open", "Выберите проект");
      ctx.components.openScene(name === "i" ? "scene" : "model");
      return name === "i" ? "Выберите сцену" : "Выберите файл и модель";
    case "i_comp":
    case "o_comp":
      arity(args, 1);
      {
        const profile = Object.keys(nativeProfiles).find(
          (k): k is NativeProfile => hasKey(nativeProfiles, k) && nativeProfiles[k] === arg,
        );
        requireValue(profile, actions[name]);
        ctx.components.openComponent(profile, name === "o_comp");
        return "Компоненты проекта · " + arg;
      }
    case "o":
      oneOf(args, actionOptions.o);
      if (arg === "vox") return menuCommand("vox-profile", "Настройте экспорт VOX");
      ctx.interchange.openExport(hasKey(formats, arg) ? formats[arg] : undefined);
      return "Настройте экспорт";
    case "i_pal":
      if (arg === "open") {
        arity(args, 2);
        const slot = paletteSlot(args[1]);
        requireValue(slot, "Выберите готовую палитру 0, 1, 2 или 3.");
        return "Палитра · " + ctx.recallPalette(slot);
      }
      oneOf(args, ["sel"]);
      return click("pal-import", "Выберите палитру");
    case "s_patt":
      oneOf(args, ["1"]);
      requireValue(
        ctx.library.capture(arg === "1" || ctx.isWorld(), arg === "1"),
        "Выберите занятые воксели или видимые объекты размером до 256 по каждой оси.",
      );
      return "Штамп добавлен";
  }
  arity(args, 0);
  switch (name) {
    case "ooper":
      requireValue(ctx.getMode() === "world", "Сначала откройте мир.");
      return click("mark-operands", "Операнды закреплены. Выберите основу и запустите osub или orep.");
    case "onewpatt":
      requireValue(ctx.library.place(false), "Выберите штамп и доступный слой мира.");
      return "Штамп добавлен в мир";
    case "i_patt":
      ctx.library.open();
      return click("lib-import", "Выберите файл штампов");
    case "xs_load":
      requireValue(ctx.openShader(), "Редактор шейдера сейчас недоступен.");
      return "Библиотека шейдеров обновлена. Для повторного чтения файла выберите его заново.";
    case "o_pal":
      return click("pal-export", "Запрошен экспорт палитры");
    case "new":
      return menuCommand("new", "Укажите размеры проекта");
    case "recover":
      return menuCommand("recover-models", "Выберите файл для восстановления моделей и палитры");
    case "save":
    case "saveas":
      return ctx.files.save(name === "saveas");
    case "dup":
      return ctx.catalog.duplicate().then((item) => {
        requireValue(item, "Не удалось создать копию в библиотеке.");
        return "Копия в библиотеке · " + item.name;
      });
    case "del":
      ctx.catalog.show();
      return "Выберите проект в библиотеке и подтвердите перемещение в корзину.";
    case "reset":
      return click("ui-reset", "Ракурс и размеры панелей сброшены");
    default:
      throw Error("Действие недоступно.");
  }
}
