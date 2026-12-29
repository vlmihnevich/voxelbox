import { keys, type Profile } from "./bindings.ts";
import { parseJson, isRecord } from "../model/values.ts";

const options = [
  ["switchObjects", "switch-object", "Открывать двойным щелчком", true],
  ["dragReference", "drag-reference", "Shift создаёт связанную копию", true],
  ["surfaceMove", "surface-move", "Ctrl переносит на поверхность", false],
] as const;
type Option = (typeof options)[number][0];

// Per-profile gesture preferences belong to the editing environment.
export function interactionOptions(host: HTMLElement) {
  const storageKey = "voxelbox.interactions.v1";
  const profiles: Record<Profile, Partial<Record<Option, boolean>>> = { voxelbox: {}, magic: {} };
  try {
    const saved: unknown = parseJson(localStorage.getItem(storageKey) ?? "{}");
    if (isRecord(saved))
      for (const name of ["voxelbox", "magic"] as const) {
        const profile = saved[name];
        if (isRecord(profile))
          for (const [key] of options) {
            const value = profile[key];
            if (typeof value === "boolean") profiles[name][key] = value;
          }
      }
  } catch {
    /* A private tab still keeps this session's settings. */
  }
  const settings = { switchObjects: true, dragReference: true, surfaceMove: false, refresh },
    fields = new Map<Option, HTMLInputElement>();
  const details = document.createElement("details");
  details.id = "interaction-options";
  details.innerHTML = "<summary>Управление объектами</summary>";
  for (const [key, id, text, defaultValue] of options) {
    const label = document.createElement("label"),
      input = document.createElement("input");
    label.className = "row";
    input.type = "checkbox";
    input.id = id;
    Object.defineProperty(settings, key, {
      get: () =>
        profiles[keys.profile][key] ??
        (key === "surfaceMove" ? keys.profile === "magic" : defaultValue),
      set(value: boolean) {
        profiles[keys.profile][key] = value;
        try {
          localStorage.setItem(storageKey, JSON.stringify(profiles));
        } catch {
          /* session only */
        }
        refresh();
      },
    });
    fields.set(key, input);
    input.onchange = () => (settings[key] = input.checked);
    label.append(input, text);
    details.append(label);
  }
  host.append(details);
  function refresh() {
    for (const [key, input] of fields) input.checked = settings[key];
    const move = document.querySelector<HTMLButtonElement>('[data-world-mode="move"]');
    if (move)
      move.title =
        (settings.surfaceMove ? "Ctrl · перенос на поверхность" : "Сдвиг") +
        (settings.dragReference ? " · Shift создаёт ссылку" : " · Shift создаёт независимую копию");
  }
  window.addEventListener("voxelbox-bindings", refresh);
  refresh();
  return settings;
}
