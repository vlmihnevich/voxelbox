import type { ShaderPreset } from "../io/component-settings.ts";
import { errorText } from "../model/values.ts";
import type { EditorContext } from "./context.ts";
import { presets, mergePresets, encodeComponents } from "../io/component-settings.ts";
import { encodeNativeSettings } from "../io/native-settings.ts";
import { propertyChange } from "../editor/history.ts";
import { promptDialog } from "./dialogs.ts";
import { $, input, button, parent } from "./controls.ts";

// The editor owns source and live inputs. Presets belong to a single project.
// Applying values is a separate, explicit operation from editing the library.
export function shaderPresets(
  { getProject, refresh, download, status }: EditorContext,
  importArgs: () => void,
) {
  const row = document.createElement("div");
  row.id = "component-presets";
  row.innerHTML = `
    <div class="row">
      <select id="preset-list" aria-label="Наборы аргументов"></select>
      <button id="preset-load">Подставить</button>
      <button id="preset-delete">Удалить</button>
    </div>
    <div class="row">
      <button id="preset-save">Запомнить…</button>
      <button id="preset-import">Импорт аргументов…</button>
      <button id="preset-export">Скачать аргументы</button>
      <button id="preset-txt" title="Скачать текущие аргументы без повторов">TXT MagicaVoxel</button>
    </div>`;
  $("fx-args").after(row);
  const list = $("preset-list", "select");
  let saved: ShaderPreset[] = [];
  function select(name?: string) {
    list.replaceChildren(...saved.map((p) => new Option(p.name, p.name)));
    if (name && saved.some((p) => p.name === name)) list.value = name;
    if (!saved.length) list.append(new Option("Нет наборов в проекте", ""));
    button("preset-load").disabled = button("preset-delete").disabled = list.disabled = !saved.length;
  }
  const store = {
    get presets() {
      return saved;
    },
    set presets(next: ShaderPreset[]) {
      saved = next;
      select(list.value);
    },
    write: () => (saved.length ? saved : undefined),
    read(value: unknown) {
      try {
        store.presets = presets(value ?? []);
      } catch {
        store.presets = [];
      }
    },
  };
  select();
  const inputs = () => [...$("fx-args").querySelectorAll("input")];
  const labels = () => inputs().map((field) => parent(field).textContent);
  const notify = (message: string) => {
    $("fx-log").textContent = message;
    status(message);
  };
  function capture(name: string, includePasses = true) {
    const args = inputs();
    for (const field of includePasses ? [...args, input("fx-passes")] : args) {
      if (!field.validity.valid || !Number.isFinite(field.valueAsNumber))
        throw Error("Проверьте аргументы и количество повторов.");
    }
    return presets([
      {
        name,
        labels: labels(),
        iterations: includePasses ? input("fx-passes").valueAsNumber : 1,
        values: args.map((el) => el.valueAsNumber),
      },
    ])[0];
  }
  function update(next: ShaderPreset[]) {
    if (JSON.stringify(saved) === JSON.stringify(next)) return false;
    getProject().execute(propertyChange(store, "presets", next, []));
    refresh();
    return true;
  }
  const suggested = () => labels().join(" · ").slice(0, 64) || "Повторы";
  $("preset-save").onclick = async () => {
    const project = getProject();
    const name = await promptDialog(
      "Набор аргументов",
      "В проекте сохранятся только подписи, значения и повторы.",
      [
        ["save", "Запомнить", "primary"],
        ["cancel", "Отмена"],
      ],
      (form) => {
        const input = document.createElement("input");
        input.required = true;
        input.setAttribute("aria-label", "Имя набора");
        input.maxLength = 64;
        input.style.width = "100%";
        input.value = suggested();
        form.append(input);
        return () => input.value.trim();
      },
    );
    if (!name || project !== getProject()) return;
    try {
      const preset = capture(name);
      if (name && saved.some((p) => p.name === name)) {
        const ok = await promptDialog("Заменить набор?", name, [
          ["replace", "Заменить", "primary"],
          ["cancel", "Отмена"],
        ]);
        if (!ok || project !== getProject()) return;
      }
      const changed = update(mergePresets(saved, [preset]));
      select(name);
      notify(changed ? "Набор сохранён в проекте." : "Аргументы не изменились.");
    } catch (e) {
      notify(errorText(e));
    }
  };
  button("preset-delete").onclick = () => {
    if (update(saved.filter((p) => p.name !== list.value)))
      notify("Набор удалён. Действие можно отменить.");
  };
  button("preset-load").onclick = () => {
    const p = saved.find((item) => item.name === list.value);
    // No labels or pass count in native arg files. Empty labels keep these
    // presets positional through a project or JSON round trip.
    const positional = p?.labels.length && p.labels.every((s) => s === "");
    if (!p || p.values.length !== inputs().length)
      return notify("Число полей и количество аргументов не совпадают.");
    if (!positional && JSON.stringify(p.labels) !== JSON.stringify(labels()))
      return notify("Подписи аргументов не совпадают. Откройте соответствующий шейдер.");
    const fields = positional ? inputs() : [...inputs(), input("fx-passes")],
      values = positional ? p.values : [...p.values, p.iterations];
    // Validate copies before touching even the first field.
    for (const [i, field] of fields.entries()) {
      const probe = field.cloneNode();
      if (!(probe instanceof HTMLInputElement)) return;
      probe.value = String(values[i]);
      if (!probe.validity.valid) return notify("Значения не подходят к диапазону или шагу шейдера.");
    }
    fields.forEach((field, i) => {
      field.value = String(values[i]);
    });
    fields[0].dispatchEvent(new Event("input", { bubbles: true }));
    notify("Аргументы подставлены. Для запуска нажмите «Применить».");
  };
  $("preset-import").onclick = importArgs;
  $("preset-txt").onclick = () => {
    try {
      const shaderPresets = [capture(suggested(), false)];
      download(
        encodeNativeSettings({ shaderPresets }, "shaderPresets"),
        "shader-arg.txt",
        "text/plain;charset=utf-8",
      );
      notify("Значения без повторов переданы для скачивания.");
    } catch (e) {
      notify(errorText(e));
    }
  };
  $("preset-export").onclick = () => {
    try {
      const shaderPresets = [capture(suggested())];
      download(
        encodeComponents({ shaderPresets }, ["shaderPresets"]),
        "shader-args.json",
        "application/json",
      );
      notify("Значения и повторы переданы для скачивания.");
    } catch (e) {
      notify(errorText(e));
    }
  };
  return store;
}
