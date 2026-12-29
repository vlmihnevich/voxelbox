import { openMenu } from "./menubar.js";
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { editor } from "./launch.js";
import { VoxelDocument, layer } from "../../src/model/document.ts";
import { VoxelVolume } from "../../src/model/volume.ts";
import { initialData, objectNode } from "../../src/scene/graph.ts";
import { encodeWorkspace, decodeWorkspace } from "../../src/io/project.ts";
import { encodeSceneVox } from "../../src/io/vox-scene.ts";

const file = (name, bytes) => ({
  name,
  buffer: Buffer.from(bytes),
  mimeType: "application/octet-stream",
});
const submit = "#import-scene-dialog [type=submit]";
const errorField = "#import-scene-dialog [role=alert]";

function model(index) {
  const volume = new VoxelVolume([5, 4, 3]);
  volume.set(4, 3, 2, index);
  return new VoxelDocument(volume);
}

function original() {
  const data = initialData(model(1), "Оригинал");
  data.palette.fill(0xaa0000, 1);
  data.materials = { 1: { type: "emit", emission: 3 } };
  data.notes = ["Первая строка"];
  data.render = { ground: false };
  return data;
}

function foreign() {
  const data = initialData(model(1));
  data.models
    .get("m1")
    .layers.push({ ...layer("Подложка", model(4).visibleVolume), visible: false, locked: true });
  data.models.set("m2", model(8));
  data.palette[1] = data.palette[4] = 0x00efe3;
  data.palette[8] = 0xbb2200;
  data.materials = { 1: { type: "emit", emission: 6 }, 4: { type: "emit", emission: 12 } };
  data.layers.push({ id: 1, name: "Скрытый", locked: true, visible: false });
  data.nodes = [
    objectNode("n1", null, 0, "Родитель", [32, 0, 0]),
    {
      ...objectNode("n2", "m1", 0, "Деталь", [3, 0, 2], "n1"),
      keys: [{ frame: 16, t: [35, 0, 0], r: [2, -1, 3] }],
      shapes: [{ frame: 3, model: "m2" }],
    },
    objectNode("n3", "m1", 1, "Ссылка", [0, 0, 8], "n1"),
  ];
  data.timeline = { start: 0, end: 100, interpolate: true, loop: false, fps: 21 };
  data.render = { samples: 40 };
  return data;
}

async function start(t, size, host = original()) {
  const { page, errors } = await editor(t, size);
  t.after(() => assert.deepEqual(errors, []));
  await page.evaluate(() =>
    Object.defineProperty(window, "showSaveFilePicker", { value: undefined, configurable: true }),
  );
  await page.setInputFiles("#input", file("original.vbox", encodeWorkspace(host)));
  await page.waitForFunction(() => document.querySelector("#filename").textContent === "original.vbox");
  return page;
}

async function menu(page) {
  await openMenu(page, "import");
  await page.click("#import-scene");
  await page.locator("#import-scene-dialog").waitFor();
}

async function save(page) {
  const pending = page.waitForEvent("download", { timeout: 7500 });
  await page.click("#save");
  const dl = await pending;
  assert.equal(dl.suggestedFilename(), "original.vbox");
  return decodeWorkspace(await readFile(await dl.path())).data;
}

test("add VBOX without changing original data, undo in one step, redo and verify saved geometry", async (t) => {
  const page = await start(t, { width: 1280, height: 800 });
  await menu(page);
  await page.setInputFiles("#scene-file", file("other.vbox", encodeWorkspace(foreign())));
  await page.locator("#scene-options").waitFor();
  assert.equal(await page.inputValue("#scene-name"), "other");
  assert.match(await page.textContent("#scene-warnings"), /точных позиций/);
  assert.ok(await page.isChecked("#scene-range"));
  assert.ok(!(await page.isVisible("#scene-loss")));
  assert.equal(await page.textContent("#dirty"), "");
  await page.fill("#scene-name", "Группа №1");
  await page.click("#scene-placement summary");
  await page.fill("#scene-offset input[aria-label='Сдвиг X']", "13");
  await page.click(submit);
  await page.locator("#import-scene-dialog").waitFor({ state: "hidden" });
  assert.equal(await page.locator("body").getAttribute("data-mode"), "world");
  assert.equal(await page.textContent("#dirty"), "●");
  assert.equal(await page.textContent("#count"), "2");
  assert.equal(await page.inputValue("#object-name"), "Группа №1");
  await page.click("#undo");
  assert.equal(await page.textContent("#dirty"), "");
  assert.equal(await page.textContent("#count"), "1");
  assert.equal(await page.inputValue("#object-name"), "Оригинал");
  assert.ok(await page.isDisabled("#undo"));
  await page.click("#redo");
  const data = await save(page);
  assert.equal(data.models.size, 3);
  assert.equal(data.nodes.length, 5);
  assert.equal(data.layers.length, 3);
  assert.deepEqual(data.nodes[1].t, [13, 0, 0]);
  assert.equal(data.nodes[2].parent, data.nodes[1].id);
  assert.equal(data.nodes[3].parent, data.nodes[2].id);
  assert.equal(data.nodes[3].model, data.nodes[4].model);
  assert.equal(data.layers[2].locked, true);
  assert.equal(data.layers[2].visible, false);
  const doc = data.models.get(data.nodes[3].model);
  assert.equal(doc.layers[1].visible, false);
  assert.equal(doc.layers[1].locked, true);
  const index = doc.visibleVolume.get(4, 3, 2),
    hidden = doc.layers[1].volume.get(4, 3, 2);
  assert.notEqual(index, hidden);
  assert.equal(data.materials[index].emission, 6);
  assert.equal(data.materials[hidden].emission, 12);
  assert.equal(data.materials[1].emission, 3);
  assert.equal(data.palette[1], 0xaa0000);
  assert.deepEqual(data.notes, ["Первая строка"]);
  assert.deepEqual(data.render, { ground: false });
  assert.equal(data.timeline.fps, 12);
  assert.equal(data.timeline.end, 100);
  assert.equal(data.timeline.interpolate, false);
});

