// Explicit Metal/WebGPU acceptance, separate from the SwiftShader suite.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { editor, launch, preferRussian } from "./browser/launch.js";

async function instance(t, offline) {
  if (!offline) return editor(t, { hardware: true });
  const browser = await launch(true);
  t.after(() => browser.close());
  const page = await browser.newPage({ offline: true, viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("request", (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url());
  });
  await preferRussian(page);
  await page.goto(new URL("../out/Voxelbox.html", import.meta.url).href);
  return { page, errors };
}

for (const offline of [false, true])
  test(
    "F1 can activate, export and turn off OIDN without changing the project · " +
      (offline ? "standalone" : "local server"),
    async (t) => {
      const { page, errors } = await instance(t, offline);
      const calls = [];
      page.on("request", (req) => calls.push(req.url()));
      await page.waitForSelector(".layer-row.active");
      await page.focus("#viewport");
      await page.keyboard.press("F1");
      const run = async (cmd) => {
        const input = page.locator("#command-console input");
        await input.fill(cmd);
        await input.press("Enter");
        await page.waitForFunction(
          () => !document.querySelector("#command-console form button").disabled,
          null,
          { timeout: 45000 },
        );
        const line = page.locator("#command-console [role=log] p").last();
        assert.equal(await line.getAttribute("class"), "command-out", await line.textContent());
        return line.textContent();
      };
      await run("set pt_image 168 128 | set pt_spp 3 | render denoise 0");
      await run("set pt_mode 1");
      await page.waitForSelector('#render-panel[data-samples="3"]');
      assert.ok(!calls.some((name) => name.includes("oidn") || name.endsWith(".tza")));
      const history = await page.textContent("#dirty");
      assert.match(await run("denoise exec intel_oidn"), /WebGPU/);
      await page.waitForSelector('#render-panel[data-oidn="ready"]', { timeout: 45000 });
      assert.ok(await page.isChecked("#rt-oidn"));
      if (!offline) assert.equal(calls.filter((name) => name.endsWith(".tza")).length, 1);
      const download = page.waitForEvent("download");
      await run("denoise save");
      const png = await readFile(await (await download).path());
      assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [168, 128]);
      await run("denoise close");
      assert.equal(await page.isChecked("#rt-oidn"), false);
      assert.match(await run("render denoise"), /denoise 0$/);
      assert.equal(await page.textContent("#dirty"), history);
      await run("undo");
      assert.equal(await page.textContent("#dirty"), "");
      assert.deepEqual(errors, []);
    },
  );
