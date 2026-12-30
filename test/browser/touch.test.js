import { test } from "node:test";
import assert from "node:assert/strict";
import { editor, preferRussian } from "./launch.js";

test("touch taps, orbit, stroke, pointer cancellation and pinch on a narrow screen", async (t) => {
  // Reuse the standard test origin, then create a context with actual touch input.
  const setup = await editor(t);
  const browser = setup.page.context().browser();
  const url = setup.page.url();
  await setup.page.close();
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.setDefaultTimeout(8000);
  await preferRussian(page);
  await page.goto(url);
  await page.locator("#touch-draw").waitFor();
  const tap = (selector) => page.locator(selector).tap();
  const count = async (n) => assert.equal(await page.textContent("#count"), String(n));
  const session = await page.context().newCDPSession(page);
  const touch = (type, ...touchPoints) =>
    session.send("Input.dispatchTouchEvent", { type, touchPoints });
  const settle = () =>
    page.evaluate(
      () =>
        new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
    );
  const top = async () => {
    await tap("#views");
    await tap('#view-menu [data-view="top"]');
    await settle();
  };
  const visible = async () =>
    assert.ok(
      await page.evaluate(
        () =>
          document.body.scrollWidth <= innerWidth &&
          document.body.scrollHeight <= innerHeight &&
          visualViewport.scale === 1 &&
          scrollX === 0 &&
          scrollY === 0,
      ),
    );
  await tap("#file-button");
  await tap("#new");
  await tap('.vb-dialog button[value="create"]');
  await top();
  await count(0);
  await visible();
  const raster = page.locator("#viewport");
  const box = await raster.boundingBox();
  const k = Math.min(box.width * 0.68, box.height * 0.76) / 32;
  const cell = (x, y, id = 1) => ({
    id,
    x: box.x + box.width / 2 + (x + 0.5 - 16) * k,
    y: box.y + box.height / 2 - (y + 0.5 - 16) * k,
  });
  const tapAt = ({ x, y }) => page.touchscreen.tap(x, y);
  await tapAt(cell(12, 13));
  await count(1);
  await tap("#undo");
  await count(0);
  const axis = await page.innerHTML("#orientation");
  await touch("touchStart", cell(8, 11));
  await touch("touchMove", cell(21, 15));
  await touch("touchEnd");
  await settle();
  assert.notEqual(await page.innerHTML("#orientation"), axis);
  await count(0);
  assert.ok(await page.isDisabled("#undo"));
  await top();
  await tap("#touch-draw");
  assert.equal(await raster.getAttribute("data-touch-draw"), "true");
  const stroke = async (end) => {
    await touch("touchStart", cell(5, 13));
    await touch("touchMove", cell(12, 13));
    await touch("touchMove", cell(23, 13));
    await touch(end);
    await settle();
  };
  await stroke("touchCancel");
  await count(0);
  assert.ok(await page.isDisabled("#undo"));
  await stroke("touchEnd");
  await count(19);
  await tap("#undo");
  await count(0);
  assert.ok(await page.isDisabled("#undo"));
  // The first finger starts a stroke. Landing the second finger must roll it back.
  await touch("touchStart", cell(7, 17));
  await touch("touchMove", cell(11, 17));
  await touch("touchStart", cell(11, 17), cell(20, 17, 2));
  await touch("touchMove", cell(7, 17), cell(24, 17, 2));
  await touch("touchEnd");
  await settle();
  await visible();
  await count(0);
  assert.ok(await page.isDisabled("#undo"));
  await stroke("touchEnd");
  const zoomed = Number(await page.textContent("#count"));
  assert.ok(zoomed > 5 && zoomed < 16, "pinch should shorten the same screen-space stroke: " + zoomed);
  await tap("#undo");
  await count(0);
  for (const [width, height] of [
    [320, 640],
    [740, 390],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await settle();
    const area = await raster.boundingBox();
    await tap('button[data-panel="palette"]');
    await tap('#swatches .chip[value="37"]');
    assert.equal(await page.inputValue("#index"), "37");
    await tap('button[data-panel="layers"]');
    await tap("#add-layer");
    assert.equal(await page.locator("#layer-list .layer-row").count(), 2);
    await tap("#undo");
    await tap('button[data-panel="tools"]');
    assert.deepEqual(await raster.boundingBox(), area);
    await visible();
  }
  assert.deepEqual(errors, []);
});
