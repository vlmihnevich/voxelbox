import test from "node:test";
import assert from "node:assert/strict";
import { VoxelDocument } from "../src/model/document.ts";
import { VoxelVolume } from "../src/model/volume.ts";
import { Project } from "../src/scene/project.ts";
import { OrbitCamera } from "../src/view/camera.ts";
import { executeCommands, parseCommands } from "../src/ui/console-commands.ts";

function fresh() {
  const p = new Project(new VoxelDocument(new VoxelVolume([16, 16, 16])));
  const camera = new OrbitCamera(p.session.doc.size);
  let color = 5;
  const context = {
    camera,
    getProject: () => p,
    getSession: () => p.session,
    getColor: () => color,
    setColor: (i) => {
      color = i;
    },
  };
  return { p, s: p.session, camera, run: (line) => executeCommands(context, line) };
}

test("commands accept quotes and reject unsupported instructions without executing code", () => {
  assert.deepEqual(parseCommands('layer new "Корпус; левая сторона"; rot X 30'), [
    { name: "layer", args: ["new", "Корпус; левая сторона"] },
    { name: "rot", args: ["X", "30"] },
  ]);
  const { run, s } = fresh();
  for (const source of [
    "__proto__",
    "constructor()",
    "eval(1)",
    "layer new '",
    "size 9 9 -1",
    "voxel 2 3 4 256",
    "render constructor 2",
    "rot q 20",
    "move a b c",
    "cam x NaN",
    "object copy; paint 3",
    "info; undo",
    "loop x 1.5",
    "noise -2",
    "rot z 2; unknown",
  ]) {
    assert.throws(() => run(source), undefined, source);
  }
  assert.equal(s.undoStack.length, 0);
});

test("model command spellings, multi-axis transforms, procedural generators and camera slots", () => {
  const { run, s, camera } = fresh();
  run("voxel 2 3 0; voxel 3 3 0; sel_all; scale xyz 2; repeat xy 2");
  assert.equal(s.active.volume.count, 64);
  run("sel_none");
  run("x2");
  assert.equal(s.active.volume.count, 512);
  assert.deepEqual(s.doc.size, [32, 32, 32]);
  run("xh");
  assert.equal(s.active.volume.count, 64);
  run("zero");
  for (const name of ["elli", "pyra", "cyli", "cone"]) {
    run("prim " + name);
    assert.ok(s.active.volume.count > 0 && s.active.volume.count < 16 ** 3);
    run("zero");
  }
  run("maze 77");
  assert.equal(s.active.volume.get(0, 1, 0), 0);
  assert.equal(s.active.volume.get(0, 0, 0), 5);
  run("zero");
  run("noise -1");
  assert.ok(s.active.volume.count > 0 && s.active.volume.count < 16 ** 3);
  run("zero; full");
  run("flood 0");
  assert.equal(s.active.volume.count, 16 ** 3 - 14 ** 3);
  run("flood");
  assert.equal(s.active.volume.count, 16 ** 3);
  run("cam save 3");
  run("cam zoom 4");
  run("cam load 3");
  assert.equal(camera.zoom, 1);
  const current = s.current;
  run("cam save 3");
  assert.equal(s.current, current);
});

test("object commands support linked clipboard copies, alignment, quarter turns and undo", () => {
  const { run, p } = fresh();
  run("ocopy ref; opaste; omove z 10; orot z 1");
  assert.equal(p.graph.items.length, 2);
  assert.equal(p.graph.items[0].doc, p.active.doc);
  assert.deepEqual(p.active.transform.r, [-2, 1, 3]);
  run("osel_all; oalign z 0");
  assert.equal(p.graph.items[0].transform.t[2], p.graph.items[1].transform.t[2]);
  run("undo");
  run("undo");
  assert.equal(p.graph.items.length, 1);
});

test("copied pattern tints occupied cells, respects holes and restores the source", () => {
  const { run, s } = fresh();
  run("voxel 0 0 0 9; box 0 0 0 1 0 0; copy; sel_none; full; tex");
  assert.equal(s.active.volume.get(2, 1, 0), 9);
  assert.equal(s.active.volume.get(3, 1, 0), 5);
  run("mask");
  assert.equal(s.active.volume.count, 16 ** 3 / 2);
  run("undo");
  assert.equal(s.active.volume.count, 16 ** 3);
  run("undo");
  assert.equal(s.active.volume.count, 0);
});

