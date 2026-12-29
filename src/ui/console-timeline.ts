import type { Project } from "../scene/project.ts";
import { unlocked, type Objects } from "../scene/objects.ts";
import type { ConsoleContext } from "./console-context.ts";
import { hasKey } from "../model/values.ts";
import { LAST_FRAME } from "../scene/frames.ts";
import { arity, int, requireValue } from "./console-values.ts";
import { nearestSpeed, rememberSpeed, speedRate, speedStep } from "./console-timeline-speed.ts";

const help = {
  oname: '["имя"] · один выбранный объект или группа, до 64 символов',
  lay_name: '["имя"] · текущий слой мира, до 64 символов',
  a_min: "[0–" + LAST_FRAME + "] · первый кадр, можно задать вместе с a_max",
  a_max: "[0–" + LAST_FRAME + "] · последний кадр, можно задать вместе с a_min",
  a_time: "[0–" + LAST_FRAME + "] · переход без отмены, задайте кадр отдельной командой",
  a_speed: "[0–31] · просмотр 60 / (32 − шаг) к/с, в проекте частота округляется",
};
export const timelineSettingNames = Object.keys(help);
export const timelineHelp = (key: string) => {
  requireValue(hasKey(help, key));
  return "set " + key + " " + help[key];
};

export function seekTime(ctx: ConsoleContext, args: string[]) {
  arity(args, 2);
  const frame = int(args[1], 0, LAST_FRAME);
  const project = ctx.getProject?.();
  requireValue(project, "Сцена недоступна.");
  if (ctx.time) {
    ctx.time.show();
    ctx.time.seek(frame);
  } else project.setFrame(frame);
  return "a_time " + frame;
}

function sceneName(project: Project, objects: Objects, key: string, raw?: string) {
  const layer = key === "lay_name";
  const target = layer
    ? project.state.layers.find((item) => item.id === project.layerId)
    : project.selection.size === 1 && project.selected[0];
  requireValue(target, layer ? "Выберите слой мира." : "Выберите один объект или группу.");
  const current = "node" in target ? target.node.name : target.name;
  if (raw == null) return key + " " + current;
  const name = raw.trim();
  requireValue(
    name && name.length <= 64 && !/[\r\n]/.test(name),
    "Введите имя длиной от 1 до 64 символов.",
  );
  requireValue(
    "node" in target ? unlocked(target) : !target.locked,
    "Снимите блокировку перед переименованием.",
  );
  if (name !== current)
    requireValue(
      "node" in target ? objects.assign({ name }) : objects.layer(target.id, { name }),
      project.linkError ?? "Не удалось изменить имя.",
    );
  return key + " " + name;
}

// Names follow selection changes in command order. Stage the playback range
// until both bounds are known, including moves past the old range in one line.
export function timelineCommands(project: Project, objects: Objects) {
  const before = project.state.timeline;
  const next = { ...before };
  let speed = speedStep(before);
  function changed() {
    return next.start !== before.start || next.end !== before.end || next.fps !== before.fps;
  }
  function cursor() {
    const frame = project.doc.frame;
    return changed() ? Math.max(next.start, Math.min(next.end, frame)) : frame;
  }
  return {
    set(args: string[]) {
      arity(args, 1, 2);
      const [key, raw] = args;
      if (key === "oname" || key === "lay_name") return sceneName(project, objects, key, raw);
      if (key === "a_time") return key + " " + cursor();
      if (key === "a_speed") {
        if (raw != null) {
          speed = int(raw, 0, 31);
          next.fps = Math.round(speedRate(speed));
        }
        const fps = speed == null ? next.fps : speedRate(speed);
        return key + " " + (speed ?? nearestSpeed(fps)) + " · " + +fps.toFixed(3) + " к/с";
      }
      const bound = key === "a_min" ? "start" : "end";
      if (raw != null) next[bound] = int(raw, 0, LAST_FRAME);
      return key + " " + next[bound];
    },
    commit() {
      requireValue(next.start <= next.end, "Начальный кадр должен быть не позже конечного.");
      if (changed()) requireValue(project.commit({ timeline: next }), "Не удалось изменить шкалу.");
    },
    publish() {
      // Project.setFrame ends the active stroke. Wait until every setting
      // validates and the entire undo group is closed, even for a speed edit.
      rememberSpeed(project.state.timeline, speed);
      if (changed()) project.setFrame(cursor());
    },
  };
}
