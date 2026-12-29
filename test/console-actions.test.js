import test from "node:test";
import assert from "node:assert/strict";
import { VoxelDocument } from "../src/model/document.ts";
import { VoxelVolume } from "../src/model/volume.ts";
import { Project } from "../src/scene/project.ts";
import { Objects } from "../src/scene/objects.ts";
import { executeCommands, parseCommands, commands } from "../src/ui/console-commands.ts";
import { actions } from "../src/ui/console-actions.ts";

function editor() {
  const p = new Project(new VoxelDocument(new VoxelVolume([8, 8, 8])));
  const objects = new Objects(p);
  let current = 3,
    indices = [3];
  const ctx = {
    getSession: () => p.session,
    getProject: () => p,
    getColor: () => current,
    getIndices: () => indices,
    chooseIndices(list, index) {
      indices = list;
      current = index;
    },
    world: { getObjects: () => objects },
    materialClipboard: {},
  };
  return { p, objects, ctx, run: (line) => executeCommands(ctx, line) };
}

test("slash entry, fit model, primitive names and cmd history preserve the command grammar", () => {
  const { p, run } = editor();
  assert.ok(run("/").includes("shrink"));
  assert.deepEqual(parseCommands('/ layer name "a|b;c"'), [{ name: "layer", args: ["name", "a|b;c"] }]);
  run("/ box 1 2 3 5 6 7 | prim elli | sel none | shrink");
  assert.deepEqual(p.session.doc.size, [5, 5, 5]);
  assert.equal(p.undoStack.length, 1);
  run("cmd undo");
  assert.deepEqual(p.session.doc.size, [8, 8, 8]);
  assert.equal(p.dirty, false);
  assert.throws(() => run('/ "cmd redo"'));
  run("/ cmd redo");
  assert.deepEqual(p.session.doc.size, [5, 5, 5]);
  assert.throws(() => run("shrink x"));
});

test("native world selection filters levels, hidden objects and references, grouping uses a single undo", () => {
  const { p, run } = editor();
  run("object link | ohide 2");
  assert.equal(p.graph.visible.length, 1);
  run("osel_all 0");
  assert.equal(p.selection.size, 1);
  run("osel_inv 1");
  assert.equal(p.selected[0].visible, false);
  run("ohide 2 | oref2obj 0 | osel_all 1 | ogroup");
  assert.equal(p.state.models.size, 2);
  assert.equal(p.roots[0].doc, undefined);
  assert.equal(p.roots[0].children.length, 2);
  run("osel_all 0");
  assert.equal(p.selection.size, 1);
  run("oungroup");
  assert.equal(p.roots.length, 2);
  run("undo");
  run("undo");
  assert.equal(p.state.models.size, 1);
  assert.equal(p.graph.visible.length, 1);
  assert.equal(p.state.nodes.length, 2);
});

test("scene layer visibility, sorting and the shared UI clipboard roll back on a later error", () => {
  const { p, run, objects } = editor();
  objects.layer(0, { name: "Part 12" });
  objects.addLayer();
  objects.layer(p.layerId, { name: "Part 2" });
  const before = p.state;
  run("lay_sort | lay_vis -1 -1");
  assert.deepEqual(
    p.state.layers.map((l) => l.id),
    [1, 0],
  );
  assert.equal(p.graph.visible.length, 0);
  run("cmd undo");
  assert.equal(p.state, before);
  assert.equal(p.graph.visible.length, 1);
  const old = p.current;
  run("ocopy ref | m_copy");
  const { clipboard, transform } = objects;
  assert.ok(clipboard && transform);
  assert.throws(() => run("ocopy | omove x 2 | m_copy | lay_sort | lay_vis -1 0 | lay_vis -1 3"));
  assert.equal(objects.clipboard, clipboard);
  assert.equal(objects.transform, transform);
  assert.equal(p.state, before);
  assert.equal(p.current, old);
  run("cmd redo");
  run("lay_vis -1 -2");
  assert.equal(p.graph.visible.length, 1);
  run("lay_vis -1 0");
  assert.equal(p.state.layers[0].visible, false);
  run("lay_vis -1 1");
  assert.equal(p.state.layers[0].visible, true);
});

