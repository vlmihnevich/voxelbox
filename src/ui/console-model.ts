import { mapVec3 } from "../model/volume.ts";
import type { EditorSession } from "../editor/session.ts";
import { transformGrid } from "../editor/grid-transform.ts";
import type { Execution, ParsedCommand, CommandName } from "./console-context.ts";
import { mirror, modifySpace, primitive, pattern } from "../editor/patterns.ts";
import { keys as keyBindings } from "./bindings.ts";
import { commands, commandOptions } from "./console-catalog.ts";
import { arity, axis, displacement, index, int, numeric, requireValue, vec } from "./console-values.ts";

function axes(v: string) {
  requireValue(/^[xyz]{1,3}$/i.test(v));
  const list = [...v].map(axis);
  requireValue(new Set(list).size === list.length, "Повтор оси.");
  return list;
}
function runTransform(s: EditorSession, name: CommandName, args: string[], magic: boolean) {
  switch (name) {
    case "move":
      return s.move(displacement(args));
    case "size":
      return s.resize(vec(args, 1, 256));
    case "rot":
      arity(args, 2);
      return s.rotateDegrees(axis(args[0]), numeric(args[1]), magic);
    case "flip":
      arity(args, 1);
      return s.flip(axis(args[0]), magic);
    case "shear":
      arity(args, 2, 3);
      return s.shear(axis(args[0]), numeric(args[1]), numeric(args[2] ?? "0"), magic);
    case "repeat":
    case "scale": {
      if (name === "scale" && (args.length === 1 || args.length === 3)) {
        const scale = args.map((n) => numeric(n, 1 / 256, 256));
        return s.scale(scale.length === 1 ? scale[0] : [scale[0], scale[1], scale[2]], magic);
      }
      arity(args, 2, 4, 6);
      const factors = new Map<number, number>();
      for (let i = 0; i < args.length; i += 2) {
        const value = name === "repeat" ? int(args[i + 1], 2, 256) : numeric(args[i + 1], 1 / 256, 256);
        for (const a of axes(args[i])) {
          requireValue(!factors.has(a), "Повтор оси.");
          factors.set(a, value);
        }
      }
      const values = mapVec3([0, 1, 2], (i) => factors.get(i) ?? 1);
      if (name === "scale") return s.scale(values, magic);
      if (magic) return transformGrid(s, { kind: "repeat", factors: values });
      return [...factors].every(([a, count]) => s.repeat(a, count));
    }
    case "loop":
      return s.loop(displacement(args));
    case "shrink":
    case "fit":
    case "crop":
      arity(args, 0);
      return name === "crop" ? s.crop() : s.fit();
    default:
      throw Error("Неизвестное преобразование.");
  }
}

function select(s: EditorSession, [action, ...args]: string[]) {
  if (action === "connected") {
    arity(args, 3, 4, 5);
    const pos = vec(args.slice(0, 3), 0, 255);
    requireValue(args.slice(3).every((v) => ["color", "26"].includes(v)));
    s.selectConnected(pos, "replace", args.includes("color"), args.includes("26"));
  } else if (action === "color") {
    arity(args, 1);
    s.selectColor(index(args[0]));
  } else {
    arity(args, 0);
    switch (action) {
      case "all":
        s.selectAll();
        break;
      case "none":
        s.clearSelection();
        break;
      case "invert":
        s.invertSelection();
        break;
      case "grow":
        s.growSelection();
        break;
      case "shrink":
        s.growSelection(-1);
        break;
      default:
        throw new Error(commands.sel);
    }
  }
  return "Выбрано вокселей · " + s.selectionCount;
}

function layers(s: EditorSession, [action = "list", ...args]: string[]) {
  if (["select", "toggle"].includes(action)) {
    arity(args, 1);
    const layer = s.doc.layers[int(args[0], 1, s.doc.layers.length) - 1];
    return s.selectLayer(layer, action === "select" ? "replace" : "toggle");
  }
  if (action === "new") {
    const changed = s.addLayer();
    if (args.length) s.rename(args.join(" "));
    return changed;
  }
  if (action === "name") return s.rename(args.join(" "));
  if (action === "paint" || action === "order") {
    arity(args, 1);
    return action === "paint" ? s.recolorLayer(index(args[0])) : s.reorder(int(args[0]));
  }
  arity(args, 0);
  switch (action) {
    case "list":
      return s.doc.layers
        .map(
          (l, i) =>
            (s.selectedLayers.has(l) ? "▸ " : "") + (i + 1) + " · " + l.name + " · " + l.volume.count,
        )
        .reverse()
        .join("\n");
    case "copy":
      return s.addLayer(true);
    case "merge": {
      const merged = s.mergeLayers();
      if (!merged && s.mergeError) throw new Error(s.mergeError);
      return merged;
    }
    case "delete":
      return s.removeLayer();
    case "lock":
      return s.lock();
    case "hide":
      return s.toggle();
    case "solo":
      return s.solo();
    default:
      throw new Error(commands.layer);
  }
}

