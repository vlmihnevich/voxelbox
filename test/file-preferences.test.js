import test from "node:test";
import assert from "node:assert/strict";
import { VoxelDocument } from "../src/model/document.ts";
import { Project } from "../src/scene/project.ts";
import { executeCommands } from "../src/ui/console-commands.ts";
import { filePreferences, fileSettings, fileSettingNames } from "../src/ui/file-preferences.ts";

function context() {
  const project = new Project(new VoxelDocument());
  return {
    getProject: () => project,
    getSession: () => project.session,
    getColor: () => 1,
    getIndices: () => [1],
  };
}

test("file flags stay private until publication and accept only boolean operands", () => {
  const ctx = context(),
    draft = fileSettings(ctx);
  const initial = filePreferences(ctx.getProject());
  assert.equal(fileSettingNames.length, 9);
  for (const key of fileSettingNames) {
    const on = key.startsWith("save_");
    assert.equal(draft.set([key]), key + " " + +on);
    for (const bad of [[""], ["true"], ["2"], ["off", "on"]])
      assert.throws(() => draft.set([key, ...bad]));
    assert.equal(draft.set([key, "^"]), key + " " + +!on);
    assert.equal(draft.set([key]), key + " " + +!on);
    assert.equal(fileSettings(ctx).set([key]), key + " " + +on);
  }
  assert.throws(() => draft.set(["__proto__", "0"]));
  assert.equal(filePreferences(ctx.getProject()), initial);
  draft.publish();
  for (const key of fileSettingNames)
    assert.equal(filePreferences(ctx.getProject())[key], !initial[key]);
  assert.deepEqual(filePreferences(context().getProject()), initial);
});

test("F1 guards failed chains, reads staged values, and preserves a user's Redo", () => {
  const ctx = context(),
    project = ctx.getProject();
  const run = (line) => executeCommands(ctx, line);
  run("voxel 1 1 1 12");
  run("undo");
  assert.equal(
    run("set save_pal off | set save_pal | set export_sel on | set export_sel ^"),
    "save_pal 0\nsave_pal 0\nexport_sel 1\nexport_sel 0",
  );
  assert.throws(() => run("set save_pal 1 | set import_match 1 | set pt_spp -1"));
  assert.equal(run("set save_pal | set import_match"), "save_pal 0\nimport_match 0");
  assert.equal(project.dirty, false);
  assert.equal(project.undoStack.length, 0);
  run("redo");
  assert.equal(project.session.doc.visibleVolume.get(1, 1, 1), 12);
  assert.equal(run("set save_pal ^"), "save_pal 1");
});
