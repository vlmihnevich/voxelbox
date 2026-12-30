// Project data only. Keep GPU code and UI out of the editor's initial imports.
// Each property is [default, min, max, integer?], [default, choices] or [default].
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
} from "./vox-units.ts";

export type SettingSpec =
  | readonly [fallback: number, min: number, max: number, integer?: boolean]
  | readonly [fallback: string, choices: readonly string[]]
  | readonly [fallback: boolean];

type Schema = Record<string, SettingSpec>;
type FieldValue<T extends SettingSpec> = T extends readonly [string, readonly (infer Choice)[]]
  ? Choice
  : T extends readonly [boolean]
    ? boolean
    : number;
type Values<S extends Schema> = { -readonly [K in keyof S]: FieldValue<S[K]> };

export const materialSchema = {
  diffuse: {},
  metal: {
    metalness: [1, 0, 1],
    roughness: [0.18, 0, 1],
    specular: [0.5, 0, 1],
  },
  glass: {
    transmission: [1, 0, 1],
    roughness: [0, 0, 1],
    ior: [1.5, 1, 3],
    density: [0.25, 0, 8],
    medium: ["absorb", ["absorb", "scatter", "sss", "emit"]],
    phase: [0, -0.95, 0.95],
    emission: [0, 0, 10000],
    flux: [0, 0, 4, true],
  },
  emit: { emission: [6, 0, 10000], flux: [0, 0, 4, true], ldr: [0, 0, 1] },
  blend: {
    metalness: [0.2, 0, 1],
    transmission: [0.3, 0, 1],
    roughness: [0.1, 0, 1],
    specular: [0.5, 0, 1],
    ior: [1.5, 1, 3],
    density: [0.25, 0, 8],
    emission: [0, 0, 10000],
    flux: [0, 0, 4, true],
    medium: ["absorb", ["absorb", "scatter", "sss", "emit"]],
    phase: [0, -0.95, 0.95],
  },
  media: {
    medium: ["scatter", ["scatter", "absorb", "emit", "sss"]],
    density: [0.6, 0, 8],
    phase: [0, -0.95, 0.95],
    emission: [0, 0, 10000],
    flux: [0, 0, 4, true],
    ior: [1, 1, 3],
  },
} as const satisfies Record<string, Schema>;

export type MaterialType = keyof typeof materialSchema;
export type Material = {
  type: MaterialType;
  metalness?: number;
  roughness?: number;
  specular?: number;
  transmission?: number;
  ior?: number;
  density?: number;
  medium?: FieldValue<typeof materialSchema.glass.medium>;
  phase?: number;
  emission?: number;
  flux?: number;
  ldr?: number;
};
export type Materials = Partial<Record<number, Material>>;
export type EnvironmentSource = { name: string; bytes: Uint8Array };

