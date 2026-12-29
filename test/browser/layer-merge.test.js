import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { editor } from "./launch.js";
import { initialData } from "../../src/scene/graph.ts";
import { VoxelDocument, layer } from "../../src/model/document.ts";
import { VoxelVolume } from "../../src/model/volume.ts";
import { encodeWorkspace, decodeWorkspace } from "../../src/io/project.ts";

async function prepare(t, conflict) {
  const { page, errors } = await editor(t);
  t.after(() => assert.deepEqual(errors, []));
  await page.waitForSelector("#layer-list .active");
  const doc = new VoxelDocument(new VoxelVolume([8, 8, 8]));
  doc.layers = ["A", "B", "C"].map((name) => layer(name, new VoxelVolume(doc.size)));
  const [a, b, c] = doc.layers;
  a.volume.set(2, 2, 2, 1);
  b.volume.set(2, 2, 2, 2);
  b.locked = true;
  c.volume.set(4, 4, 4, 3);
  if (conflict) b.volume.set(4, 4, 4, 2);
  await page.evaluate(() => Object.defineProperty(window, "showSaveFilePicker", { value: undefined }));
  await page.setInputFiles("#input", {
    name: "layers.vbox",
    mimeType: "application/octet-stream",
    buffer: Buffer.from(encodeWorkspace(initialData(doc), { layer: 2 })),
  });
  await page.waitForFunction(() => document.querySelector("#filename").textContent === "layers.vbox");
  await page.locator('.layer-select[aria-label="A"]').click({ modifiers: ["Control"] });
  const selection = () => page.locator("#layer-list .selected .name").allTextContents();
  assert.deepEqual(await selection(), ["C", "A"]);
  const save = async () => {
    const download = page.waitForEvent("download");
    await page.click("#save");
    const { data } = decodeWorkspace(await readFile(await (await download).path()));
    return data.models.get("m1");
  };
  return { page, save, selection };
}

test("layer button keeps protected content on top across VBOX save, undo and redo", async (t) => {
  const { page, save, selection } = await prepare(t, false);
  await page.click("#merge-layer");
  assert.match(await page.textContent("#message"), /Слои объединены/);
  assert.deepEqual(await selection(), ["A"]);
  const doc = await save();
  assert.deepEqual(
    doc.layers.map((l) => [l.name, l.locked]),
    [
      ["A", false],
      ["B", true],
    ],
  );
  assert.equal(doc.visibleVolume.get(2, 2, 2), 2);
  assert.equal(doc.visibleVolume.get(4, 4, 4), 3);
  assert.equal(doc.layers[0].volume.get(2, 2, 2), 1);
  await page.click("#undo");
  assert.deepEqual(await selection(), ["C", "A"]);
  assert.equal(await page.isDisabled("#undo"), true);
  await page.click("#redo");
  assert.deepEqual(await selection(), ["A"]);
  assert.equal(await page.textContent("#dirty"), "");
});

test("overlap conflicts explain refusal from the layer button and F1 without losing redo", async (t) => {
  const { page, save, selection } = await prepare(t, true);
  await page.click("#add-layer");
  await page.click("#undo");
  assert.equal(await page.isEnabled("#redo"), true);
  await page.click("#merge-layer");
  assert.match(await page.textContent("#message"), /Слияние изменит видимые цвета/);
  assert.ok(await page.isVisible("#layer-warning"));
  assert.match(await page.textContent("#layer-warning"), /Выберите соседние слои/);
  await page.focus("#viewport");
  await page.keyboard.press("F1");
  const field = page.locator("#command-console input");
  await field.fill("layer merge");
  await field.press("Enter");
  await page.waitForSelector("#command-console .command-error");
  assert.match(
    await page.textContent("#command-console .command-error"),
    /Слияние изменит видимые цвета/,
  );
  await field.press("Escape");
  assert.deepEqual(await selection(), ["C", "A"]);
  assert.equal(await page.isDisabled("#undo"), true);
  assert.equal(await page.isEnabled("#redo"), true);
  assert.equal(await page.textContent("#dirty"), "");
  const doc = await save();
  assert.equal(doc.layers.length, 3);
  assert.equal(doc.visibleVolume.get(2, 2, 2), 2);
  assert.equal(doc.visibleVolume.get(4, 4, 4), 3);
  await page.locator('.layer-select[aria-label="A"]').click();
  assert.ok(await page.isHidden("#layer-warning"));
});
