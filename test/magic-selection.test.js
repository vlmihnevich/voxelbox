import test from "node:test";
import assert from "node:assert/strict";
import { VoxelDocument } from "../src/model/document.ts";
import { VoxelVolume } from "../src/model/volume.ts";
import { Project } from "../src/scene/project.ts";
import { applyBrush, newBrush } from "../src/editor/brushes.ts";
import { addFrame } from "../src/scene/animation.ts";
import { fits, wrapPlacement } from "../src/editor/region.ts";

// The independent QA-13 fixture. Two pedestals share colour 53 (48 and 36
// cells), their front walls use 42 and the common floor uses 13.
function pedestals() {
  const cells = [];
  for (let x = 1; x < 15; x++)
    for (let y = 2; y < 14; y++) for (let z = 0; z < 2; z++) cells.push([x, y, z, 13]);
  for (const x of [3, 4, 5, 6, 10, 11, 12])
    for (let y = 5; y < 10; y++) for (let z = 2; z < 5; z++) cells.push([x, y, z, y === 5 ? 42 : 53]);
  const p = new Project(new VoxelDocument(new VoxelVolume([16, 16, 8])));
  p.session.write(cells);
  assert.equal(p.session.active.volume.count, 441);
  return p;
}
function voxels(volume) {
  const cells = [];
  volume.forEach((x, y, z, index) => cells.push([x, y, z, index]));
  assert.equal(cells.length, volume.count);
  return cells;
}
const dump = (s) => voxels(s.active.volume).sort().join("|");
function columns(volume, color) {
  const found = new Set();
  volume.forEach((x, _y, _z, index) => index === color && found.add(x));
  return [...found].sort((a, b) => a - b);
}

test("Undo and Redo of Delete restore the QA-13 mask and a second Delete stays inside it", () => {
  const s = pedestals().session;
  s.journal.restoresSelection = true;
  const before = dump(s);
  s.selectColor(53);
  const mask = s.selection;
  assert.equal(s.selectionCount, 84);
  assert.ok(s.removeSelection());
  assert.equal(s.active.volume.count, 357);
  assert.equal(s.selection, null);
  assert.ok(s.undo());
  assert.equal(dump(s), before);
  assert.equal(s.selection, mask);
  assert.equal(s.selectionCount, 84);
  assert.ok(s.redo());
  assert.equal(s.active.volume.count, 357);
  assert.equal(s.selection, null);
  assert.ok(s.undo());
  assert.ok(s.removeSelection());
  assert.equal(s.active.volume.count, 357);
});

test("Undo keeps its previous selection rules in the Voxelbox profile", () => {
  const s = pedestals().session;
  s.selectColor(53);
  s.removeSelection();
  s.undo();
  assert.equal(s.active.volume.count, 441);
  assert.equal(s.selection, null);
});

test("cut, erase strokes, transforms and shared colours return the exact earlier mask", () => {
  const s = pedestals().session;
  s.journal.restoresSelection = true;
  const edits = {
    cut: () => s.copy(true),
    move: () => s.move([1, 0, 0]),
    flip: () => s.flip(0),
    colour: () => s.setColor(53, 0x123456),
    erase() {
      s.beginStroke();
      for (const x of [4, 5])
        applyBrush({
          session: s,
          brush: newBrush(),
          start: [x, 8, 4],
          end: [x, 8, 4],
          normal: [0, 0, 1],
          hit: [x, 8, 4],
          tool: "erase",
          color: 1,
        });
      return s.endStroke();
    },
  };
  for (const [name, edit] of Object.entries(edits)) {
    const cells = dump(s);
    s.selectColor(53);
    const mask = s.selection;
    assert.ok(edit(), name);
    const after = s.selection;
    const changed = dump(s);
    s.undo();
    assert.equal(dump(s), cells, name);
    assert.equal(s.selection, mask, name);
    s.redo();
    assert.equal(dump(s), changed, name);
    assert.equal(s.selection, after, name + " redo");
    s.undo();
    assert.equal(s.selection, mask, name + " second undo");
  }
});

