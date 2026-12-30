import { locale } from "./i18n/locale.ts";
import { bindFileAction } from "./file-commands.ts";
import type { EditorContext } from "./context.ts";
import type { Objects } from "../scene/objects.ts";
import type { SceneImport, ImportScope } from "../io/import-scene.ts";
import { errorText } from "../model/values.ts";
import { input, select, parent, required, query } from "./controls.ts";
export type ImportContext = EditorContext & {
  getIndices(): readonly number[];
  world?: { cancel(): void; clipboard?: Objects["clipboard"] };
};
import {
  importTarget,
  prepareSceneImport,
  chooseSceneImport,
  insertScene,
} from "../io/import-scene.ts";
import { hex } from "../model/palette.ts";
import { $, axisInputs } from "./controls.ts";
import { modal, picker, bindPicker } from "./component-dialog.ts";
import { componentJob } from "./component-job.ts";
import { filePreferences, rememberFilePreferences } from "./file-preferences.ts";

const body = `
  <p class="hint" id="scene-destination"></p>
  ${picker("scene-file", ".vox,.vbox")}
  <div id="scene-options" hidden>
    <label>Состав<select id="scene-scope">
      <option value="scene">Вся сцена</option>
      <option value="object">Объект с анимацией</option>
      <option value="model">Модель текущего кадра</option>
    </select></label>
    <label>Объект<select id="scene-member"></select></label>
    <p class="hint" id="scene-stats"></p>
    <label>Группа<input id="scene-name" type="text" required maxlength="2048"></label>
    <label>Палитра<select id="scene-policy">
      <option value="extend">Занять свободные ячейки</option>
      <option value="match">Ближайшие цвета проекта</option>
    </select></label>
    <p class="hint" id="scene-color-stats"></p>
    <details id="scene-mapping">
      <summary>Сопоставление индексов</summary>
      <div tabindex="0"><table>
        <thead><tr><th>Файл</th><th>Проект</th><th>Ячеек</th><th>Материал</th></tr></thead>
        <tbody></tbody>
      </table></div>
    </details>
    <details id="scene-placement">
      <summary>Сдвиг в мировых координатах</summary>
      <div id="scene-offset"></div>
    </details>
    <label><input type="checkbox" id="scene-range"><span></span></label>
    <p class="component-warnings" id="scene-warnings"></p>
    <label><input type="checkbox" id="scene-loss">Согласен на указанные изменения</label>
  </div>`;

function mappings(plan: SceneImport["plans"]["extend"]) {
  const rows = plan.rows.map(({ from, to, source, target, count, material }) => {
    const tr = document.createElement("tr");
    for (const [index, color] of [
      [from, source],
      [to, target],
    ]) {
      const swatch = document.createElement("span"),
        cell = tr.insertCell();
      swatch.style.backgroundColor = hex(color);
      cell.title = hex(color);
      cell.append(swatch, String(index));
    }
    tr.insertCell().textContent = count.toLocaleString(locale());
    tr.insertCell().textContent = material ? "Другой" : "Совпадает";
    return tr;
  });
  query($("scene-mapping", "details"), "tbody").replaceChildren(...rows);
}

