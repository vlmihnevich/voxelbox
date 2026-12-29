import { test } from "node:test";
import assert from "node:assert/strict";
import { editor } from "./launch.js";
import { openPanel } from "./panels.js";

async function setup(t) {
  const { page, errors } = await editor(t);
  await openPanel(page, "palette");
  t.after(() => assert.deepEqual(errors, []));
  return page;
}

const active = (page) => page.evaluate(() => document.activeElement.id);
const selection = (page) => page.locator('#swatches [aria-pressed="true"]').count();

test("palette menu navigation skips unavailable items, returns focus and isolates palette shortcuts", async (t) => {
  const page = await setup(t);
  const key = (name) => page.keyboard.press(name);
  await page.focus("#pal-more");
  await key("ArrowDown");
  assert.equal(await active(page), "pal-all");
  await key("ArrowUp");
  assert.equal(await active(page), "pal-presets-button");
  await key("ArrowRight");
  assert.ok(
    await page.locator("#pal-presets .pal-back").evaluate((el) => el === document.activeElement),
  );
  await key("ArrowLeft");
  assert.equal(await active(page), "pal-presets-button");
  await key("Home");
  for (let i = 0; i < 5; i++) await key("ArrowDown");
  assert.equal(await active(page), "pal-select");
  await key("ArrowDown");
  assert.equal(await active(page), "pal-copy");
  await key("ArrowDown");
  assert.equal(await active(page), "pal-copy-hex");
  await key("Delete");
  assert.ok(await page.isDisabled("#undo"));
  await key("Control+a");
  assert.equal(await selection(page), 255);
  assert.equal(await active(page), "pal-more");
  await key("Enter");
  await key("Meta+i");
  assert.equal(await selection(page), 1);
  await key("Enter");
  await key("Meta+c");
  assert.equal(await active(page), "pal-more");
  const chips = page.locator("#swatches .chip");
  const original = await page.inputValue("#color");
  await chips.nth(130).click();
  assert.notEqual(await page.inputValue("#color"), original);
  await page.click("#pal-more");
  await key("Control+v");
  assert.equal(await page.inputValue("#color"), original);
  await page.click("#pal-more");
  await key("End");
  await key("ArrowUp");
  await key("ArrowUp");
  await key("Enter");
  await key("Tab");
  assert.equal(await active(page), "pal-note");
  await page.keyboard.type("Draft");
  await key("Control+a");
  assert.equal(await active(page), "pal-note");
  assert.equal(await selection(page), 1);
  await key("Escape");
  assert.equal(await active(page), "pal-more");
  assert.equal(await page.inputValue("#pal-note"), "");
});

test("palette pages fit small viewports and preview presets without changing saved colours", async (t) => {
  const page = await setup(t);
  const original = await page.inputValue("#color");
  const popup = page.locator("#pal-menu");
  async function fits(width, height) {
    const r = await popup.boundingBox();
    assert.ok(
      r.x >= 7 && r.y >= 7 && r.x + r.width <= width - 7 && r.y + r.height <= height - 7,
      JSON.stringify(r),
    );
    assert.ok(await popup.evaluate((el) => el.scrollWidth === el.clientWidth));
  }
  for (const [width, height] of [
    [320, 570],
    [390, 740],
    [1280, 720],
  ]) {
    await page.setViewportSize({ width, height });
    await openPanel(page, "palette");
    await page.click("#pal-more");
    await fits(width, height);
    for (const group of ["notes", "files", "presets"]) {
      await page.click("#pal-" + group + "-button");
      await fits(width, height);
      if (group === "presets") {
        await page.selectOption("#pal-preset", "clay");
        const rgb = await page
          .locator("#pal-preset-preview")
          .evaluate((el) => Array.from(el.getContext("2d").getImageData(0, 0, 1, 1).data));
        assert.deepEqual(rgb, [75, 75, 75, 255]);
        assert.equal(await page.inputValue("#color"), original);
      }
      await page.click("#pal-" + group + " .pal-back");
      await fits(width, height);
      assert.equal(await active(page), "pal-" + group + "-button");
    }
    await page.keyboard.press("Escape");
  }
  assert.ok(await page.isDisabled("#undo"));
});
