import { openMenu } from "./menubar.js";
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { unzipSync } from "../../node_modules/three/examples/jsm/libs/fflate.module.js";
import { VoxelDocument } from "../../src/model/document.ts";
import { VoxelVolume } from "../../src/model/volume.ts";
import { initialData, objectNode } from "../../src/scene/graph.ts";
import { decodeWorkspace, encodeWorkspace } from "../../src/io/project.ts";
import { decodeSceneVox } from "../../src/io/vox-scene.ts";
import { blocks } from "../../src/io/vox-binary.ts";
import { editor } from "./launch.js";

const file = (name, bytes) => ({
  name,
  buffer: Buffer.from(bytes),
  mimeType: "application/octet-stream",
});
const voxSubmit = "#vox-profile-dialog [type=submit]";
const componentsSubmit = "#components [type=submit]";
const tags = (bytes) => [...blocks(bytes)].map(([key]) => key);
const optional = ["RGBA", "MATL", "rOBJ", "rCAM", "NOTE"];

function source() {
  const doc = new VoxelDocument(new VoxelVolume([5, 4, 3]));
  doc.visibleVolume.set(2, 1, 0, 7);
  doc.palette[7] = 0x224466;
  doc.materials = { 7: { type: "emit", emission: 0.5 } };
  doc.render = { samples: 99 };
  doc.notes = ["Test"];
  doc.cameras = {
    0: {
      target: [1, 2, 3],
      projection: "ortho",
      extent: 20,
      zoom: 1,
      yaw: 0,
      pitch: 0,
      roll: 0,
      fov: 45,
    },
  };
  const data = initialData(doc, "A/B");
  data.nodes[0].t = [20, 5, 2];
  data.nodes[0].r = [2, -1, 3];
  data.nodes[0].keys = [{ frame: 5, t: [1, 2, 3], r: [1, 2, 3] }];
  data.nodes.push(objectNode("n2", "m1", 0, "A/B", [30, 0, 3]));
  return file("base.vbox", encodeWorkspace(data, { color: 7 }));
}

async function start(t) {
  const { page, errors } = await editor(t);
  t.after(() => assert.deepEqual(errors, []));
  await page.evaluate(() =>
    Object.defineProperty(window, "showSaveFilePicker", { value: undefined, configurable: true }),
  );
  await page.setInputFiles("#input", source());
  await page.waitForFunction(() => document.querySelector("#filename").textContent === "base.vbox");
  await page.focus("#viewport");
  await page.keyboard.press("F1");
  const panel = page.locator("#command-console");
  async function run(line) {
    const input = panel.locator("input");
    await input.fill(line);
    await input.press("Enter");
    await page.waitForFunction(() => !document.querySelector("#command-console form button").disabled);
    const last = panel.locator("[role=log] p").last();
    const text = await last.textContent();
    assert.equal(await last.getAttribute("class"), "command-out", text);
    return text;
  }
  async function download(selector) {
    const next = page.waitForEvent("download");
    await page.click(selector);
    const result = await next;
    return readFile(await result.path());
  }
  return { page, run, download };
}

test("F1 VOX resources omit only the requested chunks, while full VBOX round-trips and restores defaults", async (t) => {
  const { page, run, download } = await start(t);
  await run(
    "set save_pal off | set save_mtl 0 | set save_render 0 | set save_camera 0 | set save_note 0",
  );
  await run("o vox");
  assert.equal(await page.locator("#vox-profile-dialog .component-list input:checked").count(), 0);
  assert.match(await page.textContent("#vox-warnings"), /RGBA/);
  await page.check("#vox-profile-dialog [value=materials]");
  await page.click("#vox-profile-dialog [data-cancel]");
  assert.equal(await run("set save_mtl"), "save_mtl 0");
  await openMenu(page, "export");
  const quick = await download("#export-scene");
  assert.deepEqual(
    tags(quick).filter((tag) => optional.includes(tag)),
    [],
  );
  await run("o vox");
  await page.check("#vox-profile-dialog [value=notes]");
  const onlyNotes = await download(voxSubmit);
  assert.deepEqual(
    tags(onlyNotes).filter((tag) => optional.includes(tag)),
    ["NOTE"],
  );
  assert.equal(await run("set save_note"), "save_note 1");
  assert.equal(await page.textContent("#dirty"), "");
  const saved = await download("#save");
  const { data } = decodeWorkspace(saved);
  assert.equal(data.palette[7], 0x224466);
  assert.equal(data.materials[7].emission, 0.5);
  assert.equal(data.render.samples, 99);
  assert.deepEqual(data.cameras[0].target, [1, 2, 3]);
  assert.deepEqual(data.notes, ["Test"]);
  await page.setInputFiles("#input", file("new.vbox", saved));
  await page.waitForFunction(() => document.querySelector("#filename").textContent === "new.vbox");
  await run("o vox");
  const restored = tags(await download(voxSubmit));
  assert.ok(optional.every((tag) => restored.includes(tag)));
});

