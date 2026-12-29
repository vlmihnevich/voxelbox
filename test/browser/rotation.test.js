import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { editor } from "./launch.js";
import { decodeWorkspace, encodeWorkspace } from "../../src/io/project.ts";
import { VoxelDocument, layer } from "../../src/model/document.ts";
import { VoxelVolume } from "../../src/model/volume.ts";
import { initialData } from "../../src/scene/graph.ts";
import { OrbitCamera } from "../../src/view/camera.ts";

const cells = [
  [14, 14, 14, 255],
  [18, 14, 14, 2],
  [14, 18, 14, 7],
  [14, 14, 18, 16],
];
async function setup(t) {
  const { page, errors } = await editor(t, { width: 1280, height: 720 });
  t.after(() => assert.deepEqual(errors, []));
  const doc = new VoxelDocument();
  for (const cell of cells) doc.visibleVolume.set(...cell);
  const other = new VoxelVolume(doc.size);
  other.set(16, 17, 16, 39);
  doc.layers.push({ ...layer("Protected", other), locked: true });
  const camera = new OrbitCamera(doc.size);
  camera.setView("top");
  camera.target = [16.5, 16.5, 16.5];
  const bytes = encodeWorkspace(initialData(doc), {
    layer: 0,
    mode: "model",
    camera: camera.snapshot(),
  });
  await page.setInputFiles("#input", {
    name: "turn.vbox",
    mimeType: "application/octet-stream",
    buffer: Buffer.from(bytes),
  });
  await page.waitForFunction(() => document.querySelector("#filename").textContent === "turn.vbox");
  await page.evaluate(() => Object.defineProperty(window, "showSaveFilePicker", { value: undefined }));
  return page;
}
async function verifySaved(page, expected) {
  const download = page.waitForEvent("download");
  await page.click("#save");
  const { data } = decodeWorkspace(await readFile(await (await download).path()));
  const [active, other] = data.models.get("m1").layers;
  assert.deepEqual([...active.volume.occupied()].sort(), [...expected].sort());
  assert.deepEqual([...other.volume.occupied()], [[16, 17, 16, 39]]);
}
const values = (page) =>
  page.locator("#transform-values input").evaluateAll((fields) => fields.map((f) => f.valueAsNumber));
const idle = (page) =>
  page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
async function begin(page) {
  await page.keyboard.press("j");
  await page.keyboard.press("Tab");
  await page.keyboard.press("ArrowDown");
  assert.equal(await page.inputValue("#transform-kind"), "rotate");
  await idle(page);
  const { x, y, width, height } = await page.locator(".rotation-ring").boundingBox();
  return [x + width / 2, y + height / 2, width / 2];
}
async function drag(page, start, end, button = "left") {
  await page.mouse.move(...start);
  await page.mouse.down({ button });
  await page.mouse.move(...end, { steps: 4 });
  await page.mouse.up({ button });
  await idle(page);
}

test("screen rim rotates a layer in view coordinates, preserves draft undo and commits a single saved edit", async (t) => {
  const page = await setup(t);
  const [x, y, r] = await begin(page);
  await page.mouse.move(x + r, y);
  assert.match(await page.textContent("#transform-message"), /Экран/);
  await page.keyboard.down("Shift");
  await drag(page, [x + r, y], [x, y - r]);
  await page.keyboard.up("Shift");
  assert.deepEqual(await values(page), [0, 0, 90]);
  assert.equal(await page.textContent("#dirty"), "");
  await page.keyboard.press("Control+z");
  assert.deepEqual(await values(page), [0, 0, 0]);
  await page.keyboard.press("Control+y");
  assert.deepEqual(await values(page), [0, 0, 90]);
  const field = page.locator("#transform-values input").first();
  await field.fill("361");
  assert.equal(await page.isDisabled("#transform-commit"), true);
  await page.keyboard.press("Control+z");
  assert.deepEqual(await values(page), [0, 0, 90]);
  await page.keyboard.press("Enter");
  assert.equal(await page.isHidden("#manipulator"), true);
  assert.equal(await page.textContent("#dirty"), "●");
  await page.click("#undo");
  assert.equal(await page.textContent("#dirty"), "");
  await page.click("#redo");
  await verifySaved(
    page,
    cells.map(([x, y, z, c]) => [32 - y, x, z, c]),
  );
});

