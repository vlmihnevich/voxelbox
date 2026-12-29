import test from "node:test";
import assert from "node:assert/strict";
import { VoxelDocument } from "../src/model/document.ts";
import { VoxelVolume } from "../src/model/volume.ts";
import { Project } from "../src/scene/project.ts";
import { OrbitCamera } from "../src/view/camera.ts";
import { newBrush } from "../src/editor/brushes.ts";
import { executeCommands, parseCommands } from "../src/ui/console-commands.ts";

function editor() {
  const p = new Project(new VoxelDocument(new VoxelVolume([8, 8, 8])));
  const camera = new OrbitCamera(p.doc.size);
  let color = 3,
    indices = [3];
  const ctx = {
    camera,
    brush: newBrush(),
    viewport: { options: { grid: false } },
    getSession: () => p.session,
    getProject: () => p,
    getColor: () => color,
    getIndices: () => indices,
    chooseIndices(list, i) {
      indices = list;
      color = i;
    },
    effects: { shader: (...args) => args },
  };
  return { p, camera, ctx, run: (line) => executeCommands(ctx, line) };
}

test("set translates native render units and choices, groups edits and discards net-zero changes", () => {
  const { p, run } = editor();
  run(
    "set pt_spp 500 | set pt_b_aa ^ | set pt_jit 0 | set pt_prim sphr | set pt_sun_y 250 | set pt_sun_area .5 | set pt_sky_col 0 2 255 | set pt_grid_col #aa0077 | set pt_proj 1 | set pt_fov 205 | set pt_expo 4 | set pt_image 512x256",
  );
  const saved = p.doc.render;
  assert.equal(p.undoStack.length, 1);
  assert.deepEqual(saved, {
    samples: 500,
    antiAlias: false,
    globalIllumination: false,
    shape: "sphere",
    sunYaw: 160,
    sunSize: 21.75,
    skyColor: 0x2ff,
    gridColor: 0xaa0077,
    projection: "stereo",
    fov: 205,
    exposure: +Math.log2(4 * 0.6).toFixed(10),
    sizeMode: "custom",
    width: 512,
    height: 256,
  });
  assert.equal(
    run("set pt_expo | set pt_sun_area | set pt_sky_col"),
    "pt_expo 4\npt_sun_area 0.5\npt_sky_col #0002ff",
  );
  run("set pt_b_grid ^ | set pt_b_grid ^ | render samples 32 | set pt_spp 500");
  assert.equal(p.undoStack.length, 1);
  run("undo");
  assert.equal(p.dirty, false);
  assert.deepEqual(p.doc.render, {});
  assert.throws(() => run("set pt_spp 500 | set pt_proj 0 | set pt_fov 180"));
  run("redo");
  assert.deepEqual(p.doc.render, saved);
});

test("raster controls accept hex, RGB, flags and grid spacing, independent of path tracing", () => {
  const { ctx, run, p } = editor();
  const opt = ctx.viewport.options;
  Object.assign(opt, { unlit: false, fade: true });
  assert.equal(run("set rm_sel_col | set rm_space"), "rm_sel_col #66e5c6\nrm_space 1");
  assert.throws(() => run("set rm_b_fade 0 | set rm_bg_col #123456 | set rm_space 1025"));
  assert.equal(opt.fade, true);
  assert.equal(opt.stageTint, undefined);
  run(
    "set rm_b_fade ^ | set rm_b_const 1 | set rm_bg_col #142433 | set rm_sel_col 0 1 2 | set rm_grid_col #FEFEFE | set rm_edge_col 0 0 0 | set rm_space 1024",
  );
  assert.deepEqual(opt, {
    grid: false,
    unlit: true,
    fade: false,
    stageTint: 0x142433,
    selectionTint: 0x000102,
    gridTint: 0xfefefe,
    edgeTint: 0,
    spacing: 1024,
  });
  assert.equal(
    run("set rm_grid_col | set rm_b_fade | set rm_b_const"),
    "rm_grid_col #fefefe\nrm_b_fade 0\nrm_b_const 1",
  );
  assert.deepEqual(p.doc.render, {});
  assert.equal(p.dirty, false);
});

