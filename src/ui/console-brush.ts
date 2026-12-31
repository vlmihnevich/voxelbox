import type { Brush, BrushTool } from "../editor/brushes.ts";
import type { Vec3 } from "../model/volume.ts";
import type { ConsoleContext, ParsedCommand } from "./console-context.ts";
import { hasKey } from "../model/values.ts";
import { arity, axis, int, requireValue } from "./console-values.ts";

type BrushPanel = Pick<ConsoleContext, "brush" | "getSession" | "getTool" | "chooseTool"> &
  Partial<Pick<ConsoleContext, "getMode" | "manip" | "closeConsole">>;

const types = {
  attach: "add",
  erase: "erase",
  paint: "paint",
  pick: "pick",
  msel: "select",
  asel: "select",
  remove: "erase",
  replace: "paint",
} as const;
const shapes = { vox: "voxel", box: "box", face: "face", pattern: "stamp" } as const;
const geometry = { line: "line", square: "box", circle: "ellipse" } as const;
const marquee = { msel_rect: "marquee", msel: "brush", msel_box: "box" } as const;
const flags = ["0", "1", "^"];

const booleans = {
  b_gizmo: ["gizmo"],
  b_vox_vol: ["flatTip", true],
  b_line_proj: ["projectLine"],
  b_face_pal: ["useFaceColor", true],
  b_patt_pal: ["stampColor"],
} as const;
export const brushOptions = {
  b_mode: [...Object.keys(shapes), "geo", "code"],
  b_modify_sel: flags,
  b_type: [...Object.keys(types), "xform", "resize"],
  b_msel: Object.keys(marquee),
  b_region: flags,
  b_rsel_col: flags,
  b_rsel_4: flags,
  b_face_col: flags,
  b_face_4: flags,
  b_geo: Object.keys(geometry),
  b_center_fill: flags,
  b_center_even: flags,
  b_vox_size: "1–64",
  b_vox_cube: flags,
  b_gizmo: flags,
  b_vox_vol: flags,
  b_line_proj: flags,
  b_face_pal: flags,
  b_patt_pal: flags,
  b_xform: ["move", "scale", "wrap", "rotate"],
  b_wrap_space_x: "0–256",
  b_mirror_x: flags,
  b_axis_x: flags,
  b_wrap_space_y: "0–256",
  b_mirror_y: flags,
  b_axis_y: flags,
  b_wrap_space_z: "0–256",
  b_mirror_z: flags,
  b_axis_z: flags,
};

export function brushHelp(key: string) {
  requireValue(hasKey(brushOptions, key));
  const values = brushOptions[key];
  return "set " + key + " " + (typeof values === "string" ? values : values.join(" | "));
}
export function isBrushCommand({ name, args }: ParsedCommand) {
  return name === "set" && Object.hasOwn(brushOptions, args[0]);
}

function id<T extends object>(map: T, value: unknown) {
  return Object.keys(map).find(
    (k): k is Extract<keyof T, string> => hasKey(map, k) && map[k] === value,
  );
}
const regionSelection = (b: Brush) => b.select === "connected" || b.select === "color";
const centered = (b: Brush) =>
  b.centerShape && (b.shape === "ellipse" || (b.shape === "box" && b.equalSides));
const isGeometry = (b: Brush) => b.shape === "line" || centered(b);

// The panel reuses two checkboxes. Changing tools must not overwrite the
// inactive pair. Also run this on panel/shortcut changes, outside F1.
export function syncBrush(b: Brush, tool: BrushTool) {
  const p = b.presets;
  // A panel click or shortcut can leave the flat geometry preset too.
  if (p.previous && b.shape !== "fill" && (!p.geo || b.shape !== geometry[p.geo])) {
    Object.assign(b, p.previous);
    delete p.previous;
  }
  const region = tool === "select" && regionSelection(b);
  const group = b.shape === "face" && !region ? "face" : "rsel";
  if (p.group && group !== p.group) {
    b.sameColor = p[`${group}Color`] ?? true;
    b.diagonal = p[`${group}Diagonal`] ?? false;
  }
  p.group = group;
  p[`${group}Color`] = b.sameColor;
  p[`${group}Diagonal`] = b.diagonal;
  if (b.shape !== "fill") p.draw = b.shape;
  if (isGeometry(b)) {
    const preset = id(geometry, b.shape);
    if (preset) p.geo = preset;
  }
  if (centered(b)) {
    p.hollow = b.hollow;
    p.even = b.evenShape;
  }
  if (tool === "select" && !regionSelection(b)) {
    const preset = id(marquee, b.select);
    if (preset) p.marquee = preset;
  }
  if (region) {
    p.region = b.select === "connected";
    b.fillScope = p.region ? "region" : "all";
  }
}

function drawMode(b: Brush) {
  const shape = b.shape === "fill" ? b.presets.draw : b.shape;
  if (shape === "line" || shape === "ellipse" || (shape === "box" && b.centerShape && b.equalSides))
    return "geo";
  return id(shapes, shape) ?? shape ?? "vox";
}
function brushType(b: Brush, tool: BrushTool) {
  if (tool === "select") return regionSelection(b) ? "asel" : "msel";
  if (b.shape === "fill" && tool !== "pick") return tool === "erase" ? "remove" : "replace";
  return id(types, tool);
}

