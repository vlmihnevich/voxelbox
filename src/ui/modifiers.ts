import type { EditorContext } from "./context.ts";
import { keys } from "./bindings.ts";
import { parent, required } from "./controls.ts";
import {
  effectElement as $,
  libraryControls,
  libraryTemplate,
  shaderLibrary,
  type ShaderSource,
} from "./shader-library.ts";
import { hasKey, errorText } from "../model/values.ts";
import type { VoxelVolume } from "../model/volume.ts";
import type { AxisFlags } from "../editor/brushes.ts";
import { filterActions, constrain, filterSnapshot, type FilterOptions } from "../editor/filters.ts";
import { shaderArguments, type ShaderOptions } from "../editor/filters-shader.ts";
import { readFilterResult } from "../editor/filter-messages.ts";
import { shaderNumber } from "./shader-settings.ts";

type Context = Pick<
  EditorContext,
  "getSession" | "getColor" | "getProject" | "refresh" | "status" | "brush"
> & { root: HTMLElement; getIndices: () => number[] };
type Job = "filter" | "generate" | "shader" | "repeat" | "console";
type Resolve = (message: string) => void;
type Active = { worker: Worker; timer: number; resolve: Resolve | undefined; type: Job };

function actionName(id: "filter" | "generator") {
  const value = $(id, "select").value;
  return required(filterActions.find((name) => name === value));
}
function operation() {
  const value = $("operation", "select").value;
  if (value === "add" || value === "erase" || value === "paint" || value === "replace") return value;
  throw Error("Неизвестная операция.");
}

const examples = {
  wave: `// arg : { name='Волны' var='waves' range='1 12' value='3' }
float map(vec3 v) {
  vec3 uv = v / iVolumeSize;
  float h = 0.44 + 0.13 * sin(uv.x * waves * 6.283)
                 + 0.09 * cos(uv.y * waves * 6.283);
  if (abs(uv.z - h) < 0.65 / iVolumeSize.z)
    return iColorIndex;
  return voxel(v);
}`,
  torus: `// arg : { name='Толщина' var='tube' range='1 24' value='3' }
float map(vec3 v) {
  vec3 p = v - iVolumeSize * 0.5;
  float radius = min(iVolumeSize.x, iVolumeSize.y) * 0.31;
  float distanceToRing = length(vec2(length(p.xy)-radius, p.z));
  return distanceToRing < tube ? iColorIndex : voxel(v);
}`,
  shift: `float map(vec3 v) {
  return voxel(v - vec3(0.0, 0.0, 1.0));
}`,
  highlight: `float map(vec3 v) {
  float old = voxel(v);
  if (old == 0.0) return 0.0;
  float above = voxel(v + vec3(0.0, 0.0, 1.0));
  return above == 0.0 ? iColorIndex : old;
}`,
};