test("a restored mask never moves to another or hidden layer", () => {
  const s = pedestals().session;
  s.journal.restoresSelection = true;
  const first = s.active;
  s.addLayer();
  s.selectLayer(first);
  s.selectColor(53);
  s.removeSelection();
  s.selectLayer(s.doc.layers[1]);
  s.undo();
  assert.equal(first.volume.count, 441);
  assert.equal(s.selection, null);
});

test("cancelling a second corner returns the replaced mask", () => {
  const s = pedestals().session;
  s.selectColor(53);
  const mask = s.selection;
  assert.ok(s.selectCorner([1, 2, 0], "replace"));
  assert.equal(s.selection, null);
  assert.ok(s.cancelCorner());
  assert.equal(s.selection, mask);
  assert.equal(s.anchor, null);
  assert.equal(s.cancelCorner(), false);
  s.selectCorner([1, 2, 0], "add");
  s.cancelCorner();
  assert.equal(s.selection, mask);
});

test("QA-13 drag by five wraps 24 cells through the grid with their mask in one edit", () => {
  const s = pedestals().session;
  s.journal.restoresSelection = true;
  const before = dump(s);
  s.selectColor(53);
  const mask = s.selection;
  const steps = s.undoStack.length;
  assert.ok(s.beginDrag([4, 8, 4], true));
  s.placement.origin = [s.placement.origin[0] + 5, ...s.placement.origin.slice(1)];
  assert.ok(fits(s.active.volume, s.placement.fragment, s.placement.origin));
  assert.ok(s.commitPlacement());
  const { volume } = s.active;
  assert.deepEqual(columns(volume, 53), [0, 1, 8, 9, 10, 11, 15]);
  assert.equal(volume.count, 441);
  let wrapped = 0;
  volume.forEach((x, _y, _z, index) => (wrapped += Number(index === 53 && x < 2)));
  assert.equal(wrapped, 24);
  assert.equal(s.selectionCount, 84);
  for (const x of [0, 1, 8, 9, 10, 11, 15]) assert.ok(s.isSelected(x, 8, 4));
  assert.equal(s.isSelected(4, 8, 4), false);
  assert.equal(s.undoStack.length, steps + 1);
  s.undo();
  assert.equal(dump(s), before);
  assert.equal(s.selection, mask);
});

test("cyclic drags cross both edges of all three axes and full periods are identities", () => {
  const size = [16, 16, 8];
  for (let axis = 0; axis < 3; axis++)
    for (const step of [-size[axis], -11, -3, 3, 11, size[axis], 3 * size[axis] + 1]) {
      const s = pedestals().session;
      s.selectColor(53);
      const expected = new Map();
      const cells = voxels(s.active.volume);
      for (const [x, y, z, c] of cells) if (c !== 53) expected.set([x, y, z].join(), c);
      for (const cell of cells) {
        if (cell[3] !== 53) continue;
        const next = cell.slice(0, 3);
        next[axis] = (((next[axis] + step) % size[axis]) + size[axis]) % size[axis];
        expected.set(next.join(), 53);
      }
      s.beginDrag([4, 8, 4], true);
      s.placement.origin[axis] += step;
      assert.ok(s.commitPlacement());
      const actual = new Map();
      for (const [x, y, z, c] of voxels(s.active.volume)) actual.set([x, y, z].join(), c);
      assert.deepEqual(new Map([...actual].sort()), new Map([...expected].sort()), axis + "/" + step);
      assert.equal(s.selectionCount, 84);
    }
});

test("a box selection split by the edge continues as an exact mask, inside the grid it stays a box", () => {
  for (const [step, split] of [
    [2, false],
    [11, true],
  ]) {
    const s = pedestals().session;
    s.selectBox([3, 5, 2], [6, 9, 4]);
    s.beginDrag([4, 8, 4], true);
    s.placement.origin[0] += step;
    s.commitPlacement();
    assert.equal(!!s.selection.mask, split);
    assert.equal(s.selectionCount, 60);
  }
});

