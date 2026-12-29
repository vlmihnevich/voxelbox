import { test } from "node:test";
import assert from "node:assert/strict";
import { Project } from "../src/scene/project.ts";
import { VoxelDocument } from "../src/model/document.ts";
import { VoxelVolume } from "../src/model/volume.ts";
import { Objects } from "../src/scene/objects.ts";
import { combineObjects } from "../src/scene/boolean.ts";
import { addFrame, changeFrames, keyFrames, updateTimeline } from "../src/scene/animation.ts";
import { initialData, validateScene, pickObject } from "../src/scene/graph.ts";
import {
  rotate,
  mirror,
  point,
  cellAt,
  inverse,
  compose,
  transformedCells,
} from "../src/scene/transform.ts";

function fresh(size = [8, 7, 6]) {
  const v = new VoxelVolume(size);
  v.set(1, 2, 0, 5);
  v.set(2, 2, 0, 6);
  const p = new Project(new VoxelDocument(v));
  return { p, o: new Objects(p) };
}
function locations(p) {
  const cells = [];
  for (const it of p.graph.visible)
    transformedCells(it.doc.visibleVolume, it.matrix, (...c) => cells.push(c));
  return cells;
}
test("every signed-axis orientation is invertible on centres, edges and integer cells", () => {
  const transforms = new Map();
  for (const a of [1, 2, 3])
    for (const b of [1, 2, 3])
      if (a !== b)
        for (let i = 0; i < 8; i++) {
          const m = { r: [a, b, 6 - a - b].map((v, j) => (i & (1 << j) ? -v : v)), t: [2, -4, 7] };
          transforms.set(m.r.join(), m);
          const inv = inverse(m);
          const cell = cellAt(m, 1, 2, 3);
          assert.deepEqual(cellAt(inv, ...cell), [1, 2, 3]);
          assert.deepEqual(point(inv, point(m, [0.5, 1.5, 2.5])), [0.5, 1.5, 2.5]);
          assert.deepEqual(compose(m, inv).r, [1, 2, 3]);
        }
  assert.equal(transforms.size, 48);
  assert.deepEqual(rotate(2, 4), [1, 2, 3]);
  assert.deepEqual(mirror(1), [1, -2, 3]);
});
test("instances share edits, detach stays independent and undo spans world and models", () => {
  const { p, o } = fresh();
  const original = p.active.node.id,
    a = p.session;
  assert.ok(o.duplicate(true, [10, 0, 0]));
  const b = p.session;
  assert.equal(a, b);
  b.write([[3, 2, 0, 7]]);
  assert.equal(p.doc.visibleVolume.count, 6);
  o.detach();
  assert.notEqual(p.session, a);
  p.session.write([[4, 2, 0, 8]]);
  assert.equal(p.doc.visibleVolume.count, 7);
  assert.equal(a.active.volume.count, 3);
  p.session.setColor(7, 0xabee11);
  assert.equal(a.doc.palette[7], 0xabee11);
  p.select(original);
  for (let i = 0; i < 5; i++) p.session.undo();
  assert.equal(p.dirty, false);
  assert.equal(p.doc.visibleVolume.count, 2);
  for (let i = 0; i < 5; i++) p.redo();
  assert.equal(p.doc.visibleVolume.count, 7);
});
test("grouping preserves positions, child drag follows world axes, ungroup bakes transform", () => {
  const { p, o } = fresh();
  const first = p.activeId;
  o.duplicate(false, [8, 0, 0]);
  p.select(first, "add");
  const before = locations(p);
  assert.ok(o.group());
  assert.deepEqual(locations(p), before);
  const group = [...p.selection][0];
  o.orient(2);
  p.select(first);
  const moved = locations(p);
  o.move([2, 1, 0]);
  assert.deepEqual(locations(p)[0], [moved[0][0] + 2, moved[0][1] + 1, moved[0][2], 5]);
  p.select(group);
  const next = locations(p);
  assert.ok(o.ungroup());
  assert.deepEqual(locations(p), next);
  assert.equal(p.state.nodes.length, 2);
  const [x, y, z] = next[0];
  const hit = pickObject(p.graph, { origin: [x + 0.5, y + 0.5, z + 5], direction: [0, 0, -1] });
  assert.deepEqual(hit.world, [x, y, z]);
});
test("world spans multiple volumes, sparse corners and lock guard are meaningful", () => {
  const { p, o } = fresh();
  o.duplicate(true, [2000, 512, 500]);
  const volume = p.doc.visibleVolume;
  assert.deepEqual(volume.size, [2008, 519, 506]);
  assert.equal(volume.get(2001, 514, 500), 5);
  assert.equal(volume.count, 4);
  assert.equal([...volume.occupied()].length, 4);
  o.addLayer();
  o.assign({ layer: 1 });
  o.layer(1, { visible: false });
  assert.equal(p.doc.visibleVolume.count, 2);
  o.layer(1, { locked: true });
  assert.equal(o.move([1, 0, 0]), false);
  assert.equal(o.remove(), false);
});
test("boolean operations combine world positions and undo restores instances", () => {
  for (const [op, count] of Object.entries({
    union: 3,
    subtract: 1,
    intersect: 1,
    replace: 2,
    xor: 2,
  })) {
    const { p, o } = fresh();
    const first = p.activeId;
    o.duplicate(false, [1, 0, 0]);
    p.select(first, "add");
    assert.ok(combineObjects(p, op));
    assert.equal(p.doc.visibleVolume.count, count, op);
    p.undo();
    assert.equal(p.state.nodes.length, 2);
    assert.equal(p.doc.visibleVolume.count, 3);
  }
});
test("shape frames share chunks only until first edit, transform interpolation, collision and undo", () => {
  const { p, o } = fresh();
  addFrame(p, "keys");
  p.setFrame(10);
  o.move([10, 0, 0]);
  assert.ok(updateTimeline(p, { interpolate: true }));
  addFrame(p, "shapes");
  p.session.write([[4, 4, 4, 4]]);
  p.setFrame(5);
  assert.equal(p.active.transform.t[0], 5);
  assert.equal(p.session.active.volume.count, 2);
  p.setFrame(10);
  assert.equal(p.session.active.volume.count, 3);
  assert.deepEqual([...keyFrames(p).keys()], [0, 10]);
  assert.equal(changeFrames(p, { action: "move", delta: -10, frames: new Set([10]) }), false);
  assert.ok(changeFrames(p, { action: "move", delta: 10, frames: new Set([10]) }));
  assert.equal(p.session.active.volume.count, 2);
  p.undo();
  assert.equal(p.session.active.volume.count, 3);
  assert.ok(changeFrames(p, { action: "delete", track: "shapes", frames: new Set([10]) }));
  assert.equal(p.state.models.size, 1);
  p.undo();
  assert.equal(p.state.models.size, 2);
});
test("malformed graph cycles, dangling links and invalid rotations are rejected", () => {
  const data = initialData(new VoxelDocument());
  data.nodes.push({ ...data.nodes[0], id: "g", model: null, parent: "g" });
  assert.throws(() => validateScene(data));
  data.nodes.pop();
  data.nodes[0].model = "missing";
  assert.throws(() => validateScene(data));
  data.nodes[0].model = "m1";
  data.nodes[0].r = [-1, 1, 3];
  assert.throws(() => validateScene(data));
});
test("local VOX loops wrap before the first key and beyond the last, independently of playback", () => {
  const { p } = fresh();
  const node = p.state.nodes[0];
  const keys = [
    { frame: 4, t: [3, 0, 0], r: [1, 2, 3] },
    { frame: 6, t: [8, 0, 0], r: [1, 2, 3] },
  ];
  p.commit({ nodes: [{ ...node, keys, loopTransform: true }] });
  updateTimeline(p, { interpolate: true, loop: false });
  assert.equal(p.active.local.t[0], 8);
  p.setFrame(5);
  assert.equal(p.active.local.t[0], 5);
  p.setFrame(7);
  assert.equal(p.active.local.t[0], 3);
  p.setFrame(300);
  assert.equal(p.active.local.t[0], 8);
});
test("world group levels, transform clipboard, linked repetition and frame-only copies", () => {
  const { p, o } = fresh();
  const original = p.activeId;
  assert.equal(o.detach(), false);
  o.orient(2);
  o.copyTransform();
  o.duplicate();
  const second = p.activeId;
  o.resetRotation();
  assert.ok(o.pasteTransform("rotation"));
  assert.deepEqual(p.active.transform.r, [-2, 1, 3]);
  assert.equal(p.active.transform.t[0], 2);
  p.select(original, "add");
  o.group();
  const group = [...p.selection][0];
  p.enterGroup(group);
  assert.equal(p.levelItems.length, 2);
  o.add([1, 1, 1]);
  assert.equal(p.active.node.parent, group);
  assert.ok(p.leaveGroup());
  p.select(second);
  const n = p.undoStack.length;
  o.repeat(0, 4, 2);
  assert.equal(p.undoStack.length, n + 1);
  assert.equal(p.graph.items.length, 6);
  p.undo();
  assert.equal(p.graph.items.length, 3);
  p.setFrame(3);
  addFrame(p, "keys");
  addFrame(p, "shapes");
  o.duplicate(false, [1, 0, 0], true);
  assert.equal(p.active.node.keys.length + p.active.node.shapes.length, 0);
});
test("an existing session cannot write through an inherited lock or visibility restored by history", () => {
  const { p, o } = fresh(),
    s = p.session;
  o.group();
  const id = p.roots[0].node.id;
  o.change(id, { locked: true });
  o.change(id, { locked: false });
  p.undo();
  assert.equal(s.editable, false);
  assert.equal(s.write([[4, 4, 4, 12]]), false);
  s.addLayer();
  assert.equal(s.doc.layers.length, 1);
  assert.ok(p.redo());
  assert.ok(s.editable);
  o.layer(p.layerId, { visible: false });
  assert.equal(s.editable, false);
  p.undo();
  assert.ok(s.editable);
});
test("nested tracks of different loop periods compose without changing any of the 361 sampled poses", async () => {
  const { composeTrack } = await import("../src/scene/reparent.ts");
  const { transformAt } = await import("../src/scene/frames.ts");
  const key = (frame, x, y, z, turn) => ({ frame, t: [x, y, z], r: rotate(2, turn) });
  const a = {
    t: [2, -5, 1],
    r: [1, 2, 3],
    loopTransform: true,
    keys: [key(2, 0, -4, 7, 0), key(6, 1, 5, 8, 1)],
  };
  const b = {
    t: [12, 1, -1],
    r: [-1, 2, 3],
    loopTransform: true,
    keys: [key(1, 2, 3, 4, 1), key(3, 0, -5, 2, -1), key(8, 2, -1, 3, 2)],
  };
  for (const interpolate of [true, false]) {
    const output = composeTrack(a, b, interpolate);
    for (let f = 0; f <= 360; f++)
      assert.deepEqual(
        transformAt(output, f, interpolate),
        compose(transformAt(a, f, interpolate), transformAt(b, f, interpolate)),
        "frame " + f,
      );
  }
});
test("group drag checks the actual hit owner and preserves overlaps across all selected layers", () => {
  const { p } = fresh([32, 32, 32]),
    s = p.session,
    a = s.active;
  s.addLayer();
  const b = s.active;
  s.write([
    [8, 7, 0, 8],
    [1, 2, 0, 2],
  ]);
  s.addLayer();
  const c = s.active;
  s.write([[20, 0, 0, 10]]);
  s.selectLayer(b);
  s.selectLayer(a, "toggle");
  assert.equal(s.beginDrag([20, 0, 0]), false);
  assert.ok(s.beginDrag([8, 7, 0]));
  assert.equal(s.placement.fragment.cells.length, 3);
  s.placement.origin[0] += 6;
  assert.ok(s.commitPlacement());
  assert.equal(b.volume.get(14, 7, 0), 8);
  assert.equal(b.volume.get(7, 2, 0), 2);
  assert.equal(a.volume.get(7, 2, 0), 5);
  assert.equal(c.volume.get(20, 0, 0), 10);
  s.undo();
  assert.equal(b.volume.get(8, 7, 0), 8);
  assert.equal(a.volume.get(1, 2, 0), 5);
  s.lock(b);
  assert.equal(s.beginDrag([2, 2, 0]), false);
  s.lock(b);
  s.toggle(b);
  assert.equal(s.beginDrag([2, 2, 0]), false);
});
test("the first stroke on a held shape creates an independent key, or none on cancel", () => {
  const { p } = fresh();
  addFrame(p, "shapes");
  const start = p.current,
    model = p.active.doc;
  p.saved = start;
  p.setFrame(1);
  const draft = p.session;
  assert.equal(p.heldFrame, true);
  assert.equal(p.dirty, false);
  draft.selectAll();
  draft.clearSelection();
  assert.equal(draft.write([[1, 2, 0, 5]]), false);
  assert.equal(p.active.node.shapes.length, 1);
  draft.beginStroke();
  draft.write([[1, 1, 0, 2]]);
  draft.endStroke(true);
  assert.equal(p.active.node.shapes.length, 1);
  assert.equal(p.dirty, false);
  const s = p.session;
  s.beginStroke();
  s.write([[4, 4, 4, 7]]);
  s.write([[5, 4, 4, 9]]);
  s.endStroke();
  assert.equal(p.active.node.shapes.length, 2);
  assert.equal(p.active.doc.visibleVolume.count, 4);
  assert.notEqual(p.active.doc, model);
  p.setFrame(0);
  assert.equal(p.active.doc.visibleVolume.count, 2);
  p.undo();
  assert.equal(p.dirty, false);
  assert.equal(p.active.node.shapes.length, 1);
  p.redo();
  p.setFrame(1);
  assert.equal(p.active.doc.visibleVolume.count, 4);
  assert.equal(p.heldFrame, false);
});
test("duplicate geometry keys do not rewrite the earlier frame", () => {
  const { p } = fresh();
  addFrame(p, "shapes");
  changeFrames(p, { action: "copy", frames: new Set([0]), delta: 8 });
  p.setFrame(8);
  p.session.write([[3, 3, 3, 3]]);
  p.setFrame(0);
  assert.equal(p.active.doc.visibleVolume.count, 2);
  p.setFrame(8);
  assert.equal(p.active.doc.visibleVolume.count, 3);
});
test("looped shape before its first key has no destructive alias, and a pending edit cannot cross frames", () => {
  const { p } = fresh();
  p.setFrame(1);
  addFrame(p, "shapes");
  p.setFrame(3);
  addFrame(p, "shapes");
  const original = p.active.doc;
  p.commit({ nodes: p.state.nodes.map((n) => ({ ...n, loopShape: true })) });
  p.setFrame(0);
  assert.equal(p.heldFrame, true);
  const oldDraft = p.session;
  p.setFrame(5);
  assert.equal(oldDraft.write([[4, 4, 4, 5]]), false);
  p.setFrame(0);
  p.session.write([[4, 4, 4, 5]]);
  assert.equal(p.active.doc.visibleVolume.count, 3);
  p.setFrame(3);
  assert.equal(p.active.doc, original);
  assert.equal(p.active.doc.visibleVolume.count, 2);
});
