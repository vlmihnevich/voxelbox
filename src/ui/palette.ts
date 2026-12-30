import type { EditorContext, Mode } from "./context.ts";
import type { VoxelDocument } from "../model/document.ts";
import { hasKey } from "../model/values.ts";
import { $, press, input, button, query, eventElement } from "./controls.ts";
import { palettePresets } from "./palette-presets.ts";
import { paletteMenu } from "./palette-menu.ts";
import { hex } from "../model/palette.ts";
import { matching, selected as inMask, visitOccupied } from "../editor/mask.ts";
import {
  allIndices,
  copyColors,
  decodeColors,
  gradient,
  paletteCommand,
  pasteColors,
  swapMap,
  usedIndices,
  type Swatch,
  type PaletteChanges,
} from "../editor/colors.ts";
import { paletteFiles } from "./palette-io.ts";
import { filePreferences, rememberFilePreferences } from "./file-preferences.ts";
import { adjustments } from "./color-adjust.ts";
import { paletteNotes } from "./palette-notes.ts";
import { displayNote } from "./i18n/examples.ts";
import { locale, translate } from "./i18n/locale.ts";
import { colorStrip } from "./color-strip.ts";
import { quickColors } from "./quick-colors.ts";

type PaletteOptions = Pick<
  EditorContext,
  | "getSession"
  | "getProject"
  | "getDocuments"
  | "getColor"
  | "setColor"
  | "getMode"
  | "redraw"
  | "refresh"
  | "status"
  | "chooseTool"
  | "download"
  | "brush"
>;
export type PaletteContext = PaletteOptions & {
  getIndices(): number[];
  command(changes: PaletteChanges | null, feedback: string, map?: Uint8Array): boolean;
  reorder(map: Uint8Array | null): void;
  preview(colors: Uint32Array | null): void;
};
export type PaletteModifiers = Partial<Pick<MouseEvent, "shiftKey" | "ctrlKey" | "altKey" | "metaKey">>;
type Draft = {
  colors: Uint32Array;
  doc: VoxelDocument;
  revision: number;
  indices: ReadonlySet<number>;
  mode: Mode;
};
type Drag = {
  start: number;
  end: number;
  pointer: number;
  swap: boolean;
  add: boolean;
  ramp: boolean;
  subtract: boolean;
  indices: number[];
  moved: boolean;
  preview: Set<number>;
};

const row = (index: number) => Math.floor((index - 1) / 16);
const column = (index: number) => (index - 1) % 16;
const ordered = (indices: Iterable<number>) => Array.from(indices).sort((a, b) => a - b);
function rectangle(a: number, b: number) {
  const top = Math.min(row(a), row(b)),
    left = Math.min(column(a), column(b));
  const bottom = Math.max(row(a), row(b)),
    right = Math.max(column(a), column(b));
  return allIndices.filter(
    (i) => row(i) >= top && row(i) <= bottom && column(i) >= left && column(i) <= right,
  );
}
function gradientIndices(a: number, b: number) {
  const range = allIndices.slice(Math.min(a, b) - 1, Math.max(a, b));
  return column(a) === column(b) ? range.filter((i) => column(i) === column(a)) : range;
}

