import { openMenu } from "./menubar.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { editor } from "./launch.js";
import { decodeWorkspace } from "../../src/io/project.ts";

async function setup(t) {
  const { page, errors } = await editor(t);
  t.after(() => assert.deepEqual(errors, []));
  await page.waitForSelector(".layer-row.active");
  await page.evaluate(() => Object.defineProperty(window, "showSaveFilePicker", { value: undefined }));
  return page;
}
async function snapshot(page) {
  const download = page.waitForEvent("download");
  await page.click("#save");
  return decodeWorkspace(await readFile(await (await download).path()));
}
const frames = (page) =>
  page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
async function axisDrag(page, i, dx, dy, modifier) {
  await frames(page);
  const handle = page.locator('#model-gizmo g[data-handle="' + i + '"] circle');
  const { x, y, width, height } = await handle.boundingBox();
  if (modifier) await page.keyboard.down(modifier);
  await page.mouse.move(x + width / 2, y + height / 2);
  await page.mouse.down();
  await page.mouse.move(x + width / 2 + dx, y + height / 2 + dy, { steps: 5 });
  await page.mouse.up();
  if (modifier) await page.keyboard.up(modifier);
}
test("manipulator drag stays private until Enter, Escape cancels and history remains one command", async (t) => {
  const page = await setup(t);
  await page.click("#select-layer");
  await page.click("#manipulate");
  const x = page.locator("#transform-values input").first();
  await axisDrag(page, 0, 43, 16);
  assert.ok(+(await x.inputValue()) > 0);
  assert.equal(await page.textContent("#dirty"), "");
  await page.keyboard.press("Escape");
  assert.equal(await page.isHidden("#manipulator"), true);
  await page.click("#manipulate");
  await page.selectOption("#transform-kind", "rotate");
  await axisDrag(page, 2, 32, 3, "Shift");
  assert.equal(await page.locator("#transform-values input").last().inputValue(), "30");
  await page.keyboard.press("Control+z");
  assert.equal(await page.locator("#transform-values input").last().inputValue(), "0");
  await page.keyboard.press("Control+y");
  await page.keyboard.press("Enter");
  assert.equal(await page.isHidden("#manipulator"), true);
  assert.equal(await page.textContent("#dirty"), "●");
  await page.click("#undo");
  assert.equal(await page.textContent("#dirty"), "");
  assert.equal((await page.textContent("#count")).replace(/\D/g, ""), "40129");
});
test("a library stamp survives model edits, placement into the world and a save", async (t) => {
  const page = await setup(t);
  await page.click("#select-layer");
  await openMenu(page, "view");
  await page.click("#patterns");
  await page.click("#lib-selection");
  await page.fill("#lib-name", "Галерея");
  await page.locator("#lib-name").blur();
  await page.click("#lib-place");
  assert.equal(await page.getAttribute("body", "data-mode"), "world");
  const { data } = await snapshot(page);
  assert.equal(data.nodes.length, 2);
  assert.equal(data.patterns[0].doc.visibleVolume.count, 1669);
  assert.equal(data.patterns[0].name, "Галерея");
  assert.equal(data.models.get(data.nodes.at(-1).model).visibleVolume.count, 1669);
});
test("model and world remember distinct views and exchange camera slots in world coordinates", async (t) => {
  const page = await setup(t);
  await page.click("#views");
  await page.click('[data-view="top"]');
  await page.hover("#viewport");
  await page.mouse.wheel(0, -100);
  await page.keyboard.press("7");
  const model = (await snapshot(page)).view.camera;
  assert.equal(model.pitch, Math.PI / 2);
  await page.click("#modes [data-mode=world]");
  await page.keyboard.press("8");
  const world = (await snapshot(page)).view.camera;
  assert.deepEqual(world.target, [model.target[0] - 36, model.target[1] - 36, model.target[2]]);
  await page.click("#views");
  await page.click('[data-view="left"]');
  await page.click("#modes [data-mode=model]");
  assert.deepEqual((await snapshot(page)).view.camera, model);
  await page.click("#modes [data-mode=world]");
  assert.equal((await snapshot(page)).view.camera.yaw, Math.PI);
});
test("dragging a library thumbnail by its name adds a world model on a surface", async (t) => {
  const page = await setup(t);
  await page.click("#select-layer");
  await openMenu(page, "view");
  await page.click("#patterns");
  await page.click("#lib-selection");
  const label = page.locator("#lib-items button span").first();
  const box = await label.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 18, box.y + box.height / 2, { steps: 3 });
  await page.waitForFunction(() => document.body.dataset.mode === "world");
  await frames(page);
  const scene = await page.locator("#viewport").boundingBox();
  await page.mouse.move(scene.x + scene.width * 0.61, scene.y + scene.height * 0.63, { steps: 6 });
  await page.mouse.up();
  const { data } = await snapshot(page);
  assert.equal(data.nodes.length, 2);
  assert.equal(data.models.get(data.nodes[1].model).visibleVolume.count, 1669);
});
