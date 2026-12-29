import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { editor } from "./launch.js";
import { openPanel } from "./panels.js";
import { encodeWorkspace, decodeWorkspace } from "../../src/io/project.ts";
import { VoxelDocument, layer } from "../../src/model/document.ts";
import { VoxelVolume } from "../../src/model/volume.ts";
import { initialData } from "../../src/scene/graph.ts";

async function start(t) {
  const { page, errors } = await editor(t, { width: 1280, height: 720 });
  t.after(() => assert.deepEqual(errors, []));
  const bottom = new VoxelVolume([256, 1, 1]);
  bottom.set(0, 0, 0, 1);
  bottom.set(255, 0, 0, 255);
  const model = new VoxelDocument(bottom);
  model.palette[1] = model.palette[255] = 0xaabbcc;
  const upper = new VoxelVolume(bottom.size);
  upper.set(255, 0, 0, 1);
  model.layers.push({ ...layer("Protected", upper), locked: true, visible: false });
  const data = initialData(model);
  data.materials = { 255: { type: "emit", emission: 5 } };
  const bytes = encodeWorkspace(data, { layer: 0, color: 255 });
  await page.setInputFiles("#input", {
    name: "border.vbox",
    mimeType: "application/octet-stream",
    buffer: Buffer.from(bytes),
  });
  await page.waitForFunction(() => document.getElementById("filename").textContent === "border.vbox");
  return page;
}

async function save(page) {
  await page.evaluate(() =>
    Object.defineProperty(window, "showSaveFilePicker", { value: undefined, configurable: true }),
  );
  const result = page.waitForEvent("download");
  await page.click("#save");
  return decodeWorkspace(await readFile(await (await result).path()));
}

test("a delayed save does not mark subsequent edits as saved or destroy their recovery snapshot", async (t) => {
  const page = await start(t);
  await page.click("#paint-layer");
  await page.evaluate(() =>
    Object.defineProperty(window, "showSaveFilePicker", {
      configurable: true,
      value: async () => ({
        name: "delayed.vbox",
        createWritable: async () => ({
          write: async (bytes) => {
            window.written = JSON.parse(new TextDecoder().decode(bytes));
          },
          close: () =>
            new Promise((resolve) => {
              window.finishWrite = resolve;
            }),
        }),
      }),
    }),
  );
  await page.click("#save");
  await page.waitForFunction(() => !!window.finishWrite);
  await page.click("#add-layer");
  await page.evaluate(() => window.finishWrite());
  await page.waitForFunction(() => !document.getElementById("save").disabled);
  assert.equal(await page.evaluate(() => window.written.models[0].layers.length), 2);
  assert.equal(await page.textContent("#dirty"), "●");
  assert.equal(await page.locator(".layer-row").count(), 3);
  await page.click("#undo");
  assert.equal(await page.textContent("#dirty"), "");
  await page.click("#redo");
  await page.evaluate(async () => {
    const { backups } = await import("/src/io/recovery.ts");
    const until = performance.now() + 7000;
    while (performance.now() < until) {
      const [last] = await backups();
      if (last && JSON.parse(new TextDecoder().decode(last.bytes)).models[0].layers.length === 3)
        return;
      await new Promise((r) => setTimeout(r, 100));
    }
    throw Error("Recovery snapshot did not reach IndexedDB");
  });
  await page.reload();
  await openPanel(page, "palette");
  await page.waitForSelector("#swatches .chip:nth-child(255)");
  await page.click("#file-button");
  await page.click("#recover");
  await page.waitForFunction(
    () =>
      document.querySelector("button[value=restore]") ||
      document.getElementById("message").textContent.includes("копий"),
  );
  assert.ok(await page.locator("button[value=restore]").count(), await page.textContent("#message"));
  await page.click("button[value=restore]");
  await page.waitForFunction(() => document.querySelectorAll(".layer-row").length === 3);
  assert.equal(await page.textContent("#dirty"), "●");
  const { data, view } = await save(page);
  const [bottom, , protectedLayer] = data.models.get("m1").layers;
  assert.equal(view.layer, 1);
  assert.equal(view.color, 255);
  assert.equal(bottom.volume.count, 2);
  assert.equal(bottom.volume.get(0, 0, 0), 255);
  assert.equal(bottom.volume.get(255, 0, 0), 255);
  assert.equal(protectedLayer.visible, false);
  assert.equal(protectedLayer.locked, true);
  assert.equal(protectedLayer.volume.get(255, 0, 0), 1);
  assert.equal(data.materials[255].emission, 5);
});

test("swapping equal RGB values preserves distinct indices and their materials, even in hidden layers", async (t) => {
  const page = await start(t);
  await openPanel(page, "palette");
  const chip = (i) => page.locator('#swatches [value="' + i + '"]');
  await page.keyboard.down("Control");
  await chip(255).dragTo(chip(1));
  await page.keyboard.up("Control");
  async function check(a, b) {
    const { data } = await save(page);
    const [bottom, protectedLayer] = data.models.get("m1").layers;
    assert.equal(data.palette[a], 0xaabbcc);
    assert.equal(data.palette[b], 0xaabbcc);
    assert.equal(bottom.volume.get(0, 0, 0), a);
    assert.equal(bottom.volume.get(255, 0, 0), b);
    assert.equal(protectedLayer.volume.get(255, 0, 0), a);
    assert.equal(data.materials[b].emission, 5);
    assert.equal(data.materials[a], undefined);
  }
  await check(255, 1);
  await page.click("#undo");
  await check(1, 255);
  await page.click("#redo");
  await check(255, 1);
});