export function palettePanel(options: PaletteOptions) {
  const { getSession, getColor, setColor, refresh, status, chooseTool } = options;
  const documents = () => options.getDocuments?.() ?? [getSession().doc];
  const swatches = $("swatches");
  const buttons: HTMLButtonElement[] = [];
  let selected = new Set<number>(),
    anchor = getColor(),
    current = anchor,
    previousPalette: Uint32Array | undefined;
  let clipboard: Swatch[] | undefined,
    filter = false,
    usage: Set<number> | undefined,
    drag: Drag | undefined,
    suppressClick = false,
    draft: Draft | undefined;
  // A live palette exists only in the display adapters. Saving a project,
  // copying a swatch or cancelling a gesture still sees committed values.
  function preview(colors: Uint32Array | null) {
    const doc = getSession().doc;
    if (draft && (!colors || draft.indices !== selected)) {
      for (const i of draft.indices) buttons[i - 1].style.backgroundColor = hex(doc.palette[i]);
    }
    if (colors) {
      draft = { colors, doc, revision: doc.revision, indices: selected, mode: options.getMode() };
      for (const i of selected) buttons[i - 1].style.backgroundColor = hex(colors[i]);
    } else {
      if (!draft) return;
      draft = undefined;
    }
    options.redraw();
  }
  function previewColor(value: number | null) {
    if (value == null) return preview(null);
    const colors = getSession().doc.palette.slice();
    for (const i of selected) colors[i] = value;
    preview(colors);
  }
  function getIndices() {
    return selected.has(getColor()) ? ordered(selected) : [getColor()];
  }
  function choose(indices: readonly number[], active = indices[indices.length - 1], reset = true) {
    if (!indices.length) return;
    selected = new Set(indices);
    current = active;
    if (reset) anchor = active;
    setColor(active);
  }
  function pick(i: number, e: PaletteModifiers) {
    if (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
      choose([i]);
      if (window.EyeDropper) {
        $("color-code").click();
        $("screen-color").click();
      } else $("color").click();
    } else if (e.shiftKey) {
      const range = allIndices.slice(Math.min(anchor, i) - 1, Math.max(anchor, i));
      choose(
        range.filter((index) => !filter || usage?.has(index) || index === i),
        i,
        false,
      );
    } else if (e.ctrlKey || e.metaKey) {
      const next = new Set(selected);
      if (next.has(i)) {
        next.delete(i);
        choose([...next]);
      } else choose([...next, i]);
    } else choose([i]);
  }

  function command(changes: PaletteChanges | null, feedback: string, map?: Uint8Array) {
    const s = getSession();
    preview(null);
    const changed = s.execute(paletteCommand(s.doc, documents(), changes, map));
    status(changed ? feedback : "Палитра не изменилась");
    refresh();
    return changed;
  }
  function reorder(map: Uint8Array | null) {
    if (!map) return status("Нет места для всей группы цветов");
    const targets = getIndices().map((i) => map[i]);
    const next = map[current];
    if (command(null, "Цвета переставлены с сохранением вида модели", map)) choose(targets, next);
  }
  function paintColor(color: number) {
    const palette = getSession().doc.palette.slice();
    for (const i of selected) palette[i] = color;
    return command({ palette }, "Цвет обновлён");
  }
  function paste(targets: readonly number[], values: readonly Swatch[]) {
    const changes = pasteColors(getSession().doc, targets, values);
    if (!changes) return status("Проверьте размер группы и свободное место в палитре");
    if (command(changes, "Цвета и материалы вставлены")) {
      const indices = targets.length === 1 ? values.map((_, i) => targets[0] + i) : targets;
      choose(indices, indices[0]);
    }
  }
  const context = { ...options, getIndices, command, reorder, preview, previewColor };
  const renderAdjustments = adjustments(context);
  const renderStrip = colorStrip({ ...context, paintColor });
  const renderQuick = quickColors(pick);
  const renderNotes = paletteNotes(context, row, (i) => choose([i]));
  paletteMenu();
  const presets = palettePresets((palette) => command({ palette }, "Палитра заменена"));
  paletteFiles(context, presets.remember);
  const subset = input("pal-subset");
  subset.onchange = () =>
    rememberFilePreferences(options.getProject(), { import_pal_sel: subset.checked });

  function updateDrag(event: PointerEvent) {
    if (!drag || drag.pointer !== event.pointerId) return;
    const hit = document
      .elementFromPoint(event.clientX, event.clientY)
      ?.closest<HTMLButtonElement>(".chip");
    const i = Number(hit?.value);
    if (i === drag.end) return;
    drag.end = i;
    if (i && i !== drag.start) drag.moved = true;
    if (!drag.moved) return;
    let preview = new Set<number>();
    if (i && drag.ramp) preview = new Set(gradientIndices(drag.start, i));
    else if (i && drag.swap) {
      const { start } = drag;
      const indices = drag.indices.map((n) => n + i - start);
      if (indices.every((v) => v > 0 && v <= 255)) preview = new Set(indices);
    } else if (i) {
      if (drag.add || drag.subtract) preview = new Set(selected);
      for (const n of rectangle(drag.start, i)) {
        if (drag.subtract) preview.delete(n);
        else if (!filter || usage?.has(n)) preview.add(n);
      }
    }
    drag.preview = preview;
    for (const [j, b] of buttons.entries()) b.classList.toggle("pal-preview", preview.has(j + 1));
  }

  function endDrag(cancel = false) {
    if (!drag) return;
    const { moved, swap, add, start, end, indices, preview, ramp } = drag;
    drag = undefined;
    if (!moved) return;
    for (const b of buttons) b.classList.remove("pal-preview");
    suppressClick = true;
    if (cancel || !end) return;
    if (!preview.size) return status("Выберите допустимую область палитры");
    const targets = ordered(preview);
    if (ramp) {
      choose(targets, end);
      const mode =
        query(document, '#pal-adjust [aria-pressed="true"]').dataset.space === "rgb" ? "rgb" : "hsv";
      command(
        { palette: gradient(getSession().doc.palette, targets, mode) },
        "Создан градиент " + mode.toUpperCase(),
      );
    } else if (swap && add) paste(targets, copyColors(getSession().doc, indices));
    else if (swap) {
      if (!selected.has(start)) choose([start]);
      reorder(swapMap(indices, end - start));
    } else choose(targets, preview.has(end) ? end : targets.at(-1));
  }
  swatches.onpointerdown = (e) => {
    const b = eventElement(e).closest<HTMLButtonElement>(".chip");
    if (!b || b.disabled || e.button !== 0 || drag) return;
    const i = +b.value;
    suppressClick = false;
    drag = {
      start: i,
      end: i,
      pointer: e.pointerId,
      moved: false,
      preview: new Set<number>(),
      swap: e.ctrlKey || e.metaKey,
      add: e.shiftKey,
      ramp: (e.ctrlKey || e.metaKey) && e.altKey,
      subtract: e.altKey,
      indices: selected.has(i) ? getIndices() : [i],
    };
    b.setPointerCapture(e.pointerId);
  };
  swatches.onpointermove = updateDrag;
  swatches.onpointerup = (e) => {
    if (e.pointerId !== drag?.pointer) return;
    updateDrag(e);
    // macOS consumes Ctrl-click as a context gesture. Resolve it on pointerup
    // and suppress a possible subsequent synthetic click on other platforms.
    if (drag.swap && !drag.moved) {
      suppressClick = true;
      pick(drag.start, { ctrlKey: true, shiftKey: drag.add });
    }
    endDrag();
  };
  swatches.onlostpointercapture = swatches.onpointercancel = () => endDrag(true);
  swatches.oncontextmenu = (e) => {
    const b = eventElement(e).closest<HTMLButtonElement>(".chip");
    if (!b) return;
    e.preventDefault();
    if (e.ctrlKey || drag?.swap) return;
    if (!selected.has(+b.value)) choose([+b.value]);
    if ($("pal-menu").hidden) $("pal-more").click();
  };
  swatches.addEventListener("keydown", (e) => {
    const b = eventElement(e).closest<HTMLButtonElement>(".chip");
    if (e.key === "Escape" && drag) {
      e.stopPropagation();
      endDrag(true);
      return;
    }
    if (!b || e.altKey || e.ctrlKey || e.metaKey) return;
    const offsets = { ArrowRight: 1, ArrowLeft: -1, ArrowUp: -16, ArrowDown: 16, Home: -255, End: 255 };
    if (!hasKey(offsets, e.key)) return;
    const offset = offsets[e.key];
    e.stopPropagation();
    e.preventDefault();
    const i = +b.value;
    const valid = (n: number) => n >= 1 && n <= 255;
    const step = e.key === "Home" ? 1 : e.key === "End" ? -1 : offset;
    let next = Math.max(1, Math.min(255, i + offset));
    while (valid(next) && buttons[next - 1].disabled) next += step;
    if (!valid(next)) return;
    pick(next, e);
    buttons[next - 1].focus({ preventScroll: true });
  });
  for (const i of allIndices) {
    const b = document.createElement("button");
    b.className = "chip";
    b.value = String(i);
    b.tabIndex = -1;
    // A tooltip may contain a user note. Localize the accessible label
    // explicitly so that the DOM translator never changes a custom note.
    b.translate = false;
    b.onclick = (e) => {
      if (suppressClick && e.detail) {
        suppressClick = false;
        return;
      }
      pick(i, e);
    };
    b.ondblclick = () => $("color-code").click();
    swatches.append(b);
    buttons.push(b);
  }
  const indexField = input("index");
  indexField.onchange = () => {
    const n = indexField.valueAsNumber;
    if (Number.isInteger(n) && n >= 1 && n <= 255) choose([n]);
    else indexField.value = String(getColor());
  };
  const colorField = input("color");
  colorField.onchange = () => paintColor(parseInt(colorField.value.slice(1), 16));
  $("pal-single").onclick = () => choose([getColor()]);
  $("pal-clear").onclick = $("pal-single").onclick;
  $("pal-all").onclick = () => choose(allIndices, current);
  $("pal-invert").onclick = () => {
    const rest = allIndices.filter((i) => !selected.has(i));
    choose(rest.length ? rest : [current]);
  };
  $("pal-row").onclick = () =>
    choose(
      allIndices.filter((i) => row(i) === row(current)),
      current,
    );
  $("pal-used").onclick = () => {
    const indices = usedIndices(documents());
    if (!indices.length) return status("В проекте нет вокселей");
    choose(indices, indices.includes(current) ? current : indices[0]);
  };
  $("pal-select").onclick = (e) => {
    const s = getSession();
    if (!s.active.visible) return status("Активный слой скрыт");
    chooseTool("select");
    const mask = matching(s.active.volume, (_x, _y, _z, i) => selected.has(i));
    s.setSelection(mask, e.altKey ? "subtract" : e.shiftKey ? "add" : "replace");
    if (!mask) status("Таких цветов на активном слое нет");
    refresh();
  };
  $("pal-flag").onclick = (e) => {
    const s = getSession();
    const flags = new Set(e.shiftKey || e.altKey ? selected : []);
    visitOccupied(s.active.volume, s.selection, (_x, _y, _z, i) =>
      e.altKey ? flags.delete(i) : flags.add(i),
    );
    choose(flags.size ? ordered(flags) : [current]);
  };
  $("pal-random").onclick = () => {
    const s = getSession(),
      colors = getIndices();
    if (colors.length < 2 || !s.editable) return;
    const mode = options.brush.mask;
    const ok = s.patch((set) =>
      s.active.volume.forEach((x, y, z) => {
        if (s.selection && mode !== "off" && inMask(s.selection, x, y, z) !== (mode === "inside"))
          return;
        set(x, y, z, colors[Math.floor(Math.random() * colors.length)]);
      }),
    );
    status(ok ? "Воксели раскрашены выбранными цветами" : "Нет изменений");
    refresh();
  };
  $("pal-default").onclick = presets.use;
  $("pal-filter").onclick = () => {
    filter = !filter;
    press($("pal-filter"), filter);
    $("pal-filter").title = filter ? "Все цвета" : "Скрыть неиспользуемые цвета";
    refresh();
  };
  $("pal-copy").onclick = $("pal-copy-group").onclick = () => {
    clipboard = copyColors(getSession().doc, getIndices());
    button("pal-paste").disabled = false;
    status("Скопировано цветов и материалов — " + clipboard.length);
  };
  $("pal-paste").onclick = () => {
    if (clipboard) paste(getIndices(), clipboard);
  };
  $("pal-copy-hex").onclick = async () => {
    try {
      const { palette } = getSession().doc;
      await navigator.clipboard.writeText(
        getIndices()
          .map((i) => hex(palette[i]))
          .join("\n"),
      );
      status("HEX скопирован в буфер обмена");
    } catch {
      status("Нет доступа к системному буферу обмена");
    }
  };
  $("pal-paste-hex").onclick = async () => {
    const s = getSession(),
      before = s.current,
      indices = getIndices();
    try {
      const input = await navigator.clipboard.readText();
      if (s !== getSession() || before !== s.current || input.length > 16384)
        throw Error("Условия вставки изменились");
      const { colors } = decodeColors(input);
      const targets = indices.length === 1 ? colors.map((_, i) => indices[0] + i) : indices;
      if (targets[targets.length - 1] > 255 || (colors.length > 1 && targets.length !== colors.length))
        throw Error();
      const palette = s.doc.palette.slice();
      targets.forEach((i, k) => (palette[i] = colors[k % colors.length]));
      command({ palette }, "Цвета вставлены");
    } catch {
      status("Не удалось вставить HEX. Проверьте буфер и размер группы");
    }
  };
  const last = new Int32Array(256).fill(-1);
  let lastNotes: string[] | undefined,
    lastLocale = locale(),
    lastRevisions: [VoxelDocument, number][] = [],
    lastActive = 0,
    lastSet: ReadonlySet<number> | undefined,
    lastUsage: ReadonlySet<number> | undefined;
  function render() {
    subset.checked = filePreferences(options.getProject()).import_pal_sel;
    const s = getSession(),
      { palette, notes } = s.doc,
      active = getColor();
    if (current !== active || previousPalette !== palette) {
      current = anchor = active;
      selected = new Set([active]);
      previousPalette = palette;
      usage = undefined;
    }
    if (
      draft &&
      (draft.doc !== s.doc ||
        draft.revision !== s.doc.revision ||
        draft.indices !== selected ||
        draft.mode !== options.getMode())
    )
      preview(null);
    if (filter) {
      const docs = documents();
      if (
        !usage ||
        docs.length !== lastRevisions.length ||
        docs.some((doc, i) => doc !== lastRevisions[i][0] || doc.revision !== lastRevisions[i][1])
      ) {
        usage = new Set(usedIndices(docs));
        lastRevisions = docs.map((doc) => [doc, doc.revision]);
      }
    } else usage = undefined;
    if (document.activeElement !== indexField) indexField.value = String(active);
    renderStrip();
    if (options.getMode() === "model") renderQuick(s.doc, active, selected);
    const many = selected.size > 1;
    $("pal-count").textContent = many ? String(selected.size) : "";
    $("pal-group").hidden = !many;
    button("pal-flag").disabled = !s.selection || !s.active.visible;
    button("pal-random").disabled = !many || !s.editable || !s.active.volume.count || !!s.placement;
    button("pal-ramp").disabled = selected.size < 3;
    button("pal-paste").disabled = !clipboard;
    $("pal-paste-label").textContent = many
      ? "Вставить в выбранные ячейки"
      : "Вставить с текущего индекса";
    renderNotes(s.doc, active);
    const language = locale();
    const selectionChanged = lastActive !== active || lastSet !== selected || lastUsage !== usage;
    for (const [offset, b] of buttons.entries()) {
      const i = offset + 1;
      if (last[i] !== palette[i] || notes !== lastNotes || lastLocale !== language) {
        const color = hex(palette[i]);
        if (last[i] !== palette[i]) b.style.backgroundColor = color;
        b.setAttribute("aria-label", translate("Цвет") + " " + i);
        b.title = [i, color.toUpperCase(), displayNote(s.doc, row(i))].filter(Boolean).join(" · ");
        last[i] = palette[i];
      }
      if (!selectionChanged) continue;
      const disabled = filter && !usage?.has(i) && !selected.has(i);
      if (b.disabled !== disabled) b.disabled = disabled;
      const tab = i === active ? 0 : -1;
      if (b.tabIndex !== tab) b.tabIndex = tab;
      press(b, selected.has(i));
      b.classList.toggle("pal-current", i === active);
      b.classList.toggle("pal-grouped", many && selected.has(i));
    }
    lastNotes = notes;
    lastLocale = language;
    lastActive = active;
    lastSet = selected;
    lastUsage = usage;
    renderAdjustments();
  }
  render.getIndices = getIndices;
  render.recallPalette = presets.recall;
  render.choose = choose;
  render.previewColor = previewColor;
  render.preview = () => draft?.colors;
  return render;
}
