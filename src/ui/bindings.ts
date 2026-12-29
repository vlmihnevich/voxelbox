import { parseJson, hasKey, isRecord } from "../model/values.ts";
// Physical key codes keep editor shortcuts working in non-Latin layouts.
export const bindingLabels = {
  add: "Добавить",
  erase: "Стереть",
  paint: "Покрасить",
  pick: "Пипетка",
  select: "Выделить",
  connected: "Связная область",
  voxel: "Свободная кисть",
  line: "Линия",
  box: "Блок",
  face: "Грань",
  sphere: "Сфера",
  ellipse: "Эллипс",
  cylinder: "Цилиндр",
  stamp: "Штамп",
  fill: "Заливка области",
  shader: "Воксельный шейдер",
  full: "Заполнить объём",
  repaint: "Перекрасить область",
  mirrorX: "Зеркало X",
  mirrorY: "Зеркало Y",
  mirrorZ: "Зеркало Z",
  previous: "Предыдущий цвет",
  next: "Следующий цвет",
  fit: "Вписать в окно",
  projection: "Сменить проекцию",
  decrease: "Уменьшить кисть",
  increase: "Увеличить кисть",
};
export type Binding = keyof typeof bindingLabels;
export type Profile = "magic" | "voxelbox";
type Bindings = Record<Profile, Partial<Record<Binding, string>>>;
export const layouts: Bindings = {
  voxelbox: {
    add: "KeyA",
    erase: "KeyE",
    paint: "KeyP",
    pick: "KeyI",
    select: "KeyM",
    connected: "KeyN",
    voxel: "KeyV",
    line: "KeyL",
    box: "KeyB",
    face: "KeyG",
    stamp: "Digit3",
    shader: "KeyC",
    previous: "Digit1",
    next: "Digit2",
    fit: "KeyF",
    projection: "KeyO",
    decrease: "BracketLeft",
    increase: "BracketRight",
    full: "KeyU",
  },
  magic: {
    add: "KeyT",
    erase: "KeyR",
    paint: "KeyG",
    select: "KeyM",
    connected: "KeyN",
    voxel: "KeyV",
    line: "KeyL",
    box: "KeyB",
    face: "KeyF",
    stamp: "KeyP",
    shader: "KeyC",
    mirrorX: "Digit1",
    mirrorY: "Digit2",
    mirrorZ: "Digit3",
    full: "KeyU",
    repaint: "KeyI",
    projection: "KeyO",
    decrease: "Minus",
    increase: "Equal",
  },
};
const preference = "voxelbox.keymap.v1";
const allowed = (code: string) =>
  /^(Key[A-Z]|Digit[1-4]|Minus|Equal|BracketLeft|BracketRight|Backslash|Semicolon|Quote|Slash|Backquote)$/.test(
    code,
  ) && !["KeyK", "KeyX", "KeyZ", "Slash"].includes(code);
export function settings(raw: unknown = {}) {
  const values = isRecord(raw) ? raw : {};
  let profile: Profile = values?.profile === "magic" ? "magic" : "voxelbox";
  const custom: Bindings = { voxelbox: {}, magic: {} };
  const get = (action: Binding) => custom[profile][action] ?? layouts[profile][action] ?? "";
  const actions = Object.keys(bindingLabels).filter((k): k is Binding => hasKey(bindingLabels, k));
  for (const name of ["voxelbox", "magic"] as const) {
    const overrides = isRecord(values.custom) ? values.custom[name] : undefined;
    if (!isRecord(overrides)) continue;
    const occupied = new Set<string>();
    let valid = true;
    for (const action of actions) {
      const code = overrides[action] ?? layouts[name][action] ?? "";
      if (typeof code !== "string" || (code !== "" && !allowed(code)) || (code && occupied.has(code))) {
        valid = false;
        break;
      }
      if (code) occupied.add(code);
      if (Object.hasOwn(overrides, action)) custom[name][action] = code;
    }
    if (!valid) custom[name] = {};
  }
  function change() {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(preference, JSON.stringify({ profile, custom }));
    } catch {
      /* Private browsing. */
    }
    if (typeof window !== "undefined") window.dispatchEvent(new Event("voxelbox-bindings"));
  }
  return {
    get profile() {
      return profile;
    },
    get,
    match: (code: string) => code && actions.find((action) => get(action) === code),
    set(action: string, code: string) {
      if (
        !hasKey(bindingLabels, action) ||
        (code !== "" && !allowed(code)) ||
        (code && actions.some((other) => other !== action && get(other) === code))
      )
        return false;
      custom[profile][action] = code;
      change();
      return true;
    },
    reset() {
      custom[profile] = {};
      change();
    },
    setProfile(name: string) {
      if (!hasKey(layouts, name)) return false;
      profile = name;
      change();
      return true;
    },
  };
}
function saved(): unknown {
  if (typeof window === "undefined") return null;
  try {
    return parseJson(localStorage.getItem(preference) ?? "null");
  } catch {
    return null;
  }
}
export const keys = settings(saved());
