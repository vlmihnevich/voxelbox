import {
  filterActions,
  applyFilter,
  filterSnapshot,
  type FilterAction,
  type FilterOptions,
} from "../editor/filters.ts";
import type { ConsoleContext, ParsedCommand } from "./console-context.ts";
import type { VoxelVolume } from "../model/volume.ts";
import { builtInShaders } from "../io/shader-library.ts";
import { shapeAt } from "../scene/frames.ts";
import { shaderLibrary } from "./shader-library.ts";
import { keys } from "./bindings.ts";
import { commands } from "./console-catalog.ts";
import { arity, index, int, numeric, requireValue } from "./console-values.ts";

function generator(ctx: ConsoleContext, name: FilterAction, args: string[]) {
  const options: FilterOptions = { action: name, color: ctx.getColor() };
  if (name === "maze" || name === "perlin") {
    arity(args, 0, 1);
    options.seed = int(args[0] ?? "1");
    options.scale = 8;
  } else if (name === "checker" || name === "noise" || name === "terrain") {
    const checker = name === "checker";
    requireValue(args.length <= (checker ? 2 : 4));
    options.scale = int(args[0] ?? "4", 1, 256);
    options.amount = checker ? 50 : int(args[1] ?? "50", 0, 100);
    options.seed = checker ? 0 : int(args[2] ?? "1", 0, 999999);
    const op = args[checker ? 1 : 3] ?? "add";
    requireValue(op === "add" || op === "paint" || op === "erase" || op === "replace");
    options.operation = op;
  } else if (name === "seal") {
    arity(args, 0, 1);
    if (args.length) options.color = index(args[0]);
  } else {
    arity(args, 0, ...(name === "clean" ? [] : [1]));
    options.iterations = int(args[0] ?? "1", 1, 32);
    if (name === "dilate" || name === "erode")
      options.neighbors = (ctx.profile ?? keys.profile) === "magic" ? 26 : 6;
  }
  if (ctx.effects?.filter) return ctx.effects.filter(options);
  const s = ctx.getSession();
  const snapshot = filterSnapshot(s, ctx.brush?.mask);
  return snapshot.commit(s, snapshot.data.source, applyFilter(snapshot.data, options));
}

function shader(ctx: ConsoleContext, args: string[]) {
  // Bare xs repeats the current editor configuration. The explicit "custom"
  // form keeps its traditional single pass unless the caller supplies -n.
  if (!args.length) {
    requireValue(ctx.effects?.shader, commands.xs);
    return ctx.effects.shader("custom", []);
  }
  let passes: number | undefined,
    input: "-prev" | "-cur" | undefined,
    offset = 0;
  while (offset < args.length) {
    const word = args[offset];
    if (word === "-n" || /^\d+$/.test(word)) {
      requireValue(passes == null, commands.xs);
      passes = int(word === "-n" ? args[++offset] : word, 1, 64);
    } else if (word === "-prev" || word === "-cur") {
      requireValue(!input, commands.xs);
      input = word;
    } else break;
    offset++;
  }
  const [name, ...values] = args.slice(offset);
  requireValue(typeof ctx.effects?.shader === "function" && name && values.length <= 16, commands.xs);
  const builtin = builtInShaders.includes(name);
  requireValue(builtin || shaderLibrary().get(name), "Шейдер не найден в библиотеке. " + commands.xs);
  const parameters = values.map((v) => numeric(v));
  let volume: VoxelVolume | undefined;
  if (input === "-prev") {
    const p = ctx.getProject?.(),
      s = ctx.getSession();
    requireValue(p && p.doc.frame > 0, "У нулевого кадра нет предыдущего. Используйте -cur.");
    const previous = p.state.models.get(shapeAt(p.active.node, p.doc.frame - 1));
    requireValue(
      previous && previous.size.every((n, i) => n === s.doc.size[i]),
      "Размеры моделей в соседних кадрах различаются.",
    );
    volume = previous.layers[s.doc.layers.indexOf(s.active)]?.volume;
    requireValue(volume, "В предыдущем кадре нет слоя с этим номером.");
  }
  return ctx.effects.shader(name, parameters, passes ?? (builtin ? 1 : undefined), volume);
}

export function runEffect(ctx: ConsoleContext, { name, args }: ParsedCommand) {
  if (name === "maze" || (name === "noise" && args[0] === "-1")) {
    arity(args, 0, 1);
    return generator(ctx, name === "maze" ? "maze" : "perlin", name === "maze" ? args : []);
  }
  switch (name) {
    case "xs":
      return shader(ctx, args);
    case "dil":
    case "ero":
      arity(args, 0);
      return generator(ctx, name === "dil" ? "dilate" : "erode", []);
    case "flood":
      requireValue(!args.length || (args.length === 1 && args[0] === "0"));
      return generator(ctx, args.length ? "hull" : "seal", []);
    default: {
      const action = filterActions.find((a) => a === name);
      requireValue(action);
      return generator(ctx, action, args);
    }
  }
}