test("material scope does not change palette selection and scopes paste, reset and compatible edits", () => {
  const { ctx, run, p } = editor();
  assert.equal(run("set pt_mod 1 | set pt_mod"), "pt_mod 1\npt_mod 1");
  assert.equal(p.dirty, false);
  assert.equal(editor().run("set pt_mod"), "pt_mod 0");
  run("set pt_mtl_t metal | set pt_rough .6");
  assert.equal(Object.keys(p.doc.materials).length, 255);
  assert.equal(p.doc.materials[255].roughness, 0.6);
  assert.equal(p.doc.materials[0], undefined);
  assert.equal(p.undoStack.length, 1);
  assert.throws(() => run("set pt_mod 0 | set pt_trans .8"));
  assert.equal(run("set pt_mod"), "pt_mod 1");
  run("set pt_mod 0 | set pt_mtl_t 1 | set pt_emit 2 | mtl_copy | set pt_mod 1 | set pt_rough .1");
  assert.equal(p.doc.materials[1].roughness, 0.1);
  assert.equal(p.doc.materials[3].roughness, undefined);
  assert.equal(run("set pt_emit"), "pt_emit 2");
  assert.deepEqual(ctx.getIndices(), [3]);
  run("mtl_paste");
  assert.equal(p.doc.materials[255].emission, 2);
  run("mtl_reset");
  assert.deepEqual(p.doc.materials, {});
  run("undo");
  assert.equal(Object.keys(p.doc.materials).length, 255);
  run("set pt_mod ^ | mtl_reset");
  assert.equal(Object.keys(p.doc.materials).length, 254);
});

test("camera, slot, raster, brush and index stay transient on errors and share a valid line with settings", () => {
  const { camera, p, run, ctx } = editor();
  camera.frameEmpty(p.doc.size);
  camera.update(1200, 800);
  const view = camera.snapshot(),
    framing = camera.framing;
  assert.throws(() =>
    run(
      "cam top | set cam_key 2 | set b_axis_z ^ | set rm_b_grid 1 | index 22 | cam save | set pt_spp 100001",
    ),
  );
  assert.deepEqual(camera.snapshot(), view);
  assert.equal(camera.framing, framing);
  assert.equal(camera.speed, 1);
  assert.equal(ctx.getColor(), 3);
  assert.equal(ctx.viewport.options.grid, false);
  assert.equal(ctx.brush.axes[2], false);
  assert.equal(p.dirty, false);
  run(
    "cam right | cam tx 2 | set cam_slot 9 | cam key 2 | set cam_mouse .25 | cam face | set b_axis_z ^ | set b_mirror_y 1 | set rm_b_grid ^",
  );
  assert.equal(camera.target[1], view.target[1] + 2);
  assert.deepEqual(ctx.brush.axes, [false, false, true]);
  assert.deepEqual(ctx.brush.mirror, [false, true, false]);
  assert.equal(ctx.viewport.options.grid, true);
  assert.equal(camera.speed, 2);
  assert.equal(camera.sensitivity, 0.25);
  assert.equal(p.dirty, false);
  run("cam save | cam top | cam load | cam save");
  assert.equal(p.doc.cameras[9].yaw, 0);
  assert.equal(camera.pitch, 0);
  assert.equal(p.undoStack.length, 1);
  run("cam save 10");
  assert.equal(p.undoStack.length, 1);
  run("undo");
  assert.equal(p.dirty, false);
  assert.throws(() => run("cam load"));
});

test("palette sort respects selected slots, remaps all shapes, materials and clipboard, undo and redo", () => {
  const { p, run, ctx } = editor();
  run(
    "color 1 #ff0000 | color 2 #00ff00 | color 3 #000008 | voxel 0 0 0 1 | voxel 1 0 0 2 | voxel 2 0 0 3",
  );
  run("index 1 | set pt_mtl_t 1 | set pt_emit .7 | set pt_flux 3");
  run("key shape");
  run("frame 1");
  run("box 0 0 0 0 0 0 | copy | sel none");
  const order = p.doc.palette.slice(),
    before = p.current;
  run("pal_sel sel 1 3 | pal sort vsh");
  assert.equal(ctx.getColor(), 3);
  assert.deepEqual(ctx.getIndices(), [1, 3]);
  assert.equal(p.doc.palette[2], order[2]);
  assert.equal(p.doc.palette[3], order[1]);
  assert.equal(p.doc.materials[3].emission, 0.7);
  assert.equal(p.doc.materials[3].flux, 3);
  for (const doc of p.state.models.values()) assert.equal(doc.visibleVolume.get(0, 0, 0), 3);
  assert.equal(p.active.node.shapes.length, 1);
  run("paste 4 0 0");
  assert.equal(p.session.active.volume.get(4, 0, 0), 3);
  run("undo");
  run("undo");
  assert.equal(p.current, before);
  assert.deepEqual(p.doc.palette, order);
  assert.equal(p.doc.materials[1].type, "emit");
  assert.throws(() => run("pal swap 1 2 | pal fill 1 | set pt_mtl_t 1 | set pt_metal .7"));
  assert.deepEqual(p.doc.palette, order);
  assert.equal(p.current, before);
  run("redo");
  assert.equal(p.doc.palette[3], order[1]);
});

