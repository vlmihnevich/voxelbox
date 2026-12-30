import { translate } from "./i18n/locale.ts";
import { bindFileAction } from "./file-commands.ts";
import type { ComponentBundle, ComponentKey, PresetStore } from "../io/component-settings.ts";
import type { NativeProfile } from "../io/native-settings.ts";
import type { ProfileScope } from "../io/component-profile.ts";
import type { fileActions } from "./files.ts";
import type { ImportContext } from "./import-scene.ts";
import type { RecoveryReply } from "./component-job.ts";
import { errorText, hasKey } from "../model/values.ts";
import { input as field, select, parent, query, required } from "./controls.ts";

type ComponentContext = ImportContext & { files: Pick<ReturnType<typeof fileActions>, "openProject"> };
import { componentCommand, encodeComponents, matches, resources } from "../io/component-settings.ts";
import { encodeNativeSettings, nativeProfiles } from "../io/native-settings.ts";
import { profileAnimated, profileScene } from "../io/component-profile.ts";
import { rateNoteConflict } from "../io/animation-rate.ts";
import { packScene, unpackScene } from "../io/component-transfer.ts";
import { Project } from "../scene/project.ts";
import { componentJob } from "./component-job.ts";
import { shaderPresets } from "./component-presets.ts";
import { importScenePanel } from "./import-scene.ts";
import { $ } from "./controls.ts";
import { modal, picker, bindPicker } from "./component-dialog.ts";
import { filePreferences, rememberFilePreferences, resourceSettings } from "./file-preferences.ts";
import { localArchive } from "./file-local.ts";

const labels = {
  palette: "Палитра",
  materials: "Материалы",
  cameras: "Камеры",
  render: "Рендер",
  notes: "Заметки",
  shaderPresets: "Аргументы шейдеров",
};
const keys: ComponentKey[] = [...resources, "shaderPresets"];
function component(key: string): ComponentKey {
  if (!hasKey(labels, key)) throw Error("Неизвестный компонент.");
  return key;
}
function nativeKey(key: string): NativeProfile {
  if (!hasKey(nativeProfiles, key)) throw Error("Неизвестный профиль.");
  return key;
}
function profileScope(value: string): ProfileScope {
  if (value === "selected" || value === "model" || value === "mask" || value === "scene") return value;
  throw Error("Неизвестная область экспорта VOX.");
}
const nativeHints = {
  render:
    "Свет и эффекты преобразуются приближённо. HDR и настройки, доступные только в Voxelbox, не включаются.",
  cameras: "Кадрирование приближённое. Свободные ячейки записываются как пустые.",
  materials: "Сохранятся номера и параметры материалов без палитры RGB.",
  notes: "До 32 строк без апострофов и переносов. Пустые строки в конце дополняются автоматически.",
  shaderPresets: "Только числа в порядке полей. Название, подписи, повторы и код не включаются.",
};
const baseName = (name: string) =>
  name
    .replace(/\.[^.]+$/, "")
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_")
    .slice(0, 96) || "Voxelbox";
const currentName = () => baseName($("filename").textContent);
const input = (id: string, text: string) => `<label><input type="checkbox" id="${id}">${text}</label>`;

function choices(list: readonly ComponentKey[]) {
  return `<div class="component-list">${list
    .map(
      (k) => `<label><input type="checkbox" value="${k}" checked>${labels[k]}<small></small></label>`,
    )
    .join("")}</div>`;
}
const fields = (form: HTMLFormElement) => [
  ...form.querySelectorAll<HTMLInputElement>(".component-list input"),
];
const chosen = (form: HTMLFormElement) =>
  fields(form)
    .filter((el) => el.checked && !el.disabled)
    .map((el) => component(el.value));

