import type { EditorContext } from "./context.ts";
import type { Fragment } from "../editor/region.ts";
import { restoreFragment } from "../editor/indices.ts";
import { $, press, input, select, query, parent } from "./controls.ts";
import { modifySpace, mirror, primitive, pattern } from "../editor/patterns.ts";
import { rotateFragment, flipFragment } from "../editor/transform.ts";
import { keys as modelKeys } from "./bindings.ts";
import { transformGrid } from "../editor/grid-transform.ts";

type Context = Pick<
  EditorContext,
  "brush" | "refresh" | "getSession" | "getTool" | "getColor" | "status"
>;

export function advancedBrush({ brush, refresh, getSession, getTool, getColor, status }: Context) {
  const boxOption = document.createElement("label");
  boxOption.id = "box-option";
  boxOption.className = "row";
  boxOption.title =
    "После протяжки задайте положение и размер блока. Enter — применить, Esc — отменить.";
  boxOption.innerHTML =
    '<input type="checkbox" id="gizmo" aria-label="Править рамку блока">Править рамку';
  const gizmo = query<HTMLInputElement>(boxOption, "input");
  gizmo.onchange = () => {
    brush.gizmo = gizmo.checked;
    refresh();
  };
  const details = document.createElement("details");
  details.id = "brush-more";
  details.innerHTML = `
    <summary aria-label="Параметры кисти"><span>Параметры кисти</span><span>Ещё</span></summary>
    <div class="row" data-extra="voxel line">Диаметр <output id="tip-diameter"></output></div>
    <label class="row" data-extra="voxel line"><input type="checkbox" id="even">Чётный диаметр</label>
    <label class="row" data-extra="voxel line"><input type="checkbox" id="flatTip">Плоский след</label>
    <label class="row" data-extra="line"><input type="checkbox" id="projectLine">По поверхности</label>
    <label class="row" data-extra="box cylinder sphere ellipse"><input type="checkbox" id="centerShape">От центра</label>
    <label class="row" data-extra="box cylinder sphere ellipse"><input type="checkbox" id="evenShape">Чётная ширина и высота</label>
    <label class="row" data-extra="box cylinder sphere ellipse"><input type="checkbox" id="equalSides">Одинаковые стороны</label>
    <label class="row" data-extra="box cylinder"><input type="checkbox" id="taper">Сузить к вершине</label>
    <label class="row" data-extra="sphere"><input type="checkbox" id="autoDepth">Глубина по диаметру</label>
    <label class="row" data-extra="face"><input type="checkbox" id="useFaceColor">Сохранить цвет грани</label>
    <label class="row" data-extra="face" title="Как в MagicaVoxel. При протяжке к ходу мыши прибавляется глубина клика"><input type="checkbox" id="faceFirst">Включать слой клика</label>
    <label class="row" data-extra="stamp"><input type="checkbox" id="stampColor">Цвет палитры</label>
    <label class="row" data-extra="fill">Заливка<select id="fillScope"><option value="region">Область</option><option value="all">Весь цвет</option><option value="face">Грань</option></select></label>
    <div class="row segments" id="brush-axes"><span>Оси</span>${[..."XYZ"].map((a, i) => '<button data-ext-axis="' + i + '" title="Протянуть по ' + a + '">' + a + "</button>").join("")}</div>
    <div id="brush-reset" class="row segments" style="margin-top:8px"><button id="reset-axis">Без осей</button><button id="reset-mirror">Без зеркал</button></div>`;
  $("brush-settings").append(details);
  input("radius").max = input("radius-range").max = "31";
  const fields = [
    "even",
    "flatTip",
    "projectLine",
    "centerShape",
    "evenShape",
    "equalSides",
    "taper",
    "autoDepth",
    "useFaceColor",
    "faceFirst",
    "stampColor",
  ] as const;
  for (const key of fields) {
    const field = input(key);
    field.onchange = () => {
      brush[key] = field.checked;
      refresh();
    };
  }
  const scope = select("fillScope");
  scope.onchange = () => {
    const value = scope.value;
    if (value === "region" || value === "face" || value === "all") {
      brush.fillScope = value;
      brush.presets.region = value !== "all";
    }
    refresh();
  };
  for (const [i, b] of [...$("brush-axes").querySelectorAll("button")].entries())
    b.onclick = () => {
      brush.axes[i] = !brush.axes[i];
      refresh();
    };
  $("reset-axis").onclick = () => {
    brush.axes.fill(false);
    refresh();
  };
  $("reset-mirror").onclick = () => {
    brush.mirror.fill(false);
    refresh();
  };
  const forms = document.createElement("details");
  forms.id = "volume-tools";
  forms.innerHTML = `<summary>Объём и симметрия</summary>
    <div class="region-actions">
      <button data-form="full">Заполнить</button><button data-form="fill">Перекрасить</button>
      <button data-form="zero">Очистить</button><button data-form="rev">Инверсия</button>
      <button data-form="elli">Эллипсоид</button><button data-form="cyl">Цилиндр</button>
      <button data-form="pyra">Пирамида</button><button data-form="cone">Конус</button>
    </div>
    <div class="row segments"><span>Зеркало</span>${[..."XYZ"].map((a, i) => '<button data-symmetry="' + i + '">' + a + "</button>").join("")}</div>
    <p class="hint">Изменится выделение или весь активный слой.</p>`;
  $("transforms").append(forms);
  const describeVolume = () => {
    query(forms, ".hint").textContent =
      modelKeys.profile === "magic"
        ? "Фигура заменит содержимое выделения или слоя."
        : "Фигура дополнит выделение или слой, сохранив занятые ячейки.";
  };
  describeVolume();
  window.addEventListener("voxelbox-bindings", describeVolume);
  forms.onclick = (e) => {
    if (!(e.target instanceof HTMLElement)) return;
    const s = getSession(),
      { form, symmetry } = e.target.dataset;
    if (!form && symmetry === undefined) return;
    const ok =
      symmetry !== undefined
        ? modelKeys.profile === "magic"
          ? transformGrid(s, { kind: "mirror", axis: +symmetry })
          : mirror(s, +symmetry)
        : form === "full" || form === "fill" || form === "zero" || form === "rev"
          ? modifySpace(s, form, getColor(), modelKeys.profile === "magic")
          : (form === "elli" || form === "cyl" || form === "pyra" || form === "cone") &&
            primitive(s, form, getColor(), modelKeys.profile === "magic");
    if (!ok) status("Нет изменений.");
    refresh();
  };
  const stamp = document.createElement("div");
  stamp.id = "stamp-actions";
  stamp.innerHTML = `<div class="row segments"><span>Поворот</span><button data-turn="0">X</button><button data-turn="1">Y</button><button data-turn="2">Z</button></div>
    <div class="row segments"><button data-pattern="mask">Маска</button><button data-pattern="tex">Текстура</button><button data-pattern="fractal">Фрактал</button></div>`;
  $("stamp-offset").append(stamp);
  stamp.onclick = (e) => {
    if (!(e.target instanceof HTMLElement)) return;
    const s = getSession(),
      f = brush.stamp ?? s.clipboard,
      { turn, pattern: action } = e.target.dataset;
    if (!f) return;
    if (turn !== undefined)
      brush.stamp = e.altKey ? flipFragment(f, +turn) : rotateFragment(f, +turn, e.shiftKey ? -1 : 1);
    if ((action === "fractal" || action === "mask" || action === "tex") && !pattern(s, action, f))
      status("Нет изменений.");
    refresh();
  };
  let clipboard: Fragment | null = null,
    order: readonly number[] | undefined;
  return () => {
    const s = getSession(),
      tool = getTool();
    if (order && order !== s.doc.colorOrder) {
      if (brush.stamp && s.doc.colorOrder && brush.stampOrder !== s.doc.colorOrder)
        brush.stamp = restoreFragment(brush.stamp, order, s.doc.colorOrder);
    } else if (s.clipboard && s.clipboard !== clipboard) brush.stamp = null;
    clipboard = s.clipboard;
    order = s.doc.colorOrder;
    if (order) brush.stampOrder = order;
    else delete brush.stampOrder;
    const isSelect = tool === "select";
    const shape = brush.shape;
    const volumeSelect = isSelect && brush.select === "box";
    const anchor = volumeSelect ? $("select-method") : parent($("hollow"));
    if (anchor.nextElementSibling !== boxOption) anchor.after(boxOption);
    boxOption.hidden = !(volumeSelect || (shape === "box" && (!isSelect || brush.select === "brush")));
    gizmo.checked = brush.gizmo;
    details.hidden = isSelect && brush.select !== "brush";
    $("tip-diameter").textContent = String(brush.radius * 2 + 1 + Number(brush.even));
    for (const key of fields) input(key).checked = brush[key];
    for (const item of details.querySelectorAll<HTMLElement>("[data-extra]"))
      item.hidden = !item.dataset.extra?.split(" ").includes(shape);
    scope.value = brush.fillScope;
    $("brush-axes").hidden = $("brush-reset").hidden = isSelect && brush.select !== "brush";
    for (const [i, b] of [...$("brush-axes").querySelectorAll("button")].entries())
      press(b, brush.axes[i]);
    if (shape === "sphere" && brush.autoDepth) parent($("depth")).hidden = true;
    for (const b of forms.querySelectorAll("button")) b.disabled = !s.editable || !!s.placement;
  };
}
