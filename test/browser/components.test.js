import { openMenu } from "./menubar.js";
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { editor } from "./launch.js";
import { VoxelDocument } from "../../src/model/document.ts";
import { VoxelVolume } from "../../src/model/volume.ts";
import { initialData, objectNode } from "../../src/scene/graph.ts";
import { encodeWorkspace, decodeWorkspace } from "../../src/io/project.ts";
import { blocks } from "../../src/io/vox-binary.ts";
import { decodeSceneVox, encodeSceneVox } from "../../src/io/vox-scene.ts";

const file = (name, data) => ({
  name,
  mimeType: "application/octet-stream",
  buffer: Buffer.from(data),
});
const settings = (data) =>
  file("settings.json", JSON.stringify({ format: "voxelbox-components", version: 1, ...data }));
const submit = "#components [type=submit]";
const copy = "#recover-models-dialog [type=submit]";
const exportVox = "#vox-profile-dialog [type=submit]";

function scene() {
  const doc = new VoxelDocument(new VoxelVolume([9, 8, 7]));
  doc.visibleVolume.set(0, 0, 0, 1);
  doc.visibleVolume.set(4, 3, 2, 255);
  doc.palette[1] = 0xff0000;
  doc.palette[255] = 0x233443;
  doc.materials = { 1: { type: "emit", emission: 5 } };
  doc.notes = ["Начало"];
  doc.render = { samples: 100 };
  const data = initialData(doc);
  data.nodes.push(objectNode("n2", "m1", 0, "Второй", [10, 0, 0]));
  data.timeline.interpolate = true;
  data.nodes[0].keys = [30, 2].map((x, i) => ({ frame: i * 7, t: [x, 0, 0], r: [1, 2, 3] }));
  return data;
}

async function start(t, size) {
  const { page, errors } = await editor(t, size);
  t.after(() => assert.deepEqual(errors, []));
  await page.evaluate(() =>
    Object.defineProperty(window, "showSaveFilePicker", { value: undefined, configurable: true }),
  );
  await page.setInputFiles("#input", file("base.vbox", encodeWorkspace(scene(), { color: 255 })));
  await page.waitForFunction(() => document.querySelector("#filename").textContent === "base.vbox");
  return page;
}

async function menu(page, id) {
  await openMenu(page, id === "#component-open" ? "import" : id === "#vox-profile" ? "export" : "file");
  await page.click(id);
}
async function download(page, selector) {
  const wait = page.waitForEvent("download", { timeout: 7000 });
  await page.click(selector);
  const dl = await wait;
  return file(dl.suggestedFilename(), await readFile(await dl.path()));
}
async function noOverflow(page, id) {
  const sizes = await page.locator(id).evaluate((el) => [el.scrollWidth, el.clientWidth]);
  assert.ok(sizes[0] <= sizes[1], id + " overflow " + sizes);
}

test("component files, selected color matching, undo, save, validation and narrow dialogs", async (t) => {
  const page = await start(t, { width: 390, height: 740 });
  await menu(page, "#component-open");
  await page.click("#component-export");
  await page.check("#component-selected");
  await noOverflow(page, "#components");
  const current = await download(page, submit);
  const json = JSON.parse(current.buffer);
  assert.deepEqual(json.palette, { 255: "#233443" });
  assert.equal(json.materials["255"], null);
  assert.equal(await page.textContent("#dirty"), "");
  await menu(page, "#component-open");
  const input = settings({
    palette: { 2: "#233444", 7: "#bb9944" },
    materials: { 2: { type: "emit", emission: 7 }, 7: null },
    notes: ["<img src=x onerror=alert(1)>"],
    render: { ground: false },
  });
  await page.setInputFiles("#component-file", input);
  await page.check("#component-selected");
  await page.check("#component-nearest");
  assert.match(await page.textContent("#component-detail"), /2 → 255/);
  await page.uncheck("#components [value=notes]");
  await page.click(submit);
  assert.equal(await page.textContent("#dirty"), "●");
  assert.equal(await page.textContent("#hex"), "#233444");
  await page.click("#undo");
  assert.equal(await page.textContent("#dirty"), "");
  assert.equal(await page.textContent("#hex"), "#233443");
  await page.click("#redo");
  const saved = decodeWorkspace((await download(page, "#save")).buffer);
  assert.equal(saved.data.materials[1].emission, 5);
  assert.equal(saved.data.materials[255].emission, 7);
  assert.equal(saved.data.palette[255], 0x233444);
  assert.deepEqual(saved.data.notes, ["Начало"]);
  assert.equal(saved.data.render.ground, false);
  await menu(page, "#component-open");
  await page.setInputFiles("#component-file", settings({ render: { samples: 0 } }));
  await page.locator("#components [role=alert]").waitFor();
  assert.match(await page.textContent("#components [role=alert]"), /samples/);
  assert.ok(await page.isDisabled(submit));
  await page.keyboard.press("Escape");
  assert.equal(await page.textContent("#dirty"), "");
  await menu(page, "#component-open");
  await page.setInputFiles("#component-file", file("other.vox", encodeSceneVox(scene())));
  await page.locator("#component-warnings").waitFor();
  assert.match(await page.textContent("#component-warnings"), /приближ/);
  await page.click("#components [data-cancel]");
  assert.equal(await page.textContent("#hex"), "#233444");
});

