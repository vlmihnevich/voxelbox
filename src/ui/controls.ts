// Missing fixed markup is a programming error. Truly optional controls, e.g.
// a lazy inspector, use the native nullable lookup at the point of use.
export function required<T>(value: T | null | undefined, description = "элемент интерфейса"): T {
  if (value == null) throw Error("Не найден " + description + ".");
  return value;
}
type Tag = keyof HTMLElementTagNameMap;
export function isTag<T extends Tag>(el: Element | null, tag: T): el is HTMLElementTagNameMap[T] {
  return el?.localName === tag;
}
export function $(id: string): HTMLElement;
export function $<T extends Tag>(id: string, tag: T): HTMLElementTagNameMap[T];
export function $(id: string, tag?: Tag) {
  const el = required(document.getElementById(id), "#" + id);
  if (tag && el.localName !== tag) throw Error("#" + id + " должен быть элементом " + tag);
  return el;
}
export const input = (id: string) => $(id, "input");
export const button = (id: string) => $(id, "button");
export const select = (id: string) => $(id, "select");
export function query<E extends Element = HTMLElement>(root: ParentNode, selector: string): E {
  return required(root.querySelector<E>(selector), selector);
}
export function eventElement(event: Event) {
  if (!(event.target instanceof Element)) throw Error("Ожидалось событие элемента.");
  return event.target;
}
export function parent(el: Element) {
  return required(el.parentElement, "контейнер " + el.id);
}
export const press = (el: Element, value: unknown) => {
  const state = String(!!value);
  if (el.getAttribute("aria-pressed") !== state) el.setAttribute("aria-pressed", state);
};
export function axisInputs(
  root: ParentNode,
  title: string,
  min?: number | null,
  max?: number | null,
  names = "XYZ",
) {
  return Array.from(names, (axis) => {
    const label = document.createElement("label");
    const input = document.createElement("input");
    label.textContent = axis;
    input.type = "number";
    input.step = "1";
    if (min != null) input.min = String(min);
    if (max != null) input.max = String(max);
    input.setAttribute("aria-label", title + " " + axis);
    label.append(input);
    root.append(label);
    return input;
  });
}
export function setAxes(fields: readonly HTMLInputElement[], values: readonly number[]) {
  for (const [i, input] of fields.entries())
    if (document.activeElement !== input && input.valueAsNumber !== values[i])
      input.value = Number.isFinite(values[i]) ? String(values[i]) : "";
}

// An abort may carry either an exception or a caller-provided reason.
export function abortReason(signal: { readonly reason: unknown }) {
  return signal.reason;
}
