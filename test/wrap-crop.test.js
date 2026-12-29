import test from "node:test";
import assert from "node:assert/strict";
import { VoxelDocument, layer } from "../src/model/document.ts";
import { VoxelVolume } from "../src/model/volume.ts";
import { EditorSession } from "../src/editor/session.ts";
import { Manipulation } from "../src/editor/manipulation.ts";

const row = (volume, x, count) => Array.from({ length: count }, (_, i) => volume.get(x + i, 7, 8));
const saved = (session) => (session.saved = session.current);
const cells = (volume) => [...volume.occupied()].sort();
function motif() {
  const session = new EditorSession(new VoxelDocument());
  session.write([
    [11, 7, 8, 10],
    [12, 7, 8, 20],
    [13, 7, 8, 30],
    [22, 8, 9, 90],
  ]);
  session.selectCells([
    [11, 7, 8],
    [12, 7, 8],
    [13, 7, 8],
  ]);
  saved(session);
  return session;
}

test("Wrap keeps the central motif fixed through negative mirrored tiles, gaps and a cropped end", () => {
  const s = motif();
  const original = cells(s.active.volume),
    steps = s.undoStack.length;
  const g = new Manipulation(s, "wrap");
  assert.equal(g.changed, false);
  assert.ok(g.update([11, 1, 1], true, [1, 0, 0], { mirror: [true, false, false] }));
  assert.deepEqual(g.origin, [7, 7, 8]);
  assert.deepEqual(row(g.preview.active.volume, 7, 11), [30, 20, 10, 0, 10, 20, 30, 0, 30, 20, 10]);
  assert.ok(g.update([7, 1, 1], false, [1, 0, 0], { origin: [12, 7, 8] }));
  assert.deepEqual(row(g.preview.active.volume, 11, 8), [0, 20, 30, 0, 30, 20, 10, 0]);
  assert.equal(s.dirty, false);
  assert.deepEqual(cells(s.active.volume), original);
  assert.ok(g.commit());
  assert.equal(s.undoStack.length, steps + 1);
  assert.equal(s.selectionCount, 5);
  assert.equal(s.isSelected(14, 7, 8), false);
  assert.equal(s.isSelected(15, 7, 8), true);
  assert.equal(s.active.volume.get(22, 8, 9), 90);
  const final = cells(s.active.volume);
  assert.ok(s.undo());
  assert.deepEqual(cells(s.active.volume), original);
  assert.equal(s.dirty, false);
  assert.ok(s.redo());
  assert.deepEqual(cells(s.active.volume), final);
});

test("Wrap interleaves each axis independently, including packed fragments and the last partial tile", () => {
  const source = new VoxelVolume();
  for (let z = 0; z < 2; z++)
    for (let y = 0; y < 3; y++)
      for (let x = 0; x < 2; x++) source.set(10 + x, 11 + y, 12 + z, 1 + x + 2 * y + 6 * z);
  const s = new EditorSession(new VoxelDocument(source));
  const g = new Manipulation(s, "wrap");
  const origin = [2, 1, 3],
    size = [26, 30, 28],
    gap = [1, 0, 1];
  assert.ok(g.update(size, false, gap, { origin, mirror: [true, false, true] }));
  assert.ok(g.fragment.cells.length > 4096);
  for (let z = 3; z < 31; z++)
    for (let y = 1; y < 31; y++)
      for (let x = 2; x < 28; x++) {
        const sample = (n, w, spacing, reflect) => {
          const period = w + spacing;
          const p = ((n % (2 * period)) + 2 * period) % (2 * period);
          const local = p % period;
          return local >= w ? null : reflect && p >= period ? w - 1 - local : local;
        };
        const ix = sample(x - 10, 2, 1, true),
          iy = sample(y - 11, 3, 0, false),
          iz = sample(z - 12, 2, 1, true);
        const index = ix == null || iz == null ? 0 : 1 + ix + 2 * iy + 6 * iz;
        assert.equal(g.preview.active.volume.get(x, y, z), index);
      }
  assert.equal(s.active.volume.count, 12);
});

test("empty and out-of-grid wrap windows leave the original and redo branch intact", () => {
  const s = motif();
  s.write([[2, 2, 2, 6]]);
  s.undo();
  s.selectCells([
    [11, 7, 8],
    [12, 7, 8],
    [13, 7, 8],
  ]);
  const g = new Manipulation(s, "wrap");
  assert.ok(g.update([8, 1, 1], false, [256, 256, 256]));
  assert.deepEqual(row(g.preview.active.volume, 11, 8), [10, 20, 30, 0, 0, 0, 0, 0]);
  assert.ok(g.update([8, 1, 1], false, [0, 0, 0]));
  for (const [size, gap, origin] of [
    [
      [1, 1, 1],
      [1, 0, 0],
      [14, 7, 8],
    ],
    [
      [8, 1, 1],
      [0, 0, 0],
      [25, 7, 8],
    ],
    [
      [1, 1, 1],
      [0, 0, 0],
      [-1, 7, 8],
    ],
    [
      [257, 1, 1],
      [0, 0, 0],
      [0, 7, 8],
    ],
    [
      [1, 1, 1],
      [0, 257, 0],
      [0, 7, 8],
    ],
  ]) {
    assert.equal(g.update(size, false, gap, { origin }), false);
    assert.equal(g.preview, s);
    assert.equal(g.commit(), false);
    assert.equal(s.dirty, false);
  }
  assert.ok(g.update([3, 1, 1], false, [0, 0, 0], { origin: [11, 7, 8] }));
  assert.equal(g.commit(), false);
  assert.ok(g.update([4, 1, 1]));
  assert.ok(s.redo());
  assert.equal(g.commit(), false);
  assert.equal(s.active.volume.get(2, 2, 2), 6);
});

