import assert from "node:assert/strict";
import test from "node:test";
import { VoxelDocument } from "../src/model/document.ts";
import { VoxelVolume } from "../src/model/volume.ts";
import { EditorSession } from "../src/editor/session.ts";
import { applyBrush, newBrush } from "../src/editor/brushes.ts";
import { BoxDraft } from "../src/editor/box-draft.ts";
import { dragBox, handleDirections } from "../src/ui/box-handles.ts";

const fresh = (n = 16) => new EditorSession(new VoxelDocument(new VoxelVolume([n, n, n])));
const cells = (v) => [...v.occupied()].sort();
const box = (s, options = {}) => ({
  session: s,
  tool: "add",
  color: 27,
  start: [4, 5, 6],
  end: [7, 7, 6],
  normal: [0, 0, 1],
  ...options,
  brush: { ...newBrush(), shape: "box", depth: 3, gizmo: true, ...options.brush },
});

test("opt-in box exactly matches ordinary B for a clipped centred stroke, shell, taper, masks, mirrors and through axes", () => {
  assert.equal(newBrush().gizmo, false);
  for (const tool of ["add", "paint", "erase"]) {
    for (const settings of [
      { mask: "off", centerShape: true, equalSides: true, evenShape: true, hollow: true },
      { mask: "inside", taper: true, mirror: [true, false, true] },
      { mask: "outside", axes: [false, true, false], mirror: [true, true, false] },
    ]) {
      const s = fresh();
      for (let z = 0; z < 16; z++)
        for (let y = 0; y < 16; y++)
          for (let x = 0; x < 16; x++) if ((x + y + z) % 3 === 0) s.active.volume.set(x, y, z, 11);
      s.selectBox([0, 0, 0], [7, 8, 10]);
      s.doc.materials[27] = { type: "emit", emission: 3 };
      const initial = cells(s.active.volume);
      const stroke = box(s, { tool, brush: settings, start: [1, 2, 7], end: [5, 5, 7] });
      const draft = new BoxDraft(stroke);
      const first = cells(draft.preview.active.volume);
      assert.equal(draft.preview.doc.materials, s.doc.materials);
      assert.deepEqual(cells(s.active.volume), initial);
      assert.equal(s.dirty, false);
      assert.ok(draft.update([5, 5, 2], false, undefined, { origin: [2, 4, 7] }));
      assert.ok(draft.update(draft.size, false, undefined, { origin: draft.base.min }));
      assert.deepEqual(cells(draft.preview.active.volume), first);
      assert.equal(applyBrush(stroke), draft.changed);
      assert.deepEqual(cells(s.active.volume), first);
      assert.equal(draft.commit(), false);
    }
  }
});

test("changing box position and direction recomputes exact taper from the ground and commits one reversible edit", () => {
  const s = fresh();
  const draft = new BoxDraft(box(s, { brush: { taper: true } }));
  assert.equal(draft.direction, 3);
  assert.ok(draft.update([5, 5, 3], false, undefined, { origin: [2, 2, 3], direction: -3 }));
  assert.equal(draft.preview.active.volume.get(2, 2, 5), 27);
  assert.equal(draft.preview.active.volume.get(2, 2, 3), 0);
  assert.equal(draft.preview.active.volume.get(4, 4, 3), 27);
  assert.ok(draft.update([5, 5, 4]));
  assert.deepEqual(draft.origin, [2, 2, 2]);
  assert.equal(draft.update([0, 5, 4]), false);
  assert.equal(draft.commit(), false);
  assert.equal(draft.update([3, 5, 3], false, undefined, { origin: [14, 2, 1] }), false);
  assert.equal(draft.commit(), false);
  assert.equal(draft.preview, s);
  assert.ok(draft.update([5, 5, 3], false, undefined, { origin: [6, 6, 9], direction: 1 }));
  const expected = cells(draft.preview.active.volume);
  assert.equal(s.undoStack.length, 0);
  assert.ok(draft.commit());
  assert.deepEqual(cells(s.active.volume), expected);
  assert.equal(s.undoStack.length, 1);
  assert.equal(draft.commit(), false);
  assert.ok(s.undo());
  assert.equal(s.dirty, false);
  assert.equal(s.active.volume.count, 0);
  assert.ok(s.redo());
  assert.deepEqual(cells(s.active.volume), expected);
});