test("without a mask every selected layer cycles through the complete grid in one undo", () => {
  const s = pedestals().session;
  const first = s.active;
  s.addLayer();
  s.write([[15, 0, 7, 9]]);
  const second = s.active;
  s.selectLayer(first, "toggle");
  const steps = s.undoStack.length;
  assert.ok(s.beginDrag([4, 8, 4], true));
  s.placement.origin[0] += 5;
  assert.ok(s.commitPlacement());
  assert.equal(first.volume.count, 441);
  assert.deepEqual(columns(first.volume, 53), [0, 1, 8, 9, 10, 11, 15]);
  assert.equal(second.volume.get(4, 0, 7), 9);
  assert.equal(s.placement, null);
  assert.equal(s.undoStack.length, steps + 1);
  s.undo();
  assert.deepEqual(columns(first.volume, 53), [3, 4, 5, 6, 10, 11, 12]);
  assert.equal(second.volume.get(15, 0, 7), 9);
});

test("ordinary drags and paste still refuse the edge, and wrapping does not mark the clipboard", () => {
  const s = pedestals().session;
  s.selectColor(53);
  s.copy();
  s.beginDrag([4, 8, 4]);
  s.placement.origin[0] += 5;
  assert.equal(s.commitPlacement(), false);
  s.placement = null;
  s.beginDrag([4, 8, 4], true);
  s.placement = null;
  s.beginPlacement("paste");
  s.placement.origin[0] += 5;
  assert.equal(s.placement.fragment.cyclic, undefined);
  assert.equal(s.commitPlacement(), false);
  const { fragment, origin } = wrapPlacement(s.doc.size, s.clipboard, [1, 2, 3]);
  assert.deepEqual(origin, [1, 2, 3]);
  assert.equal(fragment.cells, s.clipboard.cells);
});

// Run the real keydown handler. Only the surrounding page is replaced.
async function keyboard(t) {
  class FakeElement {
    closest() {
      return null;
    }
  }
  const saved = new Map();
  const define = (name, value) => {
    saved.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
    Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  };
  define("window", new EventTarget());
  define("Element", FakeElement);
  define("HTMLElement", FakeElement);
  define("localStorage", { getItem: () => null, setItem() {} });
  define("document", { querySelector: () => null, getElementById: () => null });
  const { keys } = await import("../src/ui/bindings.ts");
  const { shortcuts } = await import("../src/ui/shortcuts.ts");
  const { syncBrush } = await import("../src/ui/console-brush.ts");
  t.after(() => {
    keys.setProfile("voxelbox");
    for (const [name, old] of saved)
      if (old) Object.defineProperty(globalThis, name, old);
      else delete globalThis[name];
  });
  const p = pedestals();
  const canvas = new FakeElement();
  const brush = newBrush();
  const state = { tool: "select", mode: "model", gesture: false, message: "" };
  const refresh = () => syncBrush(brush, state.tool);
  const zoom = Object.assign(() => {}, {
    cancel() {
      const active = state.gesture;
      state.gesture = false;
      return active;
    },
  });
  shortcuts({
    getSession: () => p.session,
    getTool: () => state.tool,
    getMode: () => state.mode,
    getColor: () => 79,
    chooseTool(tool) {
      state.tool = tool;
      refresh();
    },
    setMode: (mode) => (state.mode = mode === "return" ? "model" : mode),
    status: (text) => (state.message = text),
    selection: {
      act(name) {
        if (name === "delete") p.session.removeSelection();
        else if (name === "clear") p.session.clearSelection();
        else if (name === "cancel") p.session.placement = null;
        else assert.fail("unexpected action " + name);
      },
    },
    brush,
    canvas,
    zoom,
    camera: { projection: "orthographic" },
    refresh,
    redraw() {},
  });
  const press = (code, modifiers = {}) => {
    const event = new Event("keydown", { cancelable: true });
    Object.defineProperty(event, "target", { value: canvas });
    Object.assign(event, { code, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false });
    window.dispatchEvent(Object.assign(event, modifiers));
  };
  return { keys, p, brush, state, press, refresh };
}

