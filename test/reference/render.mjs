import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import { editor } from "../browser/launch.js";

// Use the actual file dialog, slot recall, rendering controls and PNG output.
// No image resampling or external color adjustment is performed.
export async function openReference(page, bytes, slot = 0) {
  await page.waitForSelector(".layer-row");
  await page.setInputFiles("#input", {
    name: "Comparison.vox",
    buffer: bytes,
    mimeType: "application/octet-stream",
  });
  await page.click('dialog[open] button[value="open"]');
  await page.waitForFunction(
    () => document.querySelector("#filename").textContent === "Comparison.vbox",
  );
  await page.focus("#viewport");
  await page.keyboard.press(slot ? "Numpad" + slot : "8");
  assert.match(await page.textContent("#message"), /Ракурс восстановлен/);
  await page.keyboard.press("F2");
  await page.waitForFunction(() => Number(document.querySelector("#rt-samples")?.value) > 0);
}

export async function imageFromEditor(page, width, height, samples, settings = {}) {
  await page.evaluate(
    (values) => {
      for (const [key, value] of Object.entries(values)) {
        const input = document.getElementById("rt-" + key);
        if (!input) throw Error("Missing field " + key);
        if (typeof value === "boolean") input.checked = value;
        else input.value = value;
        input.dispatchEvent(new Event("change", { bubbles: true }));
      }
      return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    },
    { sizeMode: "custom", width, height, ...settings, samples },
  );
  await page.waitForFunction(
    ([w, h, n]) => {
      const panel = document.querySelector("#render-panel"),
        canvas = document.querySelector("#render-canvas");
      return canvas.width === w && canvas.height === h && Number(panel.dataset.samples) === n;
    },
    [width, height, samples],
    { timeout: 90000 },
  );
  const pending = page.waitForEvent("download");
  await page.click("#rt-save");
  const file = await pending;
  const pixels = await readFile(await file.path());
  assert.deepEqual([pixels.readUInt32BE(16), pixels.readUInt32BE(20)], [width, height]);
  return file;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const cleanup = [];
  const { page, errors } = await editor(
    { after: (fn) => cleanup.unshift(fn) },
    { hardware: !process.argv.includes("--software") },
  );
  try {
    const source = await readFile(new URL("../../out/Harbor-Resaved.vox", import.meta.url));
    await openReference(page, source);
    for (const [slot, name] of ["Harbor", "Perspective"].entries()) {
      if (slot) {
        await page.keyboard.press("F2");
        await page.waitForSelector("body[data-mode=world]");
        await page.focus("#viewport");
        await page.keyboard.press("Numpad" + slot);
        assert.match(await page.textContent("#message"), /Ракурс восстановлен/);
        await page.keyboard.press("F2");
        await page.waitForSelector("body[data-mode=render]");
      }
      const file = await imageFromEditor(page, 960, 800, 64, { denoise: 0 });
      await file.saveAs(fileURLToPath(new URL("../../out/" + name + "-Voxelbox.png", import.meta.url)));
    }
    assert.deepEqual(errors, []);
  } finally {
    for (const close of cleanup) await close();
  }
}
