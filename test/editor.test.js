import test from "node:test";
import assert from "node:assert/strict";
import { VoxelDocument } from "../src/model/document.ts";
import { VoxelVolume, chunkKey, chunkOrigin } from "../src/model/volume.ts";
import { EditorSession } from "../src/editor/session.ts";
import { fits } from "../src/editor/region.ts";

const fresh = (size) => new EditorSession(new VoxelDocument(new VoxelVolume(size)));
const cells = (s) => [...s.active.volume.occupied()].sort();
const row = (s, n) => Array.from({ length: n }, (_, x) => s.active.volume.get(x, 0, 0));

test("atomic chunk writes, shared snapshots and incremental overlay across revisions", () => {
  const s = fresh([256, 256, 256]);
  const a = s.active;
  s.write([
    [255, 255, 255, 255],
    [0, 0, 0, 7],
  ]);
  const clone = a.volume.clone();
  clone.set(0, 0, 0, 9);
  assert.equal(a.volume.get(0, 0, 0), 7);
  const key = chunkKey(255, 255, 255);
  assert.deepEqual(chunkOrigin(key), [248, 248, 248]);
  assert.equal(a.volume.chunkCount(key), 1);
  assert.deepEqual([...a.volume.occupied(key)], [[255, 255, 255, 255]]);
  s.addLayer();
  const before = s.doc.revision,
    composite = s.doc.visibleVolume;
  assert.throws(
    () =>
      s.write([
        [0, 0, 0, 5],
        [1, 0, 0, 256],
      ]),
    RangeError,
  );
  assert.throws(
    () =>
      s.write([
        [0, 0, 0, 5],
        [256, 0, 0, 8],
      ]),
    RangeError,
  );
  assert.equal(s.active.volume.count, 0);
  assert.equal(s.doc.revision, before);
  s.write([[255, 255, 255, 6]]);
  s.write([[0, 0, 0, 2]]);
  assert.deepEqual(s.doc.changedChunks(before), new Set([0, key]));
  assert.equal(s.doc.visibleVolume, composite);
  assert.equal(composite.get(255, 255, 255), 6);
  s.undo();
  assert.equal(s.doc.visibleVolume.get(0, 0, 0), 7);
  s.undo();
  assert.equal(s.doc.visibleVolume.get(255, 255, 255), 255);
  assert.equal(s.doc.visibleVolume.count, 2);
  const after = s.doc.revision;
  s.setColor(255, 0xbadcab);
  s.rename("Тест");
  assert.deepEqual(s.doc.changedChunks(after), new Set());
  s.toggle(a);
  assert.equal(s.doc.changedChunks(after), null);
  assert.equal(s.doc.visibleVolume.count, 0);
});

test("stroke cancellation, no-op writes, redo branch and saved state", () => {
  const s = fresh();
  s.write([[0, 0, 0, 1]]);
  s.saved = s.current;
  s.beginStroke();
  for (let i = 0; i < 40; i++) s.patch((set) => set(i % 8, 0, 0, i + 1));
  s.endStroke();
  assert.equal(s.undoStack.length, 2);
  assert.deepEqual(s.current.chunks, [0]);
  assert.deepEqual(row(s, 2), [33, 34]);
  s.undo();
  assert.equal(s.dirty, false);
  assert.deepEqual(row(s, 2), [1, 0]);
  s.beginStroke();
  s.write([[0, 0, 0, 8]]);
  s.write([[0, 0, 0, 1]]);
  assert.equal(s.endStroke(), false);
  s.beginStroke();
  s.write([[1, 1, 1, 5]]);
  s.endStroke(true);
  assert.equal(s.dirty, false);
  assert.equal(s.active.volume.count, 1);
  assert.equal(s.redo(), true);
  assert.deepEqual(row(s, 2), [33, 34]);
  s.undo();
  s.write([[0, 0, 0, 3]]);
  assert.equal(s.redo(), false);
  assert.equal(s.dirty, true);
  for (let i = 0; i < 300; i++) s.write([[0, 0, 0, i % 2]]);
  assert.equal(s.undoStack.length, 256);
  while (s.undo()) {
    /* Undo to the trimmed history boundary. */
  }
  assert.equal(s.dirty, true);
});