export function importScenePanel(context: ImportContext) {
  const {
    getProject,
    getMode,
    getSession,
    setMode,
    status,
    refresh,
    resetView,
    brush,
    getIndices,
    world,
  } = context;
  const { dialog, form, show, confirm, alert } = modal(
    "import-scene-dialog",
    "Добавить сцену",
    body,
    "Добавить группу",
  );
  const run = componentJob(dialog, getProject);
  const policy = select("scene-policy"),
    name = input("scene-name"),
    stats = $("scene-stats");
  const scope = select("scene-scope"),
    member = select("scene-member");
  const mapping = $("scene-mapping", "details"),
    loss = input("scene-loss"),
    range = input("scene-range");
  const fields = axisInputs($("scene-offset"), "Сдвиг", -1048576, 1048576);
  let prepared: SceneImport | undefined, initialScope: ImportScope;
  const colorMode = () => (policy.value === "match" ? "match" : "extend");
  const currentScope = (): ImportScope =>
    scope.value === "model" || scope.value === "object" ? scope.value : "scene";
  function clear() {
    prepared = undefined;
    $("scene-options").hidden = true;
    confirm.disabled = true;
    mapping.open = $("scene-placement", "details").open = false;
    query(mapping, "tbody").replaceChildren();
    for (const field of fields) {
      field.value = "0";
      field.required = true;
    }
    loss.checked = false;
    policy.value = filePreferences(getProject()).import_match ? "match" : "extend";
    member.replaceChildren();
    scope.value = "scene";
  }
  function sync() {
    if (!prepared || alert.textContent) {
      confirm.disabled = true;
      return;
    }
    const { source, plans, target } = prepared,
      plan = plans[colorMode()];
    const details: string[] = [];
    if (source.extra) details.push("Для точных позиций добавлено ключей · " + source.extra);
    if (source.keys && source.data.timeline.fps !== target.project.state.timeline.fps)
      details.push(
        "Темп текущего проекта · " +
          target.project.state.timeline.fps +
          " кадр/с вместо " +
          source.data.timeline.fps,
      );
    if (!source.visible) details.push("В этой сцене все объекты скрыты.");
    if (source.patterns) details.push("Библиотека штампов источника не добавляется.");
    // Camera and lighting resources are never copied into the host scene.
    details.push(...source.warnings.filter((line) => !/рендера VOX|камер/i.test(line)));
    if (plan.colors) details.push("Изменятся оттенки · " + plan.colors);
    if (plan.surfaces) details.push("Изменятся материалы · " + plan.surfaces);
    if (plan.merged) details.push("Объединятся индексы · " + plan.merged);
    $("scene-color-stats").textContent =
      "Цветов в моделях · " +
      plan.rows.length +
      (plan.changed.length
        ? ". Новых ячеек в палитре · " + plan.changed.length
        : ". Палитра проекта сохранится.");
    $("scene-warnings").textContent = details.join("\n");
    parent(loss).hidden = !(plan.loss || source.materialLoss);
    mapping.hidden = !plan.rows.length;
    if (mapping.open) mappings(plan);
    confirm.disabled = !parent(loss).hidden && !loss.checked;
  }
  policy.onchange = () => {
    loss.checked = false;
    sync();
  };
  loss.onchange = sync;
  mapping.ontoggle = () => {
    if (mapping.open && prepared) mappings(prepared.plans[colorMode()]);
  };
  function scopeInfo() {
    if (!prepared) return;
    const { source } = prepared;
    parent(member).hidden = scope.value === "scene";
    stats.textContent =
      "Объектов · " +
      source.objects +
      "　Моделей · " +
      source.data.models.size +
      "　Слоёв мира · " +
      source.data.layers.length +
      "\nКлючей · " +
      source.keys +
      "　Видимых объектов · " +
      source.visible;
    range.checked = prepared.expands && !!source.keys;
    parent(range).hidden = !prepared.expands;
    required(range.nextElementSibling).textContent =
      "Расширить диапазон до " + prepared.range.start + "–" + prepared.range.end;
    loss.checked = false;
  }
  function changeScope() {
    if (!prepared) return;
    try {
      if (scope.value !== "scene" && !member.options.length) {
        const items = document.createDocumentFragment();
        for (const [i, item] of prepared.full.members.entries())
          items.append(
            new Option(
              i + 1 + " · " + item.name.slice(0, 80) + (item.visible ? "" : " · скрыт"),
              String(i),
            ),
          );
        member.append(items);
      }
      prepared = chooseSceneImport(prepared, currentScope(), Number(member.value));
      alert.textContent = "";
      scopeInfo();
      sync();
    } catch (error) {
      alert.textContent = errorText(error);
      confirm.disabled = true;
    }
  }
  scope.onchange = member.onchange = changeScope;
  const reset = bindPicker(dialog, "scene-file", async (file) => {
    clear();
    await run("Чтение сцены и проверка цветов…", async ({ process, checkpoint }) => {
      if (!/\.(vox|vbox)$/i.test(file.name)) throw Error("Выберите файл VOX или VBOX.");
      if (getSession().placement) throw Error("Сначала завершите размещение фрагмента.");
      const target = importTarget(getProject());
      const source = await process({ task: "insert", file, options: target.options });
      const protectedItems = {
        indices: getIndices(),
        stamp: brush.stamp,
        ...(brush.stampOrder && { stampOrder: brush.stampOrder }),
        objects: world?.clipboard,
      };
      prepared = await prepareSceneImport(target, source, protectedItems, checkpoint);
      name.value =
        file.name
          .replace(/\.[^.]+$/, "")
          .trim()
          .slice(0, 2048) || "Сцена";
      scope.options[2].textContent = "Модель на кадре " + source.frame;
      if (initialScope === "model") {
        scope.value = "model";
        changeScope();
      } else scopeInfo();
      $("scene-options").hidden = false;
    });
    sync();
  });
  form.onsubmit = async (event) => {
    event.preventDefault();
    if (!prepared || confirm.disabled) return;
    await run("Подготовка моделей…", async ({ checkpoint, guard }) => {
      if (!prepared) return;
      if (prepared.target.project !== getProject())
        throw Error("Проект изменился. Выберите файл заново.");
      if (getSession().placement) throw Error("Сначала завершите размещение фрагмента.");
      guard();
      const ok = await insertScene(
        prepared,
        {
          name: name.value,
          mode: colorMode(),
          expand: range.checked,
          allowLoss: loss.checked,
          offset: [fields[0].valueAsNumber, fields[1].valueAsNumber, fields[2].valueAsNumber],
        },
        checkpoint,
      );
      if (!ok) throw Error("Сцену не удалось добавить.");
      rememberFilePreferences(prepared.target.project, { import_match: policy.value === "match" });
      dialog.close();
      world?.cancel();
      if (getMode() !== "world") await setMode("world");
      else refresh();
      resetView();
      status("Добавлена группа «" + name.value.trim() + "». Действие можно отменить.");
    });
    if (dialog.open) sync();
  };
  dialog.addEventListener("close", () => {
    if (!dialog.open) clear();
  });
  function open(scope: ImportScope = "scene") {
    initialScope = scope;
    clear();
    reset();
    const project = getProject();
    const parent = project.scopeEntry?.node.name ?? "корень мира";
    $("scene-destination").textContent =
      "Новая группа · " + parent + ". Камеры и свет останутся из текущего проекта.";
    show();
    try {
      importTarget(project);
      if (getSession().placement) throw Error("Сначала завершите размещение фрагмента.");
    } catch (error) {
      alert.textContent = errorText(error);
    }
  }
  bindFileAction("import-scene", open);
  return open;
}
