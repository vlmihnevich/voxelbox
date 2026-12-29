import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { editor } from "./launch.js";
import { openPanel } from "./panels.js";
import { decodeWorkspace } from "../../src/io/project.ts";

test("the world fit command changes bounds while keeping occupied cells stationary", async (t) => {
  const { page, errors } = await editor(t);
  await page.click("#modes [data-mode=world]");
  const size = () => page.locator("#size").textContent();
  const before = await size();
  await page.click("#object-menu");
  await page.click('#object-menu-popup [data-world-action="fit"]');
  assert.equal(await size(), "64 × 58 × 66");
  assert.equal((await page.textContent("#count")).replace(/\D/g, ""), "40129");
  await page.click("#undo");
  assert.equal(await size(), before);
  assert.equal(await page.textContent("#dirty"), "");
  assert.deepEqual(errors, []);
});

test("painting a scene layer preserves a linked original on another layer and undo rejoins it", async (t) => {
  const { page, errors } = await editor(t);
  await page.evaluate(() => Object.defineProperty(window, "showSaveFilePicker", { value: undefined }));
  await page.click("#modes [data-mode=world]");
  await page.click("#link-object");
  await openPanel(page, "layers");
  await page.click("#add-scene-layer");
  await page.click("#move-to-layer");
  await openPanel(page, "palette");
  await page.locator("#swatches .chip").nth(98).click();
  await openPanel(page, "layers");
  await page.click("#paint-world-layer");
  async function snapshot() {
    const wait = page.waitForEvent("download");
    await page.click("#save");
    return decodeWorkspace(await readFile(await (await wait).path())).data;
  }
  const after = await snapshot();
  assert.equal(after.models.size, 2);
  function indices(scene, layer) {
    const doc = scene.models.get(scene.nodes.find((n) => n.layer === layer).model);
    const result = new Set();
    assert.equal(doc.visibleVolume.count, 40129);
    doc.visibleVolume.forEach((x, y, z, i) => result.add(i));
    return [...result];
  }
  assert.deepEqual(indices(after, 1), [99]);
  assert.ok(indices(after, 0).length > 10);
  await page.click("#undo");
  const restored = await snapshot();
  assert.equal(restored.models.size, 1);
  assert.deepEqual(indices(restored, 1), indices(after, 0));
  await openPanel(page, "tools");
  await page.click("#object-menu");
  await page.click('#object-menu-popup [data-world-action="paint"]');
  assert.deepEqual(indices(await snapshot(), 1), [99]);
  assert.deepEqual(errors, []);
});
