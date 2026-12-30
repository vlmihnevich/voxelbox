import type { RenderActions } from "./render-form.ts";
import type { EnvironmentImage } from "../render/environment.ts";
import { usesEnvironment, type RenderSettings } from "../model/materials.ts";
import { button, type settingsFields } from "./render-fields.ts";
import { lighting } from "./render-presets.ts";
import { required } from "./controls.ts";
import { element } from "../render/controls.ts";
import { sunDirection } from "./sun-direction.ts";

export function renderLighting(
  { page, section, group, headerFields, field, extra, presetsFor }: ReturnType<typeof settingsFields>,
  actions: RenderActions,
) {
  const light = page("Свет");
  const sun = section(light, "Солнце");
  const presets = presetsFor(sun.header, "Световые схемы", "Схемы", lighting);
  presets.title = "Схемы освещения меняют солнце, небо и туман";
  headerFields(sun.header, ["sunColor", "sun"]);
  const direction = sunDirection(sun.body, actions);
  group(direction.axes, ["sunYaw", "sunPitch"]);
  field("sunPitch").row.dataset.i18n = "rt-sunPitch";
  group(sun.body, ["sunPower"]);
  const shadows = extra(sun.body, "Диск и тени", [
    "sunSize",
    "sunDisk",
    "shadows",
    "translucentShadows",
  ]);
  const sky = section(light, "Окружение");
  group(sky.body, ["environmentMode", "sky", "skyPower"]);
  group(sky.body, ["skyColor", "horizon"], "rt-sky-colors");
  const atmosphere = extra(sky.body, "Рассеяние");
  for (const pair of [
    ["rayleigh", "rayleighColor"],
    ["mie", "mieColor"],
    ["ozone", "ozoneColor"],
  ] as const) {
    group(atmosphere.detail, [...pair], "rt-tint");
  }
  group(atmosphere.detail, ["haze"]);
  group(sky.body, ["environmentPower", "environmentRotation"]);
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
  const upload = button(sky.header, "HDR", () => hdrInput.click(), "open");
  upload.className = "flat rt-upload";
  upload.title = "Загрузить панораму HDR";
  upload.setAttribute("aria-label", upload.title);
  const hdr = button(hdrRow, "Загрузить HDR", () => hdrInput.click(), "open");
  const remove = button(hdrRow, "Убрать HDR", () => actions.resetEnvironment(false), "close", true);
  hdrRow.append(hdrInput);
  const hdrHelp = element("p", "hint");
  const hdrProblem = element("p", "rt-error");
  hdrProblem.id = "rt-environment-error";
  hdrProblem.setAttribute("role", "alert");
  sky.body.append(hdrRow, hdrHelp, hdrProblem);

  const ground = section(light, "Пол", false);
  headerFields(ground.header, ["groundColor", "ground"]);
  const floor = group(ground.body, ["groundLevel", "groundGloss", "groundRoughness", "groundFade"]);
  const disabled = element("p", "hint", "Включите пол, чтобы настроить его высоту и отражения.");
  ground.body.append(disabled);
  const fog = section(light, "Туман", false);
  group(fog.body, ["fog", "fogColor", "fogPhase"]);

  function sync(s: RenderSettings, environment: EnvironmentImage | null) {
    const show = (visible: boolean, ...keys: (keyof RenderSettings)[]) => {
      for (const key of keys) field(key).row.hidden = !visible;
    };
    show(s.sun, "sunColor", "sunPower", "sunSize", "sunDisk");
    direction.sync(s);
    show(s.shadows, "translucentShadows");
    shadows.title.textContent = s.sun ? "Диск и тени" : "Тени";
    shadows.summary.textContent = s.sun
      ? s.shadows
        ? s.sunSize + "°"
        : "Без теней"
      : s.shadows
        ? "Вкл."
        : "Выкл.";
    show(s.ground, "groundColor");
    floor.hidden = !s.ground;
    disabled.hidden = s.ground;
    show(s.groundGloss > 0, "groundRoughness");
    fog.summary.textContent = s.fog === 0 ? "Выкл." : "Плотность " + field("fog").input.value;

    const ibl = usesEnvironment(s, !!environment);
    show(!ibl, "sky", "skyColor", "skyPower");
    show(!ibl && s.sky === "gradient", "horizon");
    atmosphere.detail.hidden = ibl || s.sky !== "atmosphere";
    show(ibl, "environmentPower", "environmentRotation");
    remove.hidden = !environment;
    hdrRow.hidden = !environment && !ibl;
    hdrHelp.hidden = hdrRow.hidden;
    required(hdr.lastChild).textContent = environment?.name || "Загрузить HDR";
    hdr.title = environment ? "Заменить " + environment.name : "Загрузить окружение Radiance HDR";
    hdr.setAttribute("aria-label", hdr.title);
    upload.hidden = !hdrRow.hidden;
    sky.summary.textContent = ibl
      ? "HDR"
      : (field("sky").row.querySelector("option:checked")?.textContent ?? "");
    hdrHelp.textContent = environment
      ? environment.width + " × " + environment.height + " px · Панорама сохраняется в проекте .vbox."
      : ibl
        ? "Загрузите панораму HDR. Пока она не выбрана, окружение не даёт света."
        : "";
  }
  return {
    sync,
    stop: direction.stop,
    environmentError(message: string) {
      hdrProblem.textContent = message;
      if (message && sky.body.hidden) sky.toggle.click();
    },
  };
}