export const settingsSchema = {
  samples: [64, 1, 100000, true],
  bounces: [8, 1, 256, true],
  specularDepth: [15, 0, 256, true],
  diffuseDepth: [4, 0, 15, true],
  scatterDepth: [6, 0, 15, true],
  clamp: [20, 0, 5000],
  antiAlias: [true],
  globalIllumination: [true],
  misReflect: [true],
  misScatter: [true],
  pixelated: [false],
  sparseVolume: [false],
  scale: [1, 0.25, 2],
  sizeMode: ["view", ["view", "custom"]],
  width: [1920, 1, 12000, true],
  height: [1080, 1, 12000, true],
  pass: ["beauty", ["beauty", "clay", "albedo", "normal", "depth", "ao"]],
  shape: ["cube", ["cube", "sphere", "cylinder", "brick", "marching", "clay"]],
  cellSize: [1, 0.1, 1],
  scaleX: [1, 0.1, 10],
  scaleY: [1, 0.1, 10],
  scaleZ: [1, 0.1, 10],
  edges: [false],
  edgeWidth: [0.025, 0.001, 0.4],
  edgeColor: [0x181b22, 0, 0xffffff, true],
  grid: [false],
  gridSpacing: [1, 1, 1024, true],
  gridGroundOnly: [true],
  gridWidth: [0.02, 0.001, 0.4],
  gridColor: [0x6f7788, 0, 0xffffff, true],
  transparent: [false],
  ground: [true],
  groundColor: [0xb0b4bc, 0, 0xffffff, true],
  groundLevel: [0, -512, 512],
  groundGloss: [0, 0, 1],
  groundRoughness: [0.06, 0, 1],
  groundFade: [0, 0, 1],
  sun: [true],
  sunPower: [1.8, 0, 32],
  sunColor: [0xffebce, 0, 0xffffff, true],
  sunYaw: [-120, -180, 180],
  sunPitch: [54, -90, 90],
  sunSize: [4, 0, 45],
  sunDisk: [true],
  shadows: [true],
  translucentShadows: [true],
  // Legacy VBOX projects use a loaded HDR in preference to the procedural sky.
  environmentMode: ["auto", ["auto", "sky", "ibl"]],
  sky: ["gradient", ["gradient", "uniform", "atmosphere"]],
  rayleigh: [0.4, 0, 4],
  rayleighColor: [0x82b6ff, 0, 0xffffff, true],
  mie: [0.25, 0, 4],
  mieColor: [0xffffff, 0, 0xffffff, true],
  ozone: [0.5, 0, 4],
  ozoneColor: [0xffd14b, 0, 0xffffff, true],
  haze: [0.8, -0.9, 0.99],
  skyPower: [0.72, 0, 32],
  skyColor: [0xc5dcff, 0, 0xffffff, true],
  horizon: [0xebeef6, 0, 0xffffff, true],
  environmentRotation: [0, -180, 360],
  environmentPower: [1, 0, 32],
  background: ["sky", ["sky", "color"]],
  backgroundColor: [0x343842, 0, 0xffffff, true],
  fog: [0, 0, fogFromVox(5000)],
  fogPhase: [0, -0.95, 0.95],
  fogColor: [0xd9e6fc, 0, 0xffffff, true],
  projection: ["camera", ["camera", "panorama", "stereo", "fisheye", "perspective", "vox"]],
  fov: [360, 1, 360, true],
  aperture: [0, 0, 16],
  blades: [0, 0, 12, true],
  bladeAngle: [0, -180, 180],
  focus: [0, -1000000, 1000000],
  focusLocked: [false],
  focusDistance: [32, 0.01, 1000000],
  tone: ["aces", ["aces", "reinhard", "linear"]],
  colorProfile: ["srgb", ["srgb", "power"]],
  exposure: [-0.5, -8, 8],
  saturation: [1, 0, 2],
  contrast: [1, 0, 2],
  gamma: [2.2, 0.5, 5],
  vignette: [0, 0, 1],
  denoise: [0.45, 0, 1],
  guided: [true],
  bloomEnabled: [true],
  bloom: [0, 0, 2],
  threshold: [1, 0, 100],
  radius: [10, 1, 64],
  bloomAspect: [1, 0.1, 4],
} as const satisfies Schema;

export type RenderSettings = Values<typeof settingsSchema>;
type SettingValue = string | number | boolean;

// Values come from project JSON, imported VOX dictionaries and UI controls.
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readSetting(value: unknown, spec: SettingSpec): SettingValue {
  if (spec.length === 1) return typeof value === "boolean" ? value : spec[0];
  if (spec.length === 2) return typeof value === "string" && spec[1].includes(value) ? value : spec[0];
  const [fallback, min, max, integer] = spec;
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, integer ? Math.round(value) : value));
}