test("narrow VOX dialog, explicit consent, form cancellation and damaged file safety", async (t) => {
  const page = await start(t, { width: 320, height: 640 });
  const bytes = encodeSceneVox(foreign());
  await menu(page);
  await page.setInputFiles("#scene-file", file("corrupt.vox", bytes.subarray(0, bytes.length - 1)));
  await page.locator(errorField).waitFor();
  assert.match(await page.textContent(errorField), /MAIN/);
  assert.ok(await page.isDisabled(submit));
  for (const cancel of [true, false]) {
    if (!cancel) await menu(page);
    await page.setInputFiles("#scene-file", file("с цветами.vox", bytes));
    await page.selectOption("#scene-policy", "match");
    await page.locator("#scene-loss").waitFor();
    assert.ok(await page.isDisabled(submit));
    await page.click("#scene-mapping summary");
    await page.locator("#scene-mapping tbody tr").first().waitFor();
    assert.ok(
      await page.locator("#import-scene-dialog").evaluate((el) => el.scrollWidth <= el.clientWidth),
    );
    assert.match(await page.textContent("#scene-warnings"), /Изменятся материалы/);
    await page.check("#scene-loss");
    await page.uncheck("#scene-range");
    if (cancel) {
      await page.keyboard.press("Escape");
      assert.equal(await page.textContent("#dirty"), "");
      assert.equal(await page.textContent("#count"), "1");
    } else await page.click(submit);
  }
  await page.locator("#import-scene-dialog").waitFor({ state: "hidden" });
  const data = await save(page);
  assert.deepEqual(data.palette, original().palette);
  assert.deepEqual(data.materials, original().materials);
  assert.equal(data.timeline.end, 60);
  assert.equal(data.models.size, 3);
});

test("cannot add a scene under a blocked world layer", async (t) => {
  const host = original();
  host.layers[0].locked = true;
  const page = await start(t, { width: 1060, height: 720 }, host);
  await menu(page);
  assert.match(await page.textContent(errorField), /слой мира/);
  await page.setInputFiles("#scene-file", file("locked.vbox", encodeWorkspace(foreign())));
  assert.ok(await page.isDisabled(submit));
  await page.click("#import-scene-dialog [data-cancel]");
  assert.equal(await page.textContent("#dirty"), "");
  assert.equal(await page.textContent("#count"), "1");
});

test("choose one hidden object from identically named siblings without revealing its world layer", async (t) => {
  const page = await start(t, { width: 390, height: 760 });
  const data = foreign();
  data.nodes[2].name = data.nodes[1].name;
  await menu(page);
  await page.setInputFiles("#scene-file", file("instances.vbox", encodeWorkspace(data)));
  await page.selectOption("#scene-scope", "object");
  await page.selectOption("#scene-member", "1");
  assert.match(await page.textContent("#scene-warnings"), /все объекты скрыты/);
  await page.selectOption("#scene-scope", "model");
  assert.match(await page.textContent("#scene-stats"), /Моделей · 1/);
  assert.ok(!(await page.isVisible("#scene-range")));
  assert.ok(
    await page.locator("#import-scene-dialog").evaluate((el) => el.scrollWidth <= el.clientWidth),
  );
  await page.click(submit);
  await page.locator("#import-scene-dialog").waitFor({ state: "hidden" });
  assert.equal(await page.textContent("#count"), "1");
  const saved = await save(page);
  assert.equal(saved.nodes.length, 4);
  assert.equal(saved.nodes[3].name, "Деталь");
  assert.equal(saved.models.size, 2);
  assert.equal(saved.layers.find((l) => l.id === saved.nodes[3].layer).visible, false);
});
