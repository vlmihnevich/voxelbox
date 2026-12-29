import test from "node:test";
import assert from "node:assert/strict";
import { VoxelDocument } from "../src/model/document.ts";
import { Project } from "../src/scene/project.ts";
import { Objects } from "../src/scene/objects.ts";
import { updateTimeline } from "../src/scene/animation.ts";
import { commandOptions, executeCommands } from "../src/ui/console-commands.ts";
import { captureValues } from "../src/ui/capture-settings.ts";
import { playbackFps } from "../src/ui/console-timeline-speed.ts";
import { encodeWorkspace, decodeWorkspace } from "../src/io/project.ts";

function editor() {
  const p = new Project(new VoxelDocument(), "Порт");
  const ctx = {
    getSession: () => p.session,
    getProject: () => p,
    getColor: () => 3,
    getIndices: () => [3],
  };
  return { p, run: (line) => executeCommands(ctx, line) };
}

test("F1 names and play range share one Project edit, including a jump past the old end", () => {
  const { p, run } = editor();
  const before = p.state;
  for (const field of ["oname", "lay_name", "a_min", "a_max", "a_time", "a_speed"]) {
    assert.equal(commandOptions.set.filter((key) => key === field).length, 1);
    assert.ok(run("help set " + field).startsWith("set " + field + " "));
  }
  assert.equal(run("set oname | set lay_name | set a_time"), "oname Порт\nlay_name Слой 1\na_time 0");
  assert.equal(p.undoStack.length, 0);
  assert.equal(
    run(
      '/ set oname "  Кран | 2  " | set lay_name "Ярус 3" | set a_min 100 | set a_max 120 | set a_speed 28 | set a_time',
    ),
    "oname Кран | 2\nlay_name Ярус 3\na_min 100\na_max 120\na_speed 28 · 15 к/с\na_time 100",
  );
  assert.equal(p.doc.frame, 100);
  assert.equal(p.undoStack.length, 1);
  assert.equal(captureValues(p).pt_anim_f0, 100);
  assert.equal(captureValues(p).pt_anim_f1, 120);
  const after = p.state;
  const { data } = decodeWorkspace(encodeWorkspace(p.doc.snapshot()));
  assert.equal(data.nodes[0].name, "Кран | 2");
  assert.equal(data.layers[0].name, "Ярус 3");
  assert.deepEqual(data.timeline, { ...before.timeline, start: 100, end: 120, fps: 15 });
  run("undo");
  assert.equal(p.state, before);
  assert.equal(p.doc.frame, 100);
  assert.equal(p.dirty, false);
  run("set a_time 360");
  assert.equal(p.doc.frame, 360);
  assert.equal(p.dirty, false);
  run("redo");
  assert.equal(p.state, after);
  assert.equal(p.doc.frame, 360);
  run("set a_max 0 | set a_min 0");
  assert.equal(p.doc.frame, 0);
});

test("settings validation and net-zero lines preserve the cursor, selection, saved state and redo", () => {
  const { p, run } = editor();
  run("set a_time 88");
  run("set oname До");
  run("undo");
  const before = p.state;
  const redo = p.redoStack[0];
  for (const line of [
    "set a_min 61",
    "set a_min 10 | set a_max 9",
    "set a_max 361",
    "set a_min -1",
    "set a_max 3.25",
    "set a_speed 32",
    "set a_speed -1",
    "set a_speed .25",
    "set a_speed 0 1",
    "set a_time 1 | set a_min 10",
    "set a_time 361",
    "set a_time -1",
    "set a_time .25",
    "set a_time 1 2",
    'set oname "  "',
    'set lay_name ""',
    'set oname "' + "x".repeat(65) + '"',
    'set lay_name "' + "x".repeat(65) + '"',
    "set oname x y",
    "set lay_name x y",
    "set a_min 10 | voxel 0 0 0 1",
    "set oname Кран | set a_max 4 | set pt_anim_f0 12 | set pt_anim_f1 4",
    "object link | set oname Кран | set lay_name Пирс | set a_min 100",
  ]) {
    assert.throws(() => run(line), undefined, line);
    assert.equal(p.state, before, line);
    assert.equal(p.doc.frame, 88);
    assert.equal(p.journal.strokeOwner, null);
    assert.deepEqual([...p.selection], ["n1"]);
    assert.equal(p.dirty, false);
    assert.equal(p.redoStack[0], redo);
  }
  run("set a_min 9 | set a_min 0 | set oname Маяк | set oname Порт");
  run('set lay_name "Слой 1" | set a_speed 27 | set a_max 60');
  run("set a_time 88");
  assert.equal(p.state, before);
  assert.equal(p.doc.frame, 88);
  assert.equal(p.dirty, false);
  assert.equal(p.redoStack[0], redo);
  run("redo");
  assert.equal(p.active.node.name, "До");
});