// The full form visits every schema key. Project records omit unchanged defaults.
function normalized<S extends Schema>(input: unknown, schema: S): Values<S>;
function normalized<S extends Schema>(input: unknown, schema: S, sparse: true): Partial<Values<S>>;
function normalized(input: unknown, schema: Schema, sparse = false) {
  const source = isRecord(input) ? input : {};
  const out: Record<string, SettingValue> = {};
  for (const [key, spec] of Object.entries(schema)) {
    const result = readSetting(source[key], spec);
    if (!sparse || result !== spec[0]) out[key] = result;
  }
  return out;
}

export const defaultSettings: Readonly<RenderSettings> = Object.freeze(normalized({}, settingsSchema));

export function usesEnvironment(
  settings: Partial<RenderSettings>,
  image: EnvironmentSource | boolean | null,
) {
  return settings.environmentMode === "ibl" || (settings.environmentMode === "auto" && !!image);
}

// Rectilinear and stereographic projections have singularities at 180°
// and 360° respectively. Circular and equirectangular lenses include 360°.
export const lensAngles = {
  camera: { max: 360, initial: 360 },
  vox: { max: 179, initial: 45 },
  perspective: { max: 179, initial: 45 },
  panorama: { max: 360, initial: 360 },
  stereo: { max: 359, initial: 180 },
  fisheye: { max: 360, initial: 180 },
};

export function normalizeSettings(value: unknown): Partial<RenderSettings> {
  const out = normalized(value, settingsSchema, true);
  if (out.projection) {
    const { max, initial } = lensAngles[out.projection];
    const requested = isRecord(value) ? value.fov : undefined;
    const fov =
      typeof requested === "number" && Number.isFinite(requested)
        ? Math.max(1, Math.min(max, Math.round(requested)))
        : initial;
    if (fov !== defaultSettings.fov || initial !== defaultSettings.fov) out.fov = fov;
  } else delete out.fov;
  return out;
}

export function isMaterialType(value: unknown): value is MaterialType {
  return typeof value === "string" && Object.hasOwn(materialSchema, value);
}

export function normalizeMaterial(value: unknown): Material {
  const type = isRecord(value) && isMaterialType(value.type) ? value.type : "diffuse";
  const result: Material = { type, ...normalized(value, materialSchema[type]) };
  // Keep old project records stable when optional controls are untouched.
  if (type === "emit" && result.ldr === 0) delete result.ldr;
  if (result.flux === 0) delete result.flux;
  if (type === "glass" || type === "blend") {
    if (result.medium === "absorb") delete result.medium;
    if (!result.phase) delete result.phase;
    if (!result.emission) delete result.emission;
  }
  return result;
}

// Legacy Voxelbox materials have no exponent and keep their original light
// output. MATL provides the source level and its power of ten separately.
export function emissionEnergy(material: Material) {
  return (material.emission ?? 0) * 10 ** (material.flux ?? 0);
}

export function supportsEmission(material: Material) {
  return (
    material.type === "emit" ||
    material.medium === "emit" ||
    (material.type === "blend" && !material.medium)
  );
}

// Zero is the empty cell. Diffuse is the default for an absent palette entry.
export function normalizeMaterials(input: unknown): Materials {
  const materials: Materials = {};
  if (!isRecord(input)) return materials;
  for (let i = 1; i <= 255; i++) {
    if (!input[i]) continue;
    const material = normalizeMaterial(input[i]);
    if (material.type !== "diffuse") materials[i] = material;
  }
  return materials;
}