// A native square or circle is a flat, centered shape. Restore the previous
// box and face depth when leaving this preset.
function setShape(b: Brush, mode: string) {
  const p = b.presets;
  if (p.previous) {
    Object.assign(b, p.previous);
    delete p.previous;
  }
  if (mode === "geo") b.shape = geometry[p.geo ?? "line"];
  else {
    requireValue(hasKey(shapes, mode));
    b.shape = shapes[mode];
  }
  if (mode !== "geo" || b.shape === "line") return;
  const { centerShape, equalSides, depth, taper, hollow, evenShape } = b;
  p.previous = { centerShape, equalSides, depth, taper, hollow, evenShape };
  Object.assign(b, {
    centerShape: true,
    equalSides: true,
    depth: 1,
    taper: false,
    hollow: p.hollow ?? false,
    evenShape: p.even ?? false,
  });
}

// The panel and shortcuts draw free proportions, Shift makes the sides equal
// for one gesture. Only the native geometry preset keeps them equal by itself.
export function pickShape(b: Brush, shape: Brush["shape"]) {
  if (shape === "ellipse") {
    if (b.shape !== shape) {
      b.presets.geo = "circle";
      setShape(b, "geo");
    }
    b.equalSides = false;
  } else if (shape === "box") setShape(b, shape);
  else b.shape = shape;
}

// Use the same transitions for F1 and the corresponding physical shortcuts.
// Region remove/replace must never leak into a single-voxel erase or paint.
const shortcuts = {
  add: ["b_type", "attach"],
  erase: ["b_type", "erase"],
  paint: ["b_type", "paint"],
  select: ["b_type", "msel"],
  connected: ["b_type", "asel"],
  pick: ["b_type", "pick"],
  voxel: ["b_mode", "vox"],
  face: ["b_mode", "face"],
  box: ["b_mode", "box"],
  line: ["b_mode", "geo"],
  stamp: ["b_mode", "pattern"],
};
export function nativeBrushKey(ctx: BrushPanel, action: string) {
  requireValue(hasKey(shortcuts, action));
  const draft = brushSettings(ctx);
  // The native N starts with Same Palette Color. Any explicit choice wins.
  if (action === "connected" && ctx.brush?.presets.region === undefined) draft.set(["b_region", "0"]);
  draft.set(shortcuts[action]);
  draft.commit();
}
export const nativeBrushAction = (action: string | undefined): action is keyof typeof shortcuts =>
  action !== undefined && hasKey(shortcuts, action);

function checked(value: string | undefined, old: boolean) {
  if (value == null) return old;
  if (value === "^") return !old;
  requireValue(["0", "1", "on", "off"].includes(value), "Введите 0, 1 или ^ для переключения.");
  return value === "1" || value === "on";
}

