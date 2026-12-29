import type { Point } from "../model/volume.ts";
import type { VoxDictionary } from "../model/materials.ts";
import type { ComponentBundle, MaterialTable } from "./component-settings.ts";
import { hasKey } from "../model/values.ts";

type Rule = (value: string) => boolean;
type Rules = Record<string, Rule>;
export type SettingsOptions = { size?: Point; name?: string };
import { materialFromVox, settingsFromVox } from "../model/materials.ts";
import { cameraFromVox } from "./vox-camera.ts";
import { collectComponents } from "./component-settings.ts";

const limits = { render: 15, camera: 10, mtl: 256, note: 1, arg: 1 };
function check(ok: unknown, what = "запись"): asserts ok {
  if (!ok) throw Error("Проверьте " + what + " в TXT MagicaVoxel.");
}

// Only one profile per file. Match at the cursor, including the final byte.
// A quoted value is literal data. No escapes, comments, nested blocks or code.
function records(source: string, profile: keyof typeof limits) {
  const list = profile === "note" || profile === "arg";
  const rows: VoxDictionary[] = [];
  const values: string[] = [];
  let blocks = 0;
  const token = /\s*(?:([a-z_][a-z0-9_]{0,31})|([:{}=])|'([^'\x00-\x1f\x7f]{0,4096})')/y;
  let at = 0;
  function take(expected?: string) {
    token.lastIndex = at;
    const match = token.exec(source);
    check(match && (!expected || (match[1] ?? match[2]) === expected), "синтаксис у знака " + (at + 1));
    at = token.lastIndex;
    return match;
  }
  while (at < source.length) {
    check(blocks++ < limits[profile], "число блоков");
    take(profile);
    take(":");
    take("{");
    const record: VoxDictionary = {};
    Reflect.setPrototypeOf(record, null);
    let count = 0;
    for (;;) {
      const [, key, symbol, value] = take();
      if (symbol === "}") break;
      check(++count <= (profile === "arg" ? 16 : 32), "число полей");
      if (list) {
        check(value !== undefined, "строку");
        values.push(value);
      } else {
        check(key?.startsWith("_") && !Object.hasOwn(record, key), "имя и уникальность поля");
        take("=");
        const data = take()[3];
        check(data !== undefined, "значение " + key);
        record[key] = data;
      }
    }
    check(count, "пустой блок");
    if (!list) rows.push(record);
  }
  return { rows, values };
}

const number =
  (min: number, max: number, integer = false) =>
  (s: string) =>
    s.length <= 48 &&
    /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(s) &&
    Number(s) >= min &&
    Number(s) <= max &&
    (!integer || Number.isInteger(Number(s)));
const int = (min: number, max: number) => number(min, max, true);
const choice =
  (...values: string[]) =>
  (s: string) =>
    values.includes(s);
const vector = (n: number, rule: Rule) => (s: string) => {
  const parts = s.trim().split(/ +/);
  return parts.length === n && parts.every(rule);
};
const unit = number(0, 1);
const flag = choice("0", "1");
const angle = number(-360, 360);
const rgb = vector(3, int(0, 255));
const power = number(0, 32);
const phase = number(-1, 1);

// Validate native units before the shared VOX converters normalize them.
// IBL paths are discarded before passing lighting values to the VOX reader.
const renderRules: Record<string, Rules> = {
  _bounce: {
    _diffuse: int(0, 15),
    _specular: int(0, 32),
    _scatter: int(0, 15),
    _energy: number(0, 5000),
  },
  _env: { _mode: choice("0", "1", "2") },
  _inf: { _i: power, _k: rgb, _angle: vector(2, angle), _area: number(0, 45 / 43.5), _disk: flag },
  _uni: { _i: power, _k: rgb },
  _ibl: { _i: power, _angle: vector(2, angle), _rot: unit, _path: () => true },
  _atm: {
    _ray_d: number(0, 4),
    _ray_k: rgb,
    _mie_d: number(0, 4),
    _mie_k: rgb,
    _mie_g: phase,
    _o3_d: number(0, 4),
    _o3_k: rgb,
  },
  _fog_uni: { _d: number(0, 5000), _k: rgb, _g: phase },
  _lens: {
    _proj: choice("0", "1", "2"),
    _fov: int(1, 360),
    _aperture: number(0, 16),
    _blade_n: int(0, 12),
    _blade_r: angle,
  },
  _film: { _expo: number(0, 512), _vig: unit, _aces: flag, _gam: number(0.5, 5) },
  _bloom: { _mix: number(0, 2), _scale: unit, _aspect: unit, _threshold: number(0, 100) },
  _ground: { _color: rgb, _hor: unit },
  _bg: { _color: rgb },
  _edge: { _color: rgb, _width: unit },
  _grid: { _color: rgb, _spacing: int(1, 1024), _width: unit, _display: flag },
  _setting: {
    _ground: flag,
    _grid: flag,
    _edge: flag,
    _bg_c: flag,
    _bg_a: flag,
    _scale: vector(3, number(0.1, 10)),
    _cell: number(0.1, 1),
  },
};
const materialRules = {
  _id: int(1, 256),
  _type: choice("_diffuse", "_metal", "_plastic", "_glass", "_media", "_blend", "_emit"),
  _rough: unit,
  _metal: unit,
  _sp: number(1, 2),
  _spec: unit,
  _ior: number(0, 2),
  _ri: number(1, 3),
  _d: number(0, 8),
  _trans: unit,
  _media_type: choice("_absorb", "_scatter", "_emit", "_sss"),
  _g: phase,
  _emit: unit,
  _flux: int(0, 4),
  _ldr: unit,
};
const cameraRules = {
  _id: int(0, 9),
  _mode: choice("orth", "pers", "iso", "free", "pano"),
  _focus: vector(3, number(-1e6, 1e6)),
  _angle: vector(3, angle),
  _radius: number(0, 1e9),
  _frustum: number(0, 1e8),
  _fov: int(1, 170),
};