test("crop preview changes crossing blocks in place, including negative margins and overlapping layers", () => {
  const lower = new VoxelVolume([24, 23, 22]),
    upper = new VoxelVolume(lower.size);
  for (let z = 0; z < 22; z++)
    for (let y = 0; y < 23; y++)
      for (let x = 0; x < 24; x++) {
        if ((z * 2 + x + y) % 3 === 0) lower.set(x, y, z, 17);
        if ((z + x * 3 + y) % 7 === 0) upper.set(x, y, z, 255);
      }
  const doc = new VoxelDocument(lower);
  doc.layers.push(layer("Top", upper));
  doc.materials[255] = { type: "emit", emission: 5 };
  const original = cells(doc.visibleVolume);
  const s = new EditorSession(doc);
  const g = new Manipulation(s, "resize");
  assert.equal(g.preview.doc.materials, doc.materials);
  for (let i = 0; i < 18; i++) {
    const origin = [i - 6, 9 - i, 2 * i - 15],
      size = [7 + i, 24 - i, 16];
    assert.ok(g.update(size, false, [0, 0, 0], { origin }));
    const expected = original.filter((cell) =>
      origin.every((n, a) => cell[a] >= n && cell[a] < n + size[a]),
    );
    assert.deepEqual(cells(g.preview.doc.visibleVolume), expected);
  }
  assert.ok(g.update(doc.size, false, [0, 0, 0], { origin: [0, 0, 0] }));
  assert.deepEqual(cells(g.preview.doc.visibleVolume), original);
  assert.deepEqual(cells(doc.visibleVolume), original);
  assert.equal(g.commit(), false);
  assert.equal(s.undoStack.length, 0);
});

test("crop rejects hidden data loss and rejects all movement of populated locked layers", () => {
  const s = motif();
  const protectedLayer = s.active;
  s.toggle();
  s.addLayer();
  s.write([[2, 3, 4, 37]]);
  saved(s);
  const g = new Manipulation(s, "resize");
  assert.equal(g.update([16, 32, 32]), false);
  assert.match(g.message, /скрытый/);
  assert.equal(g.commit(), false);
  assert.equal(s.dirty, false);
  s.lock(protectedLayer);
  const locked = new Manipulation(s, "resize");
  assert.equal(locked.update([32, 32, 32], false, [0, 0, 0], { origin: [1, 0, 0] }), false);
  assert.match(locked.message, /заблокированный/);
  assert.equal(locked.commit(), false);
  assert.ok(locked.update([28, 32, 32], false, [0, 0, 0], { origin: [0, 0, 0] }));
  s.lock(protectedLayer);
  assert.equal(locked.commit(), false);
  const translated = new Manipulation(s, "resize");
  saved(s);
  assert.ok(translated.update([32, 32, 32], false, [0, 0, 0], { origin: [3, 0, 0] }));
  assert.ok(translated.changed);
  assert.ok(translated.trims);
  assert.deepEqual(translated.trimmed, [s.active.name]);
  assert.equal(s.active.volume.count, 1);
  assert.ok(translated.commit());
  assert.equal(protectedLayer.volume.count, 4);
  assert.equal(protectedLayer.volume.get(8, 7, 8), 10);
  assert.equal(protectedLayer.visible, false);
  assert.equal(s.active.volume.count, 0);
  s.undo();
  assert.equal(protectedLayer.volume.get(11, 7, 8), 10);
  assert.equal(s.active.volume.get(2, 3, 4), 37);
  assert.equal(s.dirty, false);
});

test("crop preserves an explicit offset through odd and even symmetric edits and skips empty translations", () => {
  const empty = new EditorSession(new VoxelDocument());
  const blank = new Manipulation(empty, "resize");
  assert.ok(blank.update([32, 32, 32], false, [0, 0, 0], { origin: [2, 0, 0] }));
  assert.equal(blank.commit(), false);
  const s = motif(),
    g = new Manipulation(s, "resize");
  assert.ok(g.update([32, 32, 32], true, [0, 0, 0], { origin: [2, 0, 0] }));
  for (const n of [31, 30, 29, 31, 33, 32]) {
    assert.ok(g.update([n, 32, 32], true));
    assert.deepEqual(g.origin, [2 + Math.floor((32 - n) / 2), 0, 0]);
  }
  assert.ok(g.commit());
  assert.equal(s.active.volume.get(9, 7, 8), 10);
  assert.ok(s.undo());
  assert.equal(s.dirty, false);
});
