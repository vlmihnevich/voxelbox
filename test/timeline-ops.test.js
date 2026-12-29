import test from "node:test";
import assert from "node:assert/strict";
import { Project } from "../src/scene/project.ts";
import { animatedProject, packModels, unpackModels } from "../src/scene/timeline-ops.ts";
import { initialData, objectNode } from "../src/scene/graph.ts";
import { VoxelDocument } from "../src/model/document.ts";
import { mergeFrameColors } from "../src/ui/timeline-import.ts";

function source() {
  const data = initialData(new VoxelDocument());
  data.models.set("m2", new VoxelDocument());
  data.nodes.push(objectNode("n2", "m2", 0, "Second", [9, 0, 10]));
  return new Project(data);
}
test("packing preserves local transforms and unpacks one static object per keyed time", () => {
  const p = source();
  p.select("n2", "add");
  assert.ok(packModels(p, { step: 3 }));
  assert.equal(p.graph.items.length, 1);
  assert.equal(p.state.timeline.end, 3);
  p.setFrame(2);
  assert.equal(p.active.model, "m1");
  p.setFrame(3);
  assert.equal(p.active.model, "m2");
  assert.deepEqual(p.active.local.t, [9, 0, 10]);
  assert.ok(unpackModels(p));
  assert.deepEqual(
    p.graph.items.map((it) => it.model),
    ["m1", "m2"],
  );
  assert.deepEqual(
    p.graph.items.map((it) => it.transform.t),
    [
      [0, 0, 16],
      [9, 0, 10],
    ],
  );
  p.undo();
  assert.equal(p.graph.items.length, 1);
  p.undo();
  assert.equal(p.graph.items.length, 2);
  assert.equal(p.state.timeline.end, 60);
});
test("invalid packing never records history", () => {
  const p = source();
  assert.throws(() => packModels(p));
  p.select("n2", "add");
  assert.throws(() => packModels(p, { start: 359, step: 2 }));
  p.state.layers[0].locked = true;
  p.doc.invalidate();
  assert.throws(() => packModels(p));
  assert.equal(p.undoStack.length, 0);
  assert.equal(p.graph.items.length, 2);
});
test("animated files share a stable palette even with colliding source indices", () => {
  const frames = Array.from({ length: 3 }, () => ({ doc: new VoxelDocument() }));
  for (const { doc } of frames) doc.layers[0].volume.set(0, 0, 0, 1);
  frames[1].doc.palette[1] = 0x123456;
  frames[2].doc.palette[1] = 0x123456;
  frames[2].doc.materials = { 1: { type: "emit", emission: 2 } };
  const original = frames.map(({ doc }) => doc.palette[1]);
  const warnings = new Set();
  mergeFrameColors(frames, warnings);
  assert.equal(warnings.size, 0);
  const p = animatedProject(frames, { fps: 18, step: 3 });
  const indices = [];
  for (const [i, color] of original.entries()) {
    p.setFrame(i * 3);
    const value = p.active.doc.visibleVolume.get(0, 0, 0);
    assert.equal(p.doc.palette[value], color);
    indices.push(value);
  }
  assert.equal(new Set(indices).size, 3);
  assert.equal(p.doc.materials[indices[2]].type, "emit");
  assert.equal(p.state.timeline.fps, 18);
});
