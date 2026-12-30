import { hasKey } from "../model/values.ts";
import {
  materialSchema,
  settingsSchema,
  type Material,
  type MaterialType,
  type RenderSettings,
  type SettingSpec,
} from "../model/materials.ts";
import { fogFromVox, fogToVox } from "../model/vox-units.ts";
import { hex } from "../model/palette.ts";

export type ControlKey = keyof Material | keyof RenderSettings;
export type ControlValue = number | string | boolean;
export type ControlChange<K extends ControlKey> = (
  key: K,
  value: ControlValue,
  preview: boolean,
) => void;
export type Control = {
  row: HTMLDivElement;
  input: HTMLInputElement | HTMLSelectElement;
  range?: HTMLInputElement;
  update(value: ControlValue): void;
  toInput(value: number): number;
};

const names = {
  diffuse: "Матовый",
  metal: "Металл",
  glass: "Стекло",
  emit: "Свечение",
  blend: "Смесь",
  media: "Среда",
  absorb: "Поглощение",
  scatter: "Рассеяние",
  sss: "Подповерхностное",
  beauty: "Полный рендер",
  clay: "Глина",
  albedo: "Цвет",
  normal: "Нормали",
  depth: "Глубина",
  ao: "Затенение (AO)",
  cube: "Куб",
  sphere: "Сфера",
  cylinder: "Цилиндр",
  brick: "Кирпичик",
  marching: "Marching Cubes",
  view: "По окну",
  custom: "Задать размер",
  gradient: "Градиент",
  auto: "Авто",
  ibl: "Панорама HDR",
  uniform: "Однотонное",
  atmosphere: "Атмосфера",
  camera: "Как в редакторе",
  vox: "Камера VOX",
  panorama: "Панорама",
  stereo: "Стереография",
  fisheye: "Рыбий глаз",
  perspective: "Перспектива",
  aces: "ACES",
  srgb: "sRGB",
  power: "MagicaVoxel",
  reinhard: "Рейнхард",
  linear: "Линейная",
  sky: "Небо",
  color: "Цвет",
};
const titles: Record<ControlKey, string> = {
  colorProfile: "Профиль цвета",
  type: "Материал",
  metalness: "Металл",
  roughness: "Шероховатость",
  specular: "Блик",
  density: "Плотность",
  ior: "Преломление",
  transmission: "Прозрачность",
  emission: "Излучение",
  flux: "Мощность, 10ⁿ",
  medium: "Свойства",
  phase: "Фаза",
  ldr: "Доля LDR",
  groundRoughness: "Шероховатость",
  fogPhase: "Фаза",
  guided: "Сохранять грани",
  bloomAspect: "Растяжение",
  translucentShadows: "Тени через стекло",
  sun: "Солнце",
  sunPower: "Сила света",
  sunYaw: "Азимут",
  sunPitch: "Высота",
  sunSize: "Радиус",
  sunColor: "Цвет солнца",
  sunDisk: "Диск солнца",
  shadows: "Тени",
  environmentMode: "Источник",
  sky: "Небо",
  skyColor: "Цвет неба",
  skyPower: "Сила неба",
  horizon: "Горизонт",
  rayleigh: "Рэлей",
  mie: "Ми",
  ozone: "Озон",
  haze: "Фаза Ми",
  rayleighColor: "Цвет Рэлея",
  mieColor: "Цвет Ми",
  ozoneColor: "Цвет озона",
  scaleX: "Масштаб X",
  scaleY: "Масштаб Y",
  scaleZ: "Масштаб Z",
  groundFade: "Горизонт",
  gridGroundOnly: "Только на полу",
  environmentRotation: "Поворот",
  ground: "Пол",
  groundColor: "Цвет пола",
  groundLevel: "Уровень Z",
  groundGloss: "Зеркальность",
  environmentPower: "Сила HDR",
  fog: "Плотность",
  fogColor: "Цвет тумана",
  projection: "Проекция",
  aperture: "Диафрагма",
  focus: "Сдвиг фокуса",
  blades: "Лепестки",
  bladeAngle: "Угол",
  fov: "Угол обзора",
  focusLocked: "Фиксировать глубину",
  focusDistance: "Глубина фокуса",
  tone: "Тон",
  exposure: "Экспозиция",
  saturation: "Насыщенность",
  contrast: "Контраст",
  gamma: "Гамма",
  vignette: "Виньетка",
  bloomEnabled: "Включить свечение",
  bloom: "Сила ореола",
  threshold: "Порог",
  radius: "Радиус, px",
  denoise: "Шумоподавление",
  samples: "Выборок",
  bounces: "Глубина луча",
  scatterDepth: "Рассеяний",
  diffuseDepth: "Диффузных",
  specularDepth: "Отражений",
  clamp: "Лимит света",
  antiAlias: "Сглаживание",
  scale: "Масштаб",
  pass: "Канал",
  globalIllumination: "Вторичное освещение",
  misReflect: "MIS отражений",
  misScatter: "MIS рассеяния",
  pixelated: "Свет по ячейкам",
  sparseVolume: "Разреженная упаковка",
  transparent: "Прозрачный фон",
  background: "Фон",
  backgroundColor: "Цвет фона",
  sizeMode: "Размер",
  width: "Ширина, px",
  height: "Высота, px",
  shape: "Ячейка",
  cellSize: "Размер",
  grid: "Сетка пола",
  gridWidth: "Толщина",
  gridSpacing: "Шаг",
  gridColor: "Цвет сетки",
  edges: "Грани",
  edgeColor: "Цвет граней",
  edgeWidth: "Толщина",
};
const hints: Partial<Record<ControlKey, string>> = {
  colorProfile:
    "В MagicaVoxel гамма применяется и к исходным цветам, и к кадру. В sRGB она меняет только вывод.",
  specular: "Сила отражения неметаллической части",
  ior: "Показатель преломления относительно воздуха",
  flux: "Множитель потока. Ступени 0, 1, 2, 3, 4 соответствуют ×1, ×10, ×100, ×1000, ×10000.",
  specularDepth: "Максимум зеркальных отражений и преломлений в пределах глубины луча.",
  sunYaw: "Направление света вокруг оси Z",
  sunSize: "Угловой радиус солнца. Увеличьте для мягких теней.",
  transparent: "Скрыть фон и пол в первом луче. Они продолжают влиять на освещение.",
  samples: "От 1 до 100 000 выборок на пиксель. Больше выборок — меньше шума. Ползунок до 256.",
  bounces: "Максимум шагов на пути луча. Для длинных цепочек отражений увеличьте и поле «Отражений».",
  diffuseDepth: "Максимум рассеянных отражений",
  scatterDepth: "Максимум рассеяний в объёмных средах",
  clamp: "Энергия одной выборки до 5000. Ноль отключает ограничение. Быстрый ползунок до 64.",
  focus: "Смещение относительно центра вращения в вокселях",
  blades: "Меньше трёх даёт круглую диафрагму",
  focusLocked: "Сохранить глубину при перемещении камеры. Для повторной фокусировки выберите точку.",
  focusDistance: "Расстояние до плоскости или сферы резкости в вокселях",
  aperture: "Размер диафрагмы в вокселях. Ноль даёт резкое изображение.",
  groundLevel: "Высота плоскости пола относительно нулевого слоя",
  gamma: "Степень гамма-коррекции",
  fog: "Плотность тумана MagicaVoxel. Быстрый ползунок до 10, числовой ввод до 5000.",
  environmentMode: "Авто использует загруженную панораму, а без неё — небо.",
  bloomEnabled: "Отключить вычисление ореола, сохранив его настройки.",
  bloomAspect: "Множитель ширины ореола. Единица даёт круглый ореол.",
  denoise: "Двусторонний фильтр с учётом разницы яркости и прозрачности",
  guided: "Учитывать нормаль поверхности и индекс материала на границе фильтра",
  ldr: "Уменьшить яркость самого источника в кадре, сохранив силу освещения сцены",
  translucentShadows: "Пропускать свет через стекло и объёмные материалы с учётом поглощения",
  misReflect: "Совмещать выборку светящихся граней и распределения микрограней GGX",
  misScatter: "Совмещать выборку источников и фазовой функции в рассеивающей среде",
  pixelated: "Считать свет в центре кубической грани для равномерной заливки внутри ячейки",
  sparseVolume:
    "Хранить непустые блоки 8 × 8 × 8. Для сцен длиннее 256 ячеек включается автоматически.",
};
const steps: Partial<Record<ControlKey, number>> = {
  sunPitch: 1,
  sunYaw: 1,
  bladeAngle: 1,
  environmentRotation: 1,
  focus: 0.1,
  groundLevel: 0.1,
  emission: 0.01,
  sunSize: 0.1,
  threshold: 0.1,
  fog: 0.1,
  edgeWidth: 0.001,
  gridWidth: 0.001,
  samples: 1,
  radius: 1,
};
const angles = new Set<ControlKey>([
  "sunYaw",
  "sunPitch",
  "sunSize",
  "bladeAngle",
  "fov",
  "environmentRotation",
]);
const limits: Partial<Record<ControlKey, [number, number] | null>> = {
  samples: [1, 256],
  emission: [0, 20],
  clamp: [0, 64],
  sunPower: [0, 5],
  skyPower: [0, 5],
  environmentPower: [0, 5],
  fog: [0, 10],
  aperture: [0, 3],
  density: [0, 2],
  focus: [-24, 24],
  focusDistance: null,
  groundLevel: [-24, 24],
  width: null,
  height: null,
};

