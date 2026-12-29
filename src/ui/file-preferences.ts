import { hasKey } from "../model/values.ts";
import { arity, requireValue } from "./console-values.ts";

export const resourceSettings = {
  palette: "save_pal",
  materials: "save_mtl",
  render: "save_render",
  cameras: "save_camera",
  notes: "save_note",
} as const;
export type FilePreference =
  | (typeof resourceSettings)[keyof typeof resourceSettings]
  | "import_pal_sel"
  | "import_match"
  | "export_sel"
  | "export_local";
type Preferences = Record<FilePreference, boolean>;
const defaults: Readonly<Preferences> = Object.freeze({
  save_pal: true,
  save_mtl: true,
  save_render: true,
  save_camera: true,
  save_note: true,
  import_pal_sel: false,
  import_match: false,
  export_sel: false,
  export_local: false,
});
export const fileSettingNames = Object.keys(defaults);

// All model sessions of a project share these preferences. A new workspace
// starts with full VOX exports, even if the last one omitted resources.
const sessions = new WeakMap<object, Readonly<Preferences>>();
export function filePreferences(project: object) {
  return sessions.get(project) ?? defaults;
}
export function rememberFilePreferences(project: object, changes: Partial<Preferences>) {
  sessions.set(project, Object.freeze({ ...filePreferences(project), ...changes }));
}

export function fileSettings(ctx: { getProject?(): object; getSession?(): object }) {
  const project = ctx.getProject?.() ?? ctx.getSession?.() ?? ctx;
  const current = filePreferences(project);
  const changes: Partial<Preferences> = {};
  return {
    set([key, ...values]: string[]) {
      requireValue(hasKey(defaults, key), "Неизвестный параметр обмена файлами.");
      arity(values, 0, 1);
      const old = changes[key] ?? current[key];
      if (values.length) {
        const [raw] = values;
        requireValue(
          ["0", "1", "off", "on", "^"].includes(raw),
          "Введите 0, 1 или ^ для переключения.",
        );
        changes[key] = raw === "^" ? !old : raw === "1" || raw === "on";
      }
      return key + " " + Number(changes[key] ?? old);
    },
    publish() {
      if (Object.keys(changes).length) rememberFilePreferences(project, changes);
    },
  };
}
