import test from "node:test";
import assert from "node:assert/strict";
import { VoxelDocument } from "../src/model/document.ts";
import { Project } from "../src/scene/project.ts";
import { applyBrush, newBrush, visitWrites } from "../src/editor/brushes.ts";
import { commandOptions, executeCommands } from "../src/ui/console-commands.ts";
import { syncBrush } from "../src/ui/console-brush.ts";

function editor() {
  const p = new Project(new VoxelDocument());
  const brush = newBrush();
  let tool = "add";
  const ctx = {
    brush,
    getMode: () => "model",
    getTool: () => tool,
    chooseTool: (next) => {
      tool = next;
      syncBrush(brush, tool);
    },
    getColor: () => 7,
    getSession: () => p.session,
    getProject: () => p,
  };
  const run = (line) => executeCommands(ctx, line);
  const stroke = (start = [8, 8, 8], end = start) => ({
    start,
    end,
    brush,
    tool,
    session: p.session,
    normal: [0, 0, 1],
    hit: start,
    color: 7,
  });
  const count = (...args) => {
    let n = 0;
    visitWrites(stroke(...args), () => n++);
    return n;
  };
  return { p, brush, ctx, run, stroke, count };
}

test("all m_brush.ui settings have unique completions, help and readable values", () => {
  const { run, p } = editor();
  const names =
    "mode type msel region rsel_col rsel_4 face_pal face_col face_4 geo center_fill center_even line_proj vox_size vox_cube vox_vol patt_pal xform wrap_space_x wrap_space_y wrap_space_z mirror_x mirror_y mirror_z axis_x axis_y axis_z"
      .split(" ")
      .map((k) => "b_" + k);
  assert.deepEqual(
    commandOptions.set.filter((key) => key.startsWith("b_") && key !== "b_obj").sort(),
    [
      ...names,
      "b_modify_sel",
      "b_gizmo",
      "b_switch_obj",
      "b_drag_ref",
      "b_obj_wrap_space_x",
      "b_obj_wrap_space_y",
      "b_obj_wrap_space_z",
    ].sort(),
  );
  for (const key of names) {
    assert.ok(run("help set " + key).startsWith("set " + key + " "));
    assert.match(run("set " + key), new RegExp("^" + key + " (?!undefined)\\w+$"));
  }
  assert.match(run("help set b_type"), /remove.*replace.*xform/);
  assert.equal(p.dirty, false);
});

test("b_modify_sel gates writes outside a selection, b_gizmo never edits the model by itself", () => {
  const { run, p, brush, stroke } = editor();
  run("set b_mode box");
  brush.depth = 6;
  assert.ok(applyBrush(stroke([8, 8, 8], [13, 13, 8])));
  assert.equal(p.session.active.volume.count, 216);
  run("box 9 9 9 10 10 10");
  run("set b_mode vox | set b_type erase | set b_gizmo 1 | set b_modify_sel 1");
  assert.equal(brush.gizmo, true);
  assert.equal(applyBrush(stroke()), false);
  assert.equal(p.session.active.volume.count, 216);
  run("set b_modify_sel 0");
  assert.ok(applyBrush(stroke()));
  assert.equal(p.session.active.volume.count, 215);
  run("undo");
  assert.equal(p.session.active.volume.count, 216);
  brush.mask = "outside";
  assert.equal(run("set b_modify_sel"), "b_modify_sel 0");
  assert.equal(brush.mask, "outside");
});

test("native diameter, flat and round tips drive actual brush writes", () => {
  const { brush, run, count } = editor();
  for (let n = 1; n <= 64; n++) {
    assert.equal(
      run("set b_vox_size " + n + " | set b_vox_size"),
      "b_vox_size " + n + "\nb_vox_size " + n,
    );
    assert.equal(brush.radius, Math.floor((n - 1) / 2));
    assert.equal(brush.even, !(n % 2));
  }
  run("set b_mode vox | set b_vox_size 4 | set b_vox_cube 1 | set b_vox_vol 0");
  assert.equal(count(), 16);
  run("set b_vox_vol ^");
  assert.equal(count(), 64);
  run("set b_vox_cube ^");
  assert.equal(count(), 32);
  assert.equal(brush.tip, "round");
  assert.equal(run("set b_vox_vol | set b_vox_cube"), "b_vox_vol 1\nb_vox_cube 0");
});

test("square, circle, line and ordinary box keep dimensions, outlines and depth separate", () => {
  const { run, brush, count } = editor();
  const sides = [
    [8, 8, 8],
    [10, 9, 8],
  ];
  brush.depth = 4;
  run("set b_geo square | set b_mode geo | set b_center_fill 0 | set b_center_even 1");
  assert.equal(count(...sides), 20);
  run("set b_center_fill ^ | set b_center_even ^");
  assert.equal(count(...sides), 25);
  run("set b_geo circle");
  assert.equal(count(...sides), 21);
  run("set b_type remove | set b_geo square | set b_center_fill 0 | set b_type attach");
  assert.equal(count(...sides), 16);
  run("set b_geo circle");
  run("set b_mode box");
  assert.equal(count(...sides), 24);
  assert.equal(run("set b_geo"), "b_geo circle");
  run("set b_mode geo | set b_geo line | set b_line_proj 1");
  assert.equal(brush.shape, "line");
  assert.equal(brush.projectLine, true);
  assert.equal(count(...sides), 0);
  run("set b_line_proj ^");
  assert.equal(count(...sides), 3);
});

