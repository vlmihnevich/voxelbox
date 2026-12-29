import { test } from "node:test";
import assert from "node:assert/strict";
import { editor } from "./launch.js";

const idle = (page) =>
  page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
test("the material inspector shows one colour reference and the visible preset grid fits", async (t) => {
  const { page, errors } = await editor(t, { width: 1600, height: 1000 });
  await page.waitForSelector(".layer-row.active");
  await page.click("#modes [data-mode=render]");
  await page.waitForSelector("#rt-save");
  assert.equal(await page.getAttribute("#rt-save", "aria-label"), "Скачать PNG");
  await page.click("#material-tab");
  await page.selectOption("#rt-type", "emit");
  for (const [width, height] of [
    [1600, 1000],
    [1440, 900],
    [1280, 720],
    [1024, 600],
    [390, 844],
    [320, 640],
  ]) {
    await page.setViewportSize({ width, height });
    await page.locator("#inspector-right").evaluate((el) => (el.scrollTop = 0));
    await idle(page);
    if (process.env.MATERIAL_LAYOUT)
      await page.screenshot({ path: process.env.MATERIAL_LAYOUT + "-" + width + ".png" });
    const stats = await page.evaluate(() => {
      const rect = (id) => document.querySelector(id).getBoundingClientRect();
      const dock = rect("#inspector-right"),
        panel = rect("#material-panel"),
        value = rect("#color-code");
      return {
        bottom: rect("#material-panel .rt-presets button:last-child").bottom,
        edge: dock.bottom,
        visible: value.y < dock.bottom && value.bottom > dock.top,
        badge: rect("#material-panel .rt-index").width > 0,
        sectionTop: panel.top,
        labelBottom: rect("#rt-type").bottom,
        excess:
          document.querySelector("#inspector-right").scrollWidth -
          document.querySelector("#inspector-right").clientWidth,
        labelWidth: rect("#rt-type").width,
      };
    });
    if (width >= 1440) assert.ok(stats.bottom <= stats.edge, JSON.stringify({ width, ...stats }));
    if (width >= 1024) assert.equal(stats.visible, !stats.badge);
    assert.ok(stats.excess <= 1, JSON.stringify({ width, ...stats }));
    assert.ok(stats.labelWidth >= 91, JSON.stringify({ width, ...stats }));
    if (width === 320) {
      await page.click("#rt-all-materials");
      await page.click(".rt-index");
      await idle(page);
      assert.ok(await page.locator("#color-code").isVisible());
      assert.ok(await page.isVisible("#material-scope-badge"));
      assert.ok(await page.isHidden("#quick-color"));
      assert.ok(
        await page.locator("#material-tab").evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      );
      assert.ok(
        await page.locator(".panel-switch").evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      );
      await page.click("#rt-all-materials");
      assert.ok(await page.isHidden("#material-scope-badge"));
      assert.ok(await page.isVisible("#quick-color"));
    }
  }
  assert.deepEqual(errors, []);
});