// MATL stores strings. In older files _ior is the offset from air and
// _weight changes meaning with the material class. _ri is the absolute IOR.
export type VoxDictionary = Record<string, string>;
export function materialFromVox(dict: VoxDictionary) {
  const type = dict._type === "_plastic" ? "metal" : dict._type?.slice(1);
  const weight = Number(dict._weight);
  const attenuation = Number(
    type === "media" ? dict._weight : (dict._att ?? (type === "glass" ? "0" : undefined)),
  );
  const legacyDensity = Math.min(0.1, -Math.log(1 - 0.4 * attenuation));
  const power = Number(dict._emit ?? (type === "emit" ? weight : 0));
  const flux = Math.min(4, Math.max(0, Number(dict._flux ?? 0)));
  return normalizeMaterial({
    type,
    roughness: Number(dict._rough),
    metalness: dict._type === "_plastic" ? 0 : Number(dict._metal ?? (type === "metal" ? weight : 0)),
    specular: Number(dict._spec ?? Number(dict._sp) - 1),
    // Native glass omits both IOR fields for an index-matched interface.
    // Keep the editor's default for newly created glass separate from VOX.
    ior: Number(dict._ri ?? Number(dict._ior ?? (type === "glass" ? 0 : undefined)) + 1),
    transmission: Number(dict._trans ?? dict._alpha ?? weight),
    density: Number(dict._d ?? legacyDensity),
    emission: Number(dict._vb_emission ?? power),
    flux: Number(dict._vb_flux ?? flux),
    ldr: Number(dict._ldr),
    phase: Number(dict._g),
    medium: dict._media_type?.slice(1),
  });
}

export function materialToVox(input: Material) {
  const m = normalizeMaterial(input);
  const dict: VoxDictionary = { _type: "_" + m.type };
  const keys = {
    _rough: "roughness",
    _metal: "metalness",
    _ri: "ior",
    _trans: "transmission",
    _d: "density",
    _g: "phase",
    _ldr: "ldr",
  } as const;
  for (const [key, field] of Object.entries(keys)) {
    if (m[field] !== undefined) dict[key] = String(m[field]);
  }
  if (m.medium) dict._media_type = "_" + m.medium;
  if (m.specular !== undefined) {
    dict._spec = String(m.specular);
    dict._sp = String(1 + m.specular);
  }
  if (m.emission !== undefined) {
    const energy = emissionEnergy(m);
    const flux = Math.min(4, (m.flux ?? 0) + Math.ceil(Math.log10(Math.max(1, m.emission))));
    dict._emit = String(Math.min(1, energy / 10 ** flux));
    dict._flux = String(flux);
    if (m.emission > 1) {
      dict._vb_emission = String(m.emission);
      dict._vb_flux = String(m.flux ?? 0);
    }
  }
  return dict;
}

// rOBJ dictionaries store degrees, intensities, decimal channel triplets and flags.
// Keep the mapping isolated so an unrecognised field cannot become a project key.
function rgbString(value: number) {
  return [value >> 16, (value >> 8) & 255, value & 255].join(" ");
}
function packed(text?: string) {
  const rgb = text?.trim().split(/\s+/).map(Number);
  if (rgb?.length === 3 && rgb.every((n) => Number.isInteger(n) && n >= 0 && n <= 255))
    return (rgb[0] << 16) | (rgb[1] << 8) | rgb[2];
  return undefined;
}
const renderFields: Record<string, Record<string, keyof RenderSettings>> = {
  _inf: { _i: "sunPower", _k: "sunColor", _disk: "sunDisk" },
  _uni: { _i: "skyPower", _k: "skyColor" },
  _atm: {
    _ray_d: "rayleigh",
    _mie_d: "mie",
    _o3_d: "ozone",
    _mie_g: "haze",
    _ray_k: "rayleighColor",
    _mie_k: "mieColor",
    _o3_k: "ozoneColor",
  },
  _ibl: { _i: "environmentPower" },
  _bounce: {
    _diffuse: "diffuseDepth",
    _specular: "specularDepth",
    _scatter: "scatterDepth",
    _energy: "clamp",
    _vb_limit: "bounces",
  },
  _fog_uni: { _k: "fogColor", _g: "fogPhase" },
  _lens: { _blade_n: "blades", _blade_r: "bladeAngle", _aperture: "aperture" },
  _film: { _vig: "vignette", _gam: "gamma" },
  _bloom: { _mix: "bloom", _threshold: "threshold" },
  _ground: { _color: "groundColor", _hor: "groundFade" },
  _bg: { _color: "backgroundColor" },
  _edge: { _color: "edgeColor", _width: "edgeWidth" },
  _grid: {
    _color: "gridColor",
    _width: "gridWidth",
    _spacing: "gridSpacing",
    _display: "gridGroundOnly",
  },
  _setting: {
    _ground: "ground",
    _grid: "grid",
    _edge: "edges",
    _sw: "shadows",
    _aa: "antiAlias",
    _bg_a: "transparent",
    _cell: "cellSize",
  },
};
const projections = ["camera", "stereo", "panorama"];