function validate(record: VoxDictionary, rules: Rules, required: string[]) {
  for (const key of required) check(Object.hasOwn(record, key), "поле " + key);
  for (const [key, value] of Object.entries(record))
    check(Object.hasOwn(rules, key) && rules[key](value), "поле " + key);
}

function unique(records: VoxDictionary[], key: string) {
  const ids = new Set<string>();
  for (const record of records) {
    const id = record[key];
    check(id && !ids.has(id) && (key !== "_id" || String(Number(id)) === id), "уникальность " + key);
    ids.add(id);
  }
}

// Other render blocks require every declared key.
const requiredRenderFields: Record<string, string[]> = {
  _ibl: ["_i"],
  _lens: ["_proj", "_aperture", "_blade_n", "_blade_r"],
  _bloom: ["_mix", "_scale", "_threshold"],
};

function readRender(records: VoxDictionary[], warnings: string[]) {
  unique(records, "_type");
  for (const record of records) {
    const { _type, ...props } = record;
    check(Object.hasOwn(renderRules, _type), "тип параметров рендера");
    const rules = renderRules[_type];
    validate(props, rules, requiredRenderFields[_type] ?? Object.keys(rules));
    if (_type === "_ibl") check("_rot" in props !== "_angle" in props, "поворот HDR");
    if (record._path) warnings.push("Путь к HDR пропущен. Файл окружения не загружается.");
    delete record._path;
  }
  warnings.push("Свет и эффекты преобразуются приближённо. Остальные параметры рендера сбросятся.");
  return { render: settingsFromVox(records, { standaloneLens: true }) };
}

function readMaterials(records: VoxDictionary[], warnings: string[]) {
  unique(records, "_id");
  const materials: MaterialTable = {};
  for (const record of records) {
    validate(record, materialRules, record._type ? ["_id"] : ["_id", "_rough", "_ior", "_ri", "_d"]);
    if (!record._type) check(Object.keys(record).length === 5, "тип материала");
    if (record._type === "_emit") check(record._emit != null, "силу свечения");
    const material = materialFromVox(record);
    if (record._id !== "256")
      materials[Number(record._id)] = material.type === "diffuse" ? null : material;
  }
  check(Object.keys(materials).length, "индексы материалов");
  warnings.push("В TXT нет палитры. Материалы сопоставляются по индексам.");
  return { materials };
}

function readCameras(records: VoxDictionary[], warnings: string[], size: Point) {
  unique(records, "_id");
  const cameras: NonNullable<ComponentBundle["cameras"]> = {};
  for (const record of records) {
    validate(record, cameraRules, Object.keys(cameraRules));
    if (record._mode === "pers" && Number(record._radius) === 0) continue;
    const camera = cameraFromVox(record, size, [0, 0, 0]);
    check(camera, "камеру " + record._id);
    cameras[record._id] = camera;
  }
  check(Object.keys(cameras).length, "наличие сохранённых камер");
  warnings.push("Кадрирование камер приближённое.");
  const empty = records.length - Object.keys(cameras).length;
  if (empty) warnings.push("Пропущено пустых ячеек · " + empty);
  return collectComponents({ cameras }, ["cameras"]);
}

export function readNativeSettings(
  text: string,
  { size = [64, 64, 64], name = "MagicaVoxel" }: SettingsOptions = {},
) {
  const source = text.trim();
  const profile = /^([a-z]+)\s*:/.exec(source)?.[1];
  if (!profile || !hasKey(limits, profile)) return null;
  const { rows, values: raw } = records(source, profile);
  const warnings: string[] = [];
  let bundle: ComponentBundle;
  switch (profile) {
    case "render":
      bundle = readRender(rows, warnings);
      break;
    case "mtl":
      bundle = readMaterials(rows, warnings);
      break;
    case "camera":
      bundle = readCameras(rows, warnings, size);
      break;
    case "note": {
      const notes = raw;
      while (notes.at(-1) === "") notes.pop();
      bundle = { notes };
      break;
    }
    case "arg": {
      check(raw.every(number(-Number.MAX_VALUE, Number.MAX_VALUE)), "аргументы");
      const values = raw.map(Number);
      const shaderPresets = [
        { name: name.slice(0, 64), labels: values.map(() => ""), values, iterations: 1 },
      ];
      bundle = collectComponents({ shaderPresets }, ["shaderPresets"]);
      warnings.push("Аргументы по порядку · " + values.join(", ") + ". Повторы не изменятся.");
      break;
    }
  }
  return { bundle, warnings, profile };
}
