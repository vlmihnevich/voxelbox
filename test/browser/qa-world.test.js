import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { editor } from "./launch.js";
import { encodeWorkspace } from "../../src/io/project.ts";
import { VoxelDocument } from "../../src/model/document.ts";
import { VoxelVolume } from "../../src/model/volume.ts";
import { initialData, objectNode } from "../../src/scene/graph.ts";

const mode = (page, name) => page.click("#modes [data-mode=" + name + "]");

function fixture(z, far = false) {
  const v = new VoxelVolume([8, 8, 8]);
  for (let i = 2; i <= 5; i++) for (let j = 2; j <= 5; j++) v.set(i, j, 0, 1);
  const data = initialData(new VoxelDocument(v));
  data.nodes[0].t[2] += z;
  if (far) data.nodes.push(objectNode("far", "m1", 0, "Far", [70000, 0, 4]));
  data.render = {
    sizeMode: "custom",
    width: 112,
    height: 104,
    pass: "albedo",
    samples: 2,
    antiAlias: false,
    ground: true,
    groundLevel: 0,
    grid: true,
    gridGroundOnly: true,
    gridSpacing: 1,
    gridWidth: 0.1,
    gridColor: 0x000000,
    groundColor: 0xffffff,
    denoise: 0,
  };
  return {
    name: "world-" + z + ".vbox",
    mimeType: "application/octet-stream",
    buffer: Buffer.from(encodeWorkspace(data, { mode: "world" })),
  };
}

async function openWorld(page, file) {
  await page.setInputFiles("#input", file);
  await page.waitForFunction(
    (name) => document.getElementById("filename").textContent === name,
    file.name,
  );
  assert.equal(await page.getAttribute("body", "data-mode"), "world");
}

test("the rendered world floor stays at world Z=0 when the model and camera rise together", async (t) => {
  const { page, errors } = await editor(t, { width: 1180, height: 710 });
  async function shot(z) {
    await openWorld(page, fixture(z));
    await mode(page, "render");
    await page.waitForSelector("#rt-save");
    await page.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
    );
    await page.waitForFunction(() => document.getElementById("render-panel").dataset.samples === "2");
    const pending = page.waitForEvent("download");
    await page.click("#rt-save");
    const bytes = await readFile(await (await pending).path());
    await page.keyboard.press("F2");
    assert.equal(await page.getAttribute("body", "data-mode"), "world");
    return bytes;
  }
  const base = await shot(0),
    raised = await shot(8);
  assert.deepEqual(errors, []);
  assert.equal(base.equals(raised), false, "raising an object must shift the projected floor grid");
});

test("a scene larger than the renderer limit reports the error and returns to world mode", async (t) => {
  const { page, errors } = await editor(t, { width: 1180, height: 710 });
  await openWorld(page, fixture(0, true));
  await mode(page, "render");
  await page.waitForSelector("#rt-save", { state: "attached" });
  const alert = page.locator("#rt-render-error[role=alert]");
  await alert.waitFor({ state: "visible" });
  assert.match(await alert.textContent(), /65 536/);
  assert.equal(await page.isEnabled("#rt-save"), false);
  await page.keyboard.press("F2");
  assert.equal(await page.getAttribute("body", "data-mode"), "world");
  assert.equal(await page.textContent("#count"), "32");
  assert.deepEqual(errors, []);
  assert.equal(await page.textContent("#dirty"), "");
});
