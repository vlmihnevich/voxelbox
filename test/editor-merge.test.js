import test from "node:test";
import assert from "node:assert/strict";
import { VoxelDocument, layer } from "../src/model/document.ts";
import { VoxelVolume } from "../src/model/volume.ts";
import { Project } from "../src/scene/project.ts";
import { executeCommands } from "../src/ui/console-commands.ts";
import { encodeWorkspace, decodeWorkspace } from "../src/io/project.ts";

function stack(rows, picked, hidden = [], locked = []) {
  const size = [rows[0].length, 1, 1];
  const doc = new VoxelDocument(new VoxelVolume(size));
  doc.layers = rows.map((values, i) => {
    const volume = new VoxelVolume(size);
    values.forEach((color, x) => volume.set(x, 0, 0, color));
    return { ...layer("L" + i, volume), visible: !hidden.includes(i), locked: locked.includes(i) };
  });
  const p = new Project(doc);
  const s = p.session;
  picked.forEach((i, j) => s.selectLayer(doc.layers[i], j ? "toggle" : "replace"));
  const ctx = { getSession: () => p.session, getProject: () => p, getColor: () => 1 };
  return { p, s, doc, layers: doc.layers, run: (line) => executeCommands(ctx, line) };
}

test("a merge can move below a locked intervening layer without changing any visible index", () => {
  const { p, s, doc, layers } = stack(
    [
      [1, 0],
      [2, 0],
      [0, 3],
    ],
    [2, 0],
    [],
    [1],
  );
  const before = doc.visibleVolume.clone();
  const protectedVolume = layers[1].volume;
  doc.palette[1] = doc.palette[2]; // Same RGB, distinct materials and palette slots.
  assert.equal(s.mergeLayers(), true);
  assert.deepEqual(doc.layers, [s.active, layers[1]]);
  assert.equal(doc.layers[1].volume, protectedVolume);
  assert.ok(doc.layers[1].locked);
  assert.equal(s.active.volume.get(0, 0, 0), 1);
  assert.equal(doc.owner([0, 0, 0]), layers[1]);
  assert.ok(doc.visibleVolume.sameCells(before));
  const saved = decodeWorkspace(encodeWorkspace(p.doc.snapshot())).data.models.get("m1");
  assert.ok(saved.visibleVolume.sameCells(before));
  assert.ok(saved.layers[1].locked);
  assert.equal(p.undoStack.length, 1);
  s.undo();
  assert.equal(doc.layers, layers);
  assert.equal(s.active, layers[0]);
  assert.deepEqual(s.targets, [layers[0], layers[2]]);
  assert.equal(p.dirty, false);
  s.redo();
  assert.ok(doc.visibleVolume.sameCells(before));
  assert.equal(doc.layers[1].volume, protectedVolume);
});

test("choose the highest safe gap, ignoring hidden and occluded conflicts", () => {
  const { s, doc, layers } = stack(
    [
      [1, 0, 0],
      [0, 4, 0],
      [1, 4, 0],
      [2, 0, 0],
      [0, 7, 3],
      [0, 4, 0],
    ],
    [0, 4],
    [2],
  );
  const before = doc.visibleVolume.clone();
  assert.ok(s.mergeLayers());
  assert.deepEqual(doc.layers, [layers[1], layers[2], s.active, layers[3], layers[5]]);
  assert.ok(doc.visibleVolume.sameCells(before));
  assert.equal(layers[2].visible, false);
  assert.equal(s.active.volume.get(1, 0, 0), 7);
});

test("an impossible merge preserves stack, selection, revision, savepoint and redo even in F1", () => {
  const { p, s, doc, layers, run } = stack(
    [
      [1, 0],
      [2, 2],
      [0, 3],
    ],
    [0, 2],
    [],
    [1],
  );
  s.write([[0, 0, 0, 8]]);
  s.undo();
  s.selectAll();
  const { selection } = s,
    { revision } = doc,
    redo = p.redoStack.at(-1);
  const saved = encodeWorkspace(p.doc.snapshot());
  assert.equal(s.mergeLayers(), false);
  assert.match(s.mergeError, /Слияние изменит видимые цвета/);
  assert.throws(() => run("layer merge"), /Слияние изменит видимые цвета/);
  assert.equal(doc.revision, revision);
  assert.equal(doc.layers, layers);
  assert.equal(s.selection, selection);
  assert.deepEqual(s.targets, [layers[0], layers[2]]);
  assert.throws(() => run("layer name Changed | layer merge"), /Слияние изменит видимые цвета/);
  assert.deepEqual(encodeWorkspace(p.doc.snapshot()), saved);
  assert.equal(p.dirty, false);
  assert.equal(p.redoStack.at(-1), redo);
  assert.equal(p.undoStack.length, 0);
  assert.ok(s.redo());
  assert.equal(doc.visibleVolume.get(0, 0, 0), 8);
  assert.ok(s.mergeLayers());
  assert.equal(s.mergeError, null);
  assert.equal(doc.layers[0], layers[1]);
});

test("merge down and contiguous groups use the original fast path", () => {
  for (const picked of [[2], [0, 1], [0, 1, 2]]) {
    const { s, doc, layers } = stack([[1], [2], [3]], picked);
    Object.defineProperty(doc, "visibleVolume", {
      get: () => assert.fail("An adjacent merge must not evaluate the entire stack"),
    });
    assert.ok(s.mergeLayers());
    assert.equal(s.active.volume.get(0, 0, 0), picked.at(-1) + 1);
    s.undo();
    assert.equal(doc.layers, layers);
  }
});

test("insertion bounds match an independent search through every available position", () => {
  let seed = 89;
  function random(n) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return Math.floor((seed / 4294967296) * n);
  }
  const outcomes = new Set();
  for (let sample = 0; sample < 250; sample++) {
    const n = 4 + random(5);
    const rows = Array.from({ length: n }, () =>
      Array.from({ length: 11 }, () => (random(2) ? random(5) : 0)),
    );
    const picked = [0, n - 2];
    for (let i = 1; i < n - 2; i++) if (random(4) === 0) picked.push(i);
    const hidden = rows.flatMap((_, i) => (!picked.includes(i) && !random(5) ? [i] : []));
    const { doc, s } = stack(rows, picked, hidden);
    const original = doc.visibleVolume.clone();
    const flatten = (layers) =>
      layers.reduce(
        (below, row) => row.map((value, i) => value || below[i]),
        rows[0].map(() => 0),
      );
    const visible = rows.map((r, i) => (hidden.includes(i) ? [] : r));
    const before = flatten(visible.filter((r) => r.length));
    const merged = flatten(rows.filter((_, i) => picked.includes(i)));
    const remaining = visible.filter((_, i) => !picked.includes(i));
    let expected = remaining.length - 1;
    while (expected >= 0) {
      const result = flatten(remaining.toSpliced(expected, 0, merged).filter((r) => r.length));
      if (before.every((color, i) => color === result[i])) break;
      expected--;
    }
    outcomes.add(expected < 0 ? "conflict" : expected === remaining.length - 1 ? "top" : "lower");
    assert.equal(s.mergeLayers(), expected >= 0, "selection " + sample);
    if (expected >= 0) assert.equal(doc.layers.indexOf(s.active), expected);
    assert.ok(doc.visibleVolume.sameCells(original));
  }
  assert.deepEqual(outcomes, new Set(["top", "lower", "conflict"]));
});