function controls(context: ComponentContext) {
  const { getProject, getIndices, download, status, refresh, views } = context;
  const { dialog, form, confirm, alert, show } = modal(
    "components",
    "Компоненты проекта",
    `
    <div class="row segments" id="component-modes">
      <button id="component-import" type="button">Импорт</button>
      <button id="component-export" type="button">Экспорт JSON</button>
      <button id="component-txt" type="button">Экспорт TXT</button>
    </div>
    ${picker("component-file", ".json,.txt,.vox,.vbox")}
    <div id="component-options">
      <div id="component-checks">
        <div class="section-heading"><h3>Компоненты</h3><button type="button" class="flat" id="component-all"></button></div>
        ${choices(keys)}
      </div>
      <label>MagicaVoxel<select id="component-profile"></select></label>
      <label>Набор<select id="component-preset"></select></label>
      <label>Имя набора<input type="text" maxlength="64" id="component-name"></label>
      ${input("component-selected", "Только выбранные цвета ")}
      ${input("component-nearest", "Подобрать по ближайшему RGB")}
      <label>Камеры<select id="component-camera"></select></label>
      <label>Записать в<select id="component-slot"></select></label>
      <p class="hint" id="component-detail"></p>
    </div>
    <p class="component-warnings" id="component-warnings"></p>`,
    "Применить",
  );
  const run = componentJob(dialog, getProject);
  const selected = field("component-selected"),
    nearest = field("component-nearest");
  const store = shaderPresets(context, () => open(true));
  const all = $("component-all");
  const camera = select("component-camera"),
    slot = select("component-slot");
  const profile = select("component-profile"),
    preset = select("component-preset"),
    presetName = field("component-name");
  for (const [key, tag] of Object.entries(nativeProfiles)) {
    const label = key === "shaderPresets" ? "Аргументы" : labels[component(key)];
    profile.add(new Option(label + " · " + tag, key));
  }
  for (let i = 0; i < 10; i++) slot.add(new Option("Вид " + (i + 1), String(i)));
  let importing = false,
    native = false,
    shaderOnly = false,
    importingArgs = false;
  let bundle: ComponentBundle | undefined,
    target: Project | undefined,
    requested: ComponentKey | undefined;
  const selection = () => (native ? [nativeKey(profile.value)] : chosen(form));

  function sync() {
    if (!target) return;
    const list = selection();
    const color = list.some((k) => k === "palette" || k === "materials");
    parent(selected).hidden = !color;
    parent(nearest).hidden = !color || !importing || !(bundle?.palette || bundle?.reference);
    parent(preset).hidden = !native || !list.includes("shaderPresets");
    parent(presetName).hidden = !importingArgs || !list.includes("shaderPresets");
    parent(camera).hidden = !list.includes("cameras");
    parent(slot).hidden = parent(camera).hidden || ["all", "merge"].includes(camera.value);
    const indices = getIndices();
    required(parent(selected).lastChild).textContent = "Только выбранные цвета · " + indices.length;
    const detail: string[] = [];
    alert.textContent = "";
    if (color && importing && bundle) {
      try {
        if (parent(nearest).hidden && nearest.checked)
          detail.push("В файле нет цветов RGB. Сопоставление по индексам.");
        const pairs = matches(
          target.doc.palette,
          bundle.palette ?? bundle.reference,
          selected.checked ? indices : undefined,
          !parent(nearest).hidden && nearest.checked,
          bundle.materials,
        );
        detail.push(
          "Из файла в проект · " +
            pairs
              .slice(0, 4)
              .map((p) => p.from + " → " + p.to)
              .join(", ") +
            (pairs.length > 4 ? "…" : ""),
        );
        if (list.includes("materials")) {
          const reset = pairs.filter(({ from }) => !bundle?.materials?.[from]).length;
          if (reset) detail.push("Сброс до матового материала · " + reset + " из " + pairs.length);
        }
      } catch (e) {
        alert.textContent = errorText(e);
      }
    }
    if (importing) {
      const replace = (["render", "cameras", "notes"] as const).filter(
        (k) => list.includes(k) && (k !== "cameras" || camera.value === "all"),
      );
      if (replace.length) detail.push("Заменить целиком · " + replace.map((k) => labels[k]).join(", "));
      if (list.includes("cameras") && camera.value === "merge")
        detail.push("Заменятся только ячейки камер из файла.");
      if (list.includes("shaderPresets")) {
        detail.push("Одноимённые наборы заменятся. Запуска шейдера не будет.");
        if (!parent(presetName).hidden && !presetName.value.trim())
          alert.textContent = "Введите имя набора.";
      }
    } else if (native) {
      detail.push(nativeHints[nativeKey(profile.value)]);
      if (profile.value === "render") {
        const s = target.doc.render;
        if (s.shape && s.shape !== "cube") detail.push("TXT передаёт размер ячейки без её формы.");
        if (s.bloomAspect !== undefined && s.bloomAspect < 1)
          detail.push("Узкий ореол в TXT станет круглым.");
        if (s.bloomEnabled === false) detail.push("TXT сохраняет силу свечения без флага отключения.");
        if (detail.length > 1) detail.push("Чтобы сохранить все настройки, выберите JSON или VBOX.");
      }
      if (!parent(preset).hidden) {
        const values = store.presets[preset.selectedIndex]?.values;
        if (values?.length) detail.push("Аргументы · " + values.join(", "));
        else alert.textContent = "Сохраните набор с аргументами в редакторе шейдера (C).";
      }
      if (profile.value === "cameras" && camera.value === "all" && camera.options.length === 2)
        alert.textContent = "Нет записанных камер. Выберите текущий ракурс.";
    } else detail.push("Текстовый файл с выбранными настройками. Код шейдеров не включается.");
    $("component-detail").textContent = detail.join("\n");
    all.textContent = list.length ? "Снять выбор" : "Выбрать все";
    confirm.disabled = !list.length || !!alert.textContent || (importing && !bundle);
  }
  function populate(warnings: string[] = [], tag?: string) {
    if (!target) return;
    importingArgs = tag === "arg";
    $("component-warnings").textContent = warnings.join("\n");
    $("component-options").hidden = importing && !bundle;
    $("component-checks").hidden = native;
    parent(profile).hidden = !native;
    const source = importing ? bundle : { ...target.doc.snapshot(), shaderPresets: store.presets };
    preset.replaceChildren(...store.presets.map((p) => new Option(p.name, p.name)));
    presetName.value = bundle?.shaderPresets?.[0]?.name ?? "";
    camera.replaceChildren(new Option(importing ? "Заменить все" : "Все записанные", "all"));
    if (!importing) camera.add(new Option("Текущий ракурс", "live"));
    else if (Object.keys(source?.cameras ?? {}).length)
      camera.add(new Option("Объединить по ячейкам", "merge"));
    for (const id of Object.keys(source?.cameras ?? {})) camera.add(new Option("Вид " + (+id + 1), id));
    if (native && camera.options.length === 2) camera.value = "live";
    slot.value = select("slot").value;
    for (const el of fields(form)) {
      const key = component(el.value);
      const value = source?.[key],
        count = value ? Object.keys(value).length : 0;
      el.disabled = value === undefined || (key === "shaderPresets" && !count);
      el.checked = !el.disabled && (!requested || key === requested);
      parent(el).hidden = shaderOnly && key !== "shaderPresets";
      const n =
        key === "palette" && !importing
          ? 255
          : key === "materials" && !importing
            ? Object.values(target.doc.materials).filter(Boolean).length
            : count;
      query(parent(el), "small").textContent = el.disabled ? "—" : String(n);
    }
    sync();
    if (shaderOnly && bundle && !bundle.shaderPresets?.length)
      alert.textContent = "В файле нет наборов аргументов.";
    else if (requested && bundle && !chosen(form).length)
      alert.textContent = "В файле нет компонента «" + labels[requested] + "».";
  }
  const resetFile = bindPicker(dialog, "component-file", async (file) => {
    bundle = undefined;
    populate();
    await run("Чтение компонентов…", async ({ process }) => {
      const options = {
        size: required(required(target).state.models.values().next().value).size,
        name: baseName(file.name),
      };
      const result = await process({ task: "read", file, options });
      bundle = result.bundle;
      populate(result.warnings, result.profile);
    });
    confirm.disabled = !bundle || !chosen(form).length || !!alert.textContent;
  });
  function mode(value: "import" | "export" | "txt") {
    importing = value === "import";
    native = value === "txt";
    const preferences = filePreferences(required(target));
    selected.checked = importing && preferences.import_pal_sel;
    nearest.checked = importing && preferences.import_match;
    for (const button of $("component-modes").children)
      button.setAttribute("aria-pressed", String(button.id === "component-" + value));
    $("component-modes").hidden = shaderOnly;
    parent($("component-file")).hidden = !importing;
    confirm.textContent = importing ? "Применить" : native ? "Скачать TXT" : "Скачать JSON";
    bundle = undefined;
    resetFile();
    populate();
  }
  function open(only = false, key?: ComponentKey, exporting = false) {
    shaderOnly = only;
    requested = only ? "shaderPresets" : key;
    if (key) profile.value = key;
    target = getProject();
    mode(exporting ? "txt" : "import");
    show();
  }
  all.onclick = () => {
    const check = !chosen(form).length;
    for (const el of fields(form)) el.checked = check && !el.disabled && !parent(el).hidden;
    sync();
  };
  $("component-import").onclick = () => mode("import");
  $("component-export").onclick = () => mode("export");
  $("component-txt").onclick = () => mode("txt");
  presetName.oninput = sync;
  form.onchange = (e) => {
    if (!(e.target instanceof HTMLInputElement) || e.target.type !== "file") sync();
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    try {
      if (!target || target !== getProject()) throw Error("Проект изменился. Откройте диалог снова.");
      const indices = selected.checked ? getIndices() : undefined;
      const list = selection();
      function applyCamera(source: Pick<ComponentBundle, "cameras">, project: Project) {
        if (!list.includes("cameras") || camera.value === "all") return;
        const slots = importing ? project.doc.cameras : {};
        if (camera.value === "merge") source.cameras = { ...slots, ...source.cameras };
        else {
          const view = camera.value === "live" ? views.snapshot() : source.cameras?.[camera.value];
          source.cameras = { ...slots, [slot.value]: required(view, "ракурс камеры") };
        }
      }
      if (importing) {
        const source = { ...required(bundle) };
        applyCamera(source, target);
        if (!parent(presetName).hidden)
          source.shaderPresets = [
            { ...required(source.shaderPresets?.[0]), name: presetName.value.trim() },
          ];
        const command = componentCommand(target, store, source, list, {
          ...(indices && { indices }),
          nearest: !parent(nearest).hidden && nearest.checked,
        });
        const changed = target.execute(command);
        if (!parent(selected).hidden)
          rememberFilePreferences(target, {
            import_pal_sel: selected.checked,
            ...(!parent(nearest).hidden && { import_match: nearest.checked }),
          });
        if (changed || !parent(selected).hidden) refresh();
        status(
          changed ? "Компоненты обновлены. Действие можно отменить." : "Компоненты не изменились.",
        );
        if (shaderOnly) {
          select("preset-list").value = required(source.shaderPresets?.[0]).name;
          $("fx-log").textContent = "Набор добавлен. Нажмите «Подставить» для переноса значений.";
        }
      } else {
        const source = { ...target.doc.snapshot(), shaderPresets: store.presets };
        applyCamera(source, target);
        if (native) {
          const key = nativeKey(profile.value);
          if (key === "shaderPresets") source.shaderPresets = [store.presets[preset.selectedIndex]];
          const value = encodeNativeSettings(source, key, indices);
          download(
            value,
            currentName() + "-" + nativeProfiles[key] + ".txt",
            "text/plain;charset=utf-8",
          );
          status("Настройки MagicaVoxel переданы для скачивания.");
        } else {
          const value = encodeComponents(source, list, indices);
          download(
            value,
            currentName() + "-" + (list.length === 1 ? list[0] : "components") + ".json",
            "application/json",
          );
          status("Настройки переданы для скачивания.");
        }
      }
      dialog.close();
    } catch (error) {
      alert.textContent = errorText(error);
    }
  };
  dialog.addEventListener("close", () => {
    if (!dialog.open) bundle = target = undefined;
  });
  bindFileAction("component-open", () => open());
  bindFileAction("component-save", () => {
    open();
    mode("export");
  });
  return {
    store,
    openComponent: (key: ComponentKey, exporting = false) => open(false, key, exporting),
  };
}