test("F1 selected local VOX, quick OBJ and volume exports share scope and preserve the world", async (t) => {
  const { page, run, download } = await start(t);
  await run("set export_sel 1 | set export_local on | set save_pal 0");
  await run("o vox");
  assert.equal(await page.inputValue("#vox-scope"), "selected");
  assert.ok(await page.isChecked("#vox-local"));
  assert.ok(await page.isHidden("#vox-portable-fps"));
  assert.match(await page.textContent("#vox-detail"), /Связи, анимация/);
  const local = unzipSync(await download(voxSubmit));
  assert.deepEqual(Object.keys(local), ["001-A_B.vox"]);
  const vox = Object.values(local)[0];
  assert.ok(!tags(vox).includes("RGBA"));
  const { data } = decodeSceneVox(vox);
  assert.equal(data.nodes.length, 1);
  assert.deepEqual(data.nodes[0].t, [0, 0, 1]);
  assert.deepEqual(data.nodes[0].r, [1, 2, 3]);
  assert.equal(data.nodes[0].keys.length, 0);
  assert.equal(data.models.get("m1").visibleVolume.get(2, 1, 0), 7);
  await openMenu(page, "export");
  assert.deepEqual(Object.keys(unzipSync(await download("#export-obj"))), ["001-A_B.obj"]);
  await run("o qb");
  assert.equal(await page.inputValue("#export-scope"), "selected");
  assert.ok(await page.isChecked("#export-local"));
  await page.selectOption("#export-scope", "scene");
  const files = unzipSync(await download("#export-confirm"));
  assert.deepEqual(Object.keys(files), ["001-A_B.qb", "002-A_B.qb"]);
  assert.equal(
    await run("set export_sel | set export_local ^ | set save_pal ^"),
    "export_sel 0\nexport_local 0\nsave_pal 1",
  );
  await run("o vox");
  const world = decodeSceneVox(await download(voxSubmit)).data;
  assert.equal(world.nodes.length, 2);
  assert.equal(world.nodes[0].model, world.nodes[1].model);
  assert.ok(world.nodes[0].keys.length);
  assert.equal(await page.textContent("#dirty"), "");
});

test("F1 import flags apply after file reads, leave exports alone and keep palette edits undoable", async (t) => {
  const { page, run, download } = await start(t);
  await run("set import_match on | set import_pal_sel on");
  assert.ok(await page.isChecked("#pal-subset"));
  await run("i");
  await page.setInputFiles("#scene-file", source());
  await page.locator("#scene-options").waitFor();
  assert.equal(await page.inputValue("#scene-policy"), "match");
  await page.selectOption("#scene-policy", "extend");
  await page.click("#import-scene-dialog [data-cancel]");
  await run("o_comp mtl");
  assert.ok(!(await page.isChecked("#component-selected")));
  await page.click("#components [data-cancel]");
  await run("i_comp mtl");
  await page.setInputFiles(
    "#component-file",
    file(
      "colors.json",
      JSON.stringify({
        format: "voxelbox-components",
        version: 1,
        palette: { 3: "#224466", 7: "#ffff00" },
        materials: { 3: { type: "emit", emission: 0.8 }, 7: null },
      }),
    ),
  );
  await page.locator(componentsSubmit + ":enabled").waitFor();
  assert.ok(await page.isChecked("#component-selected"));
  assert.ok(await page.isChecked("#component-nearest"));
  assert.match(await page.textContent("#component-detail"), /3 → 7/);
  await page.click(componentsSubmit);
  assert.equal(decodeWorkspace(await download("#save")).data.materials[7].emission, 0.8);
  await run("undo");
  await page.setInputFiles("#pal-file", file("color.txt", "#eeeeff"));
  await page.waitForFunction(
    () => document.querySelector("#hex").textContent.toLowerCase() === "#eeeeff",
  );
  await run("undo");
  assert.equal(await page.textContent("#hex"), "#224466");
  await page.evaluate(() => document.querySelector("#pal-subset").click());
  assert.equal(await run("set import_pal_sel | set import_match"), "import_pal_sel 0\nimport_match 1");
});

test("late exchange results cannot publish a cancelled scope or close a reopened form", async (t) => {
  const { page, run, download } = await start(t);
  const downloads = [];
  page.on("download", (item) => downloads.push(item.suggestedFilename()));
  await run("o qb");
  await page.selectOption("#export-scope", "selected");
  await page.check("#export-local");
  await page.evaluate(async () => {
    // Menu items now live in the open portal only. Exercise the same
    // command synchronously, before the pending download gets a turn.
    const { runFileAction } = await import("/src/ui/file-commands.ts");
    const click = (id) => document.getElementById(id).click();
    click("export-confirm");
    click("export-cancel");
    if (!runFileAction("export-more")) throw Error("Missing export menu command");
  });
  assert.equal(await page.inputValue("#export-scope"), "current");
  await page.selectOption("#export-format", "xraw");
  await download("#export-confirm");
  assert.equal(await run("set export_sel | set export_local"), "export_sel 0\nexport_local 0");
  assert.deepEqual(downloads, ["base.xraw"]);
  assert.equal(await page.textContent("#dirty"), "");
});
