import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { editor } from "./launch.js";
import { VoxelDocument, layer } from "../../src/model/document.ts";
import { VoxelVolume } from "../../src/model/volume.ts";
import { initialData } from "../../src/scene/graph.ts";
import { OrbitCamera } from "../../src/view/camera.ts";
import { decodeWorkspace, encodeWorkspace } from "../../src/io/project.ts";

async function setup(t, locked = false) {
  const { page, errors } = await editor(t, { width: 1280, height: 720 });
  t.after(() => assert.deepEqual(errors, []));
  const doc = new VoxelDocument();
  doc.layers[0].name = "Лента";
  for (let i = 0; i < 3; i++) doc.visibleVolume.set(11 + i, 16, 16, (i + 1) * 10);
  const other = new VoxelVolume(doc.size);
  other.set(26, 18, 14, 255);
  doc.layers.push({ ...layer("Скрытый", other), visible: false, locked });
  const camera = new OrbitCamera(doc.size);
  camera.setView("top");
  camera.target = [16, 16, 16];
  const bytes = encodeWorkspace(initialData(doc), {
    layer: 0,
    mode: "model",
    camera: camera.snapshot(),
  });
  await page.setInputFiles("#input", {
    name: "motif.vbox",
    mimeType: "application/octet-stream",
    buffer: Buffer.from(bytes),
  });
  await page.waitForFunction(() => document.querySelector("#filename").textContent === "motif.vbox");
  await page.evaluate(() => Object.defineProperty(window, "showSaveFilePicker", { value: undefined }));
  return page;
}
const idle = (page) =>
  page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
const inputs = (page, group) => page.locator("#transform-" + group + " input");
const read = (page, group) =>
  inputs(page, group).evaluateAll((nodes) => nodes.map((n) => n.valueAsNumber));
async function edit(page, group, n) {
  const field = inputs(page, group).first();
  await field.fill(String(n));
  await field.blur();
}
async function preview(page) {
  await page.keyboard.press("j");
  await page.selectOption("#transform-kind", "wrap");
  await idle(page);
}
async function saved(page) {
  const download = page.waitForEvent("download");
  await page.click("#save");
  const { data } = decodeWorkspace(await readFile(await (await download).path()));
  const doc = data.models.get("m1");
  const [active, hidden] = doc.layers;
  assert.equal(hidden.visible, false);
  assert.equal(hidden.volume.count, 1);
  return { size: doc.size, active: active.volume, hidden: hidden.volume };
}
async function drag(page, part, delta, { button = "left", shift = false } = {}) {
  await idle(page);
  const element = page.locator(
    '#model-gizmo [data-handle="0"] ' + (part === "head" ? "circle" : ".frame-grip"),
  );
  const { x, y, width, height } = await element.boundingBox();
  const canvas = await page.locator("#viewport").boundingBox();
  const scale = Math.min(canvas.width * 0.68, canvas.height * 0.76) / 32;
  const cx = x + width / 2,
    cy = y + height / 2;
  await page.mouse.move(cx, cy);
  if (shift) await page.keyboard.down("Shift");
  await page.mouse.down({ button });
  await page.mouse.move(cx + delta * scale, cy, { steps: 5 });
  await page.mouse.up({ button });
  if (shift) await page.keyboard.up("Shift");
  await idle(page);
}

test("Wrap saves a mirrored mask with gaps and cropped last copy, leaving the hidden layer intact", async (t) => {
  const page = await setup(t);
  await page.click("#select-layer");
  await preview(page);
  assert.deepEqual(await read(page, "values"), [3, 1, 1]);
  const mirror = page.locator('[data-tile-axis="X"]');
  await mirror.click();
  assert.ok(await page.isDisabled("#transform-commit"));
  await page.keyboard.press("Control+z");
  assert.equal(await mirror.getAttribute("aria-pressed"), "false");
  await page.keyboard.press("Control+y");
  assert.equal(await mirror.getAttribute("aria-pressed"), "true");
  await edit(page, "spacings", 1);
  await edit(page, "values", 10);
  await page.check("#transform-both");
  assert.deepEqual(await read(page, "origin"), [7, 16, 16]);
  await page.keyboard.press("Control+z");
  assert.deepEqual(await read(page, "origin"), [11, 16, 16]);
  await page.keyboard.press("Control+y");
  assert.deepEqual(await read(page, "origin"), [7, 16, 16]);
  assert.equal(await page.textContent("#dirty"), "");
  await page.keyboard.press("Enter");
  assert.equal(await page.textContent("#dirty"), "●");
  assert.match(await page.textContent("#strip-info"), /8 вокс/);
  await page.click("#undo");
  assert.equal(await page.textContent("#dirty"), "");
  await page.click("#redo");
  const { active, hidden } = await saved(page);
  assert.equal(active.count, 8);
  assert.deepEqual(
    Array.from({ length: 10 }, (_, i) => active.get(7 + i, 16, 16)),
    [30, 20, 10, 0, 10, 20, 30, 0, 30, 20],
  );
  assert.equal(hidden.get(26, 18, 14), 255);
});