test("palette generation, gradient, color masks and per-material updates on a shared palette", () => {
  const { run, p, ctx } = editor();
  run("color 8 #000000 | color 10 #ffffff | pal grad 8 10 | pal set 9 12");
  assert.equal(p.doc.palette[9], 0x808080);
  assert.equal(p.doc.palette[12], 0x808080);
  run("voxel 0 1 1 1 | voxel 1 1 1 3 | voxel 2 1 1 5 | pal_sel sel 1 3 | sel_col");
  assert.equal(p.session.selectionCount, 2);
  run("pal_sel none | pal_sel flag");
  assert.deepEqual(ctx.getIndices(), [1, 3]);
  run("set pt_mtl_t 3 | set pt_metal .25 | set pt_sp 1.1 | set pt_rough .5");
  for (const i of [1, 3]) {
    assert.equal(p.doc.materials[i].roughness, 0.5);
    assert.equal(p.doc.materials[i].metalness, 0.25);
    assert.ok(Math.abs(p.doc.materials[i].specular - 0.1) < 1e-6);
  }
  run("pal fill 8");
  assert.ok(p.doc.palette.every((v) => v === 0));
  run("pal bw");
  assert.equal(p.doc.palette[0], 0);
  assert.equal(p.doc.palette[1], 0xffffff);
  run("pal mac");
  assert.equal(p.doc.palette[2], 0xffffcc);
  run("pal_sel used");
  assert.deepEqual(ctx.getIndices(), [1, 3, 5]);
});

test("world commands share one history entry and count visible instances without flattening", () => {
  const { run, p } = editor();
  run("voxel 1 1 1 7");
  const before = p.current;
  run("m_copy | object link | set opos_x 40 | set pt_spp 9 | object paint 8");
  assert.notEqual(p.graph.items[0].doc, p.graph.items[1].doc);
  assert.equal(p.active.transform.t[0], 40);
  assert.equal(run("log colors"), "7 × 1, 8 × 1");
  run("undo");
  assert.equal(p.current, before);
  assert.equal(p.doc.render.samples, undefined);
  assert.throws(() => run("object link | set pt_spp 9 | set opos_x 5001"));
  assert.equal(p.graph.items.length, 1);
  run("redo");
  run("m_paste t");
  assert.equal(p.active.transform.t[0], p.graph.items[0].transform.t[0]);
  run("ohide 1");
  assert.equal(run("log colors"), "7 × 1");
  run("ohide -1 | osel_layer 0 | object fit");
  assert.ok(p.graph.items.every((it) => it.doc.size.join() === "1,1,1"));
  assert.match(run("log"), /видимых экземпляров 2/);
});

test("shader source selection validates dimensions and layer before dispatch", () => {
  const { run, p } = editor();
  assert.deepEqual(run("xs -cur -n 2 wave -2.5"), ["wave", [-2.5], 2, undefined]);
  assert.deepEqual(run("xs 3 shift"), ["shift", [], 3, undefined]);
  assert.throws(() => run("xs -prev shift"));
  run("voxel 0 0 0 11");
  run("key shape");
  const volume = p.session.active.volume;
  run("frame 1");
  run("voxel 0 0 0 12");
  assert.deepEqual(run("xs -n 2 -prev shift"), ["shift", [], 2, volume]);
  run("layer new");
  assert.throws(() => run("xs -prev shift"), /слоя/);
  run("undo");
  run("size 10 10 10");
  assert.throws(() => run("xs -prev shift"), /Размеры/);
});

