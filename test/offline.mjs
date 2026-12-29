import { openMenu } from "./browser/menubar.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { encodeWorkspace } from "../src/io/project.ts";
import { initialData } from "../src/scene/graph.ts";
import { VoxelDocument } from "../src/model/document.ts";
import { VoxelVolume } from "../src/model/volume.ts";
import { launch } from "./browser/launch.js";
import { decodeSceneVox } from "../src/io/vox-scene.ts";

test("standalone HTML works without network access, including workers, rendering, downloads and ledger", async (t) => {
  const browser = await launch(process.env.VOXELBOX_TEST_HARDWARE === "1");
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 }, offline: true });
  const errors = [],
    network = [];
  page.on("pageerror", (e) => {
    console.error(e.message);
    errors.push(e.message);
  });
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("request", (req) => {
    if (/^https?:/i.test(req.url())) network.push(req.url());
  });
  page.setDefaultTimeout(12000);
  await page.goto(new URL("../out/Voxelbox.html", import.meta.url).href);
  await page.waitForSelector("#layer-list .layer-row");
  assert.equal((await page.textContent("#count")).replace(/\D/g, ""), "40129");
  await page.keyboard.press("g");
  assert.ok(await page.isVisible("#depth"));
  await page.keyboard.press("v");
  await page.click('button[data-panel="palette"]');
  await page.waitForSelector("#swatches .chip");
  assert.equal(await page.locator("#swatches .chip").count(), 255);
  await page.click('button[data-panel="tools"]');
  const wait = page.waitForEvent("download");
  await openMenu(page, "export");
  await page.click("#export-scene");
  const scene = decodeSceneVox(await readFile(await (await wait).path()));
  assert.equal(scene.data.models.values().next().value.visibleVolume.count, 40129);
  await page.click("#file-button");
  await page.click("#projects");
  await page.waitForSelector("#projects-dialog[open]:not([aria-busy])");
  await page.click("#pr-close");
  const model = new VoxelDocument();
  model.layers[0].volume.set(1, 2, 3, 12);
  const prepared = encodeWorkspace(initialData(model, "Метка"));
  await openMenu(page, "import");
  await page.click("#import-scene");
  await page.setInputFiles("#scene-file", {
    name: "marker.vbox",
    mimeType: "application/octet-stream",
    buffer: Buffer.from(prepared),
  });
  await page.waitForSelector("#scene-options");
  await page.click("#import-scene-dialog [type=submit]");
  await page.waitForSelector("#import-scene-dialog", { state: "hidden" });
  assert.equal((await page.textContent("#count")).replace(/\D/g, ""), "40130");
  await page.click("#undo");
  await page.click("#modes [data-mode=model]");
  assert.equal((await page.textContent("#count")).replace(/\D/g, ""), "40129");
  // A local blob worker must also work when the entire HTML is on disk.
  const volume = new VoxelVolume([80, 80, 80]);
  for (let x = 0; x < 80; x++)
    for (let y = 0; y < 80; y++) for (let z = 0; z < 80; z++) volume.set(x, y, z, 7);
  const packed = encodeWorkspace(initialData(new VoxelDocument(volume)));
  assert.ok(packed.byteLength > 512 * 1024);
  await page.setInputFiles("#input", {
    name: "big.vbox",
    mimeType: "application/octet-stream",
    buffer: Buffer.from(packed),
  });
  await page.waitForFunction(() => document.querySelector("#filename").textContent === "big.vbox");
  assert.equal((await page.textContent("#count")).replace(/\D/g, ""), "512000");
  await page.setInputFiles("#mesh-files", {
    name: "square.obj",
    mimeType: "text/plain",
    buffer: Buffer.from("v 0 0 0\nv 1 0 0\nv 1 1 0\nv 0 1 0\nf 1 2 3 4"),
  });
  await page.fill("#exchange-size", "8");
  await page.click("#exchange-submit");
  await page.waitForFunction(
    () =>
      document.querySelector("#count").textContent === "64" ||
      document.getElementById("exchange-error").textContent ||
      !document.getElementById("exchange-dialog").open,
  );
  assert.equal(
    await page.textContent("#count"),
    "64",
    JSON.stringify({
      message: await page.textContent("#message"),
      error: await page.textContent("#exchange-error"),
      errors,
      network,
    }),
  );
  await page.click('button[data-panel="edit"]');
  await page.click("#fx-generators summary");
  await page.selectOption("#fx-generator", "checker");
  await page.click('[data-fx="generate"]');
  await page.waitForSelector("#fx-stop", { state: "hidden" });
  await page.click("#modes [data-mode=render]");
  await page.waitForSelector("#rt-save");
  await page.waitForFunction(() => +document.querySelector("#render-panel").dataset.samples >= 1);
  await page.getByRole("button", { name: "Световые схемы" }).click();
  await page.getByRole("menuitem", { name: "Закат" }).click();
  await page.waitForFunction(() => document.getElementById("rt-sunYaw").value === "-155");
  await page.press("#rt-sun-direction", "ArrowUp");
  assert.equal(await page.inputValue("#rt-sunPitch"), "20");
  await page.click('button[data-panel="palette"]');
  await page.waitForSelector("#rt-type");
  await page.click("#modes [data-mode=model]");
  assert.equal(await page.isVisible("#render-canvas"), false);
  await page.goto(new URL("../out/History.html", import.meta.url).href);
  await page.waitForSelector("#chart .node");
  assert.equal(await page.textContent("#task"), "BR-02");
  await page.goto(new URL("../out/Comparison.html", import.meta.url).href);
  await page.waitForFunction(() => document.querySelector("#mae").textContent !== "—");
  assert.equal(await page.textContent("#size"), "960 × 800");
  async function compareWithinTolerance() {
    const mae = parseFloat((await page.textContent("#mae")).replace(",", "."));
    const value = Number(await page.getAttribute("#percent", "data-value"));
    assert.ok(value >= 0 && value <= 5);
    assert.ok(Math.abs(value - (100 * mae) / 255) < 0.002);
    assert.match(await page.textContent("#tolerance"), /В пределах допуска 5 %/);
  }
  await compareWithinTolerance();
  const initial = await page.textContent("#mae");
  await page.click("button[data-camera=perspective]");
  await page.waitForSelector('#picture[aria-busy="false"]');
  assert.equal(await page.textContent("#slot"), "Слот 2 · 26°");
  await compareWithinTolerance();
  assert.notEqual(await page.textContent("#mae"), initial);
  await page.click("button[data-camera=ortho]");
  await page.waitForSelector('#picture[aria-busy="false"]');
  assert.equal(await page.textContent("#mae"), initial);
  await page.click("#samples");
  const measured = [];
  for (const id of ["flat", "metal", "glass", "emit", "optics", "glazing", "glazing256"]) {
    await page.selectOption("#variant", id);
    await page.waitForFunction(
      (name) =>
        location.hash === "#" + name &&
        document.querySelector("#picture").getAttribute("aria-busy") === "false" &&
        document.querySelector("#editor").src ===
          document.querySelector("#variant").selectedOptions[0].dataset.second,
      id,
    );
    assert.equal(await page.textContent("#size"), "960 × 800");
    assert.equal(await page.textContent("#spp"), id === "glazing256" ? "256" : "64");
    assert.equal(await page.textContent("#error"), "");
    const value = Number(await page.getAttribute("#percent", "data-value"));
    assert.ok(Number.isFinite(value) && value > 0);
    assert.ok(value <= 5, id + " exceeds the 5% tolerance: " + value);
    assert.equal(
      await page.locator("#tolerance").evaluate((el) => el.classList.contains("over")),
      value > 5,
    );
    assert.match(
      await page.textContent("#tolerance"),
      value > 5 ? /Превышен допуск/ : /В пределах допуска/,
    );
    measured.push([id, value.toFixed(3)]);
  }
  // The viewer must report any overrun truthfully. A measured gap is not
  // a new visual target for a future renderer.
  t.diagnostic(JSON.stringify(measured));
  await page.locator("details summary").click();
  const file = page.waitForEvent("download");
  await page.click("#source");
  const sample = await file;
  assert.equal(sample.suggestedFilename(), "GlazingSaved.vox");
  assert.deepEqual(
    await readFile(await sample.path()),
    await readFile(new URL("../out/GlazingSaved.vox", import.meta.url)),
  );
  await page.click("#harbor");
  await page.waitForFunction((value) => document.querySelector("#mae").textContent === value, initial);
  await page.click('button[data-view="diff"]');
  assert.equal(await page.isVisible("#diff"), true);
  await page.click('button[data-view="split"]');
  await page.locator("#wipe").fill("25");
  assert.equal(
    await page.locator("#picture").evaluate((el) => el.style.getPropertyValue("--split")),
    "25%",
  );
  for (const [width, height] of [
    [1440, 900],
    [320, 640],
  ]) {
    await page.setViewportSize({ width, height });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (process.env.VOXELBOX_COMPARE_PREVIEW)
      await page.screenshot({ path: process.env.VOXELBOX_COMPARE_PREVIEW + width + ".png" });
  }
  assert.deepEqual(errors, []);
  assert.deepEqual(network, []);
});