test("notes include hidden rows, material copies see staged edits, failure preserves inspector clipboard", () => {
  const { p, ctx, run } = editor();
  const notes = (p.doc.notes = Array(32).fill("A"));
  let publications = 0;
  ctx.materialClipboard.onCopy = () => publications++;
  assert.throws(() => run("mtl_paste"));
  run("set pt_mtl_t 1 | set pt_emit .3 | mtl_copy | pal_sel sel 11 12 | mtl_paste | note clear");
  assert.equal(p.undoStack.length, 1);
  assert.equal(publications, 1);
  assert.equal(p.doc.notes.length, 32);
  assert.ok(!p.doc.notes.some(Boolean));
  const saved = ctx.materialClipboard.value;
  assert.equal(saved.type, "emit");
  for (const i of [3, 11, 12]) assert.deepEqual(p.doc.materials[i], saved);
  run("cmd undo");
  assert.equal(p.doc.notes, notes);
  assert.deepEqual(p.doc.materials, {});
  assert.throws(() => run("note clear | index 4 | mtl_copy | set pt_mtl_t 6"));
  assert.equal(p.dirty, false);
  assert.equal(p.doc.notes, notes);
  assert.equal(ctx.materialClipboard.value, saved);
  assert.equal(publications, 1);
  run("cmd redo");
  const checkpoint = p.current;
  run("mtl_reset | mtl_paste");
  assert.equal(p.current, checkpoint);
  run("mtl_reset");
  assert.equal(p.doc.materials[11], undefined);
  run("undo");
  assert.equal(p.current, checkpoint);
  run("object link | index 15 | mtl_paste");
  assert.deepEqual(p.doc.materials[15], saved);
  run("undo");
  assert.equal(p.state.nodes.length, 1);
  assert.equal(p.doc.materials[15], undefined);
});

test("no external action can run inside a batch, even via a slash or with a valid prefix", () => {
  const { p, run, ctx } = editor();
  let calls = 0;
  ctx.files = { save: () => calls++ };
  ctx.catalog = { show: () => calls++ };
  ctx.components = { openScene: () => calls++ };
  for (const name of Object.keys(actions)) {
    assert.ok(Object.hasOwn(commands, name));
    for (const line of [name + " | info", "voxel 1 1 1 | / " + name]) {
      assert.throws(() => run(line), /отдельно/, line);
    }
  }
  for (const line of [
    "/ open /etc/hosts",
    "i_model https://example.org/file",
    "i ../file",
    "i_patt ./a.vox",
    "i_pal open palette.png",
    "o_comp __proto__",
    "o constructor",
    "o obj file",
    "save /tmp/file",
    "saveas copy",
    "del 3",
    "xs_load file",
    "ibl ./photo.hdr",
    "task exec",
    "task play 2",
    "cmd eval",
    "cmd undo extra",
    "ui inc 1",
    "ui inc NaN",
    "asel constructor",
    "astep key 0",
    "astep time 2",
    "aadd 1",
    "adel all",
    "opack script",
    "pal_sel copy | voxel 1 1 1",
    "pal paste | info",
    "pal_sel copy_region 1",
    "pal paste_region 2",
    "mtl_copy x",
    "oexpand 0",
    "olevel -3",
    "osel_all 2",
    "oref2obj 2",
    "lay_vis 4 1",
    "ogroup 1",
    "oungroup 1",
    "note erase",
    "set ui/a.hidden 1",
    "snap png",
    "onewpatt model",
    "s_patt 2",
    "denoise exec intel_oidn",
  ])
    assert.throws(() => run(line), undefined, line);
  assert.equal(p.dirty, false);
  assert.equal(p.session.active.volume.count, 0);
  assert.equal(calls, 0);
  assert.equal(p.journal.strokeOwner, null);
});