export function runModel(ctx: Execution, { name, args }: ParsedCommand) {
  const s = ctx.getSession();
  const color = () => (args.length ? index(args[0]) : ctx.getColor());
  const magic = (ctx.profile ?? keyBindings.profile) === "magic";
  switch (name) {
    case "sel_all":
    case "sel_inv":
    case "sel_none":
      arity(args, 0);
      return select(s, [name === "sel_inv" ? "invert" : name.slice(4)]);
    case "full":
    case "zero":
    case "rev":
      requireValue(!args.length || (name === "full" && args.length === 1));
      return modifySpace(s, name, color(), magic);
    case "x2":
    case "xh":
      arity(args, 0);
      return s.scaleModel(name === "x2", magic);
    case "prim":
      arity(args, 1);
      {
        const shape = commandOptions.prim.find((shape) => shape === args[0]);
        requireValue(shape);
        return primitive(s, shape === "cyli" ? "cyl" : shape, ctx.getColor(), magic);
      }
    case "mir":
      arity(args, 0, 1);
      if (magic) return transformGrid(s, { kind: "mirror", axis: axis(args[0] ?? "x") });
      return mirror(s, axis(args[0] ?? "x"));
    case "rot90":
    case "dia":
      arity(args, 1);
      if (name === "dia") return s.diagonal(axis(args[0]), magic);
      return s.rotate(axis(args[0]), 1, magic);
    case "mask":
    case "tex":
    case "fractal":
      arity(args, 0);
      return pattern(s, name, ctx.brush?.stamp ?? s.clipboard);
    case "rgb":
    case "pal_add":
      ctx.settings.flushMaterials();
      return ctx.palette.adjustSelected(name, args);
    case "pal":
      ctx.settings.flushMaterials();
      return ctx.palette.palette(args);
    case "pal_sel":
      return ctx.palette.select(args);
    case "sel_col":
      return ctx.palette.selectVoxels(args);
    case "rand":
      return ctx.palette.random(args);
    case "layer":
      return layers(s, args);
    case "color": {
      arity(args, 2);
      const i = index(args[0]);
      requireValue(/^#[\da-f]{6}$/i.test(args[1]), commands.color);
      return s.setColor(i, parseInt(args[1].slice(1), 16));
    }
    case "voxel":
      arity(args, 3, 4);
      return s.write([
        [...vec(args.slice(0, 3), 0, 255), int(args[3] ?? String(ctx.getColor()), 0, 255)],
      ]);
    case "box": {
      arity(args, 6, 7);
      const a = vec(args.slice(0, 3), 0, 255),
        b = vec(args.slice(3, 6), 0, 255);
      requireValue(
        s.active.volume.contains(...a) && s.active.volume.contains(...b),
        "Рамка за границами модели.",
      );
      requireValue(s.active.visible, "Слой скрыт.");
      const mode = args[6];
      requireValue(
        mode === undefined ||
          mode === "replace" ||
          mode === "add" ||
          mode === "intersect" ||
          mode === "subtract",
        "Неизвестный режим выделения.",
      );
      s.selectBox(a, b, mode);
      return "Область · " + s.selectionCount + " вокс.";
    }
    case "sel":
      return select(s, args);
    case "paint":
    case "fill":
      arity(args, 0, 1);
      if (
        name === "fill" &&
        !args.length &&
        (!s.selection || (ctx.profile ?? keyBindings.profile) === "magic")
      )
        return modifySpace(s, "fill", color());
      if (name === "paint" && !s.selection) return s.recolorLayer(color());
      return s.fill(color(), name === "paint");
    case "copy":
    case "cut":
    case "erase":
      arity(args, 0);
      return name === "erase" ? s.removeSelection() : s.copy(name === "cut");
    case "paste": {
      arity(args, 0, 3);
      const dest = args.length ? vec(args) : null;
      if (!s.beginPlacement("paste")) return false;
      if (dest && s.placement) s.placement.origin = dest;
      return s.commitPlacement();
    }
    default:
      return runTransform(s, name, args, magic);
  }
}
