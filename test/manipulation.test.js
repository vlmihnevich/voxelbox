import test from "node:test";
import assert from "node:assert/strict";
import { VoxelDocument } from "../src/model/document.ts";
import { EditorSession } from "../src/editor/session.ts";
import { Manipulation } from "../src/editor/manipulation.ts";
function session() {
  const s = new EditorSession(new VoxelDocument());
  s.write([
    [6, 7, 8, 5],
    [7, 7, 8, 6],
    [6, 8, 8, 7],
    [17, 18, 19, 20],
  ]);
  s.selectBox([6, 7, 8], [7, 8, 8]);
  s.saved = s.current;
  return s;
}
test("manipulator preview uses an immutable snapshot, commit gives one undo and preserves the mask", () => {
  const s = session();
  s.selectAll();
  s.selectColor(20, "subtract");
  const source = [...s.active.volume.occupied()];
  const g = new Manipulation(s, "scale");
  assert.ok(g.update([4, 4, 2]));
  assert.equal(g.preview.doc.visibleVolume.count, 25);
  assert.equal(s.dirty, false);
  assert.equal(g.update([65, 2, 1]), false);
  assert.equal(g.commit(), false);
  assert.equal(s.dirty, false);
  g.update([4, 4, 2], true);
  assert.deepEqual(g.box.min, [5, 6, 7]);
  assert.ok(g.commit());
  assert.equal(s.selectionCount, 24);
  assert.ok(s.selection.mask);
  assert.equal(s.active.volume.count, 25);
  assert.equal(g.commit(), false);
  s.undo();
  assert.deepEqual([...s.active.volume.occupied()], source);
  assert.equal(s.dirty, false);
});
test("repeat keeps explicit spacing, loop wraps and opposing angle changes do not degrade the source", () => {
  const s = session();
  const g = new Manipulation(s, "repeat");
  assert.ok(g.update([3, 2, 1], false, [2, 1, 0]));
  assert.equal(g.preview.active.volume.count, 19);
  assert.equal(g.preview.active.volume.get(14, 10, 8), 5);
  assert.equal(g.preview.active.volume.get(13, 10, 8), 0);
  const turn = new Manipulation(s, "rotate");
  for (const n of [13, 42, 71, 88, 180, 90]) turn.update([0, 0, n]);
  assert.equal(turn.preview.active.volume.get(7, 7, 8), 5);
  assert.equal(turn.commit(), true);
  assert.equal(g.commit(), false);
  const loop = new Manipulation(s, "loop");
  loop.update([1, 0, 0]);
  assert.equal(loop.preview.active.volume.get(6, 7, 8), 5);
});
test("interactive crop checks all locked layers before touching any data", () => {
  const s = session();
  s.addLayer(true);
  s.lock(s.doc.layers[0]);
  const g = new Manipulation(s, "resize");
  assert.equal(g.update([8, 8, 8]), false);
  assert.equal(g.commit(), false);
  s.lock(s.doc.layers[0]);
  const h = new Manipulation(s, "resize");
  assert.ok(h.update([15, 15, 15]));
  assert.ok(h.trims);
  assert.ok(h.commit());
  assert.equal(s.active.volume.count, 3);
  s.undo();
  assert.equal(s.active.volume.count, 4);
});
