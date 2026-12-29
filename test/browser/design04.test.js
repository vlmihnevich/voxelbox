import test from "node:test";
import assert from "node:assert/strict";
import { editor } from "./launch.js";
import { openPanel } from "./panels.js";

// Playwright normally scrolls before clicking. Check targets in the actual
// visible rectangle first, including the bottom edge of each control.
async function reachable(page, ...selectors) {
  const failures = await page.evaluate((selectors) => {
    return selectors.filter((selector) => {
      const el = document.querySelector(selector);
      const r = el?.getBoundingClientRect();
      return (
        !r?.width ||
        ![r.top + 3, r.bottom - 3].every((y) =>
          el.contains(document.elementFromPoint(r.left + r.width / 2, y)),
        )
      );
    });
  }, selectors);
  assert.deepEqual(failures, []);
}

test("changing brush, mask and placement keeps the layer stack and canvas fixed", async (t) => {
  const { page, errors } = await editor(t);
  await page.waitForSelector(".layer-row.active");
  for (const [width, height, rows] of [
    [1024, 600, 3],
    [1280, 720, 5],
    [1440, 900, 7],
    [1600, 1000, 7],
  ]) {
    await page.setViewportSize({ width, height });
    await page.keyboard.press("a");
    await page.keyboard.press("v");
    // Row height is fitted by ResizeObserver on the next layout pass.
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    );
    const stage = await page.locator("#viewport").boundingBox();
    const layers = await page.locator("#layer-list").boundingBox();
    async function inspect(...selectors) {
      assert.deepEqual(await page.locator("#viewport").boundingBox(), stage);
      assert.deepEqual(await page.locator("#layer-list").boundingBox(), layers);
      await reachable(
        page,
        ...selectors,
        "#paint-layer",
        "#add-layer",
        "#layer-list .layer-row:nth-child(" + rows + ") .layer-select",
        "#quick-swatches button:first-child",
        "#quick-swatches button[title]:nth-child(40)",
      );
    }
    await inspect("#radius", "[data-tip=round]", "#brush-more summary");
    await page.keyboard.press("g");
    await inspect("#depth", "[data-mirror=x]", "[data-mirror=z]", "#brush-more summary");
    await page.click("#select-layer");
    await inspect("#selection-more", "[data-action=move]", "[data-action=fill]");
    await page.click("#selection-more");
    await reachable(page, "[data-action=copy]", "[data-action=paint]");
    await page.click("#selection-more");
    await page.click("[data-action=move]");
    assert.equal(await page.textContent('button[data-panel="tools"] span'), "Перенос");
    await inspect("#placement input", "[data-action=commit]", "[data-transform=flip][data-axis='2']");
    await page.keyboard.press("Escape");
    await page.click("[data-quick=duplicate]");
    assert.equal(await page.textContent('button[data-panel="tools"] span'), "Дубликат");
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    assert.ok(await page.isDisabled("#undo"));
  }
  assert.deepEqual(errors, []);
});

test("quick index, keyboard and phone palette share one active colour", async (t) => {
  const { page, errors } = await editor(t, { width: 1024, height: 600 });
  await page.waitForSelector(".layer-row.active");
  await page.fill("#index", "251");
  await page.press("#index", "Tab");
  assert.equal(await page.getAttribute('#quick-swatches button[tabindex="0"]', "data-index"), "251");
  for (const [width, height] of [
    [390, 844],
    [320, 640],
  ]) {
    await page.setViewportSize({ width, height });
    const stage = await page.locator("#viewport").boundingBox();
    await openPanel(page, "palette");
    await reachable(page, "#index", "#color-code");
    await page.locator('#swatches .chip[tabindex="0"]').press("ArrowLeft");
    assert.equal(await page.inputValue("#index"), width === 390 ? "250" : "249");
    await openPanel(page, "tools");
    await reachable(page, "[data-tip=cube]", "[data-tip=round]", "#radius");
    assert.deepEqual(await page.locator("#viewport").boundingBox(), stage);
    assert.ok(await page.isDisabled("#undo"));
  }
  assert.deepEqual(errors, []);
});

test("touch on a short phone keeps the last palette row and brush options in reach", async (t) => {
  const setup = await editor(t);
  const page = await setup.page
    .context()
    .browser()
    .newPage({
      viewport: { width: 320, height: 640 },
      isMobile: true,
      hasTouch: true,
    });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.setDefaultTimeout(8000);
  await page.goto(setup.page.url());
  await page.waitForSelector("#brush-more summary");
  const stage = await page.locator("#viewport").boundingBox();
  await reachable(page, "#brush-more summary", "[data-tip=round]");
  await page.tap("[data-tip=round]");
  assert.equal(await page.getAttribute("[data-tip=round]", "aria-pressed"), "true");
  await page.tap("#material-tab");
  await reachable(page, "#swatches .chip:last-child", "#index");
  await page.tap("#swatches .chip:last-child");
  assert.equal(await page.inputValue("#index"), "255");
  await page.tap("#panel-layers");
  await reachable(page, "#paint-layer", "#add-layer");
  assert.deepEqual(await page.locator("#viewport").boundingBox(), stage);
  assert.deepEqual(errors, []);
});
