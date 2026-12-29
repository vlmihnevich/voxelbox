import type { RenderActions } from "./render-form.ts";
import type { EnvironmentImage } from "../render/environment.ts";
import type { RenderProgress } from "../render/progressive.ts";
import { required, query } from "./controls.ts";
import { lensAngles, usesEnvironment, type RenderSettings } from "../model/materials.ts";
import { element, type ControlValue } from "../render/controls.ts";
import { button, more, settingsFields, comparison } from "./render-fields.ts";
import { lighting, processing, sizes } from "./render-presets.ts";

export function renderSettings(root: HTMLElement, actions: RenderActions) {
  const { page, group, source, fields, field, presetsFor } = settingsFields(root, actions);
  const light = page("Свет");
  const lens = page("Оптика");
  const post = page("Эффекты");
  const image = page("Кадр");
  presetsFor(light, "Световые схемы", lighting);
  source(light, "sun");
  group(light, "", ["sunPower", "sunYaw", "sunPitch", "sunSize"]);
  group(more(light, "Диск и тени"), "", ["sunDisk", "shadows", "translucentShadows"]);
  const sky = group(light, "Окружение", [
    "environmentMode",
    "sky",
    "skyPower",
    "skyColor",
    "horizon",
    "rayleigh",
    "rayleighColor",
    "mie",
    "mieColor",
    "ozone",
    "ozoneColor",
    "haze",
    "environmentPower",
    "environmentRotation",
  ]);
  const hdrRow = element("div", "row rt-hdr"),
    hdrInput = element("input");
  hdrInput.type = "file";
  hdrInput.accept = ".hdr";
  hdrInput.hidden = true;
  hdrInput.id = "rt-hdr";
  hdrInput.onchange = () => {
    const file = hdrInput.files?.[0];
    hdrInput.value = "";
    if (file) actions.loadHDR(file);
  };
  const hdr = button(hdrRow, "Загрузить HDR", () => hdrInput.click(), "open");
  const remove = button(hdrRow, "Убрать HDR", () => actions.resetEnvironment(false), "close", true);
  hdrRow.append(hdrInput);
  sky.append(hdrRow);
  const hdrHelp = element("p", "hint");
  const hdrProblem = element("p", "rt-error");
  hdrProblem.id = "rt-environment-error";
  hdrProblem.setAttribute("role", "alert");
  sky.append(hdrHelp);
  sky.append(hdrProblem);
  const ground = more(light, "Поверхность");
  source(ground, "ground");
  group(ground, "", ["groundLevel", "groundGloss", "groundRoughness", "groundFade"]);
  group(more(light, "Туман"), "", ["fog", "fogColor", "fogPhase"]);
  group(lens, "", ["projection", "fov"]);
  const lensInfo = element("p", "hint");
  lens.append(lensInfo);
  group(lens, "Глубина резкости", ["aperture", "focusLocked", "focus", "focusDistance"]);
  function selectFocus(active: boolean) {
    pickFocus.setAttribute("aria-pressed", String(active));
    pickFocus.textContent = active ? "Отменить выбор" : "Выбрать точку фокуса";
    pickFocus.setAttribute("aria-label", pickFocus.textContent);
    pickFocus.title = pickFocus.textContent;
  }
  const pickFocus = button(lens, "Выбрать точку фокуса", actions.toggleFocus);
  const focusInfo = element("p", "hint");
  lens.append(focusInfo);
  group(more(lens, "Лепестки диафрагмы"), "", ["blades", "bladeAngle"]);
  const animation = document.getElementById("frame-render");
  if (animation) button(lens, "Облёт и анимация…", () => animation.click(), "rotate");
  presetsFor(post, "Обработка кадра", processing);
  group(post, "", ["colorProfile", "tone", "exposure", "contrast", "saturation", "gamma", "vignette"]);
  const oidnRow = element("div", "rt-field");
  const oidn = element("input");
  oidn.type = "checkbox";
  oidn.id = "rt-oidn";
  const oidnLabel = element("label", "", "Шумоподавление OIDN");
  oidnLabel.htmlFor = oidn.id;
  oidnRow.title = "Локальный фильтр Open Image Denoise для WebGPU";
  oidnRow.append(oidnLabel, oidn);
  const oidnHint = element("p", "hint");
  oidnHint.id = "rt-oidn-hint";
  oidnHint.setAttribute("role", "status");
  oidn.setAttribute("aria-describedby", oidnHint.id);
  oidn.onchange = () => actions.setOIDN(oidn.checked);
  const autoRow = element("div", "rt-field");
  const auto = element("input");
  auto.type = "checkbox";
  auto.id = "rt-filter-auto";
  const autoLabel = element("label", "", "Автофильтр шума");
  autoLabel.htmlFor = auto.id;
  autoRow.title = "Применять выбранный фильтр к предпросмотру, фото и кадрам анимации";
  auto.onchange = () => {
    actions.setFilterAuto(auto.checked);
    syncFilter(actions.currentCut());
  };
  autoRow.append(autoLabel, auto);
  post.append(autoRow, oidnRow, oidnHint);
  group(post, "", ["denoise", "guided"]);
  // Keep the full property name accessible on the narrowest inspector.
  const denoiseLabel = query(field("denoise").row, "label");
  field("denoise").input.setAttribute("aria-label", denoiseLabel.textContent);
  denoiseLabel.textContent = "Фильтр шума";
  const syncComparison = comparison(post, actions.compare);
  let current: RenderSettings | undefined;
  function syncFilter(cut: number) {
    if (!current) return;
    auto.checked = actions.filterAuto();
    autoRow.hidden = !["beauty", "clay", "ao"].includes(current.pass);
    oidnRow.hidden = !["beauty", "clay"].includes(current.pass);
    const enabled = oidn.checked && !oidnRow.hidden;
    if (enabled)
      oidnHint.textContent = auto.checked
        ? "WebGPU обрабатывает кадр после расчёта или на паузе, а также при экспорте. Для отмены снимите флажок."
        : "Нажмите «После», чтобы обработать текущий кадр. Фото и анимация сохраняются без фильтра.";
    oidnHint.hidden = oidnRow.hidden || !oidnHint.textContent;
    field("denoise").row.hidden = enabled;
    field("guided").row.hidden = enabled || current.denoise === 0;
    syncComparison(current, cut, enabled);
  }
  function filterState(state: RenderProgress["oidn"], message?: string) {
    oidn.checked = state !== "off";
    if (message && oidnHint.textContent !== message) actions.status(message);
    oidnHint.textContent = message || "";
    syncFilter(actions.currentCut());
  }
  group(post, "Свечение", ["bloomEnabled", "bloom"]);
  group(more(post, "Настройки свечения"), "", ["threshold", "radius", "bloomAspect"]);
  presetsFor(image, "Размеры кадра", sizes);
  group(image, "", [
    "pass",
    "sizeMode",
    "width",
    "height",
    "scale",
    "transparent",
    "background",
    "backgroundColor",
  ]);
  const photoButton = button(image, "Снять фото", actions.savePhoto, "render");
  photoButton.id = "rt-photo";
  const photoInfo = element(
    "p",
    "hint",
    "Фото до 12 000 px по стороне. Для предпросмотра и обычного PNG действует предел 4096 px и 8 Мп.",
  );
  image.append(photoInfo);
  group(image, "Качество", ["samples", "bounces", "antiAlias"]);
  const qualityInfo = element("p", "hint");
  image.append(qualityInfo);
  group(more(image, "Трассировка лучей"), "", [
    "diffuseDepth",
    "specularDepth",
    "scatterDepth",
    "clamp",
    "globalIllumination",
    "misReflect",
    "misScatter",
    "pixelated",
    "sparseVolume",
  ]);
  group(more(image, "Геометрия и линии"), "", [
    "shape",
    "cellSize",
    "scaleX",
    "scaleY",
    "scaleZ",
    "edges",
    "edgeWidth",
    "edgeColor",
    "grid",
    "gridWidth",
    "gridSpacing",
    "gridColor",
    "gridGroundOnly",
  ]);

  const bottom = element("section", "rt-reset");
  button(
    bottom,
    "Сбросить настройки рендера",
    () => actions.resetEnvironment(true),
    "rotate",
  ).className = "flat";
  root.append(bottom);

  function sync(s: RenderSettings, environment: EnvironmentImage | null, cut: number) {
    const { input, range } = field("fov");
    if (input.type === "number") input.max = required(range).max = String(lensAngles[s.projection].max);
    for (const [key, field] of fields) field.update(s[key]);
    const show = (visible: boolean, ...keys: (keyof RenderSettings)[]) => {
      for (const key of keys) field(key).row.hidden = !visible;
    };
    show(s.projection !== "camera", "fov");
    lensInfo.textContent = {
      camera: "Поле зрения и проекция связаны с камерой редактора.",
      vox: "В перспективе используется угол объектива VOX. В ортографии сохраняется охват рабочей камеры.",
      perspective: "Вертикальный угол от 1 до 179°. При 180° прямолинейная проекция невозможна.",
      panorama: "По горизонтали от 1 до 360°. Для полной сферы выберите 360° и кадр 2:1.",
      stereo: "Вертикальный угол от 1 до 359°. В точке за камерой проекция не определена.",
      fisheye: "Круговая проекция от 1 до 360°. Угол измеряется по диаметру круга.",
    }[s.projection];
    show(s.focusLocked, "focusDistance");
    show(!s.focusLocked, "focus");
    focusInfo.textContent =
      s.aperture === 0
        ? "При нулевой диафрагме весь кадр резкий."
        : s.focusLocked
          ? "Глубина зафиксирована относительно камеры."
          : "Щёлкните по модели для фокусировки.";
    qualityInfo.textContent =
      s.samples > 4096 ? "Расчёт большого числа выборок может занять долгое время." : "";
    show(s.sun, "sunPower", "sunColor", "sunPitch", "sunYaw", "sunSize", "sunDisk");
    show(s.shadows, "translucentShadows");
    current = s;
    syncFilter(cut);
    show(s.ground, "groundColor", "groundLevel", "groundGloss", "groundFade");
    show(s.ground && s.groundGloss > 0, "groundRoughness");
    const ibl = usesEnvironment(s, !!environment);
    show(!ibl, "sky", "skyColor", "skyPower");
    show(!ibl && s.sky === "gradient", "horizon");
    show(
      !ibl && s.sky === "atmosphere",
      "rayleigh",
      "rayleighColor",
      "mie",
      "mieColor",
      "ozone",
      "ozoneColor",
      "haze",
    );
    show(ibl, "environmentPower", "environmentRotation");
    remove.hidden = !environment;
    hdrHelp.hidden = !environment && !ibl;
    required(hdr.lastChild).textContent = environment?.name || "Загрузить HDR";
    hdr.title = environment ? "Заменить " + environment.name : "Загрузить окружение Radiance HDR";
    hdrHelp.textContent = environment
      ? environment.width + " × " + environment.height + " px · Панорама сохраняется в проекте .vbox."
      : ibl
        ? "Загрузите панораму HDR. Пока она не выбрана, окружение не даёт света."
        : "";
    show(s.sizeMode === "view", "scale");
    show(s.sizeMode === "custom", "width", "height");
    photoButton.hidden = photoInfo.hidden = s.sizeMode !== "custom";
    required(photoButton.lastChild).textContent = "Фото " + s.width + " × " + s.height;
    show(!s.transparent, "background");
    show(!s.transparent && s.background === "color", "backgroundColor");
    show(s.shape === "cube", "edges");
    show(s.shape === "cube" && s.edges, "edgeWidth", "edgeColor");
    show(s.shape !== "marching" && s.shape !== "clay", "cellSize");
    show(s.grid, "gridSpacing", "gridWidth", "gridColor", "gridGroundOnly");
  }

  return {
    sync,
    filterState,
    selectFocus,
    photoButton,
    checkRange(key: keyof RenderSettings, value: ControlValue) {
      const inputField = fields.get(key)?.input;
      if (inputField?.type !== "number" || typeof value !== "number") return;
      const displayed = field(key).toInput(value);
      if (displayed < Number(inputField.min) || displayed > Number(inputField.max))
        actions.status(
          "Допустимый диапазон от " +
            inputField.min +
            " до " +
            inputField.max +
            ". Применена ближайшая граница.",
        );
    },
    environmentError(message: string) {
      hdrProblem.textContent = message;
    },
  };
}