test("invalid text, mixed owners, nested strokes and unrecognized paths cannot partially edit", () => {
  const { run, p } = editor();
  assert.equal(parseCommands('layer new "a|b;c" | info')[0].args[1], "a|b;c");
  for (const input of [
    "set __proto__ 0",
    "set pt_prim constructor",
    "set pt_prim __proto__",
    "set pt_proj 9",
    "set pt_b_grid NaN",
    "set pt_expo 0",
    "set pt_image 1 12001",
    "set pt_sun_col #123",
    "set pt_spp 1.5",
    "set cam_slot -1",
    "cam fov 171",
    "cam rx 91",
    "pal fill ''",
    "pal sort -",
    "pal_sel sel 0",
    "xs ./wave",
    "xs -cur -prev shift",
    "xs -n 2 -n 4 wave",
    "xs 65 custom",
    "set ui/v_comment.hidden ^",
    "set pt_mode ^ | voxel 1 1 1",
    "voxel 1 1 1 | set pt_spp 1 | object link",
    "layer new Test | index 0",
    "set pt_emit 0.1",
  ]) {
    assert.throws(() => run(input), undefined, input);
    assert.equal(p.dirty, false, input);
  }
  assert.equal(p.session.doc.layers.length, 1);
  p.beginStroke();
  assert.throws(() => run("cam top"));
  assert.ok(p.inStroke);
  p.endStroke(true);
});

test("multiple axis factors validate before changing the model, shared material edits cancel cleanly", () => {
  const { p, run } = editor();
  run("set pt_mtl_t 1 | set pt_mtl_t 0 | set pt_sun_y 330");
  assert.equal(p.dirty, false);
  run("voxel 0 0 0 | scale xy 2 z 3");
  assert.equal(p.session.active.volume.count, 12);
  run("repeat x 3 z 2");
  assert.equal(p.session.active.volume.count, 72);
  assert.throws(() => run("scale xy 2 yz 3"));
  run("undo");
  assert.equal(p.session.active.volume.count, 12);
  run("undo");
  assert.equal(p.dirty, false);
  run("index 2 | set pt_mtl_t 1 | set pt_emit .4 | pal swap 2 3 | set pt_flux 2");
  assert.equal(p.doc.materials[3].emission, 0.4);
  assert.equal(p.doc.materials[3].flux, 2);
  run("undo");
  assert.deepEqual(p.doc.materials, {});
});

test("inverse palette permutations preserve redo, and shared palette edits remain available on hidden models", () => {
  const { p, ctx, run } = editor();
  run("voxel 1 1 1 3");
  run("voxel 2 2 2 3");
  run("undo");
  p.saved = p.current;
  run("pal swap 3 5 | pal swap 5 3 | set pt_spp 64");
  assert.equal(ctx.getColor(), 3);
  assert.equal(p.session.active.volume.get(1, 1, 1), 3);
  assert.equal(p.dirty, false);
  run("color 1 #ffffff | color 1 #3361de");
  assert.equal(p.dirty, false);
  run("redo");
  assert.equal(p.session.active.volume.count, 2);
  run("ohide 1");
  p.saved = p.current;
  assert.throws(() => run("set pt_spp 100 | cam save | voxel 1 1 1 4"));
  assert.equal(p.dirty, false);
  run("set pt_spp 100 | cam save | pal swap 3 7");
  assert.equal(p.session.active.volume.get(1, 1, 1), 7);
  run("undo");
  assert.equal(p.dirty, false);
  assert.equal(p.session.active.volume.get(1, 1, 1), 3);
});

test("a locked world target rolls back prior settings, slot, camera pose and edits to another object", () => {
  const { p, run, camera } = editor();
  run("object link");
  const active = p.active.node.id;
  const other = p.graph.items.find((it) => it.node.id !== active).node.id;
  p.commit({
    nodes: p.state.nodes.map((node) => (node.id === active ? { ...node, locked: true } : node)),
  });
  const before = p.state,
    view = camera.snapshot(),
    checkpoint = p.current;
  assert.throws(() =>
    run(
      "object select " +
        other +
        " | omove x 3 | object select " +
        active +
        " | set pt_spp 33 | cam top | cam save | set opos_z 40",
    ),
  );
  assert.equal(p.current, checkpoint);
  assert.equal(p.state, before);
  assert.equal(p.activeId, active);
  assert.deepEqual(camera.snapshot(), view);
  assert.deepEqual(p.doc.cameras, {});
  assert.deepEqual(p.doc.render, {});
  run("set pt_spp 33 | cam save");
  assert.equal(p.doc.render.samples, 33);
  assert.ok(p.doc.cameras[0]);
  run("undo");
  assert.equal(p.current, checkpoint);
});