export function settingsFromVox(
  dicts: readonly VoxDictionary[],
  { standaloneLens = false, sceneLens = false } = {},
) {
  const out: Partial<Record<keyof RenderSettings, SettingValue>> = {};
  // TR-Shadow is off in the reference application and a native Save As
  // doesn't serialize this toggle. Older Voxelbox exports (marked by the
  // bounce limit) used the Voxelbox default. Never change a saved VBOX.
  const nativeScene =
    sceneLens && dicts.some((d) => d._type === "_bounce" && d._vb_limit === undefined);
  // Before normalized bloom aspect was written, Voxelbox alone used the
  // shader's extinction directly in rOBJ. Both signatures exclude native VOX.
  const legacyFog =
    dicts.some((d) => d._type === "_bounce" && d._vb_limit != null) &&
    dicts.some((d) => d._type === "_bloom" && d._aspect == null);
  for (const d of dicts) {
    const fields = renderFields[d._type];
    if (fields)
      for (const [key, property] of Object.entries(fields)) {
        if (d[key] === undefined) continue;
        if (property.endsWith("Color")) {
          const color = packed(d[key]);
          if (color === undefined) delete out[property];
          else out[property] = color;
        } else if (typeof defaultSettings[property] === "boolean") out[property] = Number(d[key]) !== 0;
        else out[property] = Number(d[key]);
      }
    switch (d._type) {
      case "_ibl":
        if (d._angle) out.environmentRotation = Number(d._angle.trim().split(/\s+/).at(-1));
        else if (d._rot) out.environmentRotation = Number(d._rot) * 360;
        break;
      case "_inf": {
        const [pitch, yaw] = (d._angle || "").trim().split(/\s+/).map(Number);
        if (d._angle) {
          out.sunPitch = pitch;
          out.sunYaw = azimuthFromVox(yaw);
        }
        out.sunSize = Number(d._area) * 43.5;
        if (d._i != null) out.sunPower = sunFromVox(Number(d._i));
        if (Number(d._i) === 0) out.sun = false;
        break;
      }
      case "_env": {
        out.environmentMode = d._mode === "2" ? "ibl" : d._vb_auto === "1" ? "auto" : "sky";
        const horizon = packed(d._vb_horizon);
        if (horizon === undefined) delete out.horizon;
        else out.horizon = horizon;
        out.sky =
          out.horizon !== undefined
            ? "gradient"
            : d._mode === "2"
              ? d._vb_sky
              : ["uniform", "atmosphere"][Number(d._mode)];
        break;
      }
      case "_fog_uni":
        if (d._d != null) out.fog = legacyFog ? Number(d._d) : fogFromVox(Number(d._d));
        break;
      case "_lens":
        out.projection = projections[Number(d._proj)];
        // rCAM carries the editor FOV. Native perspective renders use the
        // separate angle in _lens, while orthographic slots keep their span.
        if (d._proj === "0" && d._fov) {
          if (standaloneLens) out.projection = "perspective";
          else if (sceneLens) out.projection = "vox";
        }
        if (["camera", "vox", "fisheye", "perspective"].includes(d._vb_lens))
          out.projection = d._vb_lens;
        if (out.projection !== "camera" && d._fov) out.fov = Number(d._fov);
        if (d._vb_focus != null) out.focus = Number(d._vb_focus);
        if (d._vb_depth != null) {
          out.focusLocked = true;
          out.focusDistance = Number(d._vb_depth);
        }
        break;
      case "_film":
        if (d._aces === "0") out.tone = "linear";
        out.colorProfile = d._vb_profile === "srgb" ? "srgb" : "power";
        if (d._expo != null)
          out.exposure = exposureFromVox(
            Number(d._expo),
            out.tone === "linear" ? "linear" : defaultSettings.tone,
          );
        break;
      case "_bloom":
        out.radius = radiusFromVox(Number(d._scale));
        if (d._aspect != null) out.bloomAspect = aspectFromVox(Number(d._aspect));
        if (d._vb_aspect != null) out.bloomAspect = Number(d._vb_aspect);
        if (d._vb_bloom === "0") out.bloomEnabled = false;
        break;
      case "_setting":
        if (d._vb_tr !== undefined) out.translucentShadows = d._vb_tr === "1";
        else if (nativeScene) out.translucentShadows = false;
        if (d._vb_prim) out.shape = d._vb_prim;
        if (d._bg_c === "1") out.background = "color";
        if (d._scale) [out.scaleX, out.scaleY, out.scaleZ] = d._scale.trim().split(/\s+/).map(Number);
        break;
    }
  }
  return normalizeSettings(out);
}

