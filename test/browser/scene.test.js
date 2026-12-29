import { openMenu } from "./menubar.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { unzipSync } from "../../node_modules/three/examples/jsm/libs/fflate.module.js";
import { decodeWorkspace } from "../../src/io/project.ts";
import { decodeSceneVox } from "../../src/io/vox-scene.ts";
import { editor } from "./launch.js";
import { openPanel } from "./panels.js";
const mode = (page, name) => page.click("#modes [data-mode=" + name + "]");
async function start(t, options) {
  const { page, errors } = await editor(t, options);
  t.after(() => assert.deepEqual(errors, []));
  await page.waitForSelector("#objects", { state: "attached" });
  await page.evaluate(() =>
    Object.defineProperty(window, "showSaveFilePicker", { configurable: true, value: undefined }),
  );
  return page;
}
async function file(page, action) {
  const pending = page.waitForEvent("download", { timeout: 15000 });
  await action();
  const data = await pending;
  return readFile(await data.path());
}
const save = async (page) => decodeWorkspace(await file(page, () => page.click("#save")));
const set = async (page, id, value) => {
  await page.fill(id, String(value));
  await page.locator(id).press("Tab");
};
test("scene references, gizmos, tree, selection layers, undo and scene exchange", async (t) => {
  const page = await start(t);
  await mode(page, "world");
  const rows = page.locator("#objects .object-row");
  assert.equal(await rows.count(), 1);
  await page.click("#link-object");
  assert.equal(await rows.count(), 2);
  await set(page, "#world-xyz label:first-child input", 72);
  let data = (await save(page)).data;
  assert.equal(data.models.size, 1);
  assert.deepEqual(data.nodes[1].t, [72, 2, 33]);
  await page.click("#reset");
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
  const handle = await page
    .locator("#world-gizmo g.world-axes > g")
    .first()
    .locator("circle")
    .boundingBox();
  await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
  await page.mouse.down();
  await page.mouse.move(handle.x + 50, handle.y + 20, { steps: 5 });
  await page.mouse.up();
  const moved = (await save(page)).data.nodes[1];
  assert.ok(moved.t[0] > 72, JSON.stringify({ handle, t: moved.t }));
  assert.equal(moved.t[1], 2);
  assert.equal(moved.t[2], 33);
  await page.click("#undo");
  await page.click("#select-objects");
  await page.click("#group");
  assert.equal(await rows.count(), 3);
  await page.click('[data-world="rotate"][data-axis="2"]');
  await openPanel(page, "layers");
  await page.click("#add-scene-layer");
  await page.click("#move-to-layer");
  const vox = await file(page, async () => {
    await openMenu(page, "export");
    await page.click("#export-scene");
  });
  data = decodeSceneVox(vox).data;
  assert.equal(data.nodes.filter((n) => !n.model).length, 1);
  assert.equal(data.nodes.filter((n) => n.model).length, 2);
  assert.equal(data.layers.length, 2);
  assert.equal(data.nodes.find((n) => !n.model).layer, 1);
  await openPanel(page, "tools");
  await page.click("#ungroup");
  assert.equal(await rows.count(), 2);
  await rows.first().locator(".object-title").click();
  if (!(await page.isVisible("#unlink"))) await page.click("#object-structure > summary");
  await page.click("#unlink");
  assert.equal((await save(page)).data.models.size, 2);
  await page.click("#enter-model");
  assert.equal(await page.getAttribute("body", "data-mode"), "model");
  await page.click("#add-layer");
  await mode(page, "world");
  const docs = [...(await save(page)).data.models.values()];
  assert.deepEqual(docs.map((d) => d.layers.length).sort(), [7, 8]);
});
test("turntable ZIP and traced sprite atlas restore mode, time, camera and project state", async (t) => {
  const page = await start(t, { width: 1080, height: 650 });
  await page.click("#timeline-toggle");
  const before = await save(page);
  await page.click("#frame-export");
  await page.selectOption("#seq-source", "orbit");
  await page.fill("#seq-count", "3");
  const bytes = await file(page, () => page.click('dialog button[value="start"]'));
  const images = Object.values(unzipSync(bytes));
  assert.equal(images.length, 3);
  assert.notDeepEqual(images[0], images[1]);
  assert.deepEqual((await save(page)).view, before.view);
  await mode(page, "render");
  await openPanel(page, "palette");
  await page.waitForSelector("#rt-type");
  await openPanel(page, "tools");
  await page.evaluate(() => {
    for (const [name, value] of Object.entries({
      sizeMode: "custom",
      width: 112,
      height: 80,
      samples: 3,
    })) {
      const el = document.querySelector("#rt-" + name);
      el.value = value;
      el.dispatchEvent(new Event("change", { bubbles: true }));
    }
  });
  await page.waitForFunction(() => document.querySelector("#render-panel").dataset.samples === "3");
  await page.click("#frame-export");
  await page.selectOption("#seq-type", "atlas");
  await page.fill("#seq-end", "1");
  await page.fill("#seq-samples", "2");
  const png = await file(page, () => page.click('dialog button[value="start"]'));
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [224, 80]);
  assert.equal(await page.getAttribute("body", "data-mode"), "render");
  assert.equal(await page.inputValue("#frame-current"), "0");
});
test("cancelling a save or failing a write leaves edits and open project intact", async (t) => {
  const page = await start(t);
  await page.click("#add-layer");
  await page.evaluate(() =>
    Object.defineProperty(window, "showSaveFilePicker", {
      configurable: true,
      value: async () => {
        throw new DOMException("cancelled", "AbortError");
      },
    }),
  );
  await page.click("#file-button");
  await page.click("#new");
  await page.click("button[value=create]");
  await page.click("button[value=save]");
  assert.equal(await page.textContent("#dirty"), "●");
  assert.equal(await page.locator(".layer-row").count(), 8);
  await page.evaluate(() =>
    Object.defineProperty(window, "showSaveFilePicker", {
      configurable: true,
      value: async () => ({
        name: "failed.vbox",
        createWritable: async () => ({
          async write() {
            throw new Error("disk full");
          },
          async close() {
            throw Error("unexpected close");
          },
          async abort() {
            window.didAbort = true;
          },
        }),
      }),
    }),
  );
  await page.click("#save");
  await page.waitForFunction(() => window.didAbort);
  assert.match(await page.textContent("#message"), /disk full/);
  assert.equal(await page.textContent("#dirty"), "●");
  assert.equal(await page.textContent("#filename"), "Маяк.vbox");
});
