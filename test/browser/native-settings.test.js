import { openMenu } from "./menubar.js";
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { editor } from "./launch.js";
import { VoxelDocument } from "../../src/model/document.ts";
import { VoxelVolume } from "../../src/model/volume.ts";
import { initialData, objectNode } from "../../src/scene/graph.ts";
import { encodeWorkspace, decodeWorkspace } from "../../src/io/project.ts";

const submit = "#components [type=submit]";
const file = (name, content) => ({ name, mimeType: "text/plain", buffer: Buffer.from(content) });

async function start(t, width = 1100) {
  const { page, errors } = await editor(t, { width, height: 730 });
  t.after(() => assert.deepEqual(errors, []));
  await page.evaluate(() =>
    Object.defineProperty(window, "showSaveFilePicker", { value: undefined, configurable: true }),
  );
  const doc = new VoxelDocument(new VoxelVolume([12, 9, 6]));
  doc.visibleVolume.set(3, 2, 1, 13);
  doc.palette[13] = 0x87aabb;
  doc.materials = { 13: { type: "emit", emission: 0.27, flux: 2 } };
  doc.notes = ["A", "", "Б"];
  doc.render = { sunColor: 0x331122, sunYaw: -17, sunPitch: 25, exposure: 1 };
  doc.cameras = {
    1: {
      target: [-3, 2, 1],
      projection: "ortho",
      extent: 12,
      zoom: 1,
      yaw: 0,
      pitch: 0,
      roll: 0,
      fov: 41,
    },
  };
  const data = initialData(doc);
  data.nodes.push(objectNode("n2", "m1", 0, "Ссылка", [20, 0, 0]));
  await page.setInputFiles("#input", file("case.vbox", encodeWorkspace(data, { color: 13 })));
  await page.waitForFunction(() => document.querySelector("#filename").textContent === "case.vbox");
  return page;
}

async function panel(page) {
  await openMenu(page, "import");
  await page.click("#component-open");
}
async function download(page, id) {
  const pending = page.waitForEvent("download");
  await page.click(id);
  const result = await pending;
  return file(result.suggestedFilename(), await readFile(await result.path()));
}
async function exportProfile(page, key) {
  await panel(page);
  await page.click("#component-txt");
  await page.selectOption("#component-profile", key);
  const sizes = await page.locator("#components").evaluate((el) => [el.scrollWidth, el.clientWidth]);
  assert.ok(sizes[0] <= sizes[1], "Horizontal overflow in " + key);
}
async function load(page, data) {
  await panel(page);
  await page.setInputFiles("#component-file", data);
  await page.locator("#components [type=submit]:enabled").waitFor();
}

test("TXT export, selected MTL import, repeated import, camera slot and undo at 320 px", async (t) => {
  const page = await start(t, 320);
  await exportProfile(page, "materials");
  await page.check("#component-selected");
  const mtl = await download(page, submit);
  assert.equal(mtl.name, "case-mtl.txt");
  const text = mtl.buffer.toString();
  assert.equal(text.match(/mtl :/g).length, 1);
  assert.match(text, /_id = '13'/);
  assert.equal(await page.textContent("#dirty"), "");
  const moved = file("other.txt", text.replace("'13'", "'95'").replace("'0.27'", "'0.81'"));
  for (let i = 0; i < 2; i++) {
    await load(page, moved);
    assert.equal(await page.isVisible("#component-nearest"), false);
    await page.check("#component-selected");
    assert.match(await page.textContent("#component-detail"), /95 → 13/);
    await page.click(submit);
    assert.equal(await page.textContent("#dirty"), "●");
  }
  await page.click("#undo");
  assert.equal(await page.textContent("#dirty"), "");
  await page.click("#redo");
  await exportProfile(page, "cameras");
  await page.selectOption("#component-camera", "1");
  await page.selectOption("#component-slot", "6");
  const shot = await download(page, submit);
  assert.equal(shot.name, "case-camera.txt");
  await load(page, shot);
  assert.deepEqual(
    await page.locator("#component-camera option").evaluateAll((list) => list.map((el) => el.value)),
    ["all", "merge", "6"],
  );
  await page.selectOption("#component-camera", "6");
  await page.selectOption("#component-slot", "2");
  await page.click(submit);
  const { data } = decodeWorkspace((await download(page, "#save")).buffer);
  assert.deepEqual(Object.keys(data.cameras), ["1", "2"]);
  assert.deepEqual(data.cameras[2].target, [-3, 2, 1]);
  assert.equal(data.cameras[2].extent, 12);
  assert.equal(data.cameras[2].fitByHeight, true);
  assert.ok(Math.abs(data.cameras[2].zoom - 1) < 1e-7);
  assert.equal(data.materials[13].emission, 0.81);
  assert.equal(data.materials[95], undefined);
  assert.equal(data.palette[13], 0x87aabb);
  assert.equal(data.models.get("m1").visibleVolume.get(3, 2, 1), 13);
  assert.equal(data.nodes[0].model, data.nodes[1].model);
});