function exportProfile({ getProject, download, status }: ComponentContext) {
  const { dialog, form, confirm, show } = modal(
    "vox-profile-dialog",
    "Экспорт VOX 200",
    `
    <label>Область
      <select id="vox-scope">
        <option value="scene">Вся сцена</option>
        <option value="selected">Выбранные объекты</option>
        <option value="model">Локальная модель</option>
        <option value="mask">Выделенные воксели</option>
      </select>
    </label>
    ${input("vox-local", "В локальных координатах · ZIP")}
    <label>Ключи
      <select id="vox-bake">
        <option value="keys">Обычные</option>
        <option value="bake">Точные позиции</option>
      </select>
    </label>
    <h3>Записать в файл</h3>
    ${choices(resources)}
    ${input("vox-portable-fps", "Сохранить частоту кадров в заметке 32")}
    <p class="hint" id="vox-rate-hint"></p>
    <p class="hint" id="vox-detail"></p>
    <p class="component-warnings" id="vox-warnings"></p>`,
    "Скачать VOX",
  );
  const run = componentJob(dialog, getProject);
  const scope = select("vox-scope"),
    local = field("vox-local"),
    rate = field("vox-portable-fps"),
    hint = $("vox-rate-hint"),
    bake = select("vox-bake");
  rate.setAttribute("aria-describedby", hint.id);
  function sync() {
    const project = getProject();
    parent(local).hidden = !["scene", "selected"].includes(scope.value);
    const individual = !parent(local).hidden && local.checked;
    const world = !parent(local).hidden && !individual;
    confirm.textContent = individual ? "Скачать ZIP" : "Скачать VOX";
    parent(bake).hidden = !world;
    const list = chosen(form);
    const showRate =
      world && list.includes("notes") && profileAnimated(project, profileScope(scope.value));
    const conflict = rateNoteConflict(project.doc.notes);
    parent(rate).hidden = hint.hidden = !showRate;
    rate.disabled = !showRate || !!conflict;
    if (rate.disabled) rate.checked = false;
    hint.textContent =
      conflict ||
      `Метка позволит Voxelbox восстановить ${project.state.timeline.fps} к/с после сохранения в MagicaVoxel.`;
    const tips = {
      scene: "Включены скрытые объекты и все кадры.",
      selected: "Сохранятся выбранные объекты, потомки групп и преобразования родителей.",
      model: "Активная модель на текущем кадре без смещения и поворота в мире.",
      mask: "Выделение активного слоя в границах рамки на текущем кадре.",
    };
    const detail = [
      individual
        ? "ZIP с отдельными VOX для видимых непустых объектов текущего кадра. Связи, анимация, поворот и смещение в мире не сохранятся."
        : tips[profileScope(scope.value)],
    ];
    if (scope.value !== "mask") detail.push("Видимые слои внутри каждой модели объединятся.");
    if (world && bake.value === "bake")
      detail.push("Дополнительные ключи устранят расхождения округления.");
    $("vox-detail").textContent = detail.join(" ");
    const warnings: string[] = [];
    if (!list.includes("palette"))
      warnings.push("Без RGBA внешний редактор может показать другие цвета.");
    if (
      (list.includes("render") && Object.keys(project.doc.render).length) ||
      (list.includes("cameras") && Object.keys(project.doc.cameras).length)
    )
      warnings.push("Свет и кадрирование в VOX могут отличаться.");
    $("vox-warnings").textContent = warnings.join(" ");
    query(form, "[role=alert]").textContent = "";
  }
  form.onchange = sync;
  form.onsubmit = (event) => {
    event.preventDefault();
    const kind = profileScope(scope.value),
      list = chosen(form).filter((k) => k !== "shaderPresets"),
      world = ["scene", "selected"].includes(kind),
      individual = world && local.checked,
      portableFps = rate.checked && !rate.disabled;
    run("Подготовка VOX…", async ({ process, checkpoint, guard }) => {
      const project = getProject();
      const options = {
        bake: world && !individual && bake.value === "bake",
        palette: list.includes("palette"),
        portableFps,
      };
      async function encode(scene: ReturnType<typeof profileScene>) {
        const packed = await packScene(scene.data, {
          visible: true,
          ...(scene.clip && { clip: scene.clip }),
          checkpoint,
        });
        const { bytes } = await process(
          { task: "export", data: packed.data, options },
          packed.transfer,
        );
        return bytes;
      }
      if (individual) {
        const archive = await localArchive(project, kind, async (active) => ({
          data: await encode(profileScene({ doc: project.doc, active }, "model", list)),
          suffix: ".vox",
        }));
        guard();
        download(archive, currentName() + "-local.zip", "application/zip");
      } else {
        const bytes = await encode(profileScene(project, kind, list));
        guard();
        download(bytes, currentName() + "-" + kind + ".vox");
      }
      rememberFilePreferences(project, {
        ...Object.fromEntries(resources.map((key) => [resourceSettings[key], list.includes(key)])),
        ...(world && { export_sel: kind === "selected", export_local: individual }),
      });
      dialog.close();
      status(
        individual ? "Архив VOX 200 передан для скачивания." : "Файл VOX 200 передан для скачивания.",
      );
    });
  };
  // Keep a cancelled scope when returning to this form. It must not
  // affect quick exports, a new project or an explicit F1 setting.
  const openedWith = new WeakMap<Project, ReturnType<typeof filePreferences>>();
  bindFileAction("vox-profile", () => {
    const project = getProject(),
      preferences = filePreferences(project);
    if (openedWith.get(project) !== preferences)
      scope.value = preferences.export_sel ? "selected" : "scene";
    openedWith.set(project, preferences);
    local.checked = preferences.export_local;
    for (const field of fields(form)) {
      const key = field.value;
      if (hasKey(resourceSettings, key)) field.checked = preferences[resourceSettings[key]];
    }
    rate.checked = false;
    sync();
    confirm.disabled = false;
    show();
  });
}

