import type { ConsoleContext, Owner } from "./console-context.ts";
import {
  defaultSettings,
  lensAngles,
  materialSchema,
  normalizeMaterial,
  normalizeSettings,
  settingsSchema,
  usesEnvironment,
  type Material,
  type Materials,
  type SettingSpec,
  type RenderSettings,
} from "../model/materials.ts";
import type { CameraSnapshot } from "../model/document.ts";
import type { Vec3 } from "../model/volume.ts";
import type { OrbitCamera } from "../view/camera.ts";
import { propertyChange, type Command } from "../editor/history.ts";
import { hasKey } from "../model/values.ts";
import {
  azimuthFromVox,
  azimuthToVox,
  sunFromVox,
  sunToVox,
  exposureFromVox,
  exposureToVox,
  radiusFromVox,
  radiusToVox,
  aspectFromVox,
  aspectToVox,
  fogFromVox,
  fogToVox,
} from "../model/vox-units.ts";
import { hex } from "../model/palette.ts";
import { arity, axis, int, numeric, requireValue, vec } from "./console-values.ts";
import { brushOptions, brushSettings } from "./console-brush.ts";
import { captureCommands, captureNames } from "./capture-settings.ts";
import { fileSettingNames, fileSettings } from "./file-preferences.ts";
import { shaderSettingNames, shaderSettings } from "./shader-settings.ts";
import { timelineSettingNames } from "./console-timeline.ts";
import { keys } from "./bindings.ts";
import { cameraSteps, cameraValue, setCameraValue } from "./camera-values.ts";
import { materialScope, materialIndices, supportsProperty } from "./material-scope.ts";

type Scalar = number | boolean | string;
type SavedCamera = CameraSnapshot & Pick<OrbitCamera, "speed" | "sensitivity" | "framing">;

