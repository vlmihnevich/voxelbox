import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { editor } from "./launch.js";

test("the team ledger seeks, filters, traces previous events and exports the visible history prefix", async (t) => {
  const { page, errors } = await editor(t);
  await page.goto(new URL("parity/index.html#BR-02", page.url()).href);
  await page.waitForSelector("#chart .node");
  assert.equal(await page.textContent("#task"), "BR-02");
  const total = await page.inputValue("#cursor");
  const points = await page
    .locator("#chart .node")
    .evaluateAll((nodes) => nodes.map((n) => n.dataset.point));
  await page.click("#scope");
  assert.equal(await page.inputValue("#cursor"), "1");
  assert.equal(await page.getAttribute("#cursor", "max"), String(points.length));
  assert.match(await page.textContent("#current-event"), /^#24/);
  await page.click("#next");
  assert.equal(await page.textContent("#task"), "BR-02");
  assert.equal(await page.locator("#chart .node.active").getAttribute("data-point"), points[1]);
  await page.selectOption("#speed", "8");
  await page.click("#play");
  await page.waitForFunction(() => document.querySelector("#next").disabled);
  assert.equal(await page.locator("#chart .node.active").getAttribute("data-point"), points.at(-1));
  await page.click("#scope");
  assert.equal(await page.inputValue("#cursor"), total);
  await page.selectOption("#speed", "1");
  await page.click('#type-filter [value="issue"]');
  assert.ok((await page.locator("#events .evt").count()) > 0);
  await page.locator("#events .evt button").first().click();
  assert.equal(await page.locator("#events .evt.active").count(), 1);
  await page.locator("#chart .node").first().focus();
  await page.keyboard.press("Enter");
  assert.equal(await page.locator("#events .evt.active").getAttribute("data-row"), "24");
  await page.fill("#search", "IO-02");
  await page.locator("#tasks button[data-task=IO-02]").click();
  assert.equal(await page.textContent("#task"), "IO-02");
  await page.fill("#search", "");
  await page.locator("#cursor").fill("2");
  assert.equal(await page.locator("#tasks button").count(), 1);
  const dl = page.waitForEvent("download");
  await page.click("#export");
  const result = JSON.parse(await readFile(await (await dl).path(), "utf8"));
  assert.equal(result.length, 2);
  assert.equal(result[1].prev, 1);
  await page.click("#latest");
  await page.click("#play");
  await page.waitForFunction(() => Number(document.getElementById("cursor").value) > 1);
  await page.click("#play");
  await page.click("#latest");
  for (const width of [320, 390, 760, 1190, 1760]) {
    await page.setViewportSize({ width, height: 780 });
    const [content, area] = await page.evaluate(() => [
      document.body.scrollWidth,
      document.querySelector("#detail").getBoundingClientRect().width,
    ]);
    assert.ok(content <= width && area > 200, [content, area, width].join());
  }
  assert.deepEqual(errors, []);
});
