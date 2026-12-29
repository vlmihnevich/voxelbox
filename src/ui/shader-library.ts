import { createShaderLibrary, type ShaderLibrary } from "../io/shader-library.ts";
import { $ as byId, required } from "./controls.ts";
import { errorText, hasKey } from "../model/values.ts";
import { promptDialog } from "./dialogs.ts";

export function effectElement(id: string): HTMLElement;
export function effectElement<K extends keyof HTMLElementTagNameMap>(
  id: string,
  tag: K,
): HTMLElementTagNameMap[K];
export function effectElement(id: string, tag?: keyof HTMLElementTagNameMap) {
  return tag ? byId("fx-" + id, tag) : byId("fx-" + id);
}
type Draft = { code: string; args: string[]; iterations: string };
export type ShaderSource = {
  code: string;
  args?: readonly (number | string)[];
  iterations?: number | string;
};
type Examples = Record<"wave" | "shift" | "highlight" | "torus", string>;

// The console and the dialog share one catalogue, independent of the scene.
let catalogue: ShaderLibrary | undefined;
export const shaderLibrary = () => (catalogue ??= createShaderLibrary());
export const shaderToken = (name: string) => (name.includes(" ") ? '"' + name + '"' : name);

export const libraryTemplate = `
  <div class="row" id="fx-library">
    <select id="fx-example" aria-label="Библиотека шейдеров">
      <button type="button"><selectedcontent></selectedcontent></button>
      <optgroup label="Встроенные">
        <option value="wave">Волна</option><option value="torus">Тор</option>
        <option value="shift">Сдвиг по Z</option><option value="highlight">Верхние грани</option>
      </optgroup>
      <optgroup label="Мои шейдеры" id="fx-local"></optgroup>
    </select>
    <button id="fx-load" title="Добавить один или несколько шейдеров .txt и .glsl">Файлы…</button>
    <input hidden type="file" multiple id="fx-file" accept=".txt,.glsl">
    <button id="fx-folder" title="Добавить шейдеры с именами вложенных папок">Папка…</button>
    <input hidden type="file" multiple webkitdirectory id="fx-directory">
    <button id="fx-save" title="Скачать текст в файл .glsl">Скачать код</button>
  </div>
  <div class="row" id="fx-library-actions">
    <code id="fx-command" title="Команда для консоли F1"></code>
    <button id="fx-reset" class="flat" hidden>Сбросить</button>
    <button id="fx-store">В библиотеку…</button>
    <button id="fx-rename" hidden>Переименовать…</button>
    <button id="fx-delete" aria-label="Удалить шейдер" hidden>Удалить</button>
  </div>
  <p class="hint" id="fx-storage" role="status"></p>
  <p class="hint" id="fx-library-log" role="status"></p>`;

function askName(name: string, rename: boolean) {
  return promptDialog(
    rename ? "Переименовать шейдер" : "Сохранить в библиотеку",
    "Укажите имя или набор/имя. " +
      (rename
        ? "Команда xs изменится."
        : "Код, аргументы и повторы останутся в этом браузере отдельно от проекта."),
    [
      ["save", rename ? "Переименовать" : "Сохранить", "primary"],
      ["cancel", "Отмена"],
    ],
    (form) => {
      const input = document.createElement("input");
      input.required = true;
      input.maxLength = 128;
      input.value = name;
      input.placeholder = "Например, Рельеф/Холмы";
      input.style.width = "100%";
      input.setAttribute("aria-label", "Имя шейдера");
      form.append(input);
      return () => input.value.trim();
    },
  );
}