test("layer selection, lock, isolation restoration, merging and one-step group recolor", () => {
  const s = fresh();
  const a = s.active;
  s.write([
    [0, 0, 0, 1],
    [2, 0, 0, 4],
  ]);
  s.addLayer();
  const b = s.active;
  s.write([[2, 0, 0, 2]]);
  s.addLayer();
  const c = s.active;
  s.write([[4, 0, 0, 3]]);
  s.toggle(c);
  s.solo(a);
  assert.deepEqual(
    s.doc.layers.map((l) => l.visible),
    [true, false, false],
  );
  s.solo(b);
  s.solo(b);
  assert.deepEqual(
    s.doc.layers.map((l) => l.visible),
    [true, true, false],
  );
  s.selectLayer(a);
  s.selectLayer(c, "range");
  assert.deepEqual(s.targets, [a, b, c]);
  assert.equal(s.recolorLayer(7), false);
  s.selectLayer(c, "toggle");
  assert.deepEqual(s.targets, [a, b]);
  s.lock(b);
  const prev = s.current;
  for (const change of [
    s.recolorLayer(7),
    s.moveLayers([1, 0, 0]),
    s.removeLayer(),
    s.mergeLayers(),
    s.write([[2, 0, 0, 4]]),
  ])
    assert.equal(change, false);
  assert.equal(s.current, prev);
  s.selectAll();
  assert.equal(s.copy(), true);
  assert.equal(s.copy(true), false);
  s.lock(b);
  assert.ok(s.recolorLayer(7));
  assert.equal(a.volume.get(0, 0, 0), 7);
  assert.equal(b.volume.get(2, 0, 0), 7);
  assert.equal(c.volume.get(4, 0, 0), 3);
  assert.equal(s.doc.visibleVolume.count, 2);
  s.undo();
  assert.equal(a.volume.get(2, 0, 0), 4);
  assert.equal(b.volume.get(2, 0, 0), 2);
  assert.ok(s.moveLayers([1, 0, 0]));
  assert.equal(a.volume.get(1, 0, 0), 1);
  assert.equal(b.volume.get(3, 0, 0), 2);
  assert.equal(s.moveLayers([-2, 0, 0]), false);
  s.undo();
  assert.ok(s.reorder(1));
  assert.deepEqual(s.doc.layers, [c, a, b]);
  s.undo();
  s.mergeLayers();
  assert.equal(s.doc.layers.length, 2);
  assert.deepEqual(row(s, 3), [1, 0, 2]);
  s.undo();
  assert.deepEqual(s.targets, [a, b]);
  assert.deepEqual(s.doc.layers, [a, b, c]);
});

test("irregular masks use exact indices and preserve unrelated voxels", () => {
  const s = fresh();
  s.write([
    [0, 0, 0, 1],
    [1, 0, 0, 2],
    [2, 0, 0, 1],
    [3, 1, 1, 3],
  ]);
  s.setColor(2, s.doc.palette[1]);
  s.selectConnected([0, 0, 0], "replace", true);
  assert.equal(s.selectionCount, 1);
  s.selectConnected([0, 0, 0]);
  assert.equal(s.selectionCount, 3);
  s.selectConnected([0, 0, 0], "replace", false, true);
  assert.equal(s.selectionCount, 4);
  s.selectColor(1, "subtract");
  assert.equal(s.selectionCount, 2);
  s.selectBox([1, 0, 0], [2, 1, 1], "intersect");
  assert.equal(s.selectionCount, 1);
  s.selectCells([[3, 1, 1]], "add");
  s.invertSelection();
  assert.equal(s.selectionCount, 2);
  s.fill(9, true);
  assert.deepEqual(row(s, 3), [9, 2, 9]);
  s.move([1, 0, 0]);
  assert.deepEqual(row(s, 4), [0, 9, 0, 9]);
  assert.ok(s.selection.mask);
  assert.equal(s.isSelected(2, 0, 0), false);
  s.undo();
  assert.deepEqual(row(s, 3), [9, 2, 9]);
  s.selectBox([0, 0, 1], [2, 0, 1]);
  s.selectCells([[1, 0, 1]], "subtract");
  s.fill(5);
  assert.equal(s.active.volume.get(1, 0, 1), 0);
  assert.equal(s.selectionCount, 2);
});

