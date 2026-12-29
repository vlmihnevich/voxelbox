import test from "node:test";
import assert from "node:assert/strict";
import { VoxelDocument } from "../src/model/document.ts";
import { Project } from "../src/scene/project.ts";
import { commandOptions, executeCommands } from "../src/ui/console-commands.ts";
import { shaderSettingNames, shaderSettings } from "../src/ui/shader-settings.ts";

function fixture() {
  const p = new Project(new VoxelDocument());
  const events = [];
  // Real number input constraints and step arithmetic are exercised in Chromium.
  const input = (value) => ({
    value,
    get valueAsNumber() {
      return Number(this.value);
    },
    cloneNode() {
      return input(this.value);
    },
    validity: { valid: true },
    dispatchEvent(event) {
      events.push(event.type);
    },
  });
  const fields = { args: Array.from({ length: 16 }, (_, i) => input(i)), iterations: input(1) };
  const ctx = {
    getSession: () => p.session,
    getProject: () => p,
    getColor: () => 8,
    getIndices: () => [8],
    effects: { shaderInputs: () => fields, shader: (...params) => params },
  };
  return { p, fields, events, ctx, run: (line) => executeCommands(ctx, line) };
}

test("the shader bindings stage writes and reads without updating the editor until publication", () => {
  const { ctx, fields, events } = fixture();
  const names = Array.from({ length: 16 }, (_, i) => "xs_arg_" + i);
  assert.deepEqual(shaderSettingNames, [...names, "xs_iter"]);
  assert.ok(shaderSettingNames.every((k) => commandOptions.set.includes(k)));
  const draft = shaderSettings(ctx);
  names.forEach((key, i) => {
    assert.equal(draft.set([key]), key + " " + i);
    draft.set([key, String(-i - 0.5)]);
    assert.equal(draft.set([key]), key + " " + (-i - 0.5));
    assert.equal(fields.args[i].valueAsNumber, i);
  });
  draft.set(["xs_iter", "64"]);
  draft.set(["xs_arg_15", "0"]);
  assert.equal(draft.set(["xs_arg_15"]), "xs_arg_15 0");
  assert.equal(fields.iterations.valueAsNumber, 1);
  assert.deepEqual(events, []);
  draft.publish();
  assert.equal(fields.iterations.valueAsNumber, 64);
  assert.equal(fields.args[0].valueAsNumber, -0.5);
  assert.equal(fields.args[15].valueAsNumber, 0);
  assert.deepEqual(events, ["input"]);
});

test("a rejected line leaves the project, redo and shader draft unchanged", () => {
  const { p, events, run, fields } = fixture();
  run("voxel 1 1 1 8");
  run("undo");
  for (const tail of [
    "set xs_iter 0",
    "set xs_iter 65",
    "set xs_iter 1.5",
    "set xs_arg_16 2",
    "set xs_arg_1 2 3",
    "set xs_arg_2 Infinity",
    "set xs_arg_0 0x10",
    "set xs_arg_0 1e309",
    "set pt_spp 0",
    "index 0",
    "xs",
  ]) {
    assert.throws(
      () => run("voxel 2 2 2 5 | set xs_iter 4 | set xs_arg_0 5 | " + tail),
      undefined,
      tail,
    );
    assert.equal(fields.args[0].valueAsNumber, 0);
    assert.equal(fields.iterations.valueAsNumber, 1);
    assert.equal(p.dirty, false);
    assert.equal(p.session.active.volume.count, 0);
  }
  run("set xs_arg_1 1 | set xs_iter 1");
  assert.deepEqual(events, []);
  assert.equal(run("set xs_arg_15 -2e-1 | set xs_arg_15"), "xs_arg_15 -0.2\nxs_arg_15 -0.2");
  assert.deepEqual(events, ["input"]);
  run("redo");
  assert.equal(p.session.active.volume.get(1, 1, 1), 8);
  run("undo");
  assert.equal(run("set xs_arg_15"), "xs_arg_15 -0.2");
  assert.equal(p.dirty, false);
});

test("bare xs inherits editor passes, explicit custom defaults to one and named runs keep overrides", () => {
  const { run, ctx } = fixture();
  assert.deepEqual(run("xs"), ["custom", []]);
  assert.deepEqual(run("xs custom"), ["custom", [], 1, undefined]);
  assert.deepEqual(run("xs -n 5 custom"), ["custom", [], 5, undefined]);
  assert.deepEqual(run("xs wave -2.5"), ["wave", [-2.5], 1, undefined]);
  delete ctx.effects;
  assert.throws(() => run("xs"));
  assert.throws(() => run("set xs_iter 1"), /недоступен/);
});
