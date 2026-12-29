import test from "node:test";
import assert from "node:assert/strict";
import { editor } from "./launch.js";
import { openPanel } from "./panels.js";

const mode = (page, name) => page.click("#modes [data-mode=" + name + "]");

async function topView(t) {
  const { page, errors } = await editor(t, { width: 1366, height: 768 });
  await page.click("#file-button");
  await page.click("#new");
  await page.click("button[value=create]");
  await page.click("#views");
  await page.click('[data-view="top"]');
  const { x, y, width, height } = await page.locator("#viewport").boundingBox();
  const scale = Math.min(width * 0.68, height * 0.76) / 32;
  const cell = (i, j) => [
    x + width / 2 + (i + 0.5 - 16) * scale,
    y + height / 2 - (j + 0.5 - 16) * scale,
  ];
  return { page, errors, cell };
}

test("Escape during a held Ctrl-drag cancels the preview and leaves the next stroke usable", async (t) => {
  const { page, errors, cell } = await topView(t);
  await page.mouse.click(...cell(12, 12));
  await page.keyboard.down("Control");
  await page.mouse.down();
  await page.mouse.move(...cell(16, 12), { steps: 3 });
  await page.keyboard.press("Escape");
  await page.mouse.move(...cell(18, 12));
  await page.mouse.up();
  await page.keyboard.up("Control");
  assert.deepEqual(errors, []);
  assert.equal(await page.locator("#selection-strip").isVisible(), false);
  await page.mouse.click(...cell(20, 12));
  assert.equal(await page.textContent("#count"), "2");
  await page.keyboard.press("Control+z");
  await page.keyboard.press("Control+z");
  assert.equal(await page.textContent("#count"), "0");
  assert.equal(await page.textContent("#dirty"), "");
});

test("undoing an object unlock also prevents edits through an already open model", async (t) => {
  const { page, errors, cell } = await topView(t);
  await mode(page, "world");
  const lock = page.locator("#objects .object-row button:last-child");
  await lock.click();
  assert.equal(await page.locator("#enter-model").isDisabled(), true);
  await lock.click();
  await page.click("#enter-model");
  await page.click("#undo");
  await page.mouse.click(...cell(16, 16));
  assert.deepEqual(errors, []);
  assert.equal(await page.textContent("#count"), "0");
  assert.equal(await page.locator("#redo").isEnabled(), true);
});

test("world show-all and sorting one layer are no-ops in an unchanged project", async (t) => {
  const { page, errors } = await editor(t);
  await mode(page, "world");
  await openPanel(page, "layers");
  for (const id of ["show-all", "scene-sort"]) {
    const button = page.locator("#" + id);
    if (await button.isEnabled()) await button.click();
    assert.equal(await page.textContent("#dirty"), "", id);
    assert.equal(await page.locator("#undo").isDisabled(), true, id);
  }
  assert.deepEqual(errors, []);
});
