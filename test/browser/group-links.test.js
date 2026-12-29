import { openMenu } from "./menubar.js";
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { editor } from "./launch.js";
import { VoxelDocument } from "../../src/model/document.ts";
import { VoxelVolume } from "../../src/model/volume.ts";
import { initialData } from "../../src/scene/graph.ts";
import { encodeWorkspace, decodeWorkspace } from "../../src/io/project.ts";
import { decodeSceneVox } from "../../src/io/vox-scene.ts";
import { blocks } from "../../src/io/vox-binary.ts";

async function start(t) {
  const { page, errors } = await editor(t, { width: 1280, height: 720 });
  t.after(() => assert.deepEqual(errors, []));
  const v = new VoxelVolume([8, 6, 4]);
  v.set(3, 2, 1, 2);
  const data = initialData(new VoxelDocument(v), "Лист");
  const file = {
    name: "ветки.vbox",
    mimeType: "application/octet-stream",
    buffer: Buffer.from(encodeWorkspace(data, { mode: "world" })),
  };
  await page.setInputFiles("#input", file);
  await page.waitForFunction(() => document.body.dataset.mode === "world");
  await page.evaluate(() =>
    Object.defineProperty(window, "showSaveFilePicker", { configurable: true, value: undefined }),
  );
  await page.click("#group");
  await page.click("#link-object");
  return page;
}
async function bytes(page, button = "#save") {
  const pending = page.waitForEvent("download");
  await page.click(button);
  return readFile(await (await pending).path());
}
const save = async (page) => decodeWorkspace(await bytes(page)).data;
const linked = (page) => page.locator('#objects [data-linked="true"]');

test("Общий состав группы, перенос, добавление и откат, отказ от цикла и запись nGRP", async (t) => {
  const page = await start(t);
  assert.equal(await linked(page).count(), 2);
  await page.click('[data-world="rotate"][data-axis="2"]');
  await page.keyboard.press("Control+Shift+c");
  await page.click("#enter-model");
  assert.match(await page.textContent("#group-link-info"), /2/);
  await page.keyboard.press("Control+v");
  assert.match(await page.textContent("#message"), /себя/);
  await page.keyboard.press("ArrowRight");
  const moved = await save(page);
  const [a, b] = moved.nodes.filter((n) => n.model);
  assert.deepEqual(a.t, b.t);
  assert.deepEqual(a.t, [0, -1, 0]);
  await page.click("#add-object");
  await page.click('dialog button[value="create"]');
  await page.waitForFunction(() => document.getElementById("object-total").textContent === "4");
  await page.click("#undo");
  assert.equal(await page.textContent("#object-total"), "2");
  assert.equal(await page.textContent("#dirty"), "");
  await page.click("#redo");
  await page.click("#leave-group");
  assert.equal(await linked(page).count(), 2);
  await openMenu(page, "export");
  const vox = await bytes(page, "#export-scene");
  assert.equal([...blocks(vox)].filter(([name]) => name === "nGRP").length, 2);
  const decoded = decodeSceneVox(vox).data;
  assert.equal(decoded.nodes.length, 6);
  assert.equal(new Set(decoded.nodes.filter((n) => !n.model).map((n) => n.groupRef)).size, 1);
});

test("Отдельная структура и полная отвязка из панели мира", async (t) => {
  const page = await start(t);
  await page.click("#object-structure > summary");
  await page.click("#unlink-group");
  assert.equal(await linked(page).count(), 0);
  assert.equal((await save(page)).models.size, 1);
  await page.click("#undo");
  assert.equal(await linked(page).count(), 2);
  await page.click("#unlink");
  assert.equal((await save(page)).models.size, 2);
  assert.equal(await linked(page).count(), 0);
  await page.click("#enter-model");
  await page.keyboard.press("ArrowRight");
  const data = await save(page);
  assert.deepEqual(
    data.nodes.filter((n) => n.model).map((n) => n.t),
    [
      [0, 0, 0],
      [1, 0, 0],
    ],
  );
});