export function element<T extends keyof HTMLElementTagNameMap>(
  tag: T,
  className?: string,
  label?: string,
) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (label) node.textContent = label;
  return node;
}

function options(choices: readonly string[]) {
  const input = element("select");
  for (const value of choices)
    input.add(new Option(hasKey(names, value) ? names[value] : value, value));
  return input;
}

function paint(range: HTMLInputElement) {
  const fraction = (range.valueAsNumber - Number(range.min)) / (Number(range.max) - Number(range.min));
  range.style.setProperty("--value", 100 * fraction + "%");
}

// Each numeric property is editable exactly or via a bounded drag. An input
// event previews values, and a single change event commits the undo step.
export function control<K extends ControlKey>(
  parent: HTMLElement,
  key: K,
  apply: ControlChange<K>,
  material?: MaterialType,
): Control {
  const schema: Partial<Record<ControlKey, SettingSpec>> = material
    ? materialSchema[material]
    : settingsSchema;
  const fromInput = key === "fog" ? fogFromVox : Number;
  const toInput = key === "fog" ? fogToVox : Number;
  const spec: SettingSpec | undefined =
    key === "type" ? ["diffuse", Object.keys(materialSchema)] : schema[key];
  if (!spec) throw new Error("Нет параметра " + key);
  const fallback = spec[0];
  const degrees = angles.has(key);
  const title = titles[key] + (degrees ? ", °" : "");
  const row = element("div", degrees ? "rt-field rt-degrees" : "rt-field");
  const label = element("label", "", titles[key]);
  const isColor = key.endsWith("Color") || key === "horizon";
  const input = spec.length === 2 ? options(spec[1]) : element("input");
  let range: HTMLInputElement | undefined;
  if (input instanceof HTMLInputElement) {
    if (spec.length === 1) input.type = "checkbox";
    else if (isColor) input.type = "color";
    else if (spec.length !== 2) {
      const [, min, max, integer] = spec;
      input.type = "number";
      let before = input.value;
      input.onfocus = () => {
        before = input.value;
      };
      input.onkeydown = (e) => {
        if (e.key !== "Enter" && e.key !== "Escape") return;
        e.preventDefault();
        e.stopPropagation();
        if (e.key === "Escape") input.value = before;
        input.blur();
      };
      input.min = String(toInput(min));
      input.max = String(toInput(max));
      input.step = String(steps[key] ?? (integer ? 1 : 0.01));
      if (limits[key] !== null) {
        const slider = element("input");
        range = slider;
        range.type = "range";
        [range.min, range.max] = (limits[key] ?? [min, max]).map(String);
        range.step = input.step;
        range.setAttribute("aria-label", title + " · ползунок");
        range.oninput = () => {
          paint(slider);
          input.value = slider.value;
          apply(key, fromInput(slider.valueAsNumber), true);
        };
        range.onchange = () => apply(key, fromInput(slider.valueAsNumber), false);
        row.classList.add("rt-number");
      }
    }
  }
  input.id = "rt-" + key;
  if (degrees) input.setAttribute("aria-label", title);
  label.htmlFor = input.id;
  const hint = hints[key];
  if (hint) row.title = hint;
  row.append(label);
  if (range) row.append(range);
  row.append(input);
  parent.append(row);

  function update(value: ControlValue) {
    if (input.type === "number") value = toInput(Number(value));
    if (input.type === "checkbox") input.checked = Boolean(value);
    else if (isColor) input.value = hex(Number(value));
    else if (input.value !== String(value)) input.value = String(value);
    if (range) {
      range.value = String(value);
      paint(range);
    }
  }
  if (isColor) input.oninput = () => apply(key, parseInt(input.value.slice(1), 16), true);
  input.onchange = () => {
    if (input.type === "number")
      apply(
        key,
        Number.isFinite(input.valueAsNumber) ? fromInput(input.valueAsNumber) : fallback,
        false,
      );
    else if (input.type === "checkbox") apply(key, input.checked, false);
    else apply(key, isColor ? parseInt(input.value.slice(1), 16) : input.value, false);
  };
  return { row, input, ...(range && { range }), update, toInput };
}