function recover({ getProject, files, refresh, status }: ComponentContext, store: PresetStore) {
  const { dialog, form, confirm, show } = modal(
    "recover-models-dialog",
    "Восстановить из файла",
    `
    <p class="hint">Проверить модели и палитру по отдельности. Исходный файл сохранится без изменений.</p>
    ${picker("recover-models-file", ".vox,.vbox")}
    <p id="recover-summary"></p>
    <p id="recover-warnings" class="component-warnings"></p>`,
    "Открыть копию",
  );
  const run = componentJob(dialog, getProject);
  const summary = $("recover-summary"),
    warnings = $("recover-warnings");
  let result: RecoveryReply | undefined, name: string, target: Project | undefined;
  const clear = () => {
    confirm.disabled = true;
    confirm.textContent = "Открыть копию";
    summary.textContent = warnings.textContent = "";
    result = undefined;
  };
  const reset = bindPicker(dialog, "recover-models-file", async (file) => {
    clear();
    name = baseName(file.name) + translate(" — копия") + ".vbox";
    await run("Проверка моделей…", async ({ process }) => {
      result = await process({ task: "recover", file });
      if ("data" in result) {
        summary.textContent =
          "Найдено моделей · " + result.data.models.size + "\nОткрыть новый проект «" + name + "»?";
      } else {
        summary.textContent = "Найдена палитра · 255 цветов";
        confirm.textContent = "Заменить палитру";
      }
      warnings.textContent = result.warnings.join("\n");
    });
    confirm.disabled = !result;
  });
  form.onsubmit = (e) => {
    e.preventDefault();
    if (!result) return;
    run("Подготовка копии…", async ({ checkpoint, guard }) => {
      if (!target || target !== getProject()) throw Error("Проект изменился. Повторите операцию.");
      if (!result) return;
      if (!("data" in result)) {
        const changed = target.execute(componentCommand(target, store, result.bundle, ["palette"]));
        if (changed) refresh();
        status(changed ? "Палитра восстановлена. Действие можно отменить." : "Палитра не изменилась.");
        dialog.close();
        return;
      }
      const data = await unpackScene(result.data, checkpoint);
      guard();
      const next = new Project(data);
      dialog.close();
      await files.openProject(next, name, { mode: data.models.size > 1 ? "world" : "model" }, [], true);
    });
  };
  dialog.addEventListener("close", () => {
    if (!dialog.open) result = target = undefined;
  });
  bindFileAction("recover-models", () => {
    clear();
    target = getProject();
    reset();
    show();
  });
}

export function componentPanel(context: ComponentContext) {
  const style = document.createElement("link");
  style.rel = "stylesheet";
  style.href = new URL("./components.css", import.meta.url).href;
  document.head.append(style);
  const { store, openComponent } = controls(context);
  const openScene = importScenePanel(context);
  exportProfile(context);
  recover(context, store);
  return { read: store.read, write: store.write, openComponent, openScene };
}
