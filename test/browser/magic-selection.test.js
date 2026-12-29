import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { VoxelDocument } from "../../src/model/document.ts";
import { VoxelVolume } from "../../src/model/volume.ts";
import { encodeVox } from "../../src/io/vox.ts";
import { decodeWorkspace } from "../../src/io/project.ts";
import { editor } from "./launch.js";

// QA-13 pedestals in the same 1440×900 view. The pointer starts on the top of
// the left one, and the end point is a drag by five cells along X.
const start = [485, 330];
const end = [646, 388];
function pedestals() {
  const doc = new VoxelDocument(new VoxelVolume([16, 16, 8]));
  const { volume } = doc.layers[0];
  for (let x = 1; x < 15; x++)
    for (let y = 2; y < 14; y++) for (let z = 0; z < 2; z++) volume.set(x, y, z, 13);
  for (const x of [3, 4, 5, 6, 10, 11, 12])
    for (let y = 5; y < 10; y++) for (let z = 2; z < 5; z++) volume.set(x, y, z, y === 5 ? 42 : 53);
  return Buffer.from(encodeVox({ volume, palette: doc.palette }));
}

async function open(t, profile) {
  const { page, errors } = await editor(t);
  t.after(() => assert.deepEqual(errors, []));
  await page.waitForSelector(".layer-row.active");
  await page.evaluate(() => Object.defineProperty(window, "showSaveFilePicker", { value: undefined }));
  await page.click("#help");
  await page.selectOption("#key-profile", profile);
  await page.keyboard.press("Escape");
  await page.setInputFiles("#input", {
    name: "ka.vox",
    mimeType: "application/octet-stream",
    buffer: pedestals(),
  });
  await page.waitForFunction(() => document.querySelector("#count").textContent === "441");
  const key = async (code) => {
    await page.focus("#viewport");
    await page.keyboard.press(code);
  };
  const count = async () => Number((await page.textContent("#count")).replace(/\D/g, ""));
  const mask = async () =>
    (await page.isVisible("#selection-strip"))
      ? Number((await page.innerText("#strip-info")).replace(/\D/g, ""))
      : 0;
  const columns = async () => {
    const download = page.waitForEvent("download");
    await key("Control+s");
    const { data } = decodeWorkspace(await readFile(await (await download).path()));
    const [model] = data.models.values();
    const found = new Map();
    model.layers[0].volume.forEach((x, _y, _z, index) => {
      if (index === 53) found.set(x, (found.get(x) ?? 0) + 1);
    });
    return Object.fromEntries([...found].sort(([a], [b]) => a - b));
  };
  return { page, key, count, mask, columns };
}
const original = { 3: 12, 4: 12, 5: 12, 6: 12, 10: 12, 11: 12, 12: 12 };

test("magic: N, Esc and Delete remove 84 cells, Undo returns the voxels and the mask", async (t) => {
  const { page, key, count, mask } = await open(t, "magic");
  await key("n");
  assert.equal(await page.getAttribute("[data-select=color]", "aria-pressed"), "true");
  await page.mouse.click(...start);
  assert.equal(await mask(), 84);
  await key("Escape");
  assert.equal(await mask(), 84);
  await key("Delete");
  assert.equal(await count(), 357);
  await key("Control+z");
  assert.equal(await count(), 441);
  assert.equal(await mask(), 84);
  await key("Escape");
  await key("Delete");
  assert.equal(await count(), 357);
  await page.click("#undo");
  assert.equal(await mask(), 84);
  await key("Control+d");
  assert.equal(await mask(), 0);
  assert.equal(await count(), 441);
});

test("magic: Ctrl-drag wraps the mask through the grid, Esc cancels it and one Undo restores it", async (t) => {
  const { page, key, count, mask, columns } = await open(t, "magic");
  await key("n");
  await page.mouse.click(...start);
  await page.keyboard.down("Control");
  await page.mouse.move(...start);
  await page.mouse.down();
  await page.mouse.move(...end, { steps: 6 });
  await page.keyboard.press("Escape");
  await page.mouse.up();
  await page.keyboard.up("Control");
  assert.equal(await mask(), 84);
  assert.deepEqual(await columns(), original);

  await page.keyboard.down("Control");
  await page.mouse.move(...start);
  await page.mouse.down();
  await page.mouse.move(...end, { steps: 6 });
  await page.mouse.up();
  await page.keyboard.up("Control");
  assert.equal(await count(), 441);
  assert.equal(await mask(), 84);
  assert.deepEqual(await columns(), { 0: 12, 1: 12, 8: 12, 9: 12, 10: 12, 11: 12, 15: 12 });
  await key("Control+z");
  assert.equal(await mask(), 84);
  assert.deepEqual(await columns(), original);
});

test("voxelbox: Esc still clears the mask and Ctrl-drag still stops at the edge", async (t) => {
  const { page, key, count, mask, columns } = await open(t, "voxelbox");
  await key("n");
  assert.equal(await page.getAttribute("[data-select=connected]", "aria-pressed"), "true");
  await page.mouse.click(...start);
  assert.equal(await mask(), 48);
  await key("Escape");
  assert.equal(await mask(), 0);
  await key("Delete");
  assert.equal(await count(), 441);
  await page.click("[data-select=color]");
  await page.mouse.click(...start);
  assert.equal(await mask(), 84);
  await page.keyboard.down("Control");
  await page.mouse.down();
  await page.mouse.move(...end, { steps: 6 });
  await page.mouse.up();
  await page.keyboard.up("Control");
  assert.deepEqual(await columns(), original);
});
