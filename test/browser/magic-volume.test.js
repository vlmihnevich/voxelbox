import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { unzipSync } from "three/examples/jsm/libs/fflate.module.js";
import { editor } from "./launch.js";
import { openPanel } from "./panels.js";
import { openMenu } from "./menubar.js";
import { staticView } from "../reference/observed.mjs";

test("the volume inspector and filter worker follow the active profile exactly like F1", async (t) => {
  const files = unzipSync(await readFile(new URL("../../parity/measurements.zip", import.meta.url)));
  const { page, errors } = await editor(t);
  await page.waitForSelector(".layer-row.active");
  await page.setInputFiles("#input", {
    name: "G.vox",
    mimeType: "application/octet-stream",
    buffer: Buffer.from(files["REF-06/QOdd.vox"]),
  });
  await page.waitForFunction(
    () =>
      document.querySelector("#filename").textContent === "G.vbox" ||
      document.querySelector('dialog[open] button[value="open"]'),
  );
  if (await page.isVisible('dialog[open] button[value="open"]'))
    await page.click('dialog[open] button[value="open"]');
  await page.waitForFunction(() => document.getElementById("filename").textContent === "G.vbox");
  if ((await page.getAttribute("body", "data-mode")) !== "model")
    await page.click('#modes [data-mode="model"]');
  await page.fill("#index", "79");
  await page.press("#index", "Enter");
  await openPanel(page, "edit");
  if (await page.isHidden("#transform-axes")) await page.click("#transform-toggle");
  async function verify(reference) {
    const expected = staticView(files["REF-06/" + reference + ".vox"], false);
    await page.waitForFunction(
      (n) => +document.querySelector("#count").textContent === n,
      expected.cells.size,
    );
    await openMenu(page, "export");
    const event = page.waitForEvent("download");
    await page.click("#export-scene");
    const saved = staticView(await readFile(await (await event).path()), false);
    assert.deepEqual(saved.cells, expected.cells, reference);
    await page.click("#undo");
    await page.waitForFunction(() => document.querySelector("#count").textContent === "30");
  }
  for (const [profile, side] of [
    ["magic", "M"],
    ["voxelbox", "V"],
  ]) {
    await page.click("#help");
    await page.selectOption("#key-profile", profile);
    await page.keyboard.press("Escape");
    await page.click("#volume-tools > summary");
    await page.click('[data-form="cone"]');
    await verify(side + "QOddCone");
    await page.click('[data-form="full"]');
    await verify(side + "QOddFull");
    await page.click("#volume-tools > summary");
    await page.click("#fx-filters > summary");
    await page.selectOption("#fx-filter", "dilate");
    await page.click('[data-fx="filter"]');
    await verify(side + "QOddDilate");
    await page.click("#fx-filters > summary");
  }
  assert.deepEqual(errors, []);
});
