import type { PaletteContext } from "./palette.ts";
import type { Vec3 } from "../model/volume.ts";
import { adjust, allIndices, gradient, sortMap, type ColorSpace } from "../editor/colors.ts";
import { hex } from "../model/palette.ts";
import { $, press, button, select } from "./controls.ts";

const channels: Record<ColorSpace, readonly [string, number][]> = {
  hsv: [
    ["Тон", 180],
    ["Насыщенность", 100],
    ["Яркость", 100],
  ],
  rgb: [
    ["Красный", 255],
    ["Зелёный", 255],
    ["Синий", 255],
  ],
};

export function adjustments({
  getSession,
  getIndices,
  command,
  reorder,
  preview: previewPalette,
}: Pick<PaletteContext, "getSession" | "getIndices" | "command" | "reorder" | "preview">) {
  let space: ColorSpace = "hsv";
  const root = $("pal-adjust");
  const inputs = Array.from({ length: 3 }, (_, i) => {
    const label = document.createElement("label");
    label.className = "row";
    if (i === 0) label.dataset.i18n = "palette-hue";
    const text = document.createElement("span");
    const range = document.createElement("input");
    const input = document.createElement("input");
    range.type = "range";
    input.type = "number";
    input.required = true;
    input.id = "pal-channel-" + i;
    range.oninput = () => {
      input.value = range.value;
      preview();
    };
    input.oninput = () => {
      range.value = input.value;
      preview();
    };
    label.append(text, range, input);
    $("pal-channels").append(label);
    return { text, range, input };
  });
  function result() {
    const palette = getSession().doc.palette.slice();
    const values: Vec3 = [
      inputs[0].input.valueAsNumber,
      inputs[1].input.valueAsNumber,
      inputs[2].input.valueAsNumber,
    ];
    for (const i of getIndices()) palette[i] = adjust(palette[i], space, values);
    return palette;
  }
  function preview() {
    button("pal-apply").disabled = !inputs.every(({ input }) => input.validity.valid);
    if (button("pal-apply").disabled) return previewPalette(null);
    const next = result();
    previewPalette(inputs.some(({ input }) => input.valueAsNumber !== 0) ? next : null);
    const stops = getIndices().map((n) => hex(next[n]));
    const strip = $("pal-preview");
    strip.replaceChildren(
      ...stops.map((color) => {
        const item = document.createElement("span");
        item.style.background = color;
        return item;
      }),
    );
  }
  function reset() {
    for (const button of root.querySelectorAll<HTMLButtonElement>("[data-space]"))
      press(button, button.dataset.space === space);
    for (const [i, { text, range, input }] of inputs.entries()) {
      const [name, limit] = channels[space][i];
      text.textContent = name;
      for (const field of [range, input]) {
        field.setAttribute("aria-label", name);
        field.min = String(-limit);
        field.max = String(limit);
        field.value = "0";
      }
    }
    const count = getIndices().length;
    $("pal-scope").textContent =
      count === 1
        ? "Коррекция одного цвета. Сортировка всей палитры."
        : "Выбрано " + count + ". Сортировка сохраняет цвета вокселей.";
    button("pal-gradient").disabled = count < 3;
    preview();
  }
  root.addEventListener("panelopen", reset);
  root.addEventListener("panelclose", () => previewPalette(null));
  for (const button of root.querySelectorAll<HTMLButtonElement>("[data-space]"))
    button.onclick = () => {
      space = button.dataset.space === "rgb" ? "rgb" : "hsv";
      reset();
    };
  $("pal-reset").onclick = reset;
  button("pal-apply").onclick = () => command({ palette: result() }, "Коррекция цветов применена");
  $("pal-sort").onclick = () => {
    const target = getIndices();
    reorder(
      sortMap(
        getSession().doc.palette,
        target.length > 1 ? target : allIndices,
        select("pal-order").value,
      ),
    );
  };
  $("pal-ramp").onclick = button("pal-gradient").onclick = () => {
    const next = gradient(getSession().doc.palette, getIndices(), space);
    command({ palette: next }, "Создан градиент " + space.toUpperCase());
  };
  return () => {
    if (!root.hidden) preview();
  };
}
