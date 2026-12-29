import type { VoxelDocument } from "../model/document.ts";
import type { PaletteModifiers } from "./palette.ts";
import { hasKey } from "../model/values.ts";
import { hex } from "../model/palette.ts";
import { $, press } from "./controls.ts";

// Seed the shortcuts once per model. The indexed palette remains the only
// grid for editing ramps and moving entries. The shortcuts stay in place
// while drawing, even after deleting the last voxel of a particular colour.
const limit = 52;
function initialColors(doc: VoxelDocument) {
  const found = new Set<number>();
  let blocks = 0;
  outer: for (const { volume } of doc.layers) {
    for (const key of volume.chunkKeys()) {
      // Bound work for both sparse and solid imports. 384 blocks cost at
      // most 196,608 cell visits, independent of the document dimensions.
      if (++blocks > 384) break outer;
      for (const [, , , index] of volume.occupied(key)) {
        found.add(index);
        if (found.size === limit) break outer;
      }
    }
  }
  // An empty model needs both a starting ramp and a range of hues.
  if (found.size < 12) {
    for (let i = 0; i < 16; i++) {
      found.add(i + 1);
      found.add(i * 16 + 9);
    }
  }
  return [...found].sort((a, b) => a - b);
}

export function quickColors(pick: (index: number, modifiers: PaletteModifiers) => void) {
  const root = $("quick-swatches");
  const cache = new WeakMap<VoxelDocument, number[]>();
  let previous: number[] = [],
    lastColor = 0,
    lastSelection: ReadonlySet<number> | undefined,
    lastRevision = -1;
  const shortcuts: HTMLButtonElement[] = [];
  function button() {
    const b = document.createElement("button");
    // macOS maps Ctrl-click to the context menu. Match the main palette:
    // resolve the toggle on release and suppress any subsequent real click.
    let toggled = false;
    b.onpointerdown = () => {
      toggled = false;
    };
    b.onpointerup = (e) => {
      if (!e.ctrlKey || e.button !== 0) return;
      toggled = true;
      pick(Number(b.dataset.index), e);
    };
    b.onclick = (e) => {
      if (!toggled || !e.detail) pick(Number(b.dataset.index), e);
    };
    b.ondblclick = () => $("color-code").click();
    b.oncontextmenu = (e) => {
      e.preventDefault();
      if (e.ctrlKey) return;
      const index = Number(b.dataset.index);
      if (b.getAttribute("aria-pressed") !== "true") pick(index, e);
      $("material-tab").click();
      $("pal-more").click();
    };
    root.append(b);
    shortcuts.push(b);
    return b;
  }
  root.onkeydown = (e) => {
    const offsets = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -13,
      ArrowDown: 13,
      Home: -limit,
      End: limit,
    };
    if (
      !hasKey(offsets, e.key) ||
      !(e.target instanceof HTMLButtonElement) ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey
    )
      return;
    e.stopPropagation();
    e.preventDefault();
    const position = shortcuts.indexOf(e.target);
    const next = Math.max(0, Math.min(previous.length - 1, position + offsets[e.key]));
    const target = shortcuts[next];
    pick(Number(target.dataset.index), e);
    target.focus();
  };
  return (doc: VoxelDocument, active: number, selected: ReadonlySet<number>) => {
    let list = cache.get(doc);
    if (!list) {
      list = initialColors(doc);
      cache.set(doc, list);
    }
    if (
      list === previous &&
      lastColor === active &&
      lastSelection === selected &&
      doc.revision === lastRevision
    )
      return;
    if (!list.includes(active)) {
      if (list.length === limit) list.shift();
      list.push(active);
    }
    for (const [i, index] of list.entries()) {
      const b = shortcuts[i] ?? button();
      const color = hex(doc.palette[index]);
      if (b.dataset.index !== String(index) || b.dataset.color !== color) {
        b.dataset.index = String(index);
        b.dataset.color = color;
        b.style.backgroundColor = color;
        b.title = index + " · " + color.toUpperCase();
        b.setAttribute("aria-label", "Быстрый цвет " + b.title);
      }
      b.hidden = false;
      b.tabIndex = index === active ? 0 : -1;
      press(b, selected.has(index));
    }
    for (let i = list.length; i < shortcuts.length; i++) shortcuts[i].hidden = true;
    previous = list;
    lastColor = active;
    lastSelection = selected;
    lastRevision = doc.revision;
  };
}