test("mixed layer and model commands group, abort atomically and preserve redo", () => {
  const { run, p, s } = fresh();
  run('layer new "Окно"; box 1 1 1 3 3 2; fill 7; move 1 0 0; paint 9');
  assert.equal(s.active.name, "Окно");
  assert.equal(s.selectionCount, 18);
  assert.equal(s.active.volume.get(2, 1, 1), 9);
  assert.equal(p.undoStack.length, 1);
  run("undo");
  assert.equal(s.doc.layers.length, 1);
  assert.equal(p.dirty, false);
  assert.throws(() => run("voxel 2 3 4 8; layer new A; voxel 5 6 7 2; move -10 0 0"));
  assert.equal(s.doc.layers.length, 1);
  assert.equal(s.active.volume.count, 0);
  assert.equal(p.dirty, false);
  run("redo");
  assert.equal(s.active.volume.count, 18);
  assert.equal(s.active.name, "Окно");
  run("layer lock");
  assert.throws(() => run("voxel 0 0 0"));
  run("layer lock; layer paint 255");
  assert.equal(s.active.volume.get(2, 1, 1), 255);
});

test("arbitrary angles, periodic shifting, axis scale, shear and exact undo", () => {
  const { run, s } = fresh();
  run("box 0 0 0 2 2 2; fill 4; sel all");
  run("rot z 45");
  assert.equal(s.selection.max[0], 3);
  assert.equal(s.selection.max[1], 3);
  assert.equal(s.selection.max[2], 2);
  run("undo");
  assert.equal(s.active.volume.count, 27);
  run("shear z 1 -1");
  assert.equal(s.active.volume.get(0, 2, 0), 4);
  assert.equal(s.active.volume.get(2, 0, 2), 4);
  assert.equal(s.active.volume.count, 27);
  run("loop x -1");
  assert.equal(s.active.volume.get(15, 2, 0), 4);
  run("loop 1 0 0");
  run("scale z 2");
  assert.equal(s.active.volume.count, 54);
  run("repeat z 2");
  assert.equal(s.active.volume.count, 108);
  run("flip x");
  assert.equal(s.active.volume.get(4, 2, 0), 4);
  assert.throws(() => run("scale z 4"));
  assert.equal(s.active.volume.count, 108);
});

test("camera and info are transient, render settings are undoable and generators are repeatable", () => {
  const { run, camera, s } = fresh();
  run("cam top");
  run("cam x 10");
  run("cam tx -1");
  run("cam rz 90");
  run("cam zoom 1.5");
  assert.equal(camera.target[0], 9);
  assert.equal(camera.roll, Math.PI / 2);
  assert.equal(camera.zoom, 1.5);
  assert.match(run("info"), /16 × 16 × 16/);
  assert.equal(s.dirty, false);
  run("render samples 42");
  assert.equal(s.doc.render.samples, 42);
  run("undo");
  assert.equal(s.dirty, false);
  assert.equal(Object.hasOwn(s.doc.render, "samples"), false);
  run("layer lock; layer lock");
  assert.equal(s.dirty, false);
  run("color 255");
  run("checker 1");
  assert.equal(s.active.volume.count, 16 ** 3 / 2);
  assert.match(run("info colors"), /255 × 2048/);
});

test("scene command groups and frame keys are recorded in the project journal", () => {
  const { run, p } = fresh();
  run("object link; object move 3 0 0; object rot y -90");
  assert.equal(p.graph.items.length, 2);
  assert.equal(p.graph.items[0].doc, p.graph.items[1].doc);
  assert.deepEqual(p.active.transform.r, [-3, 2, 1]);
  run("undo");
  assert.equal(p.graph.items.length, 1);
  run("redo");
  run("frame 7");
  run("key transform");
  assert.equal(p.active.node.keys[0].frame, 7);
  run("object detach");
  assert.notEqual(p.graph.items[0].doc, p.graph.items[1].doc);
  run("undo");
  assert.equal(p.graph.items[0].doc, p.graph.items[1].doc);
});

test("boundary coordinates, clipping, no-op operations and net-zero command batches", () => {
  const { run, s } = fresh();
  run("size 256 256 256; voxel 255 255 255 255");
  assert.equal(s.active.volume.get(255, 255, 255), 255);
  const current = s.current;
  for (const cmd of [
    "size 257 256 256",
    "size 255 256 256",
    "voxel 255 255 255 255",
    "voxel 256 0 0",
    "move 1 0 0",
    "repeat x 2",
    "scale 1",
    "rot y 360",
    "loop z 256",
    "voxel 128 128 128 1; voxel 256 256 256",
  ]) {
    assert.throws(() => run(cmd), undefined, cmd);
    assert.equal(s.current, current);
  }
  run("voxel 0 0 0 1; voxel 0 0 0 0");
  assert.equal(s.current, current);
  run("loop z 1");
  assert.equal(s.active.volume.get(255, 255, 0), 255);
  run("undo");
  assert.equal(s.active.volume.get(255, 255, 255), 255);
});
