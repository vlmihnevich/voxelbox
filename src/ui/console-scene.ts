import type { Project } from "../scene/project.ts";
import type { ConsoleContext, Execution, ParsedCommand } from "./console-context.ts";
import { Objects } from "../scene/objects.ts";
import { combineObjects, type BooleanOperation } from "../scene/boolean.ts";
import { addFrame, hasCurrentFrame } from "../scene/animation.ts";
import { fitObjects } from "../scene/fit.ts";
import { paintObjects } from "../scene/recolor.ts";
import { arity, axis, displacement, index, int, numeric, requireValue, vec } from "./console-values.ts";
import { commands } from "./console-catalog.ts";
import { keys } from "./bindings.ts";
import { timelineCommands, timelineSettingNames } from "./console-timeline.ts";

function objectCommand(p: Project, [action = "list", ...args]: string[]) {
  const objects = new Objects(p);
  if (action === "select" || action === "toggle") {
    arity(args, 1);
    const item =
      p.graph.byId.get(args[0]) ?? [...p.graph.byId.values()].find((it) => it.node.name === args[0]);
    requireValue(item, "Объект не найден.");
    p.select(item.node.id, action === "select" ? "replace" : "toggle");
    return item.node.name;
  }
  if (action === "name") {
    requireValue(args.length);
    return objects.assign({ name: args.join(" ") });
  }
  if (action === "paint") {
    arity(args, 1, 2);
    const scope = args[1] ?? "selection";
    requireValue(scope === "layer" || scope === "selection");
    return paintObjects(p, index(args[0]), scope);
  }
  if (action === "new") return objects.add(vec(args, 1, 256));
  if (action === "move") return objects.move(vec(args));
  if (action === "rot" || action === "flip") {
    arity(args, action === "rot" ? 2 : 1);
    const turns = action === "rot" ? numeric(args[1]) / 90 : 0;
    requireValue(Number.isInteger(turns), "Объекты поворачиваются с шагом 90°.");
    return objects.orient(axis(args[0]), action === "rot" ? "rotate" : "flip", turns);
  }
  arity(args, 0);
  switch (action) {
    case "list":
      return p.state.nodes
        .map((n) => (p.selection.has(n.id) ? "▸ " : "") + n.id + " · " + n.name)
        .join("\n");
    case "fit":
      return fitObjects(p);
    case "copy":
      return objects.duplicate();
    case "link":
      return objects.duplicate(true);
    case "detach":
      return objects.detach();
    case "group":
      return objects.group();
    case "ungroup":
      return objects.ungroup();
    case "delete":
      return objects.remove();
    case "union":
    case "intersect":
    case "subtract":
    case "xor":
      return combineObjects(p, action);
    default:
      throw new Error(commands.object);
  }
}

const editors = new WeakMap<Project, Objects>();
export function sceneEditor(ctx: ConsoleContext, p: Project): Objects {
  let editor = ctx.world?.getObjects() ?? editors.get(p);
  if (!editor) {
    editor = new Objects(p);
    editors.set(p, editor);
  }
  editor.magic = (ctx.profile ?? keys.profile) === "magic";
  return editor;
}

