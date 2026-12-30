import { frameFormats, fixedSize } from "../model/frame-size.ts";
import type { RenderActions } from "./render-form.ts";
import type { EnvironmentImage } from "../render/environment.ts";
import type { RenderProgress } from "../render/progressive.ts";
import { required, query } from "./controls.ts";
import { lensAngles, type RenderSettings } from "../model/materials.ts";
import { element, type ControlValue } from "../render/controls.ts";
import { button, settingsFields, comparison } from "./render-fields.ts";
import { renderLighting } from "./render-lighting.ts";
import { processing, sizes } from "./render-presets.ts";

export function renderSettings(root: HTMLElement, actions: RenderActions) {
  const controls = settingsFields(root, actions);
  const { page, group, section, extra, headerFields, fields, field, presetsFor } = controls;
  const light = renderLighting(controls, actions);
  const lens = page("Оптика");
  const post = page("Эффекты");
  const image = page("Кадр");
  const camera = section(lens, "Камера");
  group(camera.body, ["projection", "fov"]);
  const lensInfo = element("p", "hint");
  camera.body.append(lensInfo);
  const depth = section(lens, "Глубина резкости");
  group(depth.body, ["aperture", "focusLocked", "focus", "focusDistance"]);
  function selectFocus(active: boolean) {
    pickFocus.setAttribute("aria-pressed", String(active));
    required(pickFocus.lastChild).textContent = active ? "Отменить выбор" : "Выбрать точку фокуса";
    pickFocus.setAttribute("aria-label", pickFocus.textContent);
    pickFocus.title = pickFocus.textContent;
  }
  const pickFocus = button(depth.body, "Выбрать точку фокуса", actions.toggleFocus, "focus");
  const focusInfo = element("p", "hint");
  depth.body.append(focusInfo);
  const blades = section(lens, "Лепестки диафрагмы", false);
  group(blades.body, ["blades", "bladeAngle"]);

  const color = section(post, "Цвет");
  presetsFor(color.header, "Обработка кадра", "Пресеты", processing);
  group(color.body, ["tone", "exposure", "contrast", "saturation"]);
  const profile = extra(color.body, "Гамма и виньетка", ["colorProfile", "gamma", "vignette"]);
  const noise = section(post, "Шумоподавление");
  const oidnRow = element("div", "rt-field");
  const oidn = element("input");
  oidn.type = "checkbox";
  oidn.id = "rt-oidn";
  const oidnLabel = element("label", "", "OIDN");
  oidn.setAttribute("aria-label", "Шумоподавление OIDN");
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
  const autoLabel = element("label", "", "Автофильтр");
  auto.setAttribute("aria-label", "Автофильтр шума");
  autoLabel.htmlFor = auto.id;
  autoRow.title = "Применять выбранный фильтр к предпросмотру, фото и кадрам анимации";
  auto.onchange = () => {
    actions.setFilterAuto(auto.checked);
    syncFilter(actions.currentCut());
  };
  autoRow.append(autoLabel, auto);
  const filters = element("div", "rt-filters");
  filters.append(autoRow, oidnRow);
  noise.body.append(filters, oidnHint);
  group(noise.body, ["denoise", "guided"]);
  // Keep the full property name accessible on the narrowest inspector.
  const denoiseLabel = query(field("denoise").row, "label");
  field("denoise").input.setAttribute("aria-label", denoiseLabel.textContent);
  denoiseLabel.textContent = "Сила";
  const syncComparison = comparison(noise.body, actions.compare);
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
    noise.summary.textContent = enabled
      ? "OIDN"
      : current.denoise > 0
        ? String(current.denoise)
        : "Выкл.";
    syncComparison(current, cut, enabled);
  }
  function filterState(state: RenderProgress["oidn"], message?: string) {
    oidn.checked = state !== "off";
    if (message && oidnHint.textContent !== message) actions.status(message);
    oidnHint.textContent = message || "";
    syncFilter(actions.currentCut());
  }
  const bloom = section(post, "Свечение", false);
  bloom.toggle.dataset.i18n = "rt-bloomEnabled";
  headerFields(bloom.header, ["bloomEnabled"]);
  group(bloom.body, ["bloom", "threshold", "radius", "bloomAspect"]);
  const frame = section(image, "Изображение");
  // Wide panels expose the format picker even while changing lighting.
  // In the compact transport it moves into the Image header.
  const sizeLabel = query(root, ".rt-size");
  const format = presetsFor(query(root, ".rt-state"), "Размеры кадра", "Форматы", sizes);
  format.classList.add("rt-quick-format");
  sizeLabel.replaceWith(format);
  format.replaceChild(sizeLabel, required(format.firstChild));
  sizeLabel.textContent = "Форматы";
  presetsFor(frame.header, "Размеры кадра", "Форматы", sizes).classList.add("rt-small-format");
  group(frame.body, ["pass", "sizeMode"]);
  field("pass").row.dataset.i18n = "rt-pass";
  // Selecting a format sets both dimensions in a single history entry.
  const sizeMenu = query<HTMLSelectElement>(field("sizeMode").row, "select");
  sizeMenu.replaceChildren(new Option("По окну", "view"));
  for (const fmt of frameFormats) sizeMenu.add(new Option(fmt.label, fmt.id));
  sizeMenu.add(new Option("Свой размер", "custom"));
  sizeMenu.onchange = () => {
    const mode = sizeMenu.value;
    const chosen = frameFormats.find((f) => f.id === mode);
    if (chosen) actions.applyPreset(fixedSize(chosen));
    else actions.changeSetting("sizeMode", mode, false);
    if (mode === "custom") {
      sizeMenu.value = mode;
      const width = field("width").input;
      width.focus();
      if (width instanceof HTMLInputElement) width.select();
    }
  };
  const dimensions = group(frame.body, ["width", "height"], "rt-dimensions");
  for (const key of ["width", "height"] as const) {
    const { row, input } = field(key);
    const label = query(row, "label");
    input.setAttribute("aria-label", label.textContent);
    label.dataset.i18n = "frame-" + key;
    label.textContent = key === "width" ? "Ш" : "В";
  }
  const swap = button(
    dimensions,
    "Поменять оси",
    () => actions.applyPreset(sizes["Поменять оси"]),
    "repeat",
    true,
  );
  field("height").row.before(swap);
  group(frame.body, ["scale", "transparent", "background", "backgroundColor"]);
  const photoButton = button(frame.body, "Снять фото", actions.savePhoto, "render");
  photoButton.id = "rt-photo";
  const photoInfo = element(
    "p",
    "hint",
    "Фото до 12 000 px. Предпросмотр и PNG до 4096 px по стороне и 8 Мп.",
  );
  photoInfo.id = "rt-photo-info";
  photoButton.setAttribute("aria-describedby", photoInfo.id);
  frame.body.append(photoInfo);
  const quality = section(image, "Качество");
  group(quality.header, ["antiAlias"]);
  group(quality.body, ["samples", "bounces", "specularDepth"]);
  const qualityInfo = element("p", "hint");
  quality.body.append(qualityInfo);
  const rays = section(image, "Трассировка лучей", false);
  group(rays.body, ["diffuseDepth", "scatterDepth", "clamp"]);
  group(
    rays.body,
    ["globalIllumination", "misReflect", "misScatter", "pixelated", "sparseVolume"],
    "rt-separate",
  );
  const geometry = section(image, "Геометрия и линии", false);
  group(geometry.body, ["shape", "cellSize"]);
  const scale = extra(geometry.body, "Масштаб по осям", ["scaleX", "scaleY", "scaleZ"]);
  const edges = group(geometry.body, ["edges", "edgeColor"], "rt-separate rt-lines");
  group(geometry.body, ["edgeWidth"]);
  group(geometry.body, ["grid", "gridColor"], "rt-separate rt-lines");
  group(geometry.body, ["gridWidth", "gridSpacing", "gridGroundOnly"]);

  function sync(s: RenderSettings, environment: EnvironmentImage | null, cut: number) {
    const { input, range } = field("fov");
    if (input.type === "number") input.max = required(range).max = String(lensAngles[s.projection].max);
    for (const [key, field] of fields) field.update(s[key]);
    const show = (visible: boolean, ...keys: (keyof RenderSettings)[]) => {
      for (const key of keys) field(key).row.hidden = !visible;
    };
    show(s.projection !== "camera", "fov");
    lensInfo.textContent = {
      camera: "Кадр повторяет вид из редактора.",
      vox: "В перспективе используется угол объектива VOX. В ортографии сохраняется охват рабочей камеры.",
      perspective: "Угол по вертикали от 1 до 179°.",
      panorama: "По горизонтали от 1 до 360°. Для полной сферы выберите 360° и кадр 2:1.",
      stereo: "Стереографическая проекция с углом по вертикали от 1 до 359°.",
      fisheye: "Круговая проекция от 1 до 360°. Угол измеряется по диаметру круга.",
    }[s.projection];
    show(s.focusLocked, "focusDistance");
    show(!s.focusLocked, "focus");
    focusInfo.textContent =
      s.aperture === 0
        ? "Диафрагма равна нулю. Весь кадр резкий."
        : s.focusLocked
          ? "Глубина зафиксирована относительно камеры."
          : "Щёлкните по модели для фокусировки.";
    qualityInfo.textContent =
      s.samples > 4096 ? "Расчёт большого числа выборок может занять долгое время." : "";
    light.sync(s, environment);
    current = s;
    syncFilter(cut);
    const selected = (name: keyof RenderSettings) =>
      field(name).row.querySelector("option:checked")?.textContent ?? "";
    camera.summary.textContent = selected("projection");
    depth.summary.textContent = s.aperture === 0 ? "Весь кадр" : String(s.aperture);
    blades.summary.textContent = s.blades < 3 ? "Круг" : String(s.blades);
    color.summary.textContent = selected("tone");
    profile.summary.textContent = selected("colorProfile");
    bloom.summary.textContent = s.bloomEnabled ? "Сила " + s.bloom : "";
    frame.summary.textContent = s.sizeMode === "view" ? "По окну" : s.width + " × " + s.height;
    rays.summary.textContent = s.sparseVolume ? "Блоки" : "";
    geometry.summary.textContent = selected("shape");
    scale.summary.textContent = [s.scaleX, s.scaleY, s.scaleZ].join(" × ");
    show(s.sizeMode === "view", "scale");
    if (s.sizeMode === "custom") {
      const preset = frameFormats.find((f) => f.width === s.width && f.height === s.height);
      sizeMenu.value = preset?.id ?? "custom";
    }
    dimensions.hidden = s.sizeMode !== "custom";
    photoButton.hidden = photoInfo.hidden = s.sizeMode !== "custom";
    const photoLabel = "Фото " + s.width + " × " + s.height;
    required(photoButton.lastChild).textContent = photoLabel;
    photoButton.setAttribute("aria-label", photoLabel);
    show(!s.transparent, "background");
    show(!s.transparent && s.background === "color", "backgroundColor");
    edges.hidden = s.shape !== "cube";
    show(s.shape === "cube" && s.edges, "edgeWidth", "edgeColor");
    show(s.shape !== "marching" && s.shape !== "clay", "cellSize");
    show(s.grid, "gridSpacing", "gridWidth", "gridColor", "gridGroundOnly");
  }

  return {
    sync,
    editSamples() {
      if (image.hidden) query(root, `.rt-tabs [aria-controls="${image.id}"]`).click();
      if (quality.body.hidden) quality.toggle.click();
      const { input } = field("samples");
      input.focus();
      if (input instanceof HTMLInputElement) input.select();
    },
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
    environmentError: light.environmentError,
    stop() {
      controls.close();
      light.stop();
    },
  };
}
