import test from "node:test";
import assert from "node:assert/strict";
import { editor } from "./launch.js";

async function workspace(t, width, height) {
  const { page, errors } = await editor(t, { width, height });
  await page.waitForSelector("#layer-list .active", { state: "attached" });
  t.after(() => assert.deepEqual(errors, []));
  return page;
}

async function materials(page) {
  await page.click('#modes [data-mode="render"]');
  await page.click("#material-tab");
  await page.waitForSelector("#rt-type");
}

test("material samples keep their positions as the selected surface changes", async (t) => {
  const page = await workspace(t, 1440, 900);
  await materials(page);
  const samples = page.locator("#material-panel .rt-presets button");
  assert.equal(await samples.count(), 8);
  const tilePositions = await samples.evaluateAll((buttons) =>
    buttons.map((button) => getComputedStyle(button, "::before").backgroundPosition),
  );
  assert.equal(new Set(tilePositions).size, 8);
  const before = await samples.last().boundingBox();
  await samples.last().click();
  await page.waitForSelector('#material-panel .rt-presets button:last-child[aria-pressed="true"]');
  assert.equal(await page.inputValue("#rt-type"), "glass");
  assert.equal(await samples.last().getAttribute("aria-pressed"), "true");
  assert.deepEqual(await samples.last().boundingBox(), before);
  const library = page.locator(".rt-samples > summary");
  await library.click();
  assert.equal(await library.locator(".rt-summary").innerText(), "Стекло");
  await library.click();
  for (const [width, height] of [
    [1440, 900],
    [1280, 720],
  ]) {
    await page.setViewportSize({ width, height });
    const size = await page.locator("#inspector-right").evaluate((el) => ({
      overflowX: el.scrollWidth - el.clientWidth,
      overflowY: el.scrollHeight - el.clientHeight,
    }));
    assert.ok(size.overflowX <= 1 && size.overflowY <= 1, JSON.stringify({ width, ...size }));
  }
  assert.ok(await page.isVisible("#rt-ior"));
  assert.ok(await page.isHidden("#rt-density"));
  await page.locator(".rt-medium > summary").press("Enter");
  await page.waitForFunction(() => {
    const option = document.querySelector("#rt-density");
    return (
      option.getBoundingClientRect().bottom <=
      document.querySelector("#inspector-right").getBoundingClientRect().bottom
    );
  });
  await page.selectOption("#rt-medium", "scatter");
  await page.waitForSelector("#rt-phase");
  assert.ok(await page.isHidden("#rt-emission"));
  await page.selectOption("#rt-medium", "emit");
  await page.waitForSelector("#rt-emission");
  assert.ok(await page.isHidden("#rt-phase"));
});

test("palette and HSV fold independently in render without affecting the model workspace", async (t) => {
  const page = await workspace(t, 1280, 720);
  await materials(page);
  const colors = page.locator("#swatches .chip:visible");
  assert.equal(await colors.count(), 255);
  await colors.nth(22).click();
  await colors.nth(24).click({ modifiers: ["Shift"] });
  const warning = page.locator(".rt-material .rt-scope");
  // The material form synchronizes with the viewport on its next draw.
  await warning.filter({ hasText: "(3)" }).waitFor();
  await page.locator("#rt-palette-toggle").press("Space");
  assert.equal(await colors.count(), 0);
  assert.ok(await page.isVisible("#color-code"));
  assert.ok(await page.isVisible("#index"));
  assert.ok(await page.isHidden("#channel-h"));
  await page.locator("#rt-channels-toggle").press("Enter");
  assert.ok(await page.isVisible("#channel-h"));
  await page.click("#rt-all-materials");
  await warning.filter({ hasText: "255" }).waitFor();
  await page.click("#rt-all-materials");
  await warning.filter({ hasText: "(3)" }).waitFor();
  await page.click('#modes [data-mode="model"]');
  await page.click("#material-tab");
  assert.equal(await colors.count(), 255);
  assert.ok(await page.isVisible("#channel-h"));
  assert.equal(await page.locator("#rt-palette-toggle").count(), 0);
  assert.equal(await page.textContent("#dirty"), "");
  await materials(page);
  assert.ok(await page.isVisible("#channel-h"));
  assert.ok(await page.isHidden("#swatches"));
  await page.click("#rt-palette-toggle");
  assert.equal(await colors.count(), 255);
  assert.equal(await page.locator('#swatches [aria-pressed="true"]').count(), 3);
});

test("world keyboard disclosures bring their controls into a short viewport", async (t) => {
  const page = await workspace(t, 1024, 600);
  await page.click('#modes [data-mode="world"]');
  for (const id of ["object-structure", "world-tools", "world-boolean"]) {
    const summary = page.locator("#" + id + " > summary");
    await summary.press("Enter");
    await page.waitForFunction((id) => {
      const dock = document.getElementById("world-panel").getBoundingClientRect();
      const section = document.getElementById(id).getBoundingClientRect();
      return section.top >= dock.top - 1 && section.bottom <= dock.bottom + 1;
    }, id);
    assert.ok(await summary.evaluate((node) => node === document.activeElement));
    await summary.press("Space");
  }
  assert.equal(await page.textContent("#dirty"), "");
});

test("touch material badge reveals the first and last palette cells without another scroll", async (t) => {
  const root = await workspace(t, 1024, 600);
  const page = await root
    .context()
    .browser()
    .newPage({
      viewport: { width: 320, height: 640 },
      isMobile: true,
      hasTouch: true,
    });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(root.url());
  await page.waitForSelector("#layer-list .active", { state: "attached" });
  await page.tap('#modes [data-mode="render"]');
  await page.tap("#material-tab");
  await page.selectOption("#rt-type", "glass");
  await page.tap(".rt-samples > summary");
  await page.tap(".rt-index");
  for (const id of ["#swatches .chip:first-child", "#swatches .chip:last-child", "#index"]) {
    const reachable = await page.locator(id).evaluate((el) => {
      const bounds = el.getBoundingClientRect();
      return el.contains(
        document.elementFromPoint(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2),
      );
    });
    assert.ok(reachable, id);
  }
  await page.tap("#swatches .chip:last-child");
  assert.equal(await page.inputValue("#index"), "255");
  assert.deepEqual(errors, []);
});