export function settingsToVox(
  settings: Partial<RenderSettings>,
  { cameraFov }: { cameraFov?: number } = {},
) {
  const s = { ...defaultSettings, ...normalizeSettings(settings) };
  const extras: Record<string, Record<string, number | string>> = {
    _ibl: { _angle: "0 " + s.environmentRotation },
    _inf: {
      _angle: [s.sunPitch, azimuthToVox(s.sunYaw)].join(" "),
      _area: s.sunSize / 43.5,
      _i: s.sun ? sunToVox(s.sunPower) : 0,
    },
    _lens: { _proj: Math.max(0, projections.indexOf(s.projection)) },
    _film: {
      _expo: exposureToVox(s.exposure, s.tone),
      _aces: Number(s.tone === "aces"),
      _vb_profile: s.colorProfile,
    },
    _fog_uni: { _d: fogToVox(s.fog) },
    _bloom: { _scale: radiusToVox(s.radius), _aspect: aspectToVox(s.bloomAspect) },
    _setting: {
      _vb_tr: Number(s.translucentShadows),
      _bg_c: Number(s.background === "color"),
      _scale: [s.scaleX, s.scaleY, s.scaleZ].join(" "),
    },
  };
  if (s.projection !== "camera") extras._lens._fov = s.fov;
  if (s.projection === "camera" && cameraFov !== undefined && Number.isFinite(cameraFov)) {
    extras._lens._fov = Math.max(1, Math.min(179, Math.round(cameraFov)));
    extras._lens._vb_lens = "camera";
  }
  if (s.projection === "fisheye" || s.projection === "perspective" || s.projection === "vox")
    extras._lens._vb_lens = s.projection;
  if (s.focus) extras._lens._vb_focus = s.focus;
  if (s.focusLocked) extras._lens._vb_depth = s.focusDistance;
  if (s.bloomAspect < 1) extras._bloom._vb_aspect = s.bloomAspect;
  if (!s.bloomEnabled) extras._bloom._vb_bloom = 0;
  if (s.shape !== "cube") extras._setting._vb_prim = s.shape;
  const ibl = s.environmentMode === "ibl";
  const out: VoxDictionary[] = [
    { _type: "_env", _mode: ibl ? "2" : s.sky === "atmosphere" ? "1" : "0" },
  ];
  if (s.environmentMode === "auto") out[0]._vb_auto = "1";
  if (ibl && s.sky !== "gradient") out[0]._vb_sky = s.sky;
  if (s.sky === "gradient") out[0]._vb_horizon = rgbString(s.horizon);
  for (const [type, fields] of Object.entries(renderFields)) {
    const d: VoxDictionary = { _type: type };
    for (const [key, property] of Object.entries(fields)) {
      const value = s[property];
      d[key] = property.endsWith("Color") ? rgbString(Number(value)) : String(Number(value));
    }
    for (const [key, value] of Object.entries(extras[type] || {})) d[key] = String(value);
    out.push(d);
  }
  return out;
}

