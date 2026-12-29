import { $, input, parent, query } from "./controls.ts";
import { icon } from "./icons.ts";

export function menuButton(
  anchor: string,
  id: string,
  title: string,
  symbol: string,
  click: () => void,
) {
  const button = document.createElement("button");
  button.id = id;
  button.append(icon(symbol), title);
  button.onclick = () => {
    // Native dialogs restore focus to the previous control. The popup item
    // becomes hidden as soon as the modal opens, so use its visible trigger.
    $("file-button").focus({ preventScroll: true });
    click();
  };
  $(anchor).after(button);
}

export function modal(id: string, title: string, body: string, submit: string) {
  const dialog = document.createElement("dialog");
  dialog.id = id;
  dialog.className = "component-dialog";
  dialog.setAttribute("aria-labelledby", id + "-title");
  dialog.innerHTML = `<form>
    <h2 id="${id}-title">${title}</h2>
    <fieldset>${body}</fieldset>
    <p class="hint" role="status"></p>
    <p role="alert"></p>
    <div class="row component-actions">
      <button type="button" data-cancel>Отмена</button>
      <button class="primary" type="submit">${submit}</button>
    </div>
  </form>`;
  document.body.append(dialog);
  const form = query<HTMLFormElement>(dialog, "form"),
    confirm = query<HTMLButtonElement>(form, "[type=submit]");
  const alert = query(form, "[role=alert]");
  query(form, "[data-cancel]").onclick = () => dialog.close();
  dialog.onkeydown = (e) => e.stopPropagation();
  dialog.ondragover = dialog.ondrop = (e) => e.preventDefault();
  const show = () => {
    // A native close event is queued asynchronously. Opening a second file
    // must revoke a previous worker before its result could reach this form.
    dialog.dispatchEvent(new Event("voxelbox-dialog-open"));
    alert.textContent = query(form, "[role=status]").textContent = "";
    dialog.showModal();
  };
  return { dialog, form, confirm, alert, show };
}

export function picker(id: string, accept: string) {
  return `<div class="row component-picker">
    <button type="button">Выбрать файл…</button>
    <span></span>
    <input type="file" hidden id="${id}" accept="${accept}">
  </div>`;
}

export function bindPicker(dialog: HTMLDialogElement, id: string, read: (file: File) => void) {
  const file = input(id),
    row = parent(file);
  const title = query(row, "span");
  const choose = (selected?: File) => {
    if (!selected || !dialog.open || query<HTMLFieldSetElement>(dialog, "fieldset").disabled) return;
    title.textContent = title.title = selected.name;
    read(selected);
  };
  query(row, "button").onclick = () => file.click();
  file.onchange = () => {
    choose(file.files?.[0]);
    file.value = "";
  };
  dialog.addEventListener("drop", (e) => {
    if (!row.hidden) choose(e.dataTransfer?.files[0]);
  });
  return () => {
    title.textContent = title.title = file.accept;
  };
}
