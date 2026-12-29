import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { unzipSync } from "three/examples/jsm/libs/fflate.module.js";
import { launch } from "./browser/launch.js";
import { projectPairs } from "./reference/paired-report.mjs";

test("offline action inspector replays each archived pair and downloads the measured VOX", async (t) => {
  const archive = await readFile(new URL("../parity/measurements.zip", import.meta.url));
  const files = unzipSync(archive);
  const { rows } = projectPairs(archive);
  const verification = await readFile(new URL("../parity/verification.zip", import.meta.url));
  const verified = projectPairs(verification, { verified: true });
  const freshFiles = unzipSync(verification);
  const browser = await launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ offline: true, viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (req) => {
    if (/^https?:/.test(req.url())) errors.push(req.url());
  });
  const open = async (id) => {
    await page.goto(new URL("../out/Actions.html#" + id, import.meta.url).href);
    await page.waitForSelector('[aria-current][data-id="' + id + '"]', {
      state: "attached",
      timeout: 4000,
    });
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    );
  };
  const preview = async (name) => {
    if (process.env.VOXELBOX_AUDIT_PREVIEW)
      await page.screenshot({ path: process.env.VOXELBOX_AUDIT_PREVIEW + name + ".png" });
  };
  await open("QGroupGroundKey");
  assert.equal(await page.textContent("#shape"), "0");
  await page.click("#before");
  await preview("ground");
  assert.equal(await page.locator("nav button").count(), rows.length);
  assert.equal(await page.textContent("#shape"), "208");
  const before = await Promise.all(["a", "b"].map((id) => page.locator("#" + id).screenshot()));
  const box = await page.locator("#a").boundingBox();
  await page.mouse.move(box.x + 100, box.y + 110);
  await page.mouse.down();
  await page.mouse.move(box.x + 184, box.y + 147, { steps: 8 });
  await page.mouse.up();
  for (const [i, id] of ["a", "b"].entries())
    assert.ok(!before[i].equals(await page.locator("#" + id).screenshot()));
  await page.click("#reset");
  await page.click("#differences");
  assert.ok(await page.isVisible("#legend"));
  await preview("difference");
  await page.click("#colors");
  await open("Esc");
  // Changing the hash preserves the deliberately selected edition.
  await page.click("#after");
  assert.match(await page.textContent("#count-b"), /^357 /);
  const latest = page.waitForEvent("download");
  await page.click("#file-b");
  assert.ok((await readFile(await (await latest).path())).equals(freshFiles["QA-13/replay2/esc.vox"]));
  await page.click("#before");
  assert.match(await page.textContent("#count-a"), /^357 /);
  assert.match(await page.textContent("#count-b"), /^0 /);
  await preview("esc");
  await page.keyboard.press("ArrowRight");
  await page.waitForSelector('[aria-current][data-id="Copies"]');
  assert.equal(await page.textContent("#tint"), "441");
  for (const [id, path] of [
    ["file-a", "QA-14/cpdirect.vox"],
    ["file-b", "QA-14/cpback.vox"],
    ["archive", ""],
  ]) {
    const event = page.waitForEvent("download");
    await page.click("#" + id);
    const bytes = await readFile(await (await event).path());
    assert.ok(bytes.equals(path ? files[path] : archive));
  }
  await page.selectOption("#filter", "diff");
  assert.equal(await page.locator("nav button").count(), rows.filter((r) => !r.delta.same).length);
  await page.fill("#search", "GAP-12");
  assert.equal(await page.locator("nav button").count(), 4);
  await page.click('[data-id="QOddColorSet"]');
  await page.waitForFunction(() => document.querySelector("#status").textContent.includes("отклонена"));
  await preview("palette");
  await page.fill("#search", "");
  await page.selectOption("#filter", "all");
  // Traverse from the actual list, including empty and palette-only results.
  for (const row of rows) {
    await page.locator('nav [data-id="' + row.id + '"]').evaluate((b) => b.click());
    await page.waitForSelector('[aria-current][data-id="' + row.id + '"]', {
      state: "attached",
      timeout: 3000,
    });
    assert.equal(await page.textContent("#shape"), String(row.delta.shape));
    assert.equal(await page.textContent("#tint"), String(row.delta.tint));
    assert.ok((await page.textContent("#count-b")).startsWith(row.b.points.length + " "));
    assert.equal(await page.getAttribute("#file-b", "title"), row.b.file);
  }
  await page.click("#after");
  for (const row of verified.rows) {
    await page.locator('nav [data-id="' + row.id + '"]').evaluate((b) => b.click());
    await page.waitForSelector('[aria-current][data-id="' + row.id + '"]', { state: "attached" });
    assert.equal(await page.textContent("#shape"), String(row.delta.shape));
    assert.equal(await page.textContent("#tint"), String(row.delta.tint));
    assert.equal(await page.textContent("#note"), row.note);
  }
  await open("QOddScale");
  await page.click("#more summary");
  await preview("scale");
  for (const [width, height] of [
    [1024, 720],
    [768, 680],
    [390, 844],
    [320, 640],
  ]) {
    await page.setViewportSize({ width, height });
    await open("QOverlapCutMarked");
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.ok(
      await page.evaluate(
        () =>
          document.querySelector("section").scrollWidth <=
          document.querySelector("section").clientWidth,
      ),
    );
    await preview(width);
  }
  assert.deepEqual(errors, []);
  t.diagnostic(rows.length + " pairs");
});
