import test from "node:test";
import assert from "node:assert/strict";
import { VoxelDocument } from "../src/model/document.ts";
import { VoxelVolume } from "../src/model/volume.ts";
import { Project } from "../src/scene/project.ts";
import { addFrame, updateTimeline } from "../src/scene/animation.ts";
import { transformAt } from "../src/scene/frames.ts";
import { executeCommands } from "../src/ui/console-commands.ts";
import { decodeWorkspace, encodeWorkspace } from "../src/io/project.ts";
import { decodeSceneVox, encodeSceneVox } from "../src/io/vox-scene.ts";
import { blocks } from "../src/io/vox-binary.ts";

function editor() {
  const p = new Project(new VoxelDocument(new VoxelVolume([8, 8, 40])));
  const ctx = {
    getProject: () => p,
    getSession: () => p.session,
    getColor: () => 1,
    getIndices: () => [1],
  };
  return { p, run: (line) => executeCommands(ctx, line) };
}
const colors = (p) => p.graph.items.map((it) => it.doc.visibleVolume.get(1, 2, 3));

test("repeating key shape preserves the shared model, saved state and redo before and after painting", () => {
  const { p, run } = editor();
  run("voxel 1 2 3 5");
  run("key shape");
  run("object link");
  p.saved = p.current;
  const state = p.state,
    revision = p.doc.revision;
  assert.match(run("key shape"), /уже существует/);
  assert.equal(addFrame(p, "shapes"), false);
  assert.equal(p.state, state);
  assert.equal(p.doc.revision, revision);
  assert.equal(p.dirty, false);
  run("voxel 1 2 3 8");
  assert.deepEqual(colors(p), [8, 8]);
  const paint = p.current;
  run("key shape");
  assert.equal(p.current, paint);
  run("undo");
  assert.equal(p.dirty, false);
  assert.deepEqual(colors(p), [5, 5]);
  run("key shape");
  assert.equal(p.redoStack[0], paint);
  run("redo");
  for (const data of [
    decodeWorkspace(encodeWorkspace(p.doc.snapshot())).data,
    decodeSceneVox(encodeSceneVox(p.doc.snapshot())).data,
  ]) {
    const restored = new Project(data);
    assert.equal(restored.graph.items[0].doc, restored.graph.items[1].doc);
    assert.deepEqual(colors(restored), [8, 8]);
    assert.equal(addFrame(restored, "shapes"), false);
    assert.equal(restored.dirty, false);
  }
});

test("a mixed selection keys missing targets once, preserving both pairs of links", () => {
  const { p, run } = editor();
  run("key shape | object link");
  run("object new 8 8 8 | object link");
  run("osel_all | object toggle n1");
  const before = p.state;
  const count = p.undoStack.length;
  run("key shape");
  const after = p.state;
  assert.equal(p.undoStack.length, count + 1);
  assert.equal(after.models.size, before.models.size + 1);
  assert.equal(after.nodes[0], before.nodes[0]);
  assert.equal(after.nodes[1], before.nodes[1]);
  assert.equal(p.graph.items[0].doc, p.graph.items[1].doc);
  assert.equal(p.graph.items[2].doc, p.graph.items[3].doc);
  assert.deepEqual(
    after.nodes.map((node) => node.shapes.length),
    [1, 1, 1, 1],
  );
  run("undo");
  assert.equal(p.state, before);
  run("redo");
  assert.equal(p.state, after);
});

test("a shape created by painting a held frame is already a key, including after a second edit", () => {
  const { p, run } = editor();
  run("key shape");
  run("frame 10");
  run("voxel 1 2 3 5");
  run("voxel 1 2 3 8");
  const edited = p.current;
  run("frame 0");
  run("frame 10");
  run("key shape");
  assert.equal(p.current, edited);
  assert.deepEqual(
    p.active.node.shapes.map((key) => key.frame),
    [0, 10],
  );
  run("undo");
  assert.deepEqual(colors(p), [5]);
  run("undo");
  assert.equal(p.heldFrame, true);
  assert.deepEqual(colors(p), [0]);
});

test("motion on X preserves both stationary axes without changing the VOX float32 path on X", () => {
  const { p, run } = editor();
  updateTimeline(p, { interpolate: true });
  run("key transform");
  run("frame 30");
  run("object move 10 0 0");
  for (let f = 0; f <= 30; f++) {
    p.setFrame(f);
    assert.deepEqual(p.active.transform.t, [Math.trunc(Math.fround(Math.fround(f / 30) * 10)), 0, 20]);
  }
  const n = p.active.node;
  for (let duration = 2; duration <= 360; duration++) {
    const node = {
      ...n,
      t: [-29, 20, -30],
      keys: [{ ...n.keys[1], frame: duration, t: [31, 20, -30] }],
    };
    for (let f = 1; f < duration; f++) {
      const t = transformAt(node, f, true).t;
      const round = Math.fround,
        w = round(f / duration);
      const moving = Math.trunc(round(round(w * 31) + round(round(1 - w) * -29))) || 0;
      assert.equal(t[0], moving);
      assert.equal(t[1], 20);
      assert.equal(t[2], -30);
    }
  }
});

function rawFrames(file) {
  const [, reader] = [...blocks(file)].filter(([id]) => id === "nTRN")[1];
  reader.int();
  reader.dict();
  reader.take(12);
  return Array.from({ length: reader.int() }, () => reader.dict());
}

test("VOX precision baking includes stationary drift even when every multiply-add order agrees", () => {
  const { p } = editor();
  const data = p.doc.snapshot();
  data.timeline = { ...data.timeline, interpolate: true };
  for (const [duration, x, z] of [
    [3, 3, 30],
    [30, 10, 20],
  ]) {
    const node = {
      ...data.nodes[0],
      keys: [
        { frame: 0, t: [0, -z, z], r: [1, 2, 3] },
        { frame: duration, t: [x, -z, z], r: [1, 2, 3] },
      ],
    };
    data.nodes = [node];
    const regular = encodeSceneVox(data);
    assert.equal(rawFrames(regular).length, duration + 1);
    assert.deepEqual(decodeSceneVox(regular).data.nodes, data.nodes);
    const file = encodeSceneVox(data, { bake: true });
    const frames = rawFrames(file);
    assert.equal(frames.length, duration + 1);
    for (let f = 0; f <= duration; f++) {
      assert.equal(+frames[f]._f, f);
      assert.equal(frames[f]._t, transformAt(node, f, true).t.join(" "));
      assert.equal(frames[f]._vb_sample, f && f < duration ? "1" : undefined);
    }
    assert.deepEqual(decodeSceneVox(file).data.nodes, data.nodes);
  }
});