test("Live Crop moves by head and resizes by shaft, with transient Shift symmetry and one project undo", async (t) => {
  const page = await setup(t);
  await page.click("#resize-gizmo");
  await drag(page, "head", 2);
  assert.deepEqual(await read(page, "values"), [32, 32, 32]);
  assert.deepEqual(await read(page, "origin"), [2, 0, 0]);
  await drag(page, "shaft", -3, { shift: true });
  assert.equal(await page.isChecked("#transform-both"), false);
  assert.deepEqual(await read(page, "values"), [26, 32, 32]);
  assert.deepEqual(await read(page, "origin"), [5, 0, 0]);
  await page.keyboard.press("Control+z");
  assert.deepEqual(await read(page, "origin"), [2, 0, 0]);
  await page.keyboard.press("Control+y");
  assert.deepEqual(await read(page, "origin"), [5, 0, 0]);
  assert.equal(await page.textContent("#dirty"), "");
  await page.keyboard.press("Enter");
  assert.ok(await page.isHidden("#manipulator"));
  await page.click("#undo");
  assert.equal(await page.textContent("#dirty"), "");
  await page.click("#redo");
  const { size, active, hidden } = await saved(page);
  assert.deepEqual(size, [26, 32, 32]);
  assert.equal(active.get(6, 16, 16), 10);
  assert.equal(hidden.get(21, 18, 14), 255);
});

test("Live Crop refuses hidden cuts, lists visible trimmed layers and preserves the draft when confirmation is declined", async (t) => {
  const page = await setup(t);
  await page.click("#resize-gizmo");
  await edit(page, "values", 25);
  assert.ok(await page.isDisabled("#transform-commit"));
  assert.match(await page.textContent("#transform-message"), /скрытый/);
  await page.keyboard.press("Control+z");
  assert.deepEqual(await read(page, "values"), [32, 32, 32]);
  await edit(page, "origin", 12);
  await page.keyboard.press("Enter");
  const dialog = page.locator("dialog[open]");
  assert.match(await dialog.textContent(), /Лента/);
  await dialog.locator('[value="cancel"]').click();
  assert.equal(await page.textContent("#dirty"), "");
  assert.deepEqual(await read(page, "origin"), [12, 0, 0]);
  await page.click("#transform-commit");
  await dialog.locator('[value="trim"]').click();
  assert.equal(await page.textContent("#dirty"), "●");
  await page.click("#undo");
  assert.equal(await page.textContent("#dirty"), "");
  const { active, hidden } = await saved(page);
  assert.equal(active.count, 3);
  assert.equal(hidden.get(26, 18, 14), 255);
});

test("locked data, Escape, right-button orbit and changed frame leave no phantom steps", async (t) => {
  const page = await setup(t, true);
  await page.click("#timeline-toggle");
  await page.click("#resize-gizmo");
  await drag(page, "head", 1);
  assert.match(await page.textContent("#transform-message"), /заблокированный/);
  assert.ok(await page.isDisabled("#transform-commit"));
  await page.keyboard.press("Escape");
  await preview(page);
  await drag(page, "shaft", 2, { shift: true });
  assert.deepEqual(await read(page, "values"), [7, 1, 1]);
  assert.deepEqual(await read(page, "origin"), [9, 16, 16]);
  const marker = page.locator('#model-gizmo [data-handle="0"] circle');
  const before = await marker.boundingBox();
  await drag(page, "head", 4, { button: "right" });
  assert.notDeepEqual(await marker.boundingBox(), before);
  assert.deepEqual(await read(page, "origin"), [9, 16, 16]);
  await page.click("#frame-next");
  assert.ok(await page.isHidden("#manipulator"));
  assert.equal(await page.textContent("#dirty"), "");
  const { active, hidden } = await saved(page);
  assert.equal(active.count, 3);
  assert.equal(hidden.get(26, 18, 14), 255);
});

test("compact Wrap keeps its XYZ controls, all three grips and confirmation reachable on a phone", async (t) => {
  const { page, errors } = await editor(t, { width: 320, height: 640 });
  t.after(() => assert.deepEqual(errors, []));
  await page.waitForSelector(".layer-row.active", { state: "attached" });
  await preview(page);
  const stage = await page.locator("#viewport").boundingBox();
  for (const selector of [
    "#manipulator",
    "#transform-commit",
    "#transform-mirrors",
    ".frame-grip",
    "#model-gizmo [data-handle] circle",
  ]) {
    for (const node of await page.locator(selector).all()) {
      const rect = await node.boundingBox();
      assert.ok(rect, selector);
      assert.ok(
        rect.x >= stage.x &&
          rect.y >= stage.y &&
          rect.x + rect.width <= stage.x + stage.width &&
          rect.y + rect.height <= stage.y + stage.height,
        selector,
      );
    }
  }
});