// Names are explicit. Neither project properties nor UI controls can be addressed
// by an arbitrary path supplied to the console.
const fields = {
  pt_spp: "samples",
  pt_photo_w: "width",
  pt_photo_h: "height",
  pt_bounce_d: "diffuseDepth",
  pt_bounce_sp: "specularDepth",
  pt_bounce_sc: "scatterDepth",
  pt_clamp: "clamp",
  pt_jit: "globalIllumination",
  pt_mis_ggx: "misReflect",
  pt_mis_cloud: "misScatter",
  pt_px: "pixelated",
  pt_b_aa: "antiAlias",
  pt_b_sw: "shadows",
  pt_tr: "translucentShadows",
  pt_sun_disk: "sunDisk",
  pt_sun_p: "sunPitch",
  pt_sun_y: "sunYaw",
  pt_sun_area: "sunSize",
  pt_isun: "sunPower",
  pt_sun_col: "sunColor",
  pt_env: "sky",
  pt_isky: "skyPower",
  pt_sky_col: "skyColor",
  pt_ray_d: "rayleigh",
  pt_ray_col: "rayleighColor",
  pt_mie_d: "mie",
  pt_mie_col: "mieColor",
  pt_o3_d: "ozone",
  pt_o3_col: "ozoneColor",
  pt_mie_g: "haze",
  pt_ibl_i: "environmentPower",
  pt_ibl_rot: "environmentRotation",
  pt_fog_et: "fog",
  pt_fog_col: "fogColor",
  pt_fog_eg: "fogPhase",
  pt_b_edge: "edges",
  pt_b_grid: "grid",
  pt_b_gd: "ground",
  pt_grid_col: "gridColor",
  pt_grid_spa: "gridSpacing",
  pt_grid_w: "gridWidth",
  pt_b_gd_grid: "gridGroundOnly",
  pt_edge_col: "edgeColor",
  pt_edge_w: "edgeWidth",
  pt_gd_col: "groundColor",
  pt_hor_et: "groundFade",
  pt_bg_col: "backgroundColor",
  pt_b_bg_c: "background",
  pt_b_bg_a: "transparent",
  pt_ws_x: "scaleX",
  pt_ws_y: "scaleY",
  pt_ws_z: "scaleZ",
  pt_prim: "shape",
  pt_sv: "sparseVolume",
  pt_cell: "cellSize",
  pt_proj: "projection",
  pt_fov: "fov",
  pt_dof: "aperture",
  pt_blade_rot: "bladeAngle",
  pt_blade_num: "blades",
  pt_fix_focus: "focusLocked",
  pt_focus: "focusDistance",
  pt_expo: "exposure",
  pt_vig: "vignette",
  pt_aces: "tone",
  pt_gamma: "gamma",
  pt_bloom: "bloomEnabled",
  pt_bloom_mix: "bloom",
  pt_bloom_sca: "radius",
  pt_bloom_asp: "bloomAspect",
  pt_bloom_thr: "threshold",
} as const;
const materialFields = {
  pt_mtl_t: "type",
  pt_rough: "roughness",
  pt_ri: "ior",
  pt_sp: "specular",
  pt_metal: "metalness",
  pt_trans: "transmission",
  pt_media: "medium",
  pt_d: "density",
  pt_g: "phase",
  pt_emit: "emission",
  pt_flux: "flux",
  pt_ldr: "ldr",
} as const;
const choices = {
  pt_proj: ["perspective", "stereo", "panorama"],
  pt_env: ["uniform", "atmosphere", "ibl"],
  pt_mtl_t: ["diffuse", "emit", "blend", "metal", "glass", "media"],
  pt_media: ["absorb", "scatter", "emit", "sss"],
};
const shapes = {
  cube: "cube",
  lego: "brick",
  mc: "marching",
  clay: "clay",
  sphr: "sphere",
  cyli: "cylinder",
};
const raster = {
  rm_b_edge: "edges",
  rm_b_grid: "grid",
  rm_b_frame: "frame",
  rm_b_bo: "background",
  rm_b_sw: "shadow",
  rm_b_wire: "wire",
  rm_b_ao: "ao",
  rm_b_const: "unlit",
  rm_b_fade: "fade",
} as const;
const rasterColors = {
  rm_bg_col: ["stageTint", 0x30333a],
  rm_grid_col: ["gridTint", 0x9baac1],
  rm_edge_col: ["edgeTint", 0x151a22],
  rm_sel_col: ["selectionTint", 0x66e5c6],
} as const;
const interactions = { b_switch_obj: "switchObjects", b_drag_ref: "dragReference" } as const;
const viewNames = ["front", "back", "left", "right", "top", "bottom", "iso"];
const modes = ["perspective", "free", "ortho", "iso"];
const cameraFields = [
  "slot",
  "mode",
  "x",
  "y",
  "z",
  "rx",
  "ry",
  "rz",
  "zoom",
  "fov",
  "key",
  "mouse",
  "dx",
  "dy",
];
export const cameraNames = [
  ...cameraFields,
  "save",
  "load",
  "focus",
  "face",
  ...viewNames,
  "ortho",
  "perspective",
  "free",
  "tx",
  "ty",
  "tz",
  "reset",
];
export const settingNames = [
  ...Object.keys(fields),
  ...captureNames,
  ...fileSettingNames,
  ...shaderSettingNames,
  ...timelineSettingNames,
  ...Object.keys(materialFields),
  "pt_image",
  "pt_ibl_name",
  "pt_mode",
  "pt_mod",
  ...Object.keys(raster),
  ...Object.keys(rasterColors),
  "rm_space",
  ...cameraFields.map((k) => "cam_" + k),
  ...Object.keys(brushOptions),
  "b_obj",
  ...Object.keys(interactions),
  ...["x", "y", "z"].map((k) => "b_obj_wrap_space_" + k),
  ...["x", "y", "z"].map((k) => "opos_" + k),
];
const slots = new WeakMap<OrbitCamera, number>();

