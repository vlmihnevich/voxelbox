import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { editor } from "./launch.js";
import { openPanel } from "./panels.js";

test("editor-only window capture contains the renderer and UI without screen permissions", async (t) => {
  const { page, errors } = await editor(t, { width: 1280, height: 820 });
  await openPanel(page, "palette");
  await page.waitForSelector("#swatches .chip");
  await openPanel(page, "tools");
  await page.waitForSelector("#quick-swatches button");
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
  const dl = page.waitForEvent("download", { timeout: 5500 });
  await page.keyboard.press("Control+6");
  const output = await dl.catch(async (e) => {
    throw Error(e.message + " " + (await page.textContent("#message")));
  });
  const bytes = await readFile(await output.path());
  assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], [1280, 820]);
  assert.ok(bytes.length > 80000, bytes.length);
  if (process.env.VOXELBOX_WINDOW_OUTPUT) await output.saveAs(process.env.VOXELBOX_WINDOW_OUTPUT);
  assert.deepEqual(errors, []);
});
