import { test } from "node:test";
import assert from "node:assert/strict";
import { editor } from "./launch.js";
import { openPanel, layerOptions } from "./panels.js";

async function openWorkspace(t, size) {
  const { page, errors } = await editor(t, size);
  await page.waitForSelector("#swatches .chip:nth-child(255)", { state: "attached" });
  await page.waitForSelector("#layer-list .active", { state: "attached" });
  t.after(() => assert.deepEqual(errors, []));
  return page;
}

test("group recolour is atomic and a lock protects all selected layers", async (t) => {
  const page = await openWorkspace(t);
  const rows = page.locator("#layer-list .layer-row");
  const swatch = page.locator("#swatches .chip").nth(126);
  const sample = () =>
    page
      .locator("#layer-list .selected .sample")
      .evaluateAll((nodes) => nodes.map((n) => n.style.backgroundColor));
  await rows.nth(0).locator(".layer-select").click();
  await rows
    .nth(1)
    .locator(".layer-select")
    .click({ modifiers: ["Shift"] });
  const original = await sample();
  assert.equal(original.length, 2);
  await openPanel(page, "palette");
  await swatch.click();
  const color = await swatch.evaluate((s) => s.style.backgroundColor);
  await page.click("#paint-layer");
  assert.deepEqual(await sample(), [color, color]);
  await page.click("#undo");
  assert.deepEqual(await sample(), original);
  await rows.nth(0).locator(".lock").click();
  for (const selector of ["#paint-layer", "#remove-layer", "#merge-layer", "#lower"])
    assert.ok(await page.isDisabled(selector), selector);
  await rows.nth(0).locator(".lock").click();
  assert.ok(await page.isEnabled("#paint-layer"));
  await layerOptions(page);
  await page.click("#solo-layer");
  assert.equal(await page.locator('.eye[aria-pressed="true"]').count(), 1);
  await layerOptions(page);
  await page.click("#solo-layer");
  assert.ok((await page.locator('.eye[aria-pressed="true"]').count()) > 1);
});

test("placement preview, invalid position and cancellation do not write history", async (t) => {
  const page = await openWorkspace(t);
  const before = await page.textContent("#count");
  await page.click("#select-layer");
  assert.ok(await page.isHidden("#z-range"));
  await page.click('[data-quick="move"]');
  await page.waitForSelector("#manipulator");
  assert.equal(await page.inputValue("#transform-kind"), "move");
  assert.equal(await page.inputValue("#transform-values input"), "0");
  await page.keyboard.press("Escape");
  assert.ok(await page.isDisabled("#undo"));
  await page.click('[data-action="move"]');
  const x = page.locator("#placement input").first();
  await x.fill("-300");
  assert.ok(await page.isDisabled('[data-action="commit"]'));
  assert.ok(await page.isDisabled('[data-quick="commit"]'));
  await x.fill("0");
  await page.click('[data-transform="rotate"][data-axis="2"]');
  assert.ok(await page.isEnabled('[data-quick="commit"]'));
  assert.ok(await page.isEnabled('[data-action="commit"]'));
  assert.ok(await page.isHidden("#selection-strip"));
  await page.click('[data-action="cancel"]');
  assert.ok(await page.isHidden("#placement"));
  assert.ok(await page.isDisabled("#undo"));
  assert.equal(await page.textContent("#count"), before);
  await page.click('[data-action="move"]');
  await page.click("#focus-stage");
  await page.click('[data-quick="cancel"]');
  await page.click("#focus-stage");
  assert.ok(await page.isHidden("#placement"));
  assert.ok(await page.isDisabled("#undo"));
  assert.equal(await page.textContent("#count"), before);
  await page.click('[data-action="move"]');
  await x.fill("0");
  await x.press("Enter");
  assert.ok(await page.isHidden("#placement"));
  assert.ok(await page.isEnabled("#undo"));
  await page.click("#undo");
  assert.ok(await page.isDisabled("#undo"));
  assert.equal(await page.textContent("#count"), before);
});

test("palette, menu keyboard focus and mobile panel switching", async (t) => {
  const page = await openWorkspace(t, { width: 390, height: 844 });
  const rect = await page.locator("#viewport").boundingBox();
  await openPanel(page, "palette");
  const last = page.locator("#swatches .chip").last();
  await last.click();
  await last.press("ArrowLeft");
  assert.equal(await page.inputValue("#index"), "254");
  const before = await page.inputValue("#color");
  await page.click("#color-code");
  await page.fill("#hex-field", "fa9c1e");
  await page.press("#hex-field", "Enter");
  assert.equal(await page.inputValue("#color"), "#fa9c1e");
  await page.click("#undo");
  assert.equal(await page.inputValue("#color"), before);
  await openPanel(page, "layers");
  assert.deepEqual(await page.locator("#viewport").boundingBox(), rect);
  await page.click("#add-layer");
  await layerOptions(page);
  await page.fill("#layer-name", "Слой с пробелами");
  await page.press("#layer-name", "Enter");
  assert.equal(await page.textContent(".layer-row.active .name"), "Слой с пробелами");
  await openPanel(page, "tools");
  assert.deepEqual(await page.locator("#viewport").boundingBox(), rect);
  await page.click("#file-button");
  await page.keyboard.press("Escape");
  assert.ok(await page.isHidden("#file-menu"));
  assert.ok(await page.locator("#file-button").evaluate((b) => document.activeElement === b));
  for (const [width, height] of [
    [320, 640],
    [768, 600],
    [1024, 768],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height });
    assert.ok(
      await page.evaluate(
        () => document.body.scrollWidth <= innerWidth && document.body.scrollHeight <= innerHeight,
      ),
    );
  }
});

test("keyboard layout, search, conflicting bindings, persistence and reset", async (t) => {
  const page = await openWorkspace(t);
  await page.click("#help");
  await page.selectOption("#key-profile", "magic");
  assert.equal(await page.textContent('[data-tool="paint"] kbd'), "G");
  assert.equal(await page.textContent('[data-tool="add"] kbd'), "T");
  await page.click("#keys-edit");
  await page.fill("#key-search", "Покрасить");
  assert.equal(await page.locator("#binding-list p:visible").count(), 1);
  await page.click('[data-binding="paint"]');
  await page.keyboard.press("KeyT");
  assert.match(await page.textContent("#key-status"), /уже назначена/);
  await page.keyboard.press("KeyK");
  assert.match(await page.textContent("#key-status"), /зарезервирована/);
  assert.equal(await page.textContent('[data-tool="paint"] kbd'), "G");
  await page.keyboard.press("KeyQ");
  assert.equal(await page.textContent('[data-tool="paint"] kbd'), "Q");
  await page.keyboard.press("Escape");
  await page.keyboard.press("KeyQ");
  assert.equal(await page.getAttribute('[data-tool="paint"]', "aria-pressed"), "true");
  await page.reload();
  await page.waitForSelector("#layer-list .active");
  assert.equal(await page.textContent('[data-tool="paint"] kbd'), "Q");
  await page.click("#help");
  await page.click("#keys-edit");
  await page.click('[data-binding="paint"]');
  await page.keyboard.press("Backspace");
  assert.ok(await page.isHidden('[data-tool="paint"] kbd'));
  await page.click("#keys-reset");
  assert.equal(await page.textContent('[data-tool="paint"] kbd'), "G");
  await page.selectOption("#key-profile", "voxelbox");
  assert.equal(await page.textContent('[data-tool="paint"] kbd'), "P");
  await page.keyboard.press("Escape");
  assert.ok(await page.isDisabled("#undo"));
});