function flag(raw: string, old: boolean) {
  requireValue(["on", "off", "0", "1", "^"].includes(raw), "Введите 0, 1 или ^ для переключения.");
  return raw === "^" ? !old : raw === "on" || raw === "1";
}
function readValue([fallback, min, max, integer]: SettingSpec, values: string[], old: Scalar): Scalar {
  if (max === 0xffffff) {
    if (values.length === 3) {
      const [r, g, b] = vec(values, 0, 255);
      return r * 65536 + g * 256 + b;
    }
    if (values.length === 1 && /^#[a-f\d]{6}$/i.test(values[0]))
      return parseInt(values[0].slice(1), 16);
  }
  arity(values, 1);
  const [raw] = values;
  if (min !== undefined && typeof min !== "number") {
    requireValue(min.includes(raw), "Выберите " + min.join(" / "));
    return raw;
  }
  if (typeof fallback === "boolean") return flag(raw, Boolean(old));
  return integer ? int(raw, min, max) : numeric(raw, min, max);
}
function decode(
  key: string,
  raw: string,
  old?: Scalar,
  tone: RenderSettings["tone"] = defaultSettings.tone,
  native = false,
) {
  if (hasKey(choices, key)) {
    const list = choices[key];
    return list.includes(raw) ? raw : list[int(raw, 0, list.length - 1)];
  }
  switch (key) {
    case "pt_prim":
      return hasKey(shapes, raw) ? shapes[raw] : raw;
    case "pt_expo":
      return String(
        exposureFromVox(
          native ? Math.max(0.1, Math.min(30, numeric(raw))) : numeric(raw, 1 / 256, 512),
          tone,
        ),
      );
    case "pt_sun_area":
      return String(43.5 * numeric(raw, 0, 1));
    case "pt_sun_y":
      return String(azimuthFromVox(numeric(raw, -180, 360)));
    case "pt_isun":
      return String(sunFromVox(numeric(raw, 0, sunToVox(settingsSchema.sunPower[2]))));
    case "pt_fog_et":
      return String(fogFromVox(numeric(raw, 0, 5000)));
    case "pt_bloom_sca":
      return String(radiusFromVox(numeric(raw, 0, 1)));
    case "pt_bloom_asp":
      return String(aspectFromVox(numeric(raw, 0, 1)));
    case "pt_sp":
      return String(numeric(raw, 1, 2) - 1);
    case "pt_aces":
      return flag(raw, old === "aces") ? "aces" : "linear";
    case "pt_b_bg_c":
      return flag(raw, old === "color") ? "color" : "sky";
    default:
      return raw;
  }
}
function describe(
  key: string,
  value: Scalar | undefined,
  tone: RenderSettings["tone"] = defaultSettings.tone,
) {
  let display = value;
  if (key === "pt_proj" && (value === "vox" || value === "camera")) display = 0;
  if (hasKey(choices, key) && typeof value === "string" && choices[key].includes(value))
    display = choices[key].indexOf(value);
  if (key === "pt_prim")
    display = Object.keys(shapes).find((k) => hasKey(shapes, k) && shapes[k] === value);
  if (typeof value === "number") {
    if (key === "pt_expo") display = exposureToVox(value, tone);
    if (key === "pt_sun_area") display = value / 43.5;
    if (key === "pt_sun_y") display = azimuthToVox(value);
    if (key === "pt_isun") display = sunToVox(value);
    if (key === "pt_fog_et") display = fogToVox(value);
    if (key === "pt_bloom_sca") display = radiusToVox(value);
    if (key === "pt_bloom_asp") display = aspectToVox(value);
    if (key === "pt_sp") display = 1 + value;
  }
  if (key === "pt_aces") display = value === "aces";
  if (key === "pt_b_bg_c") display = value === "color";
  if (typeof display === "boolean") display = Number(display);
  if (typeof display === "number") display = +display.toFixed(8);
  return key + " " + display;
}

function material(
  ctx: ConsoleContext,
  materials: Materials,
  key: keyof typeof materialFields,
  values: string[],
  all: boolean,
) {
  const field = materialFields[key];
  let message: string | undefined;
  const indices = values.length ? materialIndices(ctx, all) : [ctx.getColor()];
  for (const i of indices) {
    const current = normalizeMaterial(materials[i]);
    if (all && values.length && field !== "type" && !supportsProperty(current, field)) continue;
    const schema: Partial<Record<keyof Material, SettingSpec>> = materialSchema[current.type];
    const spec: SettingSpec | undefined =
      field === "type" ? ["diffuse", choices.pt_mtl_t] : schema[field];
    requireValue(
      spec,
      "Индекс " + i + " · материал " + current.type + " не поддерживает " + field + ".",
    );
    const old = current[field] ?? spec[0];
    if (!values.length) return describe(key, old);
    arity(values, 1);
    const value = readValue(spec, [decode(key, values[0], old)], old);
    message = describe(key, value);
    if (value === old) continue;
    if (value === "diffuse") delete materials[i];
    else
      materials[i] = normalizeMaterial(
        field === "type" ? { type: value } : { ...current, [field]: value },
      );
  }

  requireValue(message, "Нет подходящих материалов для свойства " + field + ".");
  return message;
}

function isRenderValue<K extends keyof RenderSettings>(
  field: K,
  value: Scalar,
): value is RenderSettings[K] {
  const [fallback, choices]: SettingSpec = settingsSchema[field];
  return (
    typeof fallback === typeof value &&
    (typeof value !== "string" ||
      (typeof choices === "object" && choices.some((choice) => choice === value)))
  );
}
function assignRender<K extends keyof RenderSettings>(render: RenderSettings, field: K, value: Scalar) {
  requireValue(isRenderValue(field, value));
  render[field] = value;
}

// Keep render settings and saved poses private until the complete line validates.
// Transient camera gestures can use the same view and slot adapters as the panel.
export function settings(ctx: ConsoleContext, owner: Owner) {
  const { camera, views } = ctx,
    { doc } = owner;
  const render: RenderSettings = { ...defaultSettings, ...doc.render };
  const cameras: Record<number, CameraSnapshot> = { ...doc.cameras };
  const native = (ctx.profile ?? keys.profile) === "magic";
  const scope = materialScope(ctx);
  let slot = ctx.getSlot?.() ?? slots.get(camera) ?? 0;
  let brush: ReturnType<typeof brushSettings> | undefined,
    capture: ReturnType<typeof captureCommands> | undefined,
    fileOptions: ReturnType<typeof fileSettings> | undefined,
    shaderOptions: ReturnType<typeof shaderSettings> | undefined,
    wrapGap: Vec3 | undefined,
    materials: Materials | undefined,
    pan: ReturnType<typeof cameraSteps> | undefined,
    beforeCamera: SavedCamera | undefined,
    renderDirty = false,
    slotsDirty = false,
    slotChanged = false;
  // Delay changes to UI adapters until the whole command line validates.
  type DisplayField = (typeof rasterColors)[keyof typeof rasterColors][0] | "spacing";
  type SwitchName = "pt_mod" | keyof typeof raster | keyof typeof interactions;
  const switches = new Map<SwitchName, { value: boolean; publish: () => void }>();
  const colors = new Map<DisplayField, number>();
  const editAll = () => switches.get("pt_mod")?.value ?? scope.all;
  function toggle<K extends string>(
    target: Record<K, boolean> | undefined,
    key: K,
    label: SwitchName,
    values: string[],
  ) {
    requireValue(target && typeof target[key] === "boolean", "Параметр недоступен.");
    arity(values, 0, 1);
    const old = switches.get(label)?.value ?? target[key];
    if (!values.length) return describe(label, old);
    const value = flag(values[0], old);
    switches.set(label, {
      value,
      publish: () => {
        target[key] = value;
      },
    });
    return describe(label, value);
  }
  function display(key: keyof typeof rasterColors | "rm_space", values: string[]) {
    const target = ctx.viewport?.options;
    requireValue(target, "Рабочий вид недоступен.");
    const color = key !== "rm_space";
    const [field, fallback] = color ? rasterColors[key] : (["spacing", 1] as const);
    let value = colors.get(field) ?? target[field] ?? fallback;
    if (values.length) {
      const number = readValue(
        color ? [fallback, 0, 0xffffff, true] : [1, 1, 1024, true],
        values,
        value,
      );
      requireValue(typeof number === "number");
      value = number;
      colors.set(field, value);
    }
    return describe(key, color ? hex(value) : value);
  }
  function cam([key, ...values]: string[]) {
    const reference = native && views ? views : camera;
    const next = reference.snapshot();
    if (!key)
      return (
        next.target.join(" ") +
        " · " +
        next.projection +
        (native ? " · zoom " : " · ×") +
        cameraValue(next, "zoom", native).toFixed(2)
      );
    arity(values, 0, 1);
    const [raw] = values;
    if (key === "slot") {
      if (values.length) {
        slot = int(raw, 0, 9);
        slotChanged = true;
      }
      return describe("cam_slot", slot);
    }
    if (key === "dx" || key === "dy") {
      pan ??= { ...cameraSteps(camera, native) };
      if (values.length)
        pan[key] = native ? Math.min(10, Math.max(0.01, numeric(raw))) : numeric(raw, 0.01, 10);
      return describe("cam_" + key, pan[key]);
    }
    let id = slot;
    if (key === "save" || key === "load") {
      if (values.length) id = int(raw, 1, 10) - 1;
      if (key === "save") {
        cameras[id] = (views ?? camera).snapshot();
        slotsDirty = true;
        return "Ячейка " + (id + 1);
      }
      requireValue(cameras[id], "Ячейка " + (id + 1) + " пуста.");
    }
    if (!values.length && cameraFields.includes(key)) {
      if (key === "mode") {
        const iso =
          next.projection === "ortho" &&
          next.yaw === -Math.PI / 4 &&
          next.pitch === Math.asin(1 / Math.sqrt(3)) &&
          next.roll === 0;
        return describe("cam_mode", iso ? 3 : modes.indexOf(next.projection));
      }
      if (key === "key" || key === "mouse")
        return describe("cam_" + key, key === "key" ? camera.speed : camera.sensitivity);
      return describe("cam " + key, cameraValue(next, key, native));
    }
    beforeCamera ??= {
      ...camera.snapshot(),
      fitByHeight: camera.fitByHeight,
      zoom: camera.zoom,
      framing: camera.framing,
      speed: camera.speed,
      sensitivity: camera.sensitivity,
    };
    if (key === "load") return (views ?? camera).load(cameras[id]);
    if (key === "mode") {
      key = modes[int(raw, 0, 3)];
      values = [];
    }
    if (["focus", "reset", "face", ...viewNames, ...modes].includes(key)) {
      arity(values, 0);
      if (key === "focus" || key === "reset") {
        if (ctx.resetView) ctx.resetView();
        else camera.reset(doc.size);
      } else if (key === "face") camera.nearestFace();
      else if (viewNames.includes(key)) camera.setView(key);
      else if (key === "perspective" || key === "free" || key === "ortho") camera.projection = key;
      return true;
    }
    arity(values, 1);
    if (key === "key" || key === "mouse") {
      if (key === "key") camera.speed = numeric(raw, 0.05, 4);
      else camera.sensitivity = numeric(raw, 0.1, 3);
      return true;
    }
    setCameraValue(next, key, numeric(raw), native, pan ?? cameraSteps(camera, native));
    requireValue(
      reference.load(next),
      "Проверьте границы камеры, масштаб 0.01–256, наклон ±90°, поле зрения 1–170°.",
    );
    return true;
  }
  function changeRender([key, ...values]: string[], alias = false) {
    const field = alias && hasKey(fields, key) ? fields[key] : key;
    requireValue(hasKey(settingsSchema, field), "Нет такого параметра рендера. Введите help render.");
    const spec = settingsSchema[field],
      old = render[field];
    if (alias && key === "pt_env") {
      arity(values, 0, 1);
      if (values.length) {
        const source = decode(key, values[0]);
        render.environmentMode = source === "ibl" ? "ibl" : "sky";
        if (source === "uniform" || source === "atmosphere") render.sky = source;
        renderDirty = true;
      }
      return describe(key, usesEnvironment(render, doc.environment) ? "ibl" : render.sky);
    }
    if (values.length) {
      if (alias && values.length === 1) values[0] = decode(key, values[0], old, render.tone, native);
      const value = readValue(spec, values, old);
      if (alias && key === "pt_isun" && typeof value === "number") render.sun = value > 0;
      if (alias && key === "pt_gamma" && native) render.colorProfile = "power";
      if (alias && key === "pt_aces" && value !== old && (value === "aces" || value === "linear"))
        render.exposure = exposureFromVox(exposureToVox(render.exposure, render.tone), value);
      if (
        field === "projection" &&
        value !== old &&
        typeof value === "string" &&
        hasKey(lensAngles, value)
      )
        render.fov = lensAngles[value].initial;
      if (field === "fov" && typeof value === "number") {
        if (render.projection === "camera") render.projection = "perspective";
        requireValue(
          value <= lensAngles[render.projection].max,
          "Слишком большой угол для выбранной проекции.",
        );
      }
      assignRender(render, field, value);
      if (alias && (field === "width" || field === "height")) render.sizeMode = "custom";
      renderDirty = true;
    }
    if (alias && key === "pt_isun" && !render.sun) return describe(key, 0);
    return describe(
      key,
      spec[2] === 0xffffff ? hex(Number(render[field])) : render[field],
      render.tone,
    );
  }
  function set([key, ...values]: string[]) {
    if (!key) return settingNames.join(" · ");
    if (key === "pt_mtl") {
      requireValue(values.shift() === "_trans", "Используйте set pt_mtl _trans [0–1].");
      key = "pt_trans";
    }
    if (captureNames.includes(key)) return (capture ??= captureCommands(ctx, flag)).set(key, values);
    if (fileSettingNames.includes(key))
      return (fileOptions ??= fileSettings(ctx)).set([key, ...values]);
    if (shaderSettingNames.includes(key))
      return (shaderOptions ??= shaderSettings(ctx)).set([key, ...values]);
    if (hasKey(fields, key)) return changeRender([key, ...values], true);
    if (key === "pt_mod") return toggle(scope, "all", key, values);
    if (key === "pt_ibl_name") {
      arity(values, 0);
      return describe(key, doc.environment?.name ?? "—");
    }
    if (hasKey(materialFields, key)) {
      materials ??= { ...doc.materials };
      return material(ctx, materials, key, values, editAll());
    }
    if (key === "pt_image") {
      if (values.length) {
        if (values.length === 1) values = values[0].split(/[x×\s]+/);
        arity(values, 2);
        changeRender(["pt_photo_w", values[0]], true);
        changeRender(["pt_photo_h", values[1]], true);
      }
      return "pt_image " + render.width + " × " + render.height;
    }
    if (key.startsWith("cam_") && cameraFields.includes(key.slice(4)))
      return cam([key.slice(4), ...values]);
    if (hasKey(raster, key)) return toggle(ctx.viewport?.options, raster[key], key, values);
    if (key === "rm_space" || hasKey(rasterColors, key)) return display(key, values);
    if (hasKey(interactions, key)) return toggle(ctx.interactions, interactions[key], key, values);
    if (/^b_obj_wrap_space_[xyz]$/.test(key)) {
      arity(values, 0, 1);
      requireValue(ctx.world, "Инструменты мира недоступны.");
      const i = axis(key.at(-1));
      if (values.length) {
        wrapGap ??= ctx.world.wrapGap;
        wrapGap[i] = int(values[0], 0, 256);
      }
      return describe(key, (wrapGap ?? ctx.world.wrapGap)[i]);
    }
    if (hasKey(brushOptions, key)) return (brush ??= brushSettings(ctx)).set([key, ...values]);
    throw Error("Неизвестный параметр «" + key + "». Введите help set.");
  }
  // A palette permutation needs all earlier material edits in index order.
  // Consecutive settings can instead share one before/after history record.
  function shared(edit: Command | null) {
    if (edit) owner.execute({ ...edit, shared: true });
  }
  function flushMaterials() {
    if (materials && JSON.stringify(materials) !== JSON.stringify(doc.materials))
      shared(propertyChange(doc, "materials", materials, []));
    materials = undefined;
  }
  function commit() {
    capture?.validate();
    flushMaterials();
    if (renderDirty) {
      const next = normalizeSettings(render);
      if (JSON.stringify(next) !== JSON.stringify(normalizeSettings(doc.render)))
        shared(propertyChange(doc, "render", next, []));
    }
    if (slotsDirty && JSON.stringify(cameras) !== JSON.stringify(doc.cameras ?? {}))
      shared(propertyChange(doc, "cameras", cameras, []));
    if (slotChanged) {
      slots.set(camera, slot);
      ctx.setSlot?.(slot);
    }
    if (wrapGap) ctx.world.wrapGap = wrapGap;
  }
  return {
    set,
    cam,
    render: changeRender,
    commit,
    flushMaterials,
    materialIndices: () => materialIndices(ctx, editAll()),
    publish() {
      if (pan) Object.assign(cameraSteps(camera, native), pan);
      for (const edit of switches.values()) edit.publish();
      for (const [field, value] of colors) ctx.viewport.options[field] = value;
      brush?.commit();
      capture?.commit();
      fileOptions?.publish();
      shaderOptions?.publish();
    },
    rollback() {
      if (beforeCamera) Object.assign(camera, beforeCamera);
    },
  };
}

export function switchMode(ctx: ConsoleContext, [key, raw, ...rest]: string[]) {
  arity(rest, 0);
  if (key === "b_obj") {
    const tools = { move: "move", msel: "marquee", wrap: "repeat", patt: "stamp" } as const;
    requireValue(ctx.getMode() === "world" && ctx.world, "Перейдите в режим сцены.");
    if (raw == null)
      return describe(
        key,
        Object.keys(tools).find((k) => hasKey(tools, k) && tools[k] === ctx.world.tool),
      );
    requireValue(hasKey(tools, raw), "Выберите move, msel, wrap или patt.");
    ctx.world.setTool(tools[raw]);
    requireValue(
      ctx.world.tool === tools[raw],
      "Для повторения выберите видимые незаблокированные объекты.",
    );
    return describe(key, raw);
  }
  if (key === "pt_mode") {
    const current = ctx.getMode() === "render";
    if (raw == null) return describe(key, current);
    const next = flag(raw, current);
    if (next === current) return describe(key, current);
    return Promise.resolve(ctx.setMode(next ? "render" : "return")).then(() => {
      requireValue((ctx.getMode() === "render") === next, "Не удалось переключить рендер.");
      return describe(key, next);
    });
  }
  throw Error("Неизвестный режим.");
}
