import test from "node:test";
import assert from "node:assert/strict";
import { VoxelDocument, layer } from "../src/model/document.ts";
import { VoxelVolume } from "../src/model/volume.ts";
import { Project } from "../src/scene/project.ts";
import { OrbitCamera } from "../src/view/camera.ts";
import { executeCommands } from "../src/ui/console-commands.ts";
import { encodeWorkspace } from "../src/io/project.ts";
import { prepareDocument } from "../src/io/document-transfer.ts";

function editor() {
  const p = new Project(new VoxelDocument(new VoxelVolume([8, 8, 8])));
  const ctx = {
    camera: new OrbitCamera(p.doc.size),
    getProject: () => p,
    getSession: () => p.session,
    getColor: () => 3,
    setColor() {},
  };
  const run = (line) => executeCommands(ctx, line);
  run("voxel 0 0 0 1");
  return { p, run, snapshot: () => encodeWorkspace(p.doc.snapshot()) };
}

test("VBOX writer and worker count each linked model once and include library snapshots", () => {
  const { p, run, snapshot } = editor();
  run("object link");
  const model = p.active.doc;
  while (model.layers.length < 16384) model.layers.push(layer("Layer", new VoxelVolume(model.size)));
  const bytes = snapshot();
  assert.ok(bytes.length >= 512 * 1024);
  assert.equal(prepareDocument(bytes, "vbox").result.data.models.size, 1);
  const doc = new VoxelDocument(new VoxelVolume([1, 1, 1]));
  assert.ok(p.commit({ patterns: [{ name: "Stamp", doc }] }));
  assert.throws(snapshot, /большой объём/);
});

test("VBOX writer counts copy-on-write blocks once per serialized layer", () => {
  const volume = new VoxelVolume([256, 256, 256]);
  for (let z = 0; z < 256; z += 8)
    for (let y = 0; y < 256; y += 8) for (let x = 0; x < 256; x += 8) volume.set(x, y, z, 1);
  const model = new VoxelDocument(volume);
  for (let i = 1; i < 8; i++) model.layers.push(layer("Copy", volume.clone()));
  const p = new Project(model);
  const snapshot = () => encodeWorkspace(p.doc.snapshot());
  assert.ok(snapshot().length >= 512 * 1024);
  assert.ok(p.session.addLayer());
  assert.ok(p.session.write([[0, 0, 0, 1]]));
  assert.throws(snapshot, /большой объём/);
});

for (const line of [
  "object move 1 0 0 | object move -1 0 0",
  "object link | object delete",
  "layer new temp | layer delete",
  "size 10 10 10 | size 8 8 8",
]) {
  test("structural CLI round trip preserves redo · " + line, () => {
    const { p, run, snapshot } = editor();
    run("voxel 2 2 2 3");
    run("undo");
    p.saved = p.current;
    const before = snapshot();
    run(line);
    assert.deepEqual(snapshot(), before);
    assert.equal(p.dirty, false);
    assert.equal(p.redoStack.length, 1);
    run("redo");
    assert.equal(p.active.doc.visibleVolume.get(2, 2, 2), 3);
  });
}

test("returning to the original dimensions keeps edits to existing cells and settings", () => {
  const { p, run, snapshot } = editor();
  const before = snapshot();
  run("size 10 10 10 | voxel 0 0 0 9 | size 8 8 8");
  assert.equal(p.active.doc.visibleVolume.get(0, 0, 0), 9);
  run("object move 1 0 0 | set pt_spp 19 | object move -1 0 0");
  assert.equal(p.doc.render.samples, 19);
  run("undo");
  run("undo");
  assert.deepEqual(snapshot(), before);
});

for (const shared of ["color 3 #abcdef", "pal swap 1 2"]) {
  test("failed edit on a held frame restores selection after " + shared, () => {
    const { p, run, snapshot } = editor();
    run("key shape");
    run("frame 2");
    run("sel all");
    const before = snapshot();
    const s = p.session;
    p.saved = p.current;
    assert.equal(s.selectionCount, 1);
    assert.throws(() => run(shared + " | voxel 1 1 1 1 | voxel 99 99 99 1"));
    assert.deepEqual(snapshot(), before);
    assert.equal(p.dirty, false);
    assert.equal(p.session.selectionCount, 1);
    assert.equal(p.session, s);
  });
}

test("inverse palette operations keep the held frame and its selection", () => {
  const { p, run, snapshot } = editor();
  run("key shape");
  run("frame 2");
  run("sel all");
  const before = snapshot();
  const s = p.session;
  p.saved = p.current;
  run("pal swap 1 2 | pal swap 2 1");
  assert.deepEqual(snapshot(), before);
  assert.equal(p.dirty, false);
  assert.equal(p.session.selectionCount, 1);
  assert.equal(p.session, s);
});