test("dense flood frontier, mask expansion and shrink at faces", () => {
  const s = fresh([24, 24, 24]);
  s.selectBox([0, 0, 0], [23, 23, 23]);
  s.fill(255);
  s.selectConnected([12, 12, 12]);
  assert.equal(s.selectionCount, 24 ** 3);
  s.growSelection(-1);
  assert.equal(s.selectionCount, 22 ** 3);
  s.selectCells([[0, 0, 0]]);
  s.growSelection(1);
  assert.equal(s.selectionCount, 4);
  s.selectAll();
  s.copy();
  assert.equal(s.clipboard.cells.length, 24 ** 3);
  s.addLayer();
  s.beginPlacement("paste");
  assert.ok(s.commitPlacement());
  assert.equal(s.selectionCount, 24 ** 3);
  assert.equal(s.active.volume.get(23, 23, 23), 255);
});

test("isolating a layer does not discard original visibility when changing the stack", () => {
  const s = fresh();
  const bottom = s.active;
  s.addLayer();
  const top = s.active;
  s.solo(top);
  assert.equal(bottom.visible, false);
  s.removeLayer();
  assert.equal(s.active, bottom);
  assert.equal(bottom.visible, true);
  s.undo();
  assert.equal(s.soloLayer, top);
  assert.equal(bottom.visible, false);
  s.solo(top);
  assert.equal(bottom.visible, true);
});

test("cached highlights update across chunk boundaries and discard stale move previews", () => {
  const s = fresh();
  s.write([
    [7, 4, 3, 1],
    [8, 4, 3, 2],
    [9, 4, 3, 3],
  ]);
  s.selectCells([
    [7, 4, 3],
    [8, 4, 3],
  ]);
  const overlay = s.selectionVolume;
  assert.equal(overlay.count, 2);
  assert.equal(overlay.get(8, 4, 3), 1);
  assert.equal(overlay.get(9, 4, 3), 0);
  s.write([[7, 4, 3, 0]]);
  assert.equal(s.selectionVolume, overlay);
  assert.equal(s.selectionCount, 1);
  s.beginPlacement("move");
  s.recolorLayer(12);
  assert.equal(s.placement, null);
  assert.equal(s.commitPlacement(), false);
  assert.equal(s.active.volume.get(8, 4, 3), 12);
});

test("placement transforms keep the move source and clipboard intact", () => {
  const s = fresh([4, 4, 4]);
  s.write([
    [0, 0, 0, 1],
    [1, 0, 0, 2],
    [0, 1, 0, 7],
  ]);
  s.selectBox([0, 0, 0], [1, 0, 0]);
  s.copy();
  s.beginPlacement("move");
  s.transformPlacement(2, "rotate");
  s.transformPlacement(1, "flip");
  assert.deepEqual(s.clipboard.size, [2, 1, 1]);
  assert.deepEqual(s.placement.fragment.size, [1, 2, 1]);
  assert.equal(fits(s.active.volume, s.placement.fragment, [0, 3, 0]), false);
  assert.ok(s.commitPlacement());
  assert.deepEqual(cells(s), [
    [0, 0, 0, 2],
    [0, 1, 0, 1],
  ]);
  s.undo();
  assert.deepEqual(cells(s), [
    [0, 0, 0, 1],
    [0, 1, 0, 7],
    [1, 0, 0, 2],
  ]);
});

test("quarter turns, scale, repeat, overlap and failed transform do not clip", () => {
  const s = fresh([8, 8, 8]);
  s.write([
    [0, 0, 0, 1],
    [1, 0, 0, 2],
  ]);
  s.selectAll();
  s.flip(0);
  assert.deepEqual(row(s, 2), [2, 1]);
  s.rotate(2, -1);
  assert.deepEqual(cells(s), [
    [0, 0, 0, 1],
    [0, 1, 0, 2],
  ]);
  s.rotate(2);
  s.repeat(0, 2);
  assert.deepEqual(row(s, 4), [2, 1, 2, 1]);
  s.scale(2);
  assert.equal(s.active.volume.count, 32);
  const revision = s.doc.revision;
  assert.equal(s.move([1, 0, 0]), false);
  assert.equal(s.scale(2), false);
  assert.equal(s.repeat(1, 1000), false);
  assert.equal(s.doc.revision, revision);
  s.scale(0.5);
  assert.deepEqual(row(s, 4), [2, 1, 2, 1]);
  s.undo();
  assert.equal(s.active.volume.count, 32);
});

