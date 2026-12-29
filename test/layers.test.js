import test from "node:test";
import assert from "node:assert/strict";
import { VoxelDocument } from "../src/model/document.ts";
import { EditorSession } from "../src/editor/session.ts";
import { bounds } from "../src/editor/region.ts";
import { encodeProject, decodeProject } from "../src/io/project.ts";
import { encodeVox, decodeVox } from "../src/io/vox.ts";

const fresh = () => new EditorSession(new VoxelDocument());
test("layer order, hidden contributions and independent duplicates survive undo", () => {
  const s = fresh(),
    base = s.active;
  s.write([[1, 2, 3, 7]]);
  s.addLayer(true);
  const top = s.active;
  s.write([[1, 2, 3, 2]]);
  assert.equal(base.volume.get(1, 2, 3), 7);
  assert.equal(s.doc.visibleVolume.get(1, 2, 3), 2);
  s.toggle(top);
  assert.equal(s.doc.visibleVolume.get(1, 2, 3), 7);
  assert.equal(s.write([[1, 2, 3, 9]]), false);
  s.undo();
  s.reorder(-1);
  assert.equal(s.doc.owner([1, 2, 3]), base);
  s.undo();
  s.removeLayer();
  assert.deepEqual(s.doc.layers, [base]);
  s.undo();
  assert.equal(s.active, top);
  s.redo();
  assert.equal(s.doc.visibleVolume.count, 1);
});
test("overlapping move and single-step undo restore the overwritten destination", () => {
  const s = fresh();
  s.write([
    [0, 0, 0, 1],
    [1, 0, 0, 2],
    [2, 0, 0, 3],
  ]);
  s.selection = bounds([1, 0, 0], [0, 0, 0]);
  s.beginPlacement("move");
  s.placement.origin = [1, 0, 0];
  assert.ok(s.commitPlacement());
  const values = () => [0, 1, 2].map((x) => s.active.volume.get(x, 0, 0));
  assert.deepEqual(values(), [0, 1, 2]);
  s.undo();
  assert.deepEqual(values(), [1, 2, 3]);
  s.redo();
  assert.deepEqual(values(), [0, 1, 2]);
});
test("clipboard is a snapshot, crosses layers, preserves holes, rejects out of bounds", () => {
  const s = fresh();
  s.write([
    [0, 0, 0, 4],
    [2, 0, 0, 7],
  ]);
  s.selection = bounds([0, 0, 0], [2, 0, 0]);
  s.copy(true);
  assert.equal(s.active.volume.count, 0);
  s.addLayer();
  s.write([[2, 1, 0, 1]]);
  s.beginPlacement("paste");
  s.placement.origin = [31, 1, 0];
  assert.equal(s.commitPlacement(), false);
  assert.equal(s.active.volume.count, 1);
  s.placement.origin = [1, 1, 0];
  assert.ok(s.commitPlacement());
  assert.deepEqual(
    [1, 2, 3].map((x) => s.active.volume.get(x, 1, 0)),
    [4, 1, 7],
  );
  s.undo();
  assert.deepEqual([...s.active.volume.occupied()], [[2, 1, 0, 1]]);
});
test("project preserves hidden layer data; flat VOX exports the visible stack", () => {
  const s = fresh();
  s.rename("Основа");
  s.write([[0, 0, 0, 1]]);
  s.addLayer();
  s.rename("Окна");
  s.write([
    [0, 0, 0, 2],
    [0, 0, 1, 3],
  ]);
  s.toggle(s.active);
  const reopened = decodeProject(encodeProject(s.doc));
  assert.deepEqual(encodeProject(reopened), encodeProject(s.doc));
  const flat = decodeVox(encodeVox({ volume: reopened.visibleVolume, palette: reopened.palette }));
  assert.deepEqual([...flat.volume.occupied()], [[0, 0, 0, 1]]);
  const broken = JSON.parse(new TextDecoder().decode(encodeProject(s.doc)));
  broken.layers[0].cells.push([0, 0, 0, 2]);
  assert.throws(() => decodeProject(new TextEncoder().encode(JSON.stringify(broken))));
});
test("fill and paint a box independently, then undo both", () => {
  const s = fresh();
  s.write([[1, 1, 1, 4]]);
  s.selection = bounds([0, 0, 0], [1, 1, 1]);
  s.fill(2, false);
  assert.equal(s.active.volume.count, 8);
  assert.equal(s.active.volume.get(1, 1, 1), 4);
  s.fill(3, true);
  assert.equal(s.active.volume.get(1, 1, 1), 3);
  s.undo();
  assert.equal(s.active.volume.get(1, 1, 1), 4);
  s.undo();
  assert.equal(s.active.volume.count, 1);
});