const template = `
<h2>Операции со слоем</h2>
<label class="row" id="fx-mask-row">Маска
  <select id="fx-mask"><option value="inside">Внутри</option><option value="outside">Снаружи</option><option value="off">Весь слой</option></select>
</label>
<details id="fx-filters">
  <summary>Фильтры</summary>
  <select id="fx-filter" aria-label="Фильтр">
    <option value="shell">Оболочка</option>
    <option value="hull">Оставить внешние грани</option>
    <option value="seal">Заполнить полости</option>
    <option value="dilate">Нарастить</option>
    <option value="erode">Эрозия</option>
    <option value="smooth">Сгладить</option>
    <option value="clean">Убрать одиночные</option>
  </select>
  <label class="row" id="fx-steps-row"><span>Толщина</span><input type="number" id="fx-steps" min="1" max="32" value="1"></label>
  <button data-fx="filter">Применить фильтр</button>
</details>
<details id="fx-generators">
  <summary>Генераторы</summary>
  <select id="fx-generator" aria-label="Генератор">
    <option value="terrain">Рельеф</option><option value="noise">Шум</option><option value="checker">Шахматный узор</option>
    <option value="maze">Лабиринт</option><option value="perlin">Шум Перлина</option>
  </select>
  <label class="row">Действие<select id="fx-operation">
    <option value="add">Добавить</option><option value="paint">Покрасить</option>
    <option value="erase">Стереть</option><option value="replace">Заменить</option>
  </select></label>
  <label class="row">Масштаб<input type="number" id="fx-scale" min="1" max="256" value="6"></label>
  <label class="row" id="fx-amount-row"><span>Высота, %</span><input type="number" id="fx-amount" min="0" max="100" value="60"></label>
  <label class="row" id="fx-seed-row">Зерно<input type="number" id="fx-seed" min="0" max="999999" value="12"></label>
  <button data-fx="generate">Создать</button>
</details>
<details id="fx-shaders">
  <summary>Воксельный шейдер</summary>
  <button id="fx-open">Открыть редактор GLSL</button>
  <button data-fx="repeat">Повторить шейдер</button>
</details>
<p id="fx-feedback" class="hint" role="status"></p>
<button id="fx-stop" hidden>Остановить</button>
<dialog id="fx-dialog" aria-labelledby="fx-title">
  <div class="section-heading">
    <h2 id="fx-title">Воксельный шейдер</h2>
    <button id="fx-close">Закрыть</button>
  </div>
  ${libraryTemplate}
  <textarea id="fx-code" aria-label="Исходный код GLSL" spellcheck="false" autocapitalize="off" autocomplete="off" maxlength="65536"></textarea>
  <div id="fx-args"></div>
  <details>
    <summary>Параметры GLSL ES 3.00</summary>
    <p class="hint"><code>float map(vec3 v)</code> получает центр ячейки и возвращает индекс 0–255. Ноль очищает ячейку. <code>voxel(v)</code> читает значение до прохода.</p>
    <p class="hint">Доступны <code>iVolumeSize</code>, <code>iColorIndex</code>, <code>iMirror</code>, <code>iIter</code>, <code>iRand</code>, <code>iFrame</code>, <code>iNumFrames</code> и <code>iArgs[0…15]</code>. <code>i_axis</code> передаёт оси кисти, <code>i_origin</code> хранит начало области «На сцене». Палитра читается через <code>palette(k)</code> и <code>color_sel(k)</code>.</p>
  </details>
  <p class="hint" role="status" id="fx-log"></p>
  <div class="row">
    <label>Повторы <input type="number" id="fx-passes" min="1" max="64" value="1" title="F1 · set xs_iter · от 1 до 64"></label>
    <button id="fx-cancel" hidden>Остановить</button>
    <button data-fx="shader" class="primary" title="Ctrl/⌘ + Enter">Применить</button>
  </div>
</dialog>`;

function shaderEditor(run: (type: "shader") => void, stop: () => void) {
  const dialog = $("dialog", "dialog"),
    code = $("code", "textarea");
  let metadata: string[] = [];
  function parameters() {
    const args = shaderArguments(code.value);
    // Raw iArgs can occur alongside named parameters. Retain the declared
    // fields and make any additional indexed values editable too.
    let count = args.length;
    for (const match of code.value.matchAll(/\bi_?args\s*\[\s*(?:(\d+)\s*\])?/gi)) {
      if (!args.length || !match[1]) {
        count = 16;
        break;
      }
      count = Math.max(count, Math.min(16, Number(match[1]) + 1));
    }
    for (let i = args.length; i < count; i++)
      args.push({ label: "iArgs[" + i + "]", value: 0, step: "any" });
    const next = args.map((arg) => JSON.stringify(arg));
    if (next.length === metadata.length && next.every((key, i) => metadata[i] === key)) return;
    $("args").replaceChildren(
      ...args.map((arg, i) => {
        if (metadata[i] === next[i]) return $("args").children[i];
        const label = document.createElement("label"),
          field = document.createElement("input");
        label.textContent = arg.label;
        field.type = "number";
        field.value = String(arg.value);
        field.step = String(arg.step);
        if (arg.min !== undefined) field.min = String(arg.min);
        if (arg.max !== undefined) field.max = String(arg.max);
        field.title =
          "F1 · set xs_arg_" +
          i +
          (field.min ? " · от " + field.min + " до " + field.max : "") +
          (field.step === "any" ? "" : " · шаг " + field.step);
        label.append(field);
        return label;
      }),
    );
    metadata = next;
  }
  function source({ code: text, args = [], iterations = 1 }: ShaderSource) {
    code.value = text;
    $("passes", "input").value = String(iterations);
    $("log").textContent = "";
    metadata = [];
    $("args").replaceChildren();
    parameters();
    $("args")
      .querySelectorAll("input")
      .forEach((field, i) => {
        if (args[i] !== undefined) field.value = String(args[i]);
      });
  }
  code.oninput = parameters;
  const refreshLibrary = libraryControls($, examples, source);
  $("open", "button").onclick = () => {
    // Leave a running preview through its own editor shortcut before changing source.
    if (document.body.classList.contains("shader-active"))
      return required(document.getElementById("shader-code")).click();
    refreshLibrary();
    dialog.showModal();
  };
  $("close").onclick = () => {
    stop();
    dialog.close();
  };
  dialog.oncancel = stop;
  dialog.onclose = () => {
    if (!dialog.open) stop();
  };
  dialog.onkeydown = (event) => {
    event.stopPropagation();
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
      run("shader");
    }
  };
}

