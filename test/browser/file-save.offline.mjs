import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { launch, preferRussian } from "./launch.js";
import { VoxelDocument } from "../../src/model/document.ts";
import { VoxelVolume } from "../../src/model/volume.ts";
import { initialData } from "../../src/scene/graph.ts";
import { encodeWorkspace, decodeWorkspace } from "../../src/io/project.ts";

test("offline HTML encodes large VBOX via a local blob worker without contacting a server", async (t) => {
  const browser = await launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ offline: true });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (req) => {
    if (/^https?:/i.test(req.url())) errors.push(req.url());
  });
  page.setDefaultTimeout(10000);
  await preferRussian(page);
  await page.goto(new URL("../../out/Voxelbox.html", import.meta.url).href);
  await page.waitForSelector("#layer-list .active");
  const volume = new VoxelVolume([80, 80, 80]);
  for (let z = 0; z < 80; z++)
    for (let y = 0; y < 80; y++) for (let x = 0; x < 80; x++) volume.set(x, y, z, 7);
  const bytes = encodeWorkspace(initialData(new VoxelDocument(volume)));
  await page.setInputFiles("#input", {
    name: "Автономный.vbox",
    mimeType: "application/octet-stream",
    buffer: Buffer.from(bytes),
  });
  await page.waitForFunction(
    () => document.querySelector("#filename").textContent === "Автономный.vbox",
  );
  await page.evaluate(() => {
    Object.defineProperty(window, "showSaveFilePicker", { value: undefined, configurable: true });
    window.Worker = class extends Worker {
      constructor(url, options) {
        super(url, options);
        if (url.href === window.voxelboxResource("src/io/save-worker.ts"))
          this.addEventListener("message", ({ data }) => {
            window.workerResult = [url.protocol, data.bytes?.length];
          });
      }
    };
  });
  const pending = page.waitForEvent("download");
  await page.click("#save");
  const saved = await readFile(await (await pending).path());
  assert.deepEqual(await page.evaluate(() => window.workerResult), ["blob:", saved.length]);
  const { data, view } = decodeWorkspace(saved);
  assert.equal(data.models.get("m1").visibleVolume.count, 80 ** 3);
  assert.deepEqual(Buffer.from(encodeWorkspace(data, view)), saved);
  assert.deepEqual(errors, []);
});
