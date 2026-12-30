import type { VoxelDocument } from "../model/document.ts";
import type { PaletteContext } from "./palette.ts";
import { rowNotes } from "../editor/colors.ts";
import { $, input } from "./controls.ts";
import { displayNote } from "./i18n/examples.ts";

const visibleRows = 16;
const lastIndex = 255;

export function paletteNotes(
  { getSession, getColor, command }: Pick<PaletteContext, "getSession" | "getColor" | "command">,
  row: (index: number) => number,
  selectColor: (index: number) => void,
) {
  const field = input("pal-note"),
    menu = $("pal-menu"),
    trigger = $("pal-more");
  const label = $("pal-row-label"),
    annotation = $("pal-annotation");
  const hint = document.createElement("p");
  hint.id = "pal-note-hint";
  hint.className = "hint";
  hint.textContent = "Tab, Shift+Tab или ↑↓ — соседний ряд. Enter — сохранить, Esc — отменить.";
  field.setAttribute("aria-describedby", hint.id);
  const clear = document.createElement("button");
  clear.id = "pal-note-clear";
  clear.type = "button";
  clear.textContent = "Очистить все заметки";
  clear.title = "Включая скрытые заметки VOX. Действие можно отменить.";
  field.after(hint, clear);

  let displayed: { doc: VoxelDocument; index: number; note: string; value: string } | undefined;
  function render(doc: VoxelDocument, active: number) {
    const index = row(active);
    const note = doc.notes?.[index] ?? "";
    const text = displayNote(doc, index);
    if (
      displayed?.doc !== doc ||
      displayed.index !== index ||
      displayed.note !== note ||
      annotation.textContent !== text
    ) {
      field.value = text;
      // A text input strips line breaks. Keep both the document and input values.
      displayed = { doc, index, note, value: field.value };
      label.textContent = "Заметка к ряду " + (index + 1) + " из " + visibleRows;
      annotation.hidden = !note;
      annotation.textContent = text;
    }
    clear.disabled = !doc.notes?.some(Boolean);
    return displayed;
  }

  function resetDraft() {
    field.value = render(getSession().doc, getColor()).value;
  }

  function commit() {
    const { doc } = getSession(),
      index = row(getColor());
    if (
      displayed?.doc !== doc ||
      displayed.index !== index ||
      displayed.note !== (doc.notes?.[index] ?? "")
    )
      return;
    const value = field.value.trim();
    if (value === displayed.value.trim()) {
      field.value = displayed.value;
      return;
    }
    const notes = rowNotes(doc);
    notes[index] = value;
    command({ notes }, "Заметка к ряду сохранена");
  }

  menu.addEventListener("panelcancel", resetDraft);
  field.addEventListener("blur", commit);
  field.addEventListener("keydown", (event) => {
    if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "Enter") {
      event.preventDefault();
      event.stopPropagation();
      commit();
      trigger.focus({ preventScroll: true });
      trigger.click();
      return;
    }
    const tab = event.key === "Tab";
    if (!tab && event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    const direction = (tab ? event.shiftKey : event.key === "ArrowUp") ? -1 : 1;
    const active = getColor(),
      nextRow = row(active) + direction;
    const inRange = nextRow >= 0 && nextRow < visibleRows;
    if (!inRange && tab) return; // Follow the normal focus order at either end.
    event.preventDefault();
    event.stopPropagation();
    if (!inRange) return;
    commit();
    selectColor(Math.min(lastIndex, active + direction * visibleRows));
    field.select();
  });

  // A pointer click on Clear replaces the draft and saved notes in one action.
  clear.addEventListener("pointerdown", (event) => {
    if (event.button === 0 && document.activeElement === field) event.preventDefault();
  });
  clear.addEventListener("click", () => {
    resetDraft();
    const { doc } = getSession();
    if (doc.notes?.some(Boolean))
      command({ notes: rowNotes(doc).fill("") }, "Все заметки палитры очищены");
  });

  return render;
}
