import type { VideoFormat } from "../io/video.ts";
import type { EditorSession } from "../editor/session.ts";
import type { Project } from "../scene/project.ts";
import type { EditorContext } from "./context.ts";
import { hasKey } from "../model/values.ts";
import { defaultTimeline } from "../scene/frames.ts";
import { arity, int, numeric, requireValue } from "./console-values.ts";

type Owner = Project | EditorSession;
type SequenceSettings = {
  source: "orbit" | "frames";
  engine: "trace" | "raster";
  count: number;
  angle: number;
  animate: boolean;
  reverse: boolean;
  start: number;
  end: number;
  shutter: number;
};

// Keep task preferences out of model revisions, file imports and undo.
// One project can have many model sessions, all sharing the same export form.
const sessions = new WeakMap<Owner, CapturePreferences>();
const defaults = {
  pt_auto: true,
  filter_auto: true,
  pt_spin_frames: 36,
  pt_spin_angle: 360,
  pt_spin_blur: 0,
};
export type CapturePreferences = typeof defaults & { pt_anim_f0?: number; pt_anim_f1?: number };
export type CaptureName = keyof CapturePreferences;
type MovieSettings = Pick<SequenceSettings, "source" | "animate" | "reverse"> & {
  fps: number;
  format: VideoFormat;
};
const videos = new WeakMap<Project, MovieSettings>();
export function movieSetup(project: Project, settings?: MovieSettings) {
  if (settings) videos.set(project, settings);
  return videos.get(project);
}
export const captureNames: readonly string[] = [...Object.keys(defaults), "pt_anim_f0", "pt_anim_f1"];

export function captureSession(project: Owner) {
  let prefs = sessions.get(project);
  if (!prefs) {
    prefs = { ...defaults };
    sessions.set(project, prefs);
  }
  return prefs;
}

export function captureValues(project: Owner) {
  const timeline = "state" in project ? project.state.timeline : defaultTimeline();
  return { pt_anim_f0: timeline.start, pt_anim_f1: timeline.end, ...captureSession(project) };
}

export function rememberSequence(project: Project, opts: SequenceSettings) {
  const session = captureSession(project);
  const orbit = opts.source === "orbit";
  if (orbit) {
    session.pt_spin_frames = opts.count;
    session.pt_spin_angle = opts.angle;
    if (opts.engine === "trace") session.pt_spin_blur = opts.shutter / 360;
  }
  if (!orbit || opts.animate) {
    // Leave the default range linked to the timeline until explicitly edited.
    const current = captureValues(project);
    if (opts.start !== current.pt_anim_f0 || opts.end !== current.pt_anim_f1) {
      session.pt_anim_f0 = opts.start;
      session.pt_anim_f1 = opts.end;
    }
  }
}

export function captureCommands(
  ctx: Pick<EditorContext, "getSession"> & Partial<Pick<EditorContext, "getProject" | "getRender">>,
  flag: (raw: string, old: boolean) => boolean,
) {
  const project = ctx.getProject?.() ?? ctx.getSession();
  const current = captureValues(project);
  const changes: Partial<CapturePreferences> = {};
  return {
    set(key: string, values: readonly string[]) {
      requireValue(hasKey(current, key));
      arity(values, 0, 1);
      const [raw] = values;
      const old = changes[key] ?? current[key];
      let value = old;
      if (values.length) {
        switch (key) {
          case "pt_auto":
          case "filter_auto":
            value = changes[key] = flag(raw, Boolean(old));
            break;
          case "pt_spin_frames":
            value = changes[key] = int(raw, 1, 3600);
            break;
          case "pt_spin_angle":
            value = changes[key] = numeric(raw, 0, 360);
            break;
          case "pt_spin_blur":
            value = numeric(raw);
            requireValue(value >= 0 && value <= 1, "Введите долю от 0 до 1, например 0.25 для 25%.");
            changes[key] = value;
            break;
          case "pt_anim_f0":
          case "pt_anim_f1":
            value = changes[key] = int(raw, 0, 120);
            break;
        }
      }
      return key + " " + Number(value);
    },
    validate() {
      if ("pt_anim_f0" in changes || "pt_anim_f1" in changes) {
        // Pin the pair together so later timeline edits cannot invert it.
        changes.pt_anim_f0 ??= current.pt_anim_f0;
        changes.pt_anim_f1 ??= current.pt_anim_f1;
        requireValue(
          changes.pt_anim_f0 <= changes.pt_anim_f1,
          "Первый кадр должен быть не позже последнего. Задайте обе границы одной строкой.",
        );
      }
    },
    commit() {
      Object.assign(captureSession(project), changes);
      if ("pt_auto" in changes || "filter_auto" in changes) ctx.getRender?.()?.syncCapture();
    },
  };
}