export function runScene(ctx: Execution | ConsoleContext, { name, args }: ParsedCommand) {
  const p = ctx.getProject?.();
  requireValue(p, "Сцена недоступна.");
  if (name === "frame") {
    arity(args, 1);
    return p.setFrame(int(args[0], 0, 360));
  }
  requireValue("objects" in ctx && ctx.objects, "Сцена недоступна.");
  const objects = ctx.objects;
  const combine = (op: BooleanOperation) => {
    const done = ctx.world?.combine?.(op) ?? combineObjects(p, op, { magic: objects.magic });
    requireValue(done || !p.linkError, p.linkError ?? undefined);
    return done;
  };
  if (name === "osel_layer" && args.length === 1 && args[0] === "0") args = [];
  switch (name) {
    case "object":
      return objectCommand(p, args);

    case "key": {
      arity(args, 1);
      requireValue(["transform", "shape"].includes(args[0]));
      const track = args[0] === "transform" ? "keys" : "shapes";
      return hasCurrentFrame(p, track) ? "Этот ключ уже существует" : addFrame(p, track);
    }
    case "set": {
      const [key, raw] = args;
      if (timelineSettingNames.includes(key))
        return (ctx.timeline ??= timelineCommands(p, objects)).set(args);
      arity(args, 1, 2);
      const i = axis(key.at(-1));
      requireValue(p.roots.length, "Выберите объект.");
      const positions =
        objects.magic && objects.position ? [objects.position] : p.roots.map((it) => it.transform.t);
      if (raw == null) return key + " " + positions.map((t) => t[i]).join(" ");
      const target = int(raw, -5000, 5000);
      if (positions.every((t) => t[i] === target)) return key + " " + target;
      return objects.place(i, target);
    }
    case "m_paste":
      requireValue(!args.length || (args.length === 1 && ["r", "i", "t"].includes(args[0])));
      if (args[0] === "i") return objects.resetRotation();
      return objects.pasteTransform(
        args[0] === "r" ? "rotation" : args[0] === "t" ? "position" : "all",
      );
    case "omove":
      return args.length === 1 && args[0] === "g"
        ? objects.align(2, "ground")
        : objects.move(displacement(args));
    case "orot":
      arity(args, 2);
      return objects.orient(axis(args[0]), "rotate", int(args[1]));
    case "oflip":
      arity(args, 1);
      return objects.orient(axis(args[0]), "flip");
    case "oalign":
      arity(args, 2);
      return objects.align(axis(args[0]), (["min", "center", "max"] as const)[int(args[1], -1, 1) + 1]);
    case "onew":
      return objects.add(args.length ? vec(args, 1, 256) : undefined);
    case "order":
      arity(args, 1);
      requireValue(Number(args[0]) !== 0);
      return objects.reorder(Math.sign(int(args[0], -2, 2)), Math.abs(+args[0]) === 2);
    case "ohide":
      arity(args, 1);
      if (int(args[0], -4, 2) === 2) return objects.toggleVisible();
      if (+args[0] < 0)
        return objects.visibility(
          "nodes",
          (["all", "show", "solo", "hide"] as const)[-Number(args[0]) - 1],
        );
      return objects.assign({ visible: !int(args[0], 0, 1) });
    case "lay_vis": {
      arity(args, 2);
      requireValue(args[0] === "-1", commands.lay_vis);
      const action = (["all", "solo", "hide", "show"] as const)[int(args[1], -2, 1) + 2];
      return objects.visibility("layers", action) || "Видимость слоёв не изменилась";
    }
    case "ocopy":
      requireValue(!args.length || (args.length === 1 && ["ref", "frame"].includes(args[0])));
      return objects.copy(args[0] === "ref", args[0] === "frame");
    case "oref2obj":
      arity(args, 0, 1);
      return objects.detach(!args.length || !!int(args[0], 0, 1));
    case "osel_all":
    case "osel_inv":
    case "osel_layer":
    case "osel_none": {
      if (name === "osel_all" || name === "osel_inv") arity(args, 0, 1);
      else arity(args, 0);
      const hidden = args.length && int(args[0], 0, 1);
      const entries = args.length ? p.levelItems.filter((it) => hidden || it.visible) : p.graph.items;
      const selected =
        name === "osel_none"
          ? []
          : entries.filter((entry) =>
              name === "osel_layer"
                ? entry.node.layer === p.layerId
                : name === "osel_all" || !p.selection.has(entry.node.id),
            );
      p.selection = new Set(selected.map((entry) => entry.node.id));
      if (selected.length) {
        p.activeId = p.leaves[0]?.node.id ?? p.activeId;
        p.layerId = selected[0].node.layer;
      }
      return "Выбрано объектов · " + selected.length;
    }
  }
  arity(args, 0);
  switch (name) {
    case "m_copy":
      return objects.copyTransform();
    case "sort":
      return objects.sortByName();
    case "lay_sort": {
      const layers = p.state.layers.toSorted((a, b) =>
        a.name.localeCompare(b.name, "ru", { numeric: true }),
      );
      return layers.some((l, i) => l !== p.state.layers[i])
        ? p.commit({ layers })
        : "Слои уже упорядочены";
    }
    case "ogroup":
      return objects.group();
    case "oungroup":
      return objects.ungroup();
    case "ocut":
      return objects.copy() && objects.remove();
    case "opaste":
      return objects.paste();
    case "odel":
      return objects.remove();
    case "ounion":
      return combine("union");
    case "osub":
      return combine("subtract");
    case "orep":
      return combine("replace");
    case "ointer":
      return combine("intersect");
    default:
      throw Error("Неизвестное действие с объектами.");
  }
}