export function brushSettings(ctx: BrushPanel) {
  const source = ctx.brush;
  requireValue(source, "Параметры кисти недоступны.");
  // Do not clone the stamp or traverse the volume. Only these small nested
  // records are writable, all other brush edits replace primitive fields.
  const p = { ...source.presets };
  const b: Brush = { ...source, presets: p, axes: [...source.axes], mirror: [...source.mirror] };
  let tool = ctx.getTool?.() ?? "add",
    choose = false,
    resetAnchor = false,
    changed = false,
    transform: false | "resize" | "xform" = false;
  syncBrush(b, tool);

  function change(key: keyof typeof brushOptions, raw?: string) {
    const write = raw != null;
    const choice = brushOptions[key];
    if (write && typeof choice !== "string" && choice !== flags)
      requireValue(choice.includes(raw), brushHelp(key));
    if (hasKey(booleans, key)) {
      const [field, inverse = false] = booleans[key];
      const value = checked(raw, b[field] !== inverse);
      b[field] = value !== inverse;
      return value;
    }
    if (key.startsWith("b_axis_") || key.startsWith("b_mirror_")) {
      const target = key.startsWith("b_axis_") ? b.axes : b.mirror;
      const i = axis(key.at(-1));
      return (target[i] = checked(raw, target[i]));
    }
    if (key === "b_wrap_space_x" || key === "b_wrap_space_y" || key === "b_wrap_space_z") {
      if (write) p[key] = int(raw, 0, 256);
      return p[key] ?? 0;
    }
    switch (key) {
      case "b_modify_sel": {
        const limited = checked(raw, b.mask === "inside");
        if (write) b.mask = limited ? "inside" : "off";
        return limited;
      }
      case "b_type":
        if (!write) return transform || brushType(b, tool);
        if (raw === "xform" || raw === "resize") {
          transform = raw;
          return raw;
        }
        choose = true;
        requireValue(hasKey(types, raw));
        tool = types[raw];
        if (raw === "remove" || raw === "replace") {
          b.shape = "fill";
          if (b.fillScope === "face") b.fillScope = "region";
        } else if (b.shape === "fill") {
          if (p.previous || p.draw === "line") setShape(b, "geo");
          else b.shape = p.draw ?? "voxel";
        }
        if (raw === "msel") b.select = marquee[p.marquee ?? "msel_rect"];
        if (raw === "asel") b.select = b.fillScope === "all" ? "color" : "connected";
        return raw;
      case "b_mode":
        if (!write) return drawMode(b);
        choose = true;
        setShape(b, raw);
        if (tool === "pick" || (tool === "select" && b.select !== "brush")) tool = "add";
        return raw;
      case "b_geo":
        if (write) {
          requireValue(hasKey(geometry, raw));
          p.geo = raw;
          if (isGeometry(b)) setShape(b, "geo");
        }
        return p.geo ?? "line";
      case "b_msel":
        if (write) {
          resetAnchor = true;
          requireValue(hasKey(marquee, raw));
          p.marquee = raw;
          if (!regionSelection(b)) b.select = marquee[raw];
        }
        return p.marquee ?? "msel_rect";
      case "b_region": {
        const connected = checked(raw, b.fillScope !== "all");
        if (write) {
          p.region = connected;
          b.fillScope = connected ? "region" : "all";
          if (regionSelection(b)) b.select = connected ? "connected" : "color";
        }
        return connected;
      }
      case "b_face_col":
      case "b_face_4":
      case "b_rsel_col":
      case "b_rsel_4": {
        const group = key.startsWith("b_face") ? "face" : "rsel";
        const diagonal = key.endsWith("_4");
        const field = `${group}${diagonal ? "Diagonal" : "Color"}` as const;
        const value = checked(raw, (p[field] ?? !diagonal) !== diagonal);
        p[field] = value !== diagonal;
        if (p.group === group) b[diagonal ? "diagonal" : "sameColor"] = p[field];
        return value;
      }
      case "b_vox_size":
        if (write) {
          const n = int(raw, 1, 64);
          b.radius = Math.floor((n - 1) / 2);
          b.even = n % 2 === 0;
        }
        return b.radius * 2 + 1 + Number(b.even);
      case "b_vox_cube":
        b.tip = checked(raw, b.tip === "cube") ? "cube" : "round";
        return b.tip === "cube";
      case "b_center_fill":
        p.hollow = !checked(raw, !p.hollow);
        if (centered(b)) b.hollow = p.hollow;
        return !p.hollow;
      case "b_center_even":
        p.even = checked(raw, p.even ?? false);
        if (centered(b)) b.evenShape = p.even;
        return p.even;
      case "b_xform":
        if (write) {
          requireValue(raw === "move" || raw === "rotate" || raw === "scale" || raw === "wrap");
          p.xform = raw;
        }
        return p.xform ?? "move";
    }
    throw Error("Неизвестный параметр кисти.");
  }
  function set([key, ...values]: readonly string[]) {
    arity(values, 0, 1);
    requireValue(hasKey(brushOptions, key));
    requireValue(
      !transform ||
        !values.length ||
        (transform === "xform" && (key === "b_xform" || key.startsWith("b_wrap_space_"))),
      "После set b_type xform задайте способ преобразования или интервал узора.",
    );
    requireValue(key !== "b_mode" || values[0] !== "code", "Запустите set b_mode code отдельно.");
    const value = change(key, values[0]);
    if (values.length) {
      changed = true;
      syncBrush(b, tool);
    }
    return key + " " + (typeof value === "boolean" ? Number(value) : value);
  }
  function commit() {
    if (!changed) return;
    if (transform) {
      requireValue(
        !choose && ctx.getMode?.() === "model" && ctx.manip && !ctx.manip.active,
        "Откройте модель и запустите преобразование отдельно от смены инструмента.",
      );
      const gap: Vec3 = [p.b_wrap_space_x ?? 0, p.b_wrap_space_y ?? 0, p.b_wrap_space_z ?? 0];
      requireValue(
        ctx.manip.begin(transform === "resize" ? "resize" : (p.xform ?? "move"), gap),
        "Выберите доступную область с вокселями.",
      );
      ctx.closeConsole?.();
    } else if (choose) requireValue(ctx.chooseTool, "Инструмент недоступен.");
    if (resetAnchor || b.select !== source.select) ctx.getSession().anchor = null;
    Object.assign(source, b);
    if (choose) ctx.chooseTool(tool);
  }
  return { set, commit };
}

export function runBrushLine(ctx: ConsoleContext, commands: ParsedCommand[]) {
  const [first] = commands;
  if (first.args[0] === "b_mode" && first.args[1] === "code") {
    arity(commands, 1);
    arity(first.args, 2);
    requireValue(ctx.openShader?.(), "Редактор шейдера сейчас недоступен.");
    return "Воксельный шейдер";
  }
  const draft = brushSettings(ctx);
  const results = commands.map(({ args }) => draft.set(args));
  draft.commit();
  return results.join("\n");
}