export function modifiers({
  root,
  getSession,
  getColor,
  getIndices,
  getProject,
  refresh,
  status,
  brush,
}: Context) {
  const style = document.createElement("link");
  style.rel = "stylesheet";
  style.href = new URL("./modifiers.css", import.meta.url).href;
  document.head.append(style);
  root.innerHTML = template;

  const buttons = [...root.querySelectorAll<HTMLButtonElement>("[data-fx]")];
  let active: Active | null = null,
    lastShader: ShaderOptions | null = null;
  const shaderInputs = () => ({
    args: [...$("args").querySelectorAll("input")],
    iterations: $("passes", "input"),
  });
  function options(type: "shader"): ShaderOptions;
  function options(type: Job): ShaderOptions | FilterOptions;
  function options(type: Job): ShaderOptions | FilterOptions {
    const common: { color: number; mirror: AxisFlags; axes: AxisFlags } = {
      color: getColor(),
      mirror: [...brush.mirror],
      axes: [...(brush.axes ?? [false, false, false])],
    };
    if (type === "filter")
      return {
        ...common,
        action: actionName("filter"),
        neighbors: keys.profile === "magic" ? 26 : 6,
        iterations: $("steps-row").hidden ? 1 : $("steps", "input").valueAsNumber,
      };
    if (type === "generate")
      return {
        ...common,
        action: actionName("generator"),
        operation: operation(),
        scale: $("scale", "input").valueAsNumber,
        amount: $("amount", "input").valueAsNumber,
        seed: $("seed", "input").valueAsNumber,
      };
    if (type === "repeat") return { ...required(lastShader), ...common };
    const { args, iterations } = shaderInputs();
    return {
      ...common,
      action: "shader",
      iterations: iterations.valueAsNumber,
      code: $("code", "textarea").value,
      args: args.map((el) => el.valueAsNumber),
    };
  }
  function render() {
    const s = getSession(),
      action = $("filter", "select").value,
      generator = $("generator", "select").value;
    $("steps-row").hidden = ["seal", "clean", "hull"].includes(action);
    required($("steps-row").firstElementChild).textContent = action === "shell" ? "Толщина" : "Повторы";
    $("amount-row").hidden = $("seed-row").hidden = generator === "checker";
    parent($("scale", "input")).hidden = generator === "maze";
    required($("amount-row").firstElementChild).textContent = ["terrain", "maze"].includes(generator)
      ? "Высота, %"
      : "Плотность, %";
    $("mask-row").hidden = !s.selection;
    $("mask", "select").value = brush.mask;
    for (const button of buttons) {
      button.disabled =
        !s.editable ||
        !!s.placement ||
        !!active ||
        s.inStroke ||
        (button.dataset.fx === "repeat" && !lastShader);
    }
    $("open", "button").disabled = !!active;
    $("cancel").hidden = $("stop").hidden = !active;
  }
  function notify(message: string) {
    if ($("dialog", "dialog").open) $("log").textContent = message;
    $("feedback").textContent = message;
    status(message.split("\n")[0]);
  }
  function finish(message: string) {
    if (active) {
      active.resolve?.(message);
      clearTimeout(active.timer);
      active.worker.terminate();
      active = null;
    }
    notify(message);
    refresh();
    render();
  }
  function stop() {
    if (active) finish("Операция отменена.");
  }
  function run(
    type: Job,
    custom?: FilterOptions | ShaderOptions,
    resolve?: Resolve,
    previous?: VoxelVolume,
  ) {
    if (active || !getSession().editable || getSession().placement || getSession().inStroke)
      return resolve?.("Слой недоступен для редактирования или расчёт уже запущен.");
    const group = {
      filter: "filters",
      generate: "generators",
      shader: "dialog",
      console: null,
      repeat: null,
    }[type];
    if (group)
      for (const input of $(group).querySelectorAll<HTMLInputElement>("input[type=number]")) {
        if (input.closest("[hidden]")) continue;
        input.required = true;
        if (!input.reportValidity()) return;
      }
    try {
      const config = custom ?? options(type),
        snapshot = filterSnapshot(getSession(), brush.mask);
      const project = getProject?.();
      const revision = project?.doc.revision;
      // xs -prev reads another frame but commits a delta against this one.
      // Keep the destination and its mask on the main thread during the run.
      const destination = previous && snapshot.data.source;
      if (previous && destination) {
        const [w, h] = snapshot.data.size;
        const source = new Uint8Array(destination.length);
        previous.forEach((x, y, z, i) => {
          source[x + w * (y + h * z)] = i;
        });
        snapshot.data.source = source;
      }
      if (config.action === "shader")
        Object.assign(config, {
          palette: getSession().doc.palette,
          indices: getIndices?.() ?? [getColor()],
          frame: project?.doc.frame ?? 0,
          frameCount: project ? project.state.timeline.end - project.state.timeline.start + 1 : 1,
        });
      const worker = new Worker(new URL("../editor/filters-worker.ts", import.meta.url), {
        type: "module",
      });
      const timer = window.setTimeout(
        () => finish("Превышено время расчёта. Модель сохранена без изменений."),
        15000,
      );
      active = { worker, timer, resolve, type };
      worker.onmessage = (event: MessageEvent<unknown>) => {
        if (worker !== active?.worker) return;
        try {
          const data = readFilterResult(event.data);
          if (
            config.action === "shader" &&
            project &&
            (project !== getProject() ||
              project.doc.frame !== config.frame ||
              (previous && revision !== project.doc.revision))
          )
            throw Error("Кадр или проект изменился. Запустите шейдер повторно.");
          if (destination) constrain(data.after, destination, snapshot.data.mask);
          const changed = snapshot.commit(getSession(), destination ?? data.before, data.after);
          if (config.action === "shader") lastShader = config;
          if (changed && $("dialog", "dialog").open) $("dialog", "dialog").close();
          finish(changed ? "Применено к слою «" + getSession().active.name + "»." : "Изменений нет.");
        } catch (error) {
          finish(errorText(error));
        }
      };
      worker.onerror = (error) => {
        if (worker === active?.worker) finish(error.message || "Не удалось запустить расчёт.");
      };
      const { data } = snapshot;
      worker.postMessage(
        { data, options: config },
        data.mask && !previous ? [data.source.buffer, data.mask.buffer] : [data.source.buffer],
      );
      notify("Идёт расчёт…");
      render();
    } catch (error) {
      resolve?.(errorText(error));
      finish(errorText(error));
    }
  }
  // A dialog close event is queued. A subsequent F1 command may have already
  // started by then, so cancel only work belonging to the closed dialog.
  shaderEditor(run, () => {
    if (active?.type === "shader" && !$("dialog", "dialog").open) stop();
  });
  document.body.append($("dialog", "dialog"));
  $("cancel").onclick = $("stop").onclick = stop;
  $("filter", "select").onchange = $("generator", "select").onchange = render;
  $("mask", "select").onchange = () => {
    const mode = $("mask", "select").value;
    if (mode === "inside" || mode === "outside" || mode === "off") brush.mask = mode;
    refresh();
  };
  for (const button of buttons)
    button.onclick = () => {
      const type = button.dataset.fx;
      if (type === "filter" || type === "shader" || type === "generate" || type === "repeat") run(type);
    };
  render();
  function shader(name: string, args: readonly number[], iterations?: number, previous?: VoxelVolume) {
    const current = options("shader");
    if (name === "custom") {
      const fields = shaderInputs();
      if (iterations === undefined) shaderNumber(fields.iterations, "xs_iter");
      fields.args.forEach((field, i) => shaderNumber(field, "xs_arg_" + i, args[i]));
    }
    const item: { code: string; args?: readonly number[]; iterations?: number } | undefined =
      name === "custom"
        ? current
        : hasKey(examples, name)
          ? { code: examples[name] }
          : shaderLibrary().get(name);
    if (!item) throw new Error("Шейдер не найден в библиотеке.");
    const { code } = item;
    const values = item.args?.length ? [...item.args] : shaderArguments(code).map((arg) => arg.value);
    args.forEach((value, i) => {
      values[i] = value;
    });
    return new Promise<string>((resolve) =>
      run(
        "console",
        { ...current, code, iterations: iterations ?? item.iterations ?? 1, args: values },
        resolve,
        previous,
      ),
    );
  }
  const filter = (config: FilterOptions) =>
    new Promise<string>((resolve) => run("console", config, resolve));
  return { render, shader, shaderInputs, filter, stop, liveOptions: () => options("shader") };
}
