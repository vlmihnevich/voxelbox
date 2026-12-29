import test from "node:test";
import assert from "node:assert/strict";
import { VoxelDocument } from "../src/model/document.ts";
import { Project } from "../src/scene/project.ts";
import { commandOptions, executeCommands } from "../src/ui/console-commands.ts";
import { captureNames, captureValues, rememberSequence } from "../src/ui/capture-settings.ts";

function editor() {
  const p = new Project(new VoxelDocument());
  const updates = [];
  const ctx = {
    getProject: () => p,
    getSession: () => p.session,
    getColor: () => 4,
    getIndices: () => [4],
    getRender: () => ({ syncCapture: () => updates.push(captureValues(p)) }),
  };
  return { p, updates, run: (line) => executeCommands(ctx, line) };
}

test("capture defaults follow the timeline, staged reads and toggles publish once per line", () => {
  const { p, run, updates } = editor();
  const render = p.doc.render;
  for (const name of captureNames) {
    assert.equal(commandOptions.set.filter((k) => k === name).length, 1);
    assert.match(run("help set"), new RegExp(name));
  }
  assert.equal(
    run("set pt_auto | set filter_auto | set pt_spin_frames | set pt_spin_blur | set pt_spin_angle"),
    "pt_auto 1\nfilter_auto 1\npt_spin_frames 36\npt_spin_blur 0\npt_spin_angle 360",
  );
  p.state.timeline = { ...p.state.timeline, start: 5, end: 18 };
  assert.equal(run("set pt_anim_f0 | set pt_anim_f1"), "pt_anim_f0 5\npt_anim_f1 18");
  assert.equal(updates.length, 0);
  assert.equal(
    run("set pt_auto ^ | set pt_auto | set filter_auto off | set filter_auto ^"),
    "pt_auto 0\npt_auto 0\nfilter_auto 0\nfilter_auto 1",
  );
  assert.equal(updates.length, 1);
  assert.equal(updates[0].pt_auto, false);
  assert.equal(run("set pt_anim_f0 119 | set pt_anim_f1 120"), "pt_anim_f0 119\npt_anim_f1 120");
  run("set pt_spin_frames 3600 | set pt_spin_angle 0 | set pt_spin_blur 1");
  assert.equal(p.doc.render, render);
  assert.equal(p.dirty, false);
  assert.equal(p.undoStack.length, 0);
  assert.equal(editor().run("set pt_auto | set pt_spin_frames"), "pt_auto 1\npt_spin_frames 36");
});

test("invalid capture settings and later failures preserve redo, render, timeline and session", () => {
  const { p, run, updates } = editor();
  run("set pt_spp 8");
  run("undo");
  const prefs = captureValues(p);
  for (const suffix of [
    "pt_spin_frames 0",
    "pt_spin_frames 1.5",
    "pt_spin_frames 3601",
    "pt_spin_angle -1",
    "pt_spin_angle 361",
    "pt_spin_blur 1.1",
    "pt_spin_blur -0.01",
    "pt_spin_blur NaN",
    "pt_auto 2",
    "filter_auto true",
    "pt_anim_f0 3.1",
    "pt_anim_f1 121",
    "pt_anim_f0 6 | set pt_anim_f1 5",
    "pt_spin_frames 1 2",
    "pt_spp -1",
  ]) {
    assert.throws(() =>
      run("voxel 0 0 0 4 | set pt_auto 0 | set filter_auto 0 | set pt_spin_blur .2 | set " + suffix),
    );
    assert.deepEqual(captureValues(p), prefs);
    assert.equal(p.session.doc.visibleVolume.count, 0);
    assert.equal(p.redoStack.length, 1);
    assert.equal(p.dirty, false);
  }
  assert.equal(updates.length, 0);
  run("redo");
  run("set pt_auto off | set pt_spp 4 | set pt_spin_angle 130");
  run("undo");
  assert.equal(
    run("set pt_auto | set pt_spp | set pt_spin_angle"),
    "pt_auto 0\npt_spp 8\npt_spin_angle 130",
  );
});

test("only applicable successful export fields update the session", () => {
  const { p, run } = editor();
  run("set pt_spin_blur .75 | set pt_anim_f0 3 | set pt_anim_f1 12");
  rememberSequence(p, {
    source: "orbit",
    engine: "raster",
    count: 2,
    angle: 12.5,
    shutter: NaN,
    start: NaN,
  });
  assert.equal(
    run("set pt_spin_blur | set pt_spin_angle | set pt_anim_f0"),
    "pt_spin_blur 0.75\npt_spin_angle 12.5\npt_anim_f0 3",
  );
  rememberSequence(p, {
    source: "orbit",
    engine: "trace",
    count: 1,
    angle: 360,
    shutter: 90,
    animate: true,
    start: 2,
    end: 4,
  });
  assert.equal(
    run("set pt_spin_blur | set pt_spin_frames | set pt_anim_f0 | set pt_anim_f1"),
    "pt_spin_blur 0.25\npt_spin_frames 1\npt_anim_f0 2\npt_anim_f1 4",
  );
  assert.equal(p.dirty, false);
});