test("trackball restores a mask on lost capture and applies a snapped pole rotation with Enter", async (t) => {
  const page = await setup(t);
  await page.click("#select-layer");
  const [x, y, r] = await begin(page);
  await page.mouse.move(x, y);
  assert.match(await page.textContent("#transform-message"), /Трекбол/);
  await page.keyboard.down("Shift");
  await page.keyboard.down("Alt");
  await drag(page, [x, y], [x + r * 0.51, y]);
  assert.deepEqual(await values(page), [0, 45, 0]);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y - r * 0.5);
  assert.notDeepEqual(await values(page), [0, 45, 0]);
  await page.evaluate(() =>
    document
      .querySelector("#rotation-guide")
      .addEventListener("pointermove", (e) => e.currentTarget.releasePointerCapture(e.pointerId), {
        once: true,
      }),
  );
  await page.mouse.move(x, y - r * 0.6);
  await page.mouse.up();
  assert.deepEqual(await values(page), [0, 45, 0]);
  await page.keyboard.up("Alt");
  await page.keyboard.up("Shift");
  await page.keyboard.press("Control+z");
  assert.deepEqual(await values(page), [0, 0, 0]);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + r + 10, y);
  assert.deepEqual(await values(page), [0, 90, 0]);
  await page.keyboard.press("Enter");
  await page.mouse.up();
  assert.match(await page.textContent("#strip-info"), /4 вокс/);
  assert.equal(await page.isHidden("#z-range"), true);
  await verifySaved(
    page,
    cells.map(([x, y, z, c]) => [z, y, 32 - x, c]),
  );
});

test("axis arc, right-button camera orbit, Escape and timeline changes do not leak a draft", async (t) => {
  const page = await setup(t);
  await page.click("#timeline-toggle");
  const [x, y, r] = await begin(page);
  const axis = page.locator('[data-handle="2"] path');
  const arc = (a) => [x + Math.cos(a) * (r - 26), y + Math.sin(a) * (r - 26)];
  const initial = await axis.getAttribute("d");
  const start = arc(Math.PI / 6);
  await page.mouse.move(...start);
  assert.match(await page.textContent("#transform-message"), /Ось Z/);
  await page.keyboard.down("Shift");
  await drag(page, start, arc(-Math.PI / 3));
  assert.deepEqual(await values(page), [0, 0, 90]);
  // Drag the X arc after a Z rotation. This must compose about the model
  // axis shown on screen, even when that arc is viewed perfectly edge-on.
  const offset = (r - 26) / 2;
  await drag(page, [x, y - offset], [x, y + offset]);
  await page.keyboard.up("Shift");
  assert.deepEqual(await values(page), [0, -60, 90]);
  await page.keyboard.press("Control+z");
  await drag(page, [x, y], [x + 43, y + 34], "right");
  assert.notEqual(await axis.getAttribute("d"), initial);
  assert.deepEqual(await values(page), [0, 0, 90]);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 27, y + 17);
  await page.keyboard.press("Escape");
  await page.mouse.up();
  assert.ok(await page.isHidden("#manipulator"));
  assert.equal(await page.textContent("#dirty"), "");
  const [cx, cy] = await begin(page);
  await drag(page, [cx, cy], [cx + 24, cy + 24]);
  assert.ok((await values(page)).filter(Boolean).length > 1);
  await page.click("#frame-next");
  assert.ok(await page.isHidden("#manipulator"));
  assert.equal(await page.textContent("#dirty"), "");
  assert.equal(await page.locator(".frame-mark").count(), 0);
  await verifySaved(page, cells);
});
