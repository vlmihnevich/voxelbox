import type { Point, Vec3 } from "../model/volume.ts";
type DialogButton = readonly [value: string, label: string, style?: string];
type Builder<T> = (form: HTMLFormElement, dialog: HTMLDialogElement) => (value: string) => T;
import { axisInputs, setAxes } from "./controls.ts";

export function promptDialog(
  title: string,
  message: string,
  buttons: readonly DialogButton[],
): Promise<string | null>;
export function promptDialog<T>(
  title: string,
  message: string,
  buttons: readonly DialogButton[],
  build: Builder<T>,
): Promise<T | null>;
export function promptDialog<T>(
  title: string,
  message: string,
  buttons: readonly DialogButton[],
  build?: Builder<T>,
) {
  return new Promise<T | string | null>((resolve) => {
    const dialog = document.createElement("dialog");
    dialog.className = "vb-dialog";
    dialog.style.cssText = "width:min(398px,95vw);padding:20px";
    const form = document.createElement("form");
    form.method = "dialog";
    const heading = document.createElement("h2");
    heading.textContent = title;
    heading.style.fontSize = "15px";
    dialog.setAttribute("aria-label", title);
    const text = document.createElement("p");
    text.style.cssText =
      "margin:10px 0 14px;line-height:1.55;color:var(--muted-foreground);white-space:pre-line;overflow-wrap:anywhere";
    text.textContent = message;
    form.append(heading, text);
    const result = build?.(form, dialog);
    const actions = document.createElement("div");
    actions.className = "row";
    actions.style.cssText = "justify-content:flex-end;margin-top:16px;flex-wrap:wrap";
    for (const [key, label, style] of buttons) {
      const b = document.createElement("button");
      b.value = key;
      b.className = style ?? "";
      b.textContent = label;
      if (key === "cancel") b.formNoValidate = true;
      actions.append(b);
    }
    form.append(actions);
    dialog.append(form);
    document.body.append(dialog);
    function finish(value: string) {
      const chosen = !value || value === "cancel" ? null : result ? result(value) : value;
      dialog.onclose = null;
      if (dialog.open) dialog.close(value ?? "");
      dialog.remove();
      resolve(chosen);
    }
    // The native close event is deferred until a later task. Resolve on
    // submit so a fast next click is routed to the newly opened document.
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      finish(e.submitter instanceof HTMLButtonElement ? e.submitter.value : buttons[0][0]);
    });
    dialog.onclose = () => {
      finish(dialog.returnValue);
    };
    dialog.showModal();
  });
}
export function askSize(title = "Новый проект", defaults: Point = [32, 32, 32]) {
  return promptDialog(
    title,
    "Размер сетки в вокселях. Каждая ось от 1 до 256.",
    [
      ["create", "Создать", "primary"],
      ["cancel", "Отмена"],
    ],
    (form) => {
      const axes = document.createElement("div");
      axes.className = "axes";
      const fields = axisInputs(axes, "Размер", 1, 256);
      fields.forEach((input) => (input.required = true));
      setAxes(fields, defaults);
      form.append(axes);
      const presets = document.createElement("div");
      presets.className = "row segments";
      for (const n of [8, 16, 32, 64, 128, 256]) {
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = n + "³";
        b.onclick = () => setAxes(fields, [n, n, n]);
        presets.append(b);
      }
      form.append(presets);
      return (): Vec3 => [fields[0].valueAsNumber, fields[1].valueAsNumber, fields[2].valueAsNumber];
    },
  );
}