test("VOX profiles, explicit recovery confirmation and unsaved project cancellation", async (t) => {
  const page = await start(t, { width: 1280, height: 760 });
  await menu(page, "#vox-profile");
  await page.selectOption("#vox-scope", "selected");
  await page.selectOption("#vox-bake", "bake");
  await page.uncheck("#vox-profile-dialog [value=palette]");
  await page.uncheck("#vox-profile-dialog [value=materials]");
  const result = await download(page, exportVox);
  const bytes = result.buffer;
  const tags = [...blocks(bytes)].map(([tag]) => tag);
  assert.ok(!tags.includes("RGBA") && !tags.includes("MATL"));
  assert.ok(bytes.includes("_vb_sample"));
  assert.equal(decodeSceneVox(bytes).data.nodes.length, 1);
  assert.equal(await page.textContent("#dirty"), "");
  await page.keyboard.press("Control+a");
  await menu(page, "#vox-profile");
  await page.selectOption("#vox-scope", "mask");
  const clipped = decodeSceneVox((await download(page, exportVox)).buffer).data;
  assert.equal(clipped.models.get("m1").visibleVolume.count, 2);
  await page.click("#add-layer");
  const original = encodeSceneVox(scene());
  const broken = file("broken.vox", original.subarray(0, original.length - 1));
  for (const decision of ["cancel", "discard"]) {
    await menu(page, "#recover-models");
    await page.setInputFiles("#recover-models-file", broken);
    await page.locator("#recover-summary").waitFor();
    assert.match(await page.textContent("#recover-warnings"), /MAIN/);
    assert.equal(await page.textContent("#filename"), "base.vbox");
    await page.click(copy);
    await page.click(".vb-dialog [value=" + decision + "]");
    await page.locator(".vb-dialog").waitFor({ state: "hidden" });
    if (decision === "cancel") {
      assert.equal(await page.textContent("#filename"), "base.vbox");
      assert.equal(await page.locator(".layer-row").count(), 2);
    }
  }
  await page.waitForFunction(
    () => document.querySelector("#filename").textContent === "broken — копия.vbox",
  );
  assert.equal(await page.textContent("#dirty"), "●");
  const recovered = decodeWorkspace((await download(page, "#save")).buffer);
  assert.equal(recovered.data.models.get("m1").visibleVolume.get(4, 3, 2), 255);
  assert.equal(recovered.data.palette[255], 0x233443);
  assert.equal(recovered.data.nodes.length, 1);
  assert.deepEqual(recovered.data.materials, {});
  assert.deepEqual(recovered.data.render, {});
  await page.setViewportSize({ width: 320, height: 640 });
  for (const [id, dialog] of [
    ["#recover-models", "#recover-models-dialog"],
    ["#vox-profile", "#vox-profile-dialog"],
  ]) {
    await menu(page, id);
    await noOverflow(page, dialog);
    await page.keyboard.press("Escape");
    assert.equal(await page.evaluate(() => document.activeElement.id), "file-button");
  }
  await page.keyboard.press("c");
  await page.locator("#fx-dialog").waitFor();
  await page.keyboard.press("Escape");
  await page.click(".panel-switch [data-panel=palette]");
  await page.keyboard.press("c");
  await page.locator("#fx-dialog").waitFor();
  await noOverflow(page, "#fx-dialog");
  await page.click("#fx-close");
  assert.equal(await page.locator("main").getAttribute("data-panel"), "palette");
});

test("export the live camera to a JSON preset and import to another slot without erasing the first", async (t) => {
  const page = await start(t, { width: 960, height: 780 });
  await page.keyboard.press("7");
  await menu(page, "#component-open");
  await page.click("#component-export");
  await page.click("#component-all");
  await page.check("#components [value=cameras]");
  await page.selectOption("#component-camera", "live");
  await page.selectOption("#component-slot", "9");
  const shot = await download(page, submit);
  assert.deepEqual(Object.keys(JSON.parse(shot.buffer).cameras), ["9"]);
  await menu(page, "#component-open");
  await page.setInputFiles("#component-file", shot);
  await page.selectOption("#component-camera", "9");
  await page.selectOption("#component-slot", "3");
  await page.click(submit);
  const { data } = decodeWorkspace((await download(page, "#save")).buffer);
  assert.deepEqual(Object.keys(data.cameras), ["0", "3"]);
  assert.deepEqual(data.cameras[0], data.cameras[3]);
});

