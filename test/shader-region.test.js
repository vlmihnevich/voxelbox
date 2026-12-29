import { test } from "node:test";
import assert from "node:assert/strict";
import { EditorSession } from "../src/editor/session.ts";
import { ShaderRegion } from "../src/editor/shader-region.ts";
import { VoxelDocument } from "../src/model/document.ts";
import { VoxelVolume } from "../src/model/volume.ts";

const fresh = () => new EditorSession(new VoxelDocument(new VoxelVolume([10, 10, 10])));
const box = { min: [1, 2, 3], max: [2, 3, 4] };
test("an area shader previews a local copy and commits a symmetric masked change once", () => {
  const s = fresh();
  s.write([
    [1, 2, 3, 5],
    [7, 7, 7, 11],
  ]);
  s.saved = s.current;
  const r = new ShaderRegion(s, box, "off", [true, false, false]);
  assert.equal(r.data.source.length, 8);
  assert.equal(r.data.source[0], 5);
  r.prepare(r.data.source, new Uint8Array(8).fill(2));
  assert.equal(r.preview.doc.visibleVolume.count, 17);
  assert.equal(s.doc.visibleVolume.count, 2);
  assert.equal(s.dirty, false);
  r.commit(s);
  assert.equal(s.doc.visibleVolume.get(8, 2, 3), 2);
  assert.equal(s.doc.visibleVolume.get(7, 3, 4), 2);
  assert.equal(s.active.volume.get(7, 7, 7), 11);
  s.undo();
  assert.equal(s.active.volume.get(1, 2, 3), 5);
  assert.equal(s.dirty, false);
  assert.equal(r.commit(s), false);
});
test("output can be applied as an irregular selection without touching geometry", () => {
  const s = fresh();
  s.selectBox([1, 2, 3], [1, 3, 4]);
  const r = new ShaderRegion(s, box, "inside");
  r.prepare(r.data.source, new Uint8Array(8).fill(8));
  assert.equal(r.preview.active.volume.count, 4);
  assert.equal(r.commit(s, true), true);
  assert.equal(s.dirty, false);
  assert.equal(s.selection.mask.count, 4);
  s.fill(7);
  assert.equal(s.active.volume.count, 4);
});
test("an outdated worker result is rejected before preview or commit", () => {
  const s = fresh(),
    r = new ShaderRegion(s, box);
  s.addLayer();
  assert.throws(() => r.prepare(r.data.source, new Uint8Array(8)));
  assert.equal(s.active.volume.count, 0);
});