// The project owns the source bytes once. Validate the entire stream without
// decoding an image when a model is opened outside the Render workspace.
export const MAX_ENVIRONMENT_BYTES = 64 * 1024 * 1024;

export function validateEnvironment(source: unknown) {
  visitEnvironment(source);
  return source;
}

// Consumer receives one RGBE row. RLE channels are planar; raw pixels are
// interleaved. Decoding into half floats belongs to the lazy renderer.
export type EnvironmentConsumer = {
  start(width: number, height: number): void;
  row(data: Uint8Array, pixelStride: number, channelStride: number): void;
};

export function visitEnvironment(
  source: unknown,
  consumer?: EnvironmentConsumer,
): asserts source is EnvironmentSource {
  const { name, bytes } = isRecord(source) ? source : {};
  if (
    typeof name !== "string" ||
    !name.trim() ||
    name.length > 255 ||
    /[\\/:\x00-\x1f\x7f]/.test(name) ||
    name === "." ||
    name === ".."
  )
    throw new Error("Недопустимое имя файла HDR. Укажите только имя без пути.");
  if (!(bytes instanceof Uint8Array) || bytes.length > MAX_ENVIRONMENT_BYTES)
    throw new Error("Для окружения выберите файл HDR до 64 МиБ.");
  const header = new TextDecoder("latin1").decode(bytes.subarray(0, 4096));
  const dimensions = /^-Y[ \t]+(\d+)[ \t]+\+X[ \t]+(\d+)[ \t]*\r?\n/m.exec(header);
  if (
    !dimensions ||
    !/^#\?(?:RADIANCE|RGBE)[ \t]*\r?\n/.test(header) ||
    !/^FORMAT=32-bit_rle_rgbe[ \t]*\r?$/m.test(header.slice(0, dimensions.index))
  )
    throw new Error("Ожидается панорама Radiance HDR в формате RGBE с осями -Y +X.");
  const height = Number(dimensions[1]),
    width = Number(dimensions[2]);
  if (!height || !width || height > 4096 || width > 8192 || width * height > 16777216)
    throw new Error("Размер HDR должен быть не больше 8192 × 4096 и 16 Мп.");
  let offset = dimensions.index + dimensions[0].length;
  const planar =
    width >= 8 && bytes[offset] === 2 && bytes[offset + 1] === 2 && bytes[offset + 2] < 128;
  const invalid = () => {
    throw new Error("Повреждены данные строки HDR.");
  };
  if (!planar && bytes.length - offset !== width * height * 4) invalid();
  const row = consumer && planar ? new Uint8Array(width * 4) : undefined;
  consumer?.start(width, height);
  for (let y = 0; y < height; y++) {
    if (!planar) {
      consumer?.row(bytes.subarray(offset, offset + 4 * width), 4, 1);
      offset += 4 * width;
      continue;
    }
    if (
      bytes[offset] !== 2 ||
      bytes[offset + 1] !== 2 ||
      bytes[offset + 2] * 256 + bytes[offset + 3] !== width
    )
      invalid();
    offset += 4;
    for (let channel = 0; channel < 4; channel++) {
      let x = 0;
      while (x < width) {
        const code = bytes[offset++],
          repeat = code > 128,
          count = repeat ? code - 128 : code;
        if (!count || x + count > width || offset + (repeat ? 1 : count) > bytes.length) invalid();
        if (row) {
          const pos = channel * width + x;
          if (repeat) row.fill(bytes[offset], pos, pos + count);
          else row.set(bytes.subarray(offset, offset + count), pos);
        }
        offset += repeat ? 1 : count;
        x += count;
      }
    }
    if (row) consumer?.row(row, 1, width);
  }
  if (offset !== bytes.length) invalid();
}
