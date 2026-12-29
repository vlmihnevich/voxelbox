import type { EditorContext } from "./context.ts";
import type { Vec3 } from "../model/volume.ts";
import { hex } from "../model/palette.ts";
import { fromHSV, toHSV } from "../editor/colors.ts";
import { $, input } from "./controls.ts";

type StripOptions = Pick<EditorContext, "getColor" | "getSession"> & {
  getIndices(): readonly number[];
  paintColor(color: number): boolean;
  previewColor(color: number | null): void;
};

// Live HSV changes stay in this panel until the native slider commits. Each
// release passes through the same grouped paint command as a colour picker.
export function colorStrip({
  getColor,
  getSession,
  getIndices,
  paintColor,
  previewColor,
}: StripOptions) {
  const sliders: { slider: HTMLInputElement; number: HTMLSpanElement }[] = [];
  let values: Vec3,
    source: { palette: Uint32Array; index: number; rgb: number } | undefined,
    draft: { values: Vec3; indices: string } | undefined;
  const controls = $("color-strip");
  const active = () => getSession().doc.palette[getColor()];
  function show(rgb: number) {
    const [h, s] = values;
    const shade = (saturation: number, value: number) => hex(fromHSV([h, saturation, value]));
    input("color").value = $("hex").textContent = hex(rgb);
    $("rgb").textContent = [rgb >> 16, (rgb >> 8) & 255, rgb & 255].join(" ");
    for (const [i, { slider, number }] of sliders.entries()) {
      slider.value = String(Math.round(values[i]));
      number.textContent = slider.value;
    }
    controls.style.setProperty("--hue", shade(100, 100));
    controls.style.setProperty("--tint", shade(s, 100));
  }
  function sync() {
    const doc = getSession().doc;
    const index = getColor();
    const rgb = active();
    if (source?.palette === doc.palette && source.index === index && source.rgb === rgb) return;
    draft = undefined;
    source = { palette: doc.palette, index, rgb };
    values = toHSV(rgb);
    show(rgb);
  }
  function reset() {
    if (!draft || !source) return;
    values = draft.values;
    draft = undefined;
    previewColor(null);
    show(source.rgb);
  }
  for (const [i, title] of ["Оттенок", "Насыщенность", "Яркость"].entries()) {
    const row = document.createElement("label");
    const slider = document.createElement("input");
    const number = document.createElement("span");
    slider.type = "range";
    slider.id = "channel-" + "hsv"[i];
    slider.min = "0";
    slider.max = i ? "100" : "360";
    slider.setAttribute("aria-label", title);
    row.title = title;
    row.append("HSV"[i], slider, number);
    controls.append(row);
    sliders.push({ slider, number });
    let cancelled = false;
    slider.onpointerdown = () => {
      cancelled = false;
    };
    slider.oninput = () => {
      if (!source) return;
      if (cancelled) return show(source.rgb);
      draft ??= { values: [...values], indices: getIndices().join() };
      values[i] = slider.valueAsNumber;
      const rgb = fromHSV(values);
      show(rgb);
      previewColor(rgb);
    };
    slider.onchange = () => {
      if (!draft || !source) return;
      if (
        draft.indices !== getIndices().join() ||
        source.index !== getColor() ||
        source.palette !== getSession().doc.palette
      )
        return reset();
      draft = undefined;
      const rgb = fromHSV(values);
      if (rgb === source.rgb) return previewColor(null);
      // Preserve the hue of a grey and the saturation of a black while
      // editing this cell. Neither is recoverable from the committed RGB.
      const edited = values;
      if (!paintColor(rgb)) {
        source = undefined;
        sync();
        return;
      }
      if (!edited[1] || !edited[2] || edited[0] === 360) {
        values = edited;
        show(rgb);
      }
    };
    slider.onpointercancel = () => {
      cancelled = true;
      reset();
    };
    slider.onkeydown = (e) => {
      if (e.key === "Escape" && draft) {
        e.preventDefault();
        e.stopPropagation();
        cancelled = true;
        reset();
      } else cancelled = false;
    };
  }
  window.addEventListener("blur", reset);
  return sync;
}