test("face and region connectivity, palette extrusion, region replacement and removal edit the right cells", () => {
  const { run, brush, p, stroke, count } = editor();
  run("voxel 8 8 8 1 | voxel 9 9 8 2 | voxel 12 8 8 1");
  run(
    "set b_mode face | set b_face_col 0 | set b_face_4 0 | set b_face_pal 0 | set b_rsel_col 1 | set b_rsel_4 1",
  );
  assert.equal(count(), 2);
  assert.ok(applyBrush(stroke()));
  const vol = p.session.active.volume;
  assert.equal(vol.get(9, 9, 9), 2);
  run("undo");
  run("set b_type replace | set b_region 1");
  assert.equal(count(), 1);
  run("set b_region 0");
  assert.ok(applyBrush(stroke()));
  assert.equal(vol.get(8, 8, 8), 7);
  assert.equal(vol.get(12, 8, 8), 7);
  assert.equal(vol.get(9, 9, 8), 2);
  run("set b_type remove | set b_region 1 | set b_rsel_col 0 | set b_rsel_4 0");
  assert.ok(applyBrush(stroke()));
  assert.equal(vol.get(8, 8, 8), 0);
  assert.equal(vol.get(9, 9, 8), 0);
  assert.equal(vol.get(12, 8, 8), 7);
  run("undo");
  run("set b_rsel_4 1 | set b_type attach | set b_face_pal 1");
  assert.equal(brush.shape, "face");
  assert.equal(brush.diagonal, true);
  assert.equal(brush.useFaceColor, false);
  assert.equal(run("set b_face_4 | set b_rsel_4"), "b_face_4 0\nb_rsel_4 1");
  assert.ok(applyBrush(stroke()));
  assert.equal(vol.get(9, 9, 9), 7);
});

test("marquee options, region select, picker and pattern switch the existing panel tools", () => {
  const { run, brush, ctx, p, stroke } = editor();
  run("set b_type pick");
  assert.equal(ctx.getTool(), "pick");
  run("set b_type msel");
  for (const [native, select] of [
    ["msel_rect", "marquee"],
    ["msel_box", "box"],
    ["msel", "brush"],
  ]) {
    p.session.anchor = [1, 2, 3];
    run("set b_msel " + native);
    assert.equal(brush.select, select);
    assert.equal(p.session.anchor, null);
  }
  run("set b_mode face");
  assert.equal(ctx.getTool(), "select");
  run("set b_type asel | set b_region 0");
  assert.equal(brush.select, "color");
  run("set b_region ^");
  assert.equal(brush.select, "connected");
  run("set b_type msel");
  assert.equal(brush.select, "brush");
  brush.stamp = { size: [1, 1, 1], cells: [[0, 0, 0, 2]] };
  run("set b_type attach | set b_mode pattern | set b_patt_pal 0");
  assert.ok(applyBrush(stroke()));
  assert.equal(p.session.active.volume.get(8, 8, 8), 2);
  run("set b_patt_pal 1");
  assert.ok(applyBrush(stroke([10, 10, 10])));
  assert.equal(p.session.active.volume.get(10, 10, 10), 7);
});

test("failed brush lines and mixed model edits preserve settings, tool, anchor, model and redo", () => {
  const { run, brush, ctx, p } = editor();
  run("voxel 2 2 2 3");
  run("undo");
  p.session.anchor = [1, 2, 3];
  const before = structuredClone(brush);
  for (const bad of [
    "b_vox_size 0",
    "b_vox_size 65",
    "b_vox_size 2.5",
    "b_vox_size 1 2",
    "b_xform foo",
    "b_region 2",
    "b_face_4 -1",
    "b_wrap_space_y -1",
    "b_wrap_space_x 257",
    "b_msel bogus",
    "b_mode constructor",
    "b_geo __proto__",
    "b_type toString",
    "b_type xform",
    "b_mode code",
  ]) {
    assert.throws(() =>
      run(
        "set b_type pick | set b_mode geo | set b_mirror_z ^ | set b_geo circle | set b_msel msel | set " +
          bad,
      ),
    );
    assert.deepEqual(brush, before);
    assert.equal(ctx.getTool(), "add");
  }
  assert.throws(() => run("set b_center_fill 0 | voxel 1 1 1 2 | set b_axis_x 1 | set b_vox_size 100"));
  assert.deepEqual(brush, before);
  assert.deepEqual(p.session.anchor, [1, 2, 3]);
  assert.equal(p.session.active.volume.count, 0);
  assert.equal(p.dirty, false);
  run("set b_vox_size 5 | set b_axis_z 1");
  run("redo");
  assert.equal(p.session.active.volume.get(2, 2, 2), 3);
  run("set b_vox_size 12 | voxel 1 1 1 2 | set b_axis_z 0");
  run("undo");
  assert.equal(brush.radius, 5);
  assert.equal(brush.axes[2], false);
});