test("box drafts refuse stale layers, selection, anchors and revisions without consuming saved redo", () => {
  for (const mutate of [
    (s) => s.lock(),
    (s) => s.addLayer(),
    (s) => s.selectAll(),
    (s) => s.selectCorner([1, 2, 3]),
    (s) => s.write([[2, 1, 0, 5]]),
  ]) {
    const s = fresh();
    s.write([[0, 0, 0, 7]]);
    const draft = new BoxDraft(box(s));
    mutate(s);
    const final = cells(s.active.volume),
      steps = s.undoStack.length;
    assert.equal(draft.commit(), false);
    assert.equal(s.undoStack.length, steps);
    assert.deepEqual(cells(s.active.volume), final);
  }
  const s = fresh();
  s.write([[1, 2, 3, 17]]);
  s.undo();
  new BoxDraft(box(s));
  assert.equal(s.dirty, false);
  assert.ok(s.redo());
  assert.equal(s.active.volume.get(1, 2, 3), 17);
});

test("brush selection combines mirrored occupied cells privately and a volume selection retains empty margins", () => {
  const s = fresh();
  s.write([
    [2, 2, 2, 1],
    [13, 2, 2, 2],
    [12, 2, 2, 3],
    [7, 7, 7, 4],
  ]);
  s.selectCells([[7, 7, 7]]);
  s.saved = s.current;
  s.lock(s.active);
  s.saved = s.current;
  const steps = s.undoStack.length;
  const selection = new BoxDraft(
    box(s, {
      tool: "select",
      start: [2, 2, 2],
      end: [3, 2, 2],
      brush: { mirror: [true, false, false], depth: 1 },
    }),
    "add",
  );
  assert.equal(selection.preview.selectionVolume.count, 4);
  assert.equal(s.selectionCount, 1);
  assert.ok(selection.commit());
  assert.equal(s.selectionCount, 4);
  assert.equal(s.undoStack.length, steps);
  const area = new BoxDraft(box(s, { tool: "select", area: true, start: [3, 3, 3], end: [6, 6, 5] }));
  assert.ok(area.commit());
  assert.deepEqual(s.selection, { min: [3, 3, 3], max: [6, 6, 5] });
  assert.equal(s.selectionCount, 0);
  assert.equal(s.dirty, false);
  assert.throws(() => new BoxDraft(box(s)), /недоступен/);
});

test("dense box previews use packed rows and reversing an edit restores the original layer", () => {
  const s = fresh(64);
  const draft = new BoxDraft(box(s, { start: [0, 0, 0], end: [63, 63, 0], brush: { depth: 64 } }));
  assert.equal(draft.preview.active.volume.count, 64 ** 3);
  assert.ok(draft.update([1, 2, 3], false, undefined, { origin: [2, 5, 6] }));
  assert.equal(draft.preview.active.volume.count, 6);
  assert.equal(s.active.volume.count, 0);
  assert.ok(draft.update([64, 64, 64], false, undefined, { origin: [0, 0, 0] }));
  assert.ok(draft.commit());
  const erase = new BoxDraft(
    box(s, { tool: "erase", start: [0, 0, 63], end: [63, 63, 63], brush: { depth: 64 } }),
  );
  assert.equal(erase.preview.active.volume.count, 0);
  assert.equal(s.active.volume.count, 64 ** 3);
  assert.ok(erase.commit());
  assert.ok(s.undo());
  assert.equal(s.active.volume.count, 64 ** 3);
});

