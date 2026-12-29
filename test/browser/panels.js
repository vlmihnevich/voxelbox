import assert from "node:assert/strict";

// A tool or mode change may already have opened the requested panel.
export async function openPanel(page, name) {
  const tab = page.locator('button[data-panel="' + name + '"]');
  await tab.waitFor({ state: "visible" });
  if ((await tab.getAttribute("aria-pressed")) !== "true") await tab.click();
  assert.equal(await tab.getAttribute("aria-pressed"), "true", name);
  assert.equal(await page.getAttribute("main", "data-panel"), name);
}

export async function layerOptions(page) {
  if (!(await page.isVisible("#layer-name"))) await page.click("#layer-more");
  await page.waitForSelector("#layer-name");
}