test("fit, crop and resize cover hidden layers, reject silent loss, honor locks and undo", () => {
  const s = fresh([12, 8, 6]);
  const a = s.active;
  s.write([[5, 4, 3, 1]]);
  s.toggle();
  s.addLayer();
  s.write([[2, 2, 2, 7]]);
  assert.equal(s.resize([4, 4, 4]), false);
  s.lock(a);
  assert.equal(s.fit(), false);
  assert.equal(s.resize([4, 4, 4], true), false);
  s.lock(a);
  s.fit();
  assert.deepEqual(s.doc.size, [4, 3, 2]);
  assert.equal(s.active.volume.get(0, 0, 0), 7);
  assert.equal(a.volume.get(3, 2, 1), 1);
  s.selectBox([0, 0, 0], [1, 1, 0]);
  s.crop();
  assert.equal(a.volume.count, 0);
  assert.deepEqual(s.doc.size, [2, 2, 1]);
  s.undo();
  s.undo();
  assert.deepEqual(s.doc.size, [12, 8, 6]);
  assert.equal(a.volume.get(5, 4, 3), 1);
  assert.equal(s.active.volume.get(2, 2, 2), 7);
  s.resize([16, 8, 8]);
  assert.deepEqual(a.volume.size, [16, 8, 8]);
  assert.equal(s.redo(), false);
});

test("shared project journal dispatches each step to the originating model or scene", async () => {
  const { Journal, History, propertyChange } = await import("../src/editor/history.ts");
  const events = [];
  const journal = new Journal((owner, method) => events.push([owner, method]));
  const model = new EditorSession(new VoxelDocument(), journal);
  const other = new EditorSession(new VoxelDocument(), journal);
  const scene = new History(
    {
      revision: 0,
      name: "A",
      invalidate() {
        this.revision++;
      },
    },
    journal,
  );
  model.beginStroke();
  model.write([[0, 0, 0, 3]]);
  model.write([[0, 0, 0, 5]]);
  assert.equal(events.length, 2);
  assert.equal(model.doc.revision, 2);
  assert.equal(other.dirty, true);
  scene.execute(propertyChange(scene.doc, "name", "B"));
  assert.equal(model.inStroke, false);
  assert.equal(scene.undoStack.length, 2);
  scene.saved = scene.current;
  other.write([[0, 0, 0, 255]]);
  model.selectAll();
  other.selectAll();
  model.undo();
  assert.equal(model.selection, null);
  assert.equal(other.selection, null);
  assert.equal(other.active.volume.count, 0);
  assert.equal(model.dirty, false);
  assert.equal(model.doc.revision, 2);
  journal.undo();
  assert.equal(scene.doc.name, "A");
  assert.equal(scene.doc.revision, 2);
  other.undo();
  assert.equal(model.active.volume.count, 0);
  assert.equal(other.doc.revision, 2);
  scene.redo();
  assert.equal(model.active.volume.get(0, 0, 0), 5);
  other.beginStroke();
  other.write([[0, 0, 0, 9]]);
  journal.endStroke(true);
  assert.equal(other.active.volume.count, 0);
  journal.redo();
  assert.equal(scene.doc.name, "B");
  assert.equal(journal.dirty, false);
  assert.deepEqual(
    events.map(([owner, method]) => [owner === model ? "M" : owner === other ? "O" : "S", method]),
    [
      ["M", "execute"],
      ["M", "execute"],
      ["S", "execute"],
      ["O", "execute"],
      ["O", "undo"],
      ["S", "undo"],
      ["M", "undo"],
      ["M", "redo"],
      ["O", "execute"],
      ["O", "cancel"],
      ["S", "redo"],
    ],
  );
});