test("renaming follows object and world layer selection independently, respecting locks", () => {
  const { p, run } = editor();
  const objects = new Objects(p);
  run("object link");
  const copy = p.activeId;
  run("osel_all");
  assert.throws(() => run("set oname Два"), /один/);
  run("osel_none");
  assert.throws(() => run("set oname"), /один/);
  objects.addLayer();
  const name = "Л".repeat(64);
  run("set lay_name " + name);
  assert.equal(p.state.layers[1].name, name);
  assert.equal(p.state.layers[0].name, "Слой 1");
  objects.layer(1, { locked: true });
  assert.throws(() => run("set lay_name Линия"), /блокиров/);
  assert.equal(run("set lay_name"), "lay_name " + name);
  run("object select n1 | set oname Кран | object select " + copy + " | set oname Груз");
  assert.deepEqual(
    p.state.nodes.map((n) => n.name),
    ["Кран", "Груз"],
  );
  const voxelLayer = p.session.active.name;
  assert.equal(p.state.models.size, 1);
  objects.layer(0, { locked: true });
  assert.throws(() => run("set oname Маяк"), /блокиров/);
  run("set a_time 1");
  assert.equal(run("set oname | set a_time"), "oname Груз\na_time 1");
  assert.equal(p.session.active.name, voxelLayer);
  objects.layer(0, { locked: false });
  run("osel_all | ogroup | set oname Доки");
  assert.equal(p.selected[0].node.name, "Доки");
  objects.change(copy, { locked: true });
  assert.throws(() => run("set oname Причал"), /блокиров/);
});

test("a held shape remains a draft across metadata changes and failed lines", () => {
  const { p, run } = editor();
  run("object link | key shape");
  run("set a_time 8");
  assert.equal(p.heldFrame, true);
  const original = p.active.node;
  const session = p.session,
    models = p.state.models,
    shapes = p.active.node.shapes;
  const steps = p.undoStack.length;
  assert.throws(() => run("set oname Маяк | set a_min 14 | set pt_anim_f0 9 | set pt_anim_f1 1"));
  assert.equal(p.doc.frame, 8);
  run("set oname Маяк | set lay_name Пирс | set a_min 5 | set a_max 25 | set pt_spp 9");
  assert.equal(p.session, session);
  assert.equal(p.state.models, models);
  assert.equal(p.active.node.shapes, shapes);
  assert.equal(p.undoStack.length, steps + 1);
  run("undo");
  assert.equal(p.active.node, original);
  assert.equal(p.doc.frame, 8);
  assert.equal(p.session, session);
  assert.equal(p.state.models, models);
});

test("speed steps round-trip and a panel rate between steps is read without quantizing it", () => {
  const { p, run } = editor();
  for (let i = 0; i <= 31; i++) {
    const fps = 60 / (32 - i);
    run("set a_speed " + i);
    assert.equal(p.state.timeline.fps, Math.round(fps));
    assert.equal(playbackFps(p.state.timeline), fps);
    assert.equal(run("set a_speed"), "a_speed " + i + " · " + +fps.toFixed(3) + " к/с");
  }
  updateTimeline(p, { fps: 45 });
  assert.equal(run("set a_speed"), "a_speed 30 · 45 к/с");
  updateTimeline(p, { fps: 75 });
  const before = p.state;
  assert.equal(run("set a_speed"), "a_speed 31 · 75 к/с");
  assert.equal(p.state, before);
});

test("fractional playback survives undo and neighboring steps without leaking into VBOX", () => {
  const { p, run } = editor();
  run("set a_speed 0");
  assert.equal(p.state.timeline.fps, 2);
  const saved = decodeWorkspace(encodeWorkspace(p.doc.snapshot())).data;
  assert.equal(playbackFps(saved.timeline), 2);
  assert.equal(playbackFps(p.state.timeline), 1.875);
  run("set a_speed 1");
  assert.equal(p.undoStack.length, 1);
  assert.equal(playbackFps(p.state.timeline), 60 / 31);
  assert.throws(() => run("set a_speed 2 | set pt_anim_f0 10 | set pt_anim_f1 0"));
  assert.equal(playbackFps(p.state.timeline), 60 / 31);
  run("set a_min 12");
  assert.equal(playbackFps(p.state.timeline), 60 / 31);
  run("set a_speed 24");
  assert.equal(p.state.timeline.fps, 8);
  run("undo");
  assert.equal(playbackFps(p.state.timeline), 60 / 31);
  run("redo");
  assert.equal(playbackFps(p.state.timeline), 7.5);
});