test("cancel parsing and recover only a surviving palette without replacing geometry", async (t) => {
  const page = await start(t, { width: 1120, height: 740 });
  await menu(page, "#recover-models");
  await page.evaluate(() => {
    const field = document.querySelector("#recover-models-file");
    const transfer = new DataTransfer();
    transfer.items.add(new File(["{"], "bad.vbox"));
    field.files = transfer.files;
    field.dispatchEvent(new Event("change"));
    document.querySelector("#recover-models-dialog [data-cancel]").click();
  });
  await page.locator("#recover-models-dialog").waitFor({ state: "hidden" });
  const broken = JSON.parse(new TextDecoder().decode(encodeWorkspace(scene())));
  broken.models[0].layers = [];
  broken.palette[255] = 0xabc123;
  await menu(page, "#recover-models");
  await page.setInputFiles("#recover-models-file", file("only-color.vbox", JSON.stringify(broken)));
  await page.locator("#recover-summary").waitFor();
  assert.equal(await page.textContent(copy), "Заменить палитру");
  assert.equal(await page.textContent("#dirty"), "");
  await page.click(copy);
  assert.equal(await page.textContent("#filename"), "base.vbox");
  assert.equal(await page.textContent("#count"), "2");
  assert.equal(await page.textContent("#hex"), "#abc123");
  await page.click("#undo");
  assert.equal(await page.textContent("#dirty"), "");
  assert.equal(await page.textContent("#hex"), "#233443");
});

test("shader arguments are inert, checked against current fields and round-trip via project and JSON", async (t) => {
  const page = await start(t, { width: 1180, height: 750 });
  await page.keyboard.press("c");
  const code = await page.inputValue("#fx-code");
  await page.fill("#fx-args input", "6");
  await page.fill("#fx-passes", "64");
  const exported = await download(page, "#preset-export");
  assert.deepEqual(JSON.parse(exported.buffer).shaderPresets[0].values, [6]);
  assert.ok(!exported.buffer.includes("float map"));
  await page.fill("#fx-args input", "3");
  await page.fill("#fx-passes", "1");
  await page.click("#preset-import");
  await page.setInputFiles("#component-file", exported);
  await page.click(submit);
  assert.equal(await page.inputValue("#fx-args input"), "3");
  await page.click("#preset-load");
  assert.equal(await page.inputValue("#fx-args input"), "6");
  assert.equal(await page.inputValue("#fx-passes"), "64");
  await page.click("#preset-save");
  await page.fill(".vb-dialog input", "Мой набор");
  await page.click(".vb-dialog [value=save]");
  await page.waitForFunction(() => document.querySelector("#preset-list").value === "Мой набор");
  await page.selectOption("#fx-example", "torus");
  await page.click("#preset-load");
  assert.match(await page.textContent("#fx-log"), /не совпадают/);
  await page.selectOption("#fx-example", "wave");
  assert.equal(await page.inputValue("#fx-code"), code);
  await page.click("#fx-close");
  const saved = await download(page, "#save");
  const { view, data } = decodeWorkspace(saved.buffer);
  assert.equal(view.shaderPresets.length, 2);
  assert.equal(view.shaderPresets[1].name, "Мой набор");
  assert.equal(data.models.get("m1").visibleVolume.count, 2);
  await page.setInputFiles("#input", { ...saved, name: "read-back.vbox" });
  await page.waitForFunction(
    () => document.querySelector("#filename").textContent === "read-back.vbox",
  );
  await page.keyboard.press("c");
  assert.equal(await page.locator("#preset-list option").count(), 2);
  await page.click("#preset-delete");
  await page.click("#fx-close");
  await page.click("#undo");
  await page.keyboard.press("c");
  assert.equal(await page.locator("#preset-list option").count(), 2);
  await noOverflow(page, "#fx-dialog");
  // A shader that changes a voxel only on the last legal pass distinguishes
  // the full 64-pass runtime from accepting the value in a text field.
  await page.fill("#fx-code", "float map(vec3 v) { return iIter >= 63.0 ? 7.0 : voxel(v); }");
  await page.click("#fx-dialog [data-fx=shader]");
  await page.locator("#fx-dialog").waitFor({ state: "hidden", timeout: 17000 });
  const updated = decodeWorkspace((await download(page, "#save")).buffer);
  assert.equal(updated.data.models.get("m1").visibleVolume.get(8, 7, 6), 7);
});