test("the keyboard keeps a mask on Esc only in the MagicaVoxel profile", async (t) => {
  const { keys, p, brush, state, press, refresh } = await keyboard(t);
  const count = () => p.session.active.volume.count;
  const s = p.session;

  await t.test("Esc then Delete removes 84 cells, Undo returns both", () => {
    keys.setProfile("magic");
    s.selectColor(53);
    press("Escape");
    assert.equal(s.selectionCount, 84);
    assert.match(state.message, /Ctrl \+ D/);
    press("Delete");
    assert.equal(count(), 357);
    s.undo();
    assert.equal(count(), 441);
    assert.equal(s.selectionCount, 84);
  });
  await t.test("Ctrl+D is the explicit clear, Delete without a mask clears the layer", () => {
    press("KeyD", { ctrlKey: true });
    assert.equal(s.selection, null);
    press("KeyD", { ctrlKey: true });
    assert.equal(count(), 441);
    press("Delete");
    assert.equal(count(), 0);
    s.undo();
    assert.equal(count(), 441);
  });
  await t.test("an active gesture and a placement consume Esc before the mask", () => {
    s.selectColor(53);
    const mask = s.selection;
    state.gesture = true;
    press("Escape");
    assert.equal(state.gesture, false);
    assert.equal(s.selection, mask);
    s.beginPlacement("move");
    press("Escape");
    assert.equal(s.placement, null);
    assert.equal(s.selection, mask);
  });
  await t.test("an unfinished box is cancelled first and never turns Delete into a full clear", () => {
    const mask = s.selection;
    s.selectCorner([1, 2, 0], "replace");
    press("Delete");
    assert.equal(count(), 441);
    press("Escape");
    assert.equal(s.selection, mask);
  });
  await t.test("Esc in render only leaves the render", () => {
    const mask = s.selection;
    state.mode = "render";
    press("Escape");
    assert.equal(state.mode, "model");
    assert.equal(s.selection, mask);
  });
  await t.test("N starts by colour and then recalls the chosen connectivity", () => {
    press("KeyN");
    assert.equal(brush.select, "color");
    // A panel button writes the field and refreshes the editor.
    brush.select = "connected";
    refresh();
    press("KeyV");
    press("KeyN");
    assert.equal(brush.select, "connected");
  });
  await t.test("Voxelbox still clears on Esc, does not restore masks and uses connected N", () => {
    keys.setProfile("voxelbox");
    press("KeyN");
    assert.equal(brush.select, "connected");
    s.selectColor(53);
    press("Escape");
    assert.equal(s.selection, null);
    press("Delete");
    assert.equal(count(), 441);
    s.selectColor(53);
    press("Delete");
    s.undo();
    assert.equal(count(), 441);
    assert.equal(s.selection, null);
  });
});

test("N in the Voxelbox profile does not become the initial choice of the MagicaVoxel profile", async (t) => {
  const { keys, brush, press } = await keyboard(t);
  press("KeyN");
  assert.equal(brush.select, "connected");
  press("KeyV");
  press("KeyA");
  keys.setProfile("magic");
  press("KeyN");
  assert.equal(brush.select, "color");
});

test("the first edit of a held animation frame returns its mask on Undo", () => {
  const p = pedestals();
  p.journal.restoresSelection = true;
  addFrame(p, "shapes");
  p.setFrame(1);
  assert.equal(p.heldFrame, true);
  p.session.selectColor(53);
  assert.ok(p.session.removeSelection());
  assert.equal(p.session.active.volume.count, 357);
  assert.ok(p.session.undo());
  assert.equal(p.session.active.volume.count, 441);
  assert.equal(p.session.selectionCount, 84);
});

test("independent journals keep different selection policies while both models are editable", () => {
  const original = pedestals(),
    compat = pedestals();
  compat.journal.restoresSelection = true;
  for (const { session } of [compat, original]) {
    session.selectColor(53);
    session.removeSelection();
  }
  original.undo();
  compat.undo();
  assert.equal(original.session.selection, null);
  assert.equal(compat.session.selectionCount, 84);
  assert.ok(compat.session.removeSelection());
  assert.equal(compat.session.active.volume.count, 357);
});