test("native render and notes round-trip without loading paths, executing markup or applying a broken replacement", async (t) => {
  const page = await start(t);
  await exportProfile(page, "render");
  const settings = await download(page, submit);
  assert.equal(settings.name, "case-render.txt");
  assert.match(settings.buffer.toString(), /_angle = '25 73'/);
  const changed = settings.buffer
    .toString()
    .replace("'25 73'", "'33 109'")
    .replace("_type = '_ibl'", "_type = '_ibl' _path = 'https://example.invalid/bad.hdr'");
  const requests = [];
  page.on("request", (request) => {
    if (request.url().includes("example.invalid")) requests.push(request.url());
  });
  await load(page, file("changed.txt", changed));
  assert.match(await page.textContent("#component-warnings"), /HDR/);
  await page.setInputFiles("#component-file", file("broken.txt", changed + "run()"));
  await page.locator("#components [role=alert]").waitFor();
  assert.equal(await page.isDisabled(submit), true);
  await page.keyboard.press("Escape");
  assert.equal(await page.textContent("#dirty"), "");
  await load(page, file("changed.txt", changed));
  await page.click(submit);
  await exportProfile(page, "notes");
  const notes = await download(page, submit);
  assert.equal(notes.name, "case-note.txt");
  const literal = '<img src="https://example.invalid/attack">';
  await load(page, file("note.txt", notes.buffer.toString().replace("'A'", "'" + literal + "'")));
  await page.click(submit);
  const { data } = decodeWorkspace((await download(page, "#save")).buffer);
  assert.equal(data.render.sunYaw, 19);
  assert.equal(data.render.sunPitch, 33);
  assert.equal(data.render.exposure, 1);
  assert.deepEqual(data.notes, [literal, "", "Б"]);
  assert.deepEqual(requests, []);
});

test("positional TXT arguments require explicit load, preserve passes and check all inputs atomically", async (t) => {
  const page = await start(t, 930);
  await page.keyboard.press("c");
  const source =
    "// arg : { name='One' range='0 9' value='1' }\n// arg : { name='Two' range='0 1' step='0.25' value='0' }\nfloat map(vec3 v) { return voxel(v); }";
  await page.fill("#fx-code", source);
  await page.fill("#fx-passes", "13");
  const args = page.locator("#fx-args input");
  const values = () => args.evaluateAll((list) => list.map((el) => el.valueAsNumber));
  async function add(text, name) {
    await page.click("#preset-import");
    await page.setInputFiles("#component-file", file("file-arg.txt", text));
    await page.locator("#component-name").waitFor();
    assert.equal(await page.inputValue("#component-name"), "file-arg");
    await page.fill("#component-name", name);
    await page.click(submit);
    assert.equal(await page.inputValue("#preset-list"), name);
  }
  await add("arg : { '7' '0.12' }", "Wrong step");
  await page.click("#preset-load");
  assert.match(await page.textContent("#fx-log"), /шагу/);
  assert.deepEqual(await values(), [1, 0]);
  await add("arg : { '7' }", "Wrong count");
  await page.click("#preset-load");
  assert.match(await page.textContent("#fx-log"), /не совпадают/);
  assert.deepEqual(await values(), [1, 0]);
  await add("arg : { '7' '0.75' }", "Valid");
  assert.deepEqual(await values(), [1, 0]);
  await page.click("#preset-load");
  assert.deepEqual(await values(), [7, 0.75]);
  assert.equal(await page.inputValue("#fx-passes"), "13");
  assert.equal(await page.inputValue("#fx-code"), source);
  const live = await download(page, "#preset-txt");
  assert.equal(live.buffer.toString(), "arg : {\r\n    '7.000000'\r\n    '0.750000'\r\n}\r\n");
  await page.click("#fx-close");
  await exportProfile(page, "shaderPresets");
  await page.selectOption("#component-preset", "Valid");
  const saved = await download(page, submit);
  assert.equal(saved.name, "case-arg.txt");
  assert.deepEqual(saved.buffer, live.buffer);
  await page.click("#undo");
  const { data, view } = decodeWorkspace((await download(page, "#save")).buffer);
  assert.equal(view.shaderPresets.length, 2);
  assert.equal(data.models.get("m1").visibleVolume.count, 1);
});