export function libraryControls(
  $: typeof effectElement,
  examples: Examples,
  source: (item: ShaderSource) => void,
) {
  const list = $("example", "select");
  const drafts = new Map<string, Draft>();
  let current = "wave",
    original: Draft,
    revision = 0;
  const fields = () => [...$("args").querySelectorAll("input")];
  const snapshot = () => ({
    code: $("code", "textarea").value,
    args: fields().map((f) => f.value),
    iterations: $("passes", "input").value,
  });
  const report = (text: string) => {
    $("library-log").textContent = text;
    $("storage").textContent = shaderLibrary().warning;
  };
  function mark(option: HTMLOptionElement) {
    const label = option.text.replace(/^• /, "");
    const marked = (drafts.has(option.value) ? "• " : "") + label;
    if (option.text !== marked) option.text = marked;
  }

  // Preserve even incomplete input. Validate numeric fields only on explicit save/run.
  function remember() {
    const draft = snapshot();
    const dirty =
      draft.code !== original.code ||
      draft.iterations !== original.iterations ||
      draft.args.join(",") !== original.args.join(",");
    if (dirty) drafts.set(current, draft);
    else drafts.delete(current);
    if (list.value === current) mark(list.selectedOptions[0]);
    const local = !Object.hasOwn(examples, current);
    list.title = current;
    $("command").textContent = dirty ? "Черновик · xs" : "xs " + shaderToken(current);
    $("command").title =
      "F1 · xs запускает текущий код с полями редактора. " +
      "Команда xs " +
      shaderToken(current) +
      " запускает исходную версию.";
    $("reset").hidden = !dirty;
    $("rename").hidden = $("delete", "button").hidden = !local;
    $("delete", "button").disabled = dirty;
    $("delete", "button").title = dirty
      ? "Сначала сохраните или сбросьте черновик"
      : "Удалить из библиотеки";
    $("store").textContent = local ? "Сохранить…" : "В библиотеку…";
  }

  function refresh() {
    const names = shaderLibrary().names();
    $("local").hidden = !names.length;
    $("local").replaceChildren(...names.map((name) => new Option(name, name)));
    for (const option of list.options) mark(option);
    list.value = current;
    list.title = current;
    remember();
    report("");
  }

  function load(name: string) {
    revision++;
    current = name;
    const item = shaderLibrary().get(name);
    source(item ?? { code: hasKey(examples, name) ? examples[name] : examples.wave });
    original = snapshot();
    const draft = drafts.get(name);
    if (draft) source(draft);
    refresh();
  }
  source({ code: examples.wave });
  original = snapshot();
  list.onchange = () => {
    remember();
    load(list.value);
  };
  $("dialog", "dialog").addEventListener("input", (event) => {
    if (
      event.target instanceof Element &&
      event.target.matches("#fx-code, #fx-passes, #fx-args input")
    ) {
      revision++;
      remember();
      report("");
    }
  });
  $("reset").onclick = async () => {
    revision++;
    if (
      await promptDialog("Сбросить черновик?", "Вернутся исходный код, аргументы и повторы.", [
        ["cancel", "Отмена"],
        ["reset", "Сбросить"],
      ])
    ) {
      drafts.delete(current);
      load(current);
    }
  };

  async function save(rename: boolean) {
    revision++;
    remember();
    const library = shaderLibrary();
    const selected = library.get(current);
    if (!rename) {
      for (const field of [...fields(), $("passes", "input")]) {
        field.required = true;
        if (!field.reportValidity()) return;
      }
    }
    const name = await askName(selected?.name ?? "", rename);
    if (!name) return;
    try {
      const replacing = selected && library.get(name) === selected;
      if (
        !rename &&
        replacing &&
        !(await promptDialog("Заменить шейдер?", selected.name, [
          ["cancel", "Отмена"],
          ["replace", "Заменить"],
        ]))
      )
        return;
      const data = rename
        ? required(selected)
        : {
            code: $("code", "textarea").value,
            args: fields().map((f) => f.valueAsNumber),
            iterations: $("passes", "input").valueAsNumber,
          };
      const item = library.save({ ...data, name }, rename || replacing ? selected : undefined);
      const draft = drafts.get(current);
      if (rename && draft) {
        drafts.set(item.name, draft);
      }
      if (!rename || current !== item.name) drafts.delete(current);
      load(item.name);
      report(rename ? "Имя изменено." : "Шейдер сохранён в библиотеке.");
    } catch (error) {
      report(errorText(error));
    }
  }
  $("store").onclick = () => save(false);
  $("rename").onclick = () => save(true);
  $("delete", "button").onclick = async () => {
    revision++;
    if (
      !(await promptDialog(
        "Удалить шейдер?",
        "«" + current + "» будет удалён из библиотеки этого браузера.",
        [
          ["cancel", "Отмена"],
          ["delete", "Удалить"],
        ],
      ))
    )
      return;
    try {
      shaderLibrary().remove(current);
      load("wave");
      report("Шейдер удалён из библиотеки.");
    } catch (error) {
      report(errorText(error));
    }
  };

  async function importFiles({ target }: Event) {
    if (!(target instanceof HTMLInputElement) || !target.files) return;
    const files = [...target.files];
    target.value = "";
    if (!files.length) return;
    $("load", "button").disabled = $("folder", "button").disabled = true;
    report("Чтение файлов…");
    const before = revision;
    try {
      const { added, renamed, skipped } = await shaderLibrary().importFiles(files);
      remember();
      // A delayed read must not replace edits or change a pending rename/save target.
      if ($("dialog", "dialog").open && revision === before && $("cancel").hidden) load(added[0]);
      else refresh();
      report(
        "Добавлено шейдеров · " +
          added.length +
          (renamed ? ". Совпадений имён · " + renamed + ". К новым именам добавлен номер" : "") +
          (skipped ? ". Пропущено файлов других типов · " + skipped : ""),
      );
    } catch (error) {
      report(errorText(error));
    } finally {
      $("load", "button").disabled = $("folder", "button").disabled = false;
    }
  }
  $("folder", "button").hidden = !("webkitdirectory" in $("directory", "input"));
  $("folder", "button").onclick = () => $("directory", "input").click();
  $("load", "button").onclick = () => $("file", "input").click();
  $("directory", "input").onchange = $("file", "input").onchange = importFiles;
  $("save").onclick = () => {
    const a = document.createElement("a");
    a.download = current.split("/").at(-1) + ".glsl";
    a.href = URL.createObjectURL(new Blob([$("code", "textarea").value], { type: "text/plain" }));
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  };
  return refresh;
}
