import type { Pattern } from "../scene/graph.ts";
import type { PatternLibrary } from "../scene/library.ts";
import type { repeatPlan } from "../scene/world-tools.ts";
import type { RepeatSettings } from "./world-gizmo.ts";
export type WorldTool = (typeof modes)[number][0];
export type RepeatPreview = RepeatSettings & { plan: ReturnType<typeof repeatPlan>; summary: string };
type Controls = {
  choose(tool: WorldTool): void;
  editRepeat(value: RepeatSettings): void;
  apply(): void;
  turn(axis: number, step: number): void;
  choosePattern(index: number): void;
};
import { $, axisInputs, setAxes, press, parent, input, button, select } from "./controls.ts";

const modes = [
  ["move", "Сдвиг", "move", "Переместить объект · Shift создаёт ссылку"],
  ["marquee", "Рамка", "marquee", "Рамка (M) · Shift добавляет, Shift+Alt исключает"],
  ["repeat", "Повтор", "repeat", "Повтор по трём осям (N)"],
  ["stamp", "Штамп", "stamp", "Разместить образец (P или Ctrl+Alt и перетаскивание)"],
] as const;

export function worldTools({ choose, editRepeat, apply, turn, choosePattern }: Controls) {
  const section = document.createElement("section");
  section.id = "world-modes";
  section.innerHTML = `
    <div class="row segments" role="group" aria-label="Инструменты мира">
      ${modes.map(([id, label, icon, title]) => `<button data-world-mode="${id}" title="${title}"><i data-icon="${icon}"></i>${label}</button>`).join("")}
    </div>
    <p class="hint" id="world-marquee-help" hidden>Shift добавляет к выделению, Shift+Alt исключает.</p>
    <div id="world-array" role="group" aria-label="Повтор по осям" hidden>
      <h3>Копий<span> вдоль оси</span></h3>
      <div class="axes" id="array-count"></div>
      <h3>Интервал<span> в вокселях</span></h3>
      <div class="axes" id="array-gap"></div>
      <label class="row"><input type="checkbox" id="array-both">В обе стороны<kbd>Shift</kbd></label>
      <label class="row"><input type="checkbox" id="array-linked" checked>Связанные экземпляры</label>
      <p id="array-info" role="status"></p>
      <div class="row segments">
        <button id="array-apply" class="primary" title="Применить (Enter)">Применить</button>
        <button id="array-cancel" title="Отмена (Esc)">Отмена</button>
      </div>
      <p class="hint">Тяните круг для повтора, квадрат для интервала. Минус меняет направление.</p>
    </div>
    <div id="world-stamp" role="group" aria-label="Штамп" hidden>
      <select id="stamp-source" aria-label="Образец для мира"></select>
      <div class="row segments" id="stamp-turns">
        ${Array.from("XYZ", (axis, i) => `<button data-turn-world="${i}" aria-label="Повернуть вокруг ${axis}" title="Повернуть вокруг ${axis}">${axis}</button>`).join("")}
        <button data-turn-world="-1" title="Сбросить поворот (Home)">Сброс</button>
      </div>
      <label class="row"><input type="checkbox" id="stamp-linked">Как ссылку</label>
      <p class="hint" id="world-stamp-tip"></p>
    </div>`;
  $("world-panel").prepend(section);
  const counts = axisInputs($("array-count"), "Копий вдоль оси", -63, 63);
  const gaps = axisInputs($("array-gap"), "Интервал повторов", 0, 256);
  const buttons = [...section.querySelectorAll<HTMLButtonElement>("[data-world-mode]")];
  const both = input("array-both"),
    source = select("stamp-source"),
    link = input("stamp-linked");
  for (const [i, b] of buttons.entries()) {
    if (modes[i][0] === "marquee") b.dataset.i18n = "select-marquee";
    b.onclick = () => choose(modes[i][0]);
  }
  $("array-apply").onclick = apply;
  $("array-cancel").onclick = () => choose("move");
  const gap = (i: number) => (gaps[i].validity.valid ? gaps[i].valueAsNumber : NaN);
  for (const input of [...counts, ...gaps, both])
    input.oninput = () =>
      editRepeat({
        copies: [counts[0].valueAsNumber, counts[1].valueAsNumber, counts[2].valueAsNumber],
        gap: [gap(0), gap(1), gap(2)],
        both: both.checked,
      });
  $("world-array").onkeydown = (e) => {
    if (e.key === "Escape" || (e.key === "Enter" && !(e.target instanceof HTMLButtonElement))) {
      e.preventDefault();
      if (e.key === "Escape") choose("move");
      else apply();
    }
  };
  source.onchange = () => choosePattern(source.selectedIndex);
  for (const b of section.querySelectorAll<HTMLButtonElement>("[data-turn-world]"))
    b.onclick = (e) => turn(Number(b.dataset.turnWorld), e.shiftKey ? -1 : 1);
  let previous: Pattern[] | undefined;
  return {
    get linked() {
      return input("array-linked").checked;
    },
    get asReference() {
      return !link.disabled && link.checked;
    },
    array({ copies, gap, both: symmetric, plan, summary }: RepeatPreview) {
      setAxes(counts, copies);
      setAxes(gaps, gap);
      both.checked = symmetric;
      $("array-info").textContent = plan.error ?? summary;
      $("array-info").classList.toggle("warning", !!plan.error);
      button("array-apply").disabled = !plan.offsets?.length;
    },
    render(tool: WorldTool, library: PatternLibrary, pattern?: Pattern) {
      for (const b of buttons) press(b, b.dataset.worldMode === tool);
      $("world-marquee-help").hidden = tool !== "marquee";
      $("world-array").hidden = tool !== "repeat";
      $("world-stamp").hidden = tool !== "stamp";
      if (tool !== "stamp") return;
      if (previous !== library.items) {
        previous = library.items;
        source.replaceChildren(...previous.map((item, i) => new Option(item.name, String(i))));
      }
      source.selectedIndex = pattern ? library.items.indexOf(pattern) : -1;
      source.hidden = $("stamp-turns").hidden = parent(link).hidden = !pattern;
      link.disabled = !pattern?.sourceId || !library.project.state.models.has(pattern.sourceId);
      if (link.disabled) link.checked = false;
      $("world-stamp-tip").textContent = pattern
        ? "Укажите место на полу или на объекте. Поворот − / + и 9 / 0, сброс Home. Выход Esc."
        : "Добавьте образец из модели или файла в библиотеку штампов.";
    },
  };
}