test("all six grips isolate the dragged face, preserve the opposite face and clamp symmetric changes", () => {
  const start = { origin: [3, 4, 5], values: [6, 7, 8], both: false },
    grid = [16, 16, 16];
  for (const axis of [0, 1, 2])
    for (const sign of [-1, 1]) {
      const move = dragBox(start, grid, axis, sign, "move", 2, false);
      assert.deepEqual(move.values, start.values);
      assert.equal(move.origin[axis], start.origin[axis] + 2);
      const resize = dragBox(start, grid, axis, sign, "resize", sign * 2, false);
      assert.equal(resize.origin[axis], start.origin[axis] - (sign < 0 ? 2 : 0));
      assert.equal(resize.values[axis], start.values[axis] + 2);
      const both = dragBox(start, grid, axis, sign, "resize", sign * 100, true);
      assert.equal(
        both.origin[axis] * 2 + both.values[axis],
        start.origin[axis] * 2 + start.values[axis],
      );
      assert.ok(both.origin[axis] >= 0 && both.origin[axis] + both.values[axis] <= 16);
      const trim = dragBox(start, grid, axis, sign, "resize", -100 * sign, true);
      assert.equal(trim.values[axis], start.values[axis] % 2 ? 1 : 2);
    }
  const top = handleDirections({
    unit: [
      [12, 0],
      [0, -12],
      [0, 0],
    ],
    scale: 12,
  });
  assert.ok(top[2].fallback);
  assert.ok(top[2].direction.every((n) => Math.abs(n) > 0.6));
});

test("packed rows agree with the ordinary brush at overlapping mirror centres, partial words, clipped shells and through axes", () => {
  const size = [35, 33, 31];
  const seed = new VoxelVolume(size);
  for (let z = 0; z < size[2]; z++)
    for (let y = 0; y < size[1]; y++)
      for (let x = 0; x < size[0]; x++) {
        if ((x + 3 * y + 7 * z) % 5 === 0) seed.set(x, y, z, (x + z) % 2 ? 27 : 37);
      }
  for (const tool of ["paint", "erase", "add"]) {
    for (const style of [
      { mirror: [true, true, true], mask: "off" },
      { mirror: [true, false, true], axes: [false, true, false], mask: "inside" },
      {
        mirror: [false, true, true],
        centerShape: true,
        evenShape: true,
        hollow: true,
        mask: "outside",
      },
      { mirror: [true, false, true], hollow: true, axes: [false, false, true], mask: "inside" },
    ]) {
      const s = new EditorSession(new VoxelDocument(seed.clone()));
      if (style.mask === "inside") s.selectBox([1, 1, 2], [31, 23, 28]);
      else if (style.mask === "outside") s.selectColor(37);
      const expected = new EditorSession(new VoxelDocument(seed.clone()));
      expected.setSelection(s.selection);
      const z = tool === "add" ? 2 : 28;
      const stroke = box(s, {
        tool,
        brush: { ...style, depth: 24 },
        start: [3, 4, z],
        end: [27, 29, z],
      });
      const draft = new BoxDraft(stroke);
      assert.ok(draft.bits);
      const oldMask = s.selection;
      const changed = applyBrush({ ...stroke, session: expected });
      assert.equal(draft.changed, changed);
      assert.ok(draft.preview.active.volume.sameCells(expected.active.volume));
      assert.equal(draft.commit(), changed);
      assert.ok(s.active.volume.sameCells(expected.active.volume));
      if (changed) {
        assert.ok(s.undo());
        assert.ok(s.active.volume.sameCells(seed));
        if (tool === "paint") assert.equal(s.selection, oldMask);
      }
    }
  }
});

test("a large mirrored brush selection includes both halves regardless of the paint mask", () => {
  const s = fresh(64);
  s.write([
    [1, 1, 1, 7],
    [62, 62, 62, 25],
    [12, 50, 9, 20],
    [59, 13, 32, 21],
  ]);
  s.selectColor(25);
  const previous = s.selection;
  const draft = new BoxDraft(
    box(s, {
      tool: "select",
      start: [0, 0, 15],
      end: [29, 29, 15],
      brush: { depth: 16, mirror: [true, true, true], mask: "inside" },
    }),
    "subtract",
  );
  assert.ok(draft.bits);
  assert.equal(draft.preview.selection, null);
  assert.equal(s.selection, previous);
  const replace = new BoxDraft(draft.source);
  assert.equal(replace.preview.selectionVolume.count, 3);
  assert.equal(replace.preview.selection.mask.has(12, 50, 9), true);
  assert.equal(replace.preview.selection.mask.has(59, 13, 32), false);
  assert.ok(replace.commit());
  assert.equal(s.selectionCount, 3);
});
