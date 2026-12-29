import { openMenu } from "./menubar.js";
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { editor } from "./launch.js";
import { VoxelDocument } from "../../src/model/document.ts";
import { VoxelVolume } from "../../src/model/volume.ts";
import { initialData, objectNode } from "../../src/scene/graph.ts";
import { encodeWorkspace, decodeWorkspace } from "../../src/io/project.ts";
import { blocks, Writer } from "../../src/io/vox-binary.ts";
import { decodeSceneVox } from "../../src/io/vox-scene.ts";

const rate = "#vox-portable-fps";
const notesField = "#vox-profile-dialog [value=notes]";
const submit = "#vox-profile-dialog [type=submit]";

async function load(page, name, notes, animated = true) {
  const doc = new VoxelDocument(new VoxelVolume([5, 4, 3]));
  doc.visibleVolume.set(0, 0, 0, 1);
  doc.notes = notes;
  const data = initialData(doc);
  data.timeline.fps = 48;
  data.nodes.push(objectNode("n2", "m1", 0, "Статика", [8, 0, 1]));
  if (animated) data.nodes[0].keys = [{ frame: 4, t: [6, 2, 0], r: [1, 2, 3] }];
  await page.setInputFiles("#input", {
    name,
    mimeType: "application/octet-stream",
    buffer: Buffer.from(encodeWorkspace(data)),
  });
  await page.waitForFunction((name) => document.querySelector("#filename").textContent === name, name);
}
async function open(page) {
  await openMenu(page, "export");
  await page.click("#vox-profile");
}
async function download(page, selector = submit) {
  const pending = page.waitForEvent("download");
  await page.click(selector);
  return readFile(await (await pending).path());
}

test("portable rate is opt-in per download and respects the current VOX scope", async (t) => {
  const { page, errors } = await editor(t, { width: 320, height: 640 });
  await page.evaluate(() => Object.defineProperty(window, "showSaveFilePicker", { value: undefined }));
  const notes = ["Свет", "", "Дым"];
  await load(page, "rate.vbox", notes);
  await open(page);
  assert.ok(await page.isVisible(rate));
  assert.ok(!(await page.isChecked(rate)));
  assert.match(await page.textContent("#vox-rate-hint"), /48/);
  assert.ok(await page.locator("#vox-profile-dialog").evaluate((d) => d.scrollWidth <= d.clientWidth));
  await page.check(rate);
  await page.uncheck(notesField);
  assert.ok(await page.isHidden(rate));
  await page.check(notesField);
  assert.ok(!(await page.isChecked(rate)));
  for (const scope of ["mask", "model"]) {
    await page.check(rate);
    await page.selectOption("#vox-scope", scope);
    assert.ok(await page.isHidden(rate));
    await page.selectOption("#vox-scope", "selected");
    assert.ok(!(await page.isChecked(rate)));
  }
  await page.check(rate);
  await page.keyboard.press("Escape");
  await open(page);
  assert.ok(!(await page.isChecked(rate)));
  await page.selectOption("#vox-bake", "bake");
  await page.check(rate);
  const file = await download(page);
  const native = new Writer();
  for (const [tag, reader] of blocks(file))
    native.chunk(tag, tag === "META" ? { _anim_range: "0 60" } : reader.data);
  const { data } = decodeSceneVox(native.finish());
  assert.equal(data.nodes.length, 1);
  assert.equal(data.timeline.fps, 48);
  assert.deepEqual(data.notes, notes);
  await open(page);
  assert.ok(!(await page.isChecked(rate)));
  const ordinary = await download(page);
  assert.ok(!ordinary.includes("_vb_rate_note"));
  assert.ok(!ordinary.includes("VB1F"));
  assert.deepEqual(decodeSceneVox(ordinary).data.notes, notes);
  assert.equal(await page.textContent("#dirty"), "");
  assert.deepEqual(decodeWorkspace(await download(page, "#save")).data.notes, notes);
  assert.deepEqual(errors, []);
});

test("occupied slot explains the conflict, and a static scene offers no rate option", async (t) => {
  const { page, errors } = await editor(t, { width: 1100, height: 730 });
  const notes = Array(32).fill("");
  notes[31] = "VB1F24N0#7a28";
  await load(page, "occupied.vbox", notes);
  await open(page);
  assert.ok(await page.isDisabled(rate));
  assert.match(await page.textContent("#vox-rate-hint"), /32 занята/);
  assert.deepEqual(decodeSceneVox(await download(page)).data.notes, notes);
  await load(page, "static.vbox", [], false);
  await open(page);
  assert.ok(await page.isHidden(rate));
  assert.ok(await page.isHidden("#vox-rate-hint"));
  assert.ok(![...blocks(await download(page))].some(([tag]) => tag === "NOTE"));
  assert.equal(await page.textContent("#dirty"), "");
  assert.deepEqual(errors, []);
});
