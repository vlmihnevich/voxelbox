import type {
  ConsoleContext,
  ParsedCommand,
  ScopedCommand,
  Execution,
  CommandResult,
} from "./console-context.ts";
import type { Project } from "../scene/project.ts";
import type { EditorSession } from "../editor/session.ts";
import { settings, switchMode } from "./console-settings.ts";
import { isBrushCommand, runBrushLine } from "./console-brush.ts";
import { paletteActions, statistics } from "./console-palette.ts";
import { commandCheckpoint } from "./console-checkpoint.ts";
import { isPanelAction, runAction } from "./console-actions.ts";
import { panelAliases } from "./console-aliases.ts";
import { resourceActions } from "./console-resources.ts";
import { parseCommandLine } from "./console-syntax.ts";
import { commands, commandScope, commandHelp } from "./console-catalog.ts";
import { sceneEditor, runScene } from "./console-scene.ts";
import { seekTime } from "./console-timeline.ts";
import { runModel } from "./console-model.ts";
import { runEffect } from "./console-effects.ts";
import { arity, index, requireValue } from "./console-values.ts";

export { commands, commandOptions } from "./console-catalog.ts";

export function parseCommands(line: string) {
  return parseCommandLine(line, commands);
}

function runSingle(ctx: ConsoleContext, command: ParsedCommand) {
  if (isPanelAction(command)) return runAction(ctx, command);
  const { name, args } = command;
  switch (name) {
    case "set":
      if (args[0] === "a_time") return seekTime(ctx, args);
      return switchMode(ctx, args);
    case "pal":
      return paletteActions(ctx).palette(args);
    case "frame":
      return runScene(ctx, command);
    case "undo":
    case "redo": {
      const s = ctx.getSession();
      arity(args, 0);
      return name === "undo" ? s.undo() : s.redo();
    }
    default:
      return runEffect(ctx, command);
  }
}

function dispatch(ctx: Execution, command: ScopedCommand): CommandResult {
  if (command.scope === "scene") return runScene(ctx, command);
  if (command.scope === "model") return runModel(ctx, command);
  const { name, args } = command;
  switch (name) {
    case "/":
    case "help":
      return commandHelp(args);
    case "color": {
      const i = index(args[0]);
      ctx.setColor(i);
      return "Индекс " + i;
    }
    case "info":
    case "log":
      return statistics(ctx, name, args);
    case "index":
      arity(args, 0, 1);
      if (args.length) ctx.setColor(index(args[0]));
      return "Индекс " + ctx.getColor();
    case "set":
      return ctx.settings.set(args);
    case "note":
    case "mtl_copy":
    case "mtl_paste":
    case "mtl_reset":
      return ctx.resources.run(ctx, name, args);
    case "cam":
      return ctx.settings.cam(args);
    case "render":
      return ctx.settings.render(args);
    default:
      throw Error("Неизвестная команда.");
  }
}

export function executeCommands(ctx: ConsoleContext, line: string) {
  const { list, close } = panelAliases(parseCommands(line));
  const s = ctx.getSession(),
    p = ctx.getProject?.();
  requireValue(!s.journal.strokeOwner && !s.placement, "Сначала завершите мазок или размещение.");
  const result = list.length ? executeLine(ctx, list, s, p) : true;
  if (result !== false) close?.();
  return result;
}

function executeLine(
  ctx: ConsoleContext,
  list: ParsedCommand[],
  s: EditorSession,
  p: Project | undefined,
) {
  const parsed: ScopedCommand[] = list.map((c) => ({ ...c, scope: commandScope(c) })),
    targets = new Set(parsed.map((c) => c.scope));
  const brushes = parsed.every(isBrushCommand);
  requireValue(
    !targets.has("single") || parsed.length === 1 || brushes,
    "Запустите команду отдельно от других действий.",
  );
  requireValue(!(targets.has("model") && targets.has("scene")), "Не смешивайте модель и мир.");
  if (p?.active && (!p.active.visible || p.active.locked))
    requireValue(
      parsed.every(
        (c) =>
          ["scene", "shared"].includes(c.scope) ||
          (isPanelAction(c) && c.name !== "s_patt") ||
          ["frame", "undo", "redo", "pal", "pal_sel", "color", "rgb", "pal_add"].includes(c.name) ||
          (c.name === "set" && ["pt_mode", "b_obj", "a_time"].includes(c.args[0])),
      ),
      "Выберите видимый незаблокированный объект.",
    );
  if (brushes) return runBrushLine(ctx, parsed);
  if (targets.has("single")) return runSingle(ctx, parsed[0]);
  const scene = targets.has("scene") ? p : undefined;
  requireValue(scene || !targets.has("scene"), "Сцена недоступна.");
  const owner = scene ?? s;
  const unchanged = commandCheckpoint(s, p, parsed, (c) => c.scope);
  const palette = paletteActions(ctx);
  const session = {
    ...ctx,
    palette,
    resources: resourceActions(ctx, owner),
    objects: scene ? sceneEditor(ctx, scene) : null,
    getColor: palette.getColor,
    getIndices: palette.getIndices,
    setColor: palette.setColor,
  };
  const execution: Execution = { ...session, settings: settings(session, owner) };
  const sceneClipboard = execution.objects?.clipboard;
  const transform = execution.objects?.transform;
  const previous = scene
    ? {
        selection: new Set(scene.selection),
        activeId: scene.activeId,
        layerId: scene.layerId,
        scope: scene.scope,
      }
    : {
        active: s.active,
        selectedLayers: new Set(s.selectedLayers),
        selection: s.selection,
        anchor: s.anchor,
        rangeAnchor: s.rangeAnchor,
        placement: s.placement,
        clipboard: s.clipboard,
      };
  requireValue(owner.beginStroke(), "Дождитесь завершения текущего действия.");
  const messages: string[] = [];
  try {
    for (const command of parsed) {
      const result = dispatch(execution, command);
      requireValue(
        result !== false,
        command.name + " · нет изменений. Проверьте цель, границы и блокировку.",
      );
      if (typeof result === "string") messages.push(result);
    }
    execution.timeline?.commit();
    execution.settings.commit();
    owner.endStroke(unchanged?.());
  } catch (error) {
    owner.endStroke(true);
    Object.assign(owner, previous);
    execution.settings.rollback();
    if (execution.objects) Object.assign(execution.objects, { clipboard: sceneClipboard, transform });
    throw error;
  }
  execution.timeline?.publish();
  execution.settings.publish();
  execution.resources.commit();
  palette.commit();
  return messages.join("\n") || "Готово · команд " + parsed.length;
}
