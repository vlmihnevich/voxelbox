import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { VoxelDocument } from "../src/model/document.ts";
import { Project } from "../src/scene/project.ts";
import { executeCommands, parseCommands } from "../src/ui/console-commands.ts";
import { panelAliases } from "../src/ui/console-aliases.ts";

function fixture() {
  const p = new Project(new VoxelDocument());
  let indices = [5];
  const ctx = {
    getProject: () => p,
    getSession: () => p.session,
    getColor: () => indices[0],
    getIndices: () => indices,
    chooseIndices: (next) => {
      indices = next;
    },
  };
  return { p, run: (line) => executeCommands(ctx, line) };
}

test("pt_mtl _trans shares selection, validation, reads, rollback and undo with pt_trans", () => {
  const { p, run } = fixture();
  assert.match(run("help set pt_mtl"), /pt_trans/);
  assert.throws(() => run("set pt_mtl _trans .5"), /не поддерживает/);
  run("pal_sel sel 5 7 | set pt_mtl_t glass | set pt_mtl _trans .25");
  assert.equal(run("set pt_mtl _trans"), "pt_trans 0.25");
  assert.equal(run("set pt_trans"), "pt_trans 0.25");
  for (const tail of ["_trans 1.01", "_trans -.1", "_trans 0 1", "_alpha 1", "__proto__", ""]) {
    assert.throws(() => run("set pt_mtl _trans .1 | set pt_mtl " + tail));
    assert.equal(p.doc.materials[5].transmission, 0.25);
    assert.equal(p.doc.materials[7].transmission, 0.25);
  }
  assert.equal(p.undoStack.length, 1);
  run("undo");
  assert.equal(p.dirty, false);
  run("redo");
  assert.equal(p.doc.materials[7].transmission, 0.25);
});

test("only native menu prefixes can decorate an action and the drop pair never runs as two operations", () => {
  const { p, run } = fixture();
  for (const line of [
    "set ui/popup_anim.hidden 0 | asel all",
    "set ui/popup_outline.hidden 1 1 | sort",
    "set ui/popup_pal.hidden 1 | voxel 1 1 1 4",
    "set ui/popup_pal.hidden 1 | pal fill 4",
    "set ui/popup_import.hidden 1 | i '../a.png' | opack loop",
    "set ui/popup_import.hidden 1 | i <drop> | opack loop | save",
    "set ui/popup_anim.hidden 1 | task spin",
    "set ui/popup_outline.hidden 1 | set ui/popup_outline.hidden 1 | sort",
    "set ui/popup_layer.hidden 1 | lay_vis -1 3",
    "set ui/scene.proj 1",
    "set ui/scene.ruler.hidden 1",
    "set option_import __proto__",
    "set ui/popup_import.hidden 1 | cmd undo",
    "voxel 1 1 1 4 | set ui/popup_pal.hidden 1",
    "set ui/popup_pal.hidden 1 | pal_sel all | undo",
    "set ui/popup_constructor.hidden 1",
    "set __proto__ 1",
  ])
    assert.throws(() => run(line), undefined, line);
  assert.equal(p.dirty, false);
  assert.equal(p.session.active.volume.count, 0);
  assert.equal(p.journal.strokeOwner, null);
  const parse = (line) => panelAliases(parseCommands(line)).list;
  const canonical = parse('i "<drop>" | opack loop');
  assert.equal(canonical.length, 1);
  assert.ok(canonical[0].sprites);
  assert.deepEqual(parse("/ i <drop> | opack loop"), canonical);
  assert.deepEqual(parse('set ui/popup_import.hidden 1 | i "<drop>" | opack loop'), canonical);
  assert.equal(parse('i "<drop> | opack loop"')[0].sprites, undefined);
  assert.equal(parse("i <drop> | opack loop | undo").length, 3);
});

const root = process.env.VOXELBOX_REFERENCE_09972;
if (root)
  test("all 40 native popup events reduce to a single action or close only", () => {
    const dir = join(root, "config", "ui");
    const events = readdirSync(dir)
      .filter((file) => file.endsWith(".ui"))
      .flatMap((file) => {
        const active = readFileSync(join(dir, file), "utf8").replace(/\/\/.*$/gm, "");
        return Array.from(active.matchAll(/on(?:Click\d*|Enter|Resize)\s*=\s*'([^']+)'/g), (m) => m[1]);
      });
    const popup = events.filter((line) => line.startsWith("set ui/popup_"));
    assert.deepEqual([events.length, new Set(events).size, popup.length], [253, 241, 40]);
    for (const line of popup) {
      const { list, close } = panelAliases(parseCommands(line));
      assert.equal(typeof close, "function", line);
      assert.equal(list.length, Number(line.includes("|")), line);
    }
  });

test("native RGB and channel edits match the saved palette, operate on a group and undo as one", () => {
  const { p, run } = fixture();
  const palette = p.doc.palette;
  const original = palette.slice();
  const colors = new Map([
    ["r 20", 0xadccff],
    ["g 20", 0x99e0ff],
    ["h 20", 0x99aaff],
    ["s 20", 0x85c2ff],
    ["v -20", 0x8dbceb],
  ]);
  for (const [args, rgb] of colors) {
    run("index 79 | rgb 153 204 255 | pal_add " + args);
    assert.equal(p.doc.palette[79], rgb, args);
    assert.equal(p.undoStack.length, 1);
    run("undo");
    assert.deepEqual(p.doc.palette, original);
  }
  run("pal_sel sel 5 7 | rgb 100 120 50 | pal_add b 220");
  assert.equal(p.doc.palette[5], 0x6478ff);
  assert.equal(p.doc.palette[7], 0x6478ff);
  assert.equal(p.doc.palette[6], original[6]);
  assert.equal(p.undoStack.length, 1);
  assert.throws(() => run("rgb 1 2 3 | pal_add ? 10"));
  assert.throws(() => run("rgb -1 2 3"));
  assert.throws(() => run("rgb 10 11 999"));
  assert.equal(p.doc.palette[5], 0x6478ff);
  assert.equal(p.undoStack.length, 1);
  run("undo");
  assert.deepEqual(p.doc.palette, original);
});
