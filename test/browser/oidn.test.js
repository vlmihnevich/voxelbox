import assert from "node:assert/strict";
import test from "node:test";
import { editor } from "./launch.js";

test("WebGPU is optional, the default trace loads no OIDN, and refusing OIDN leaves undo intact", async (t) => {
  const { page, errors } = await editor(t);
  const loaded = () =>
    page.evaluate(() =>
      performance
        .getEntriesByType("resource")
        .map((r) => r.name)
        .filter((url) => /oidn|\.tza/.test(url)),
    );
  await page.evaluate(() =>
    Object.defineProperty(navigator, "gpu", { value: undefined, configurable: true }),
  );
  assert.deepEqual(await loaded(), []);
  await page.click('#modes [data-mode="render"]');
  await page.waitForSelector("#rt-save");
  await page.evaluate(() => {
    for (const [name, value] of Object.entries({
      sizeMode: "custom",
      width: 144,
      height: 94,
      samples: 3,
      denoise: 0,
    })) {
      const node = document.getElementById("rt-" + name);
      node.value = value;
      node.dispatchEvent(new Event("change", { bubbles: true }));
    }
  });
  await page.waitForFunction(() => document.querySelector("#render-panel").dataset.samples === "3");
  await page.locator("#render-panel").getByRole("button", { name: "Эффекты" }).click();
  assert.deepEqual(await loaded(), []);
  await page.click("#rt-oidn");
  await page.waitForFunction(() =>
    document.querySelector("#rt-oidn-hint").textContent.includes("WebGPU"),
  );
  assert.equal(await page.isChecked("#rt-oidn"), false);
  assert.equal(await page.getAttribute("#render-panel", "data-samples"), "3");
  assert.deepEqual(await loaded(), []);
  const save = page.waitForEvent("download");
  await page.click("#rt-save");
  assert.match((await save).suggestedFilename(), /\.png$/);
  await page.click("#undo");
  await page.waitForFunction(() => document.getElementById("rt-denoise").value === "0.45");
  assert.equal(await page.inputValue("#rt-denoise"), "0.45");
  assert.deepEqual(errors, []);
});
