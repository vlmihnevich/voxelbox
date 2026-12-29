import test from "node:test";
import assert from "node:assert/strict";
import { editor } from "./launch.js";
import { openPanel } from "./panels.js";

async function world(t, size) {
  const { page, errors } = await editor(t, size);
  t.after(() => assert.deepEqual(errors, []));
  await page.click("#modes [data-mode=world]");
  return page;
}

async function checkMenu(menu) {
  const geometry = await menu.evaluate((el) => {
    const box = el.getBoundingClientRect();
    const items = [...el.querySelectorAll("button:not([hidden])")];
    return {
      inset: Math.min(box.top, box.left, innerHeight - box.bottom, innerWidth - box.right),
      overflow: el.scrollWidth - el.clientWidth,
      rows: items.map((item) => [item.clientHeight, item.scrollWidth - item.clientWidth]),
      keys: items.flatMap((item) =>
        [...item.querySelectorAll("kbd")].map((k) => k.getBoundingClientRect().right),
      ),
      scroll: el.scrollHeight - el.clientHeight,
    };
  });
  assert.ok(geometry.inset >= 7);
  assert.equal(geometry.overflow, 0);
  assert.ok(
    geometry.rows.every(([height, extra]) => height >= 32 && height <= 34 && !extra),
    JSON.stringify(geometry),
  );
  assert.ok(new Set(geometry.keys).size <= 1);
  return geometry;
}
const item = (menu, cmd) => menu.locator('[data-world-action="' + cmd + '"]');
const focused = (page) =>
  page.evaluate(() => document.activeElement.dataset.worldAction ?? document.activeElement.id);

test("World object menu keeps a snapshot independent and pastes a live reference", async (t) => {
  const page = await world(t);
  const menu = page.locator("#object-menu-popup");
  const open = () => page.click("#object-menu");
  await open();
  assert.equal(await menu.getAttribute("role"), "menu");
  assert.equal(await item(menu, "paste").isDisabled(), true);
  assert.equal(await item(menu, "collapse").isVisible(), false);
  await checkMenu(menu);
  await item(menu, "copy").click();
  await open();
  await item(menu, "paste").click();
  assert.equal(await page.locator("#objects .object-row").count(), 2);
  await open();
  assert.equal(await item(menu, "detach").isVisible(), false);
  await item(menu, "copy-link").click();
  await open();
  await item(menu, "paste").click();
  assert.equal(await page.locator("#objects .object-title small").filter({ hasText: "×2" }).count(), 2);
  await page.locator("#objects .chosen .object-title").click({ button: "right" });
  assert.match(await menu.locator(".world-menu-label").innerText(), /Связано · 2/);
  await item(menu, "detach").click();
  assert.equal(await page.locator("#objects .object-title small").filter({ hasText: "×2" }).count(), 0);
  await page.click("#undo");
  await open();
  assert.equal(await item(menu, "detach").isVisible(), true);
  await item(menu, "rename").click();
  await page.fill("#world-rename-name", "Восток");
  await page.fill("#world-rename-suffix", " 03");
  assert.equal(await page.textContent(".world-rename-form output"), "Восток 03");
  await page.click("dialog [value=rename]");
  assert.equal(await page.inputValue("#object-name"), "Восток 03");
});

test("A short world menu follows keys and scrolling without moving its object", async (t) => {
  const page = await world(t, { width: 1000, height: 476 });
  await page.click("#group");
  await page.fill("#object-name", "Длинное имя ".repeat(10));
  await page.press("#object-name", "Enter");
  const menu = page.locator("#object-menu-popup");
  await page.focus("#object-menu");
  await page.keyboard.press("ArrowDown");
  assert.equal(await focused(page), "rename");
  assert.ok((await checkMenu(menu)).scroll > 0);
  const position = () => page.locator("#world-xyz input").first().inputValue();
  const before = await position();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowDown");
  assert.equal(await position(), before);
  assert.equal(await focused(page), "paint");
  await page.keyboard.press("End");
  assert.equal(await focused(page), "expand-all");
  assert.ok(await menu.evaluate((el) => el.scrollTop > 0));
  await page.keyboard.press("Escape");
  assert.equal(await focused(page), "object-menu");
  await page.keyboard.press("Enter");
  assert.equal(await menu.evaluate((el) => el.scrollTop), 0);
  await page.keyboard.press("ArrowUp");
  assert.equal(await focused(page), "expand-all");
  await page.keyboard.press("Home");
  assert.equal(await focused(page), "rename");
  await page.keyboard.press("Tab");
  assert.equal(await menu.isVisible(), false);
});

test("Scene layer context menu targets the clicked layer, supports rename and toggling visibility", async (t) => {
  const page = await world(t);
  await openPanel(page, "layers");
  await page.click("#add-scene-layer");
  const menu = page.locator("#scene-layer-menu-popup"),
    open = () => page.click("#scene-layer-menu");
  await open();
  await checkMenu(menu);
  assert.equal(await item(menu, "paint").isDisabled(), true);
  await item(menu, "move").click();
  await open();
  assert.equal(await item(menu, "paint").isDisabled(), false);
  await item(menu, "rename").click();
  assert.equal(await focused(page), "scene-layer-name");
  await page.fill("#scene-layer-name", "Фонари");
  await page.press("#scene-layer-name", "Enter");
  await page.locator("#scene-layer-list .object-row").first().click({ button: "right" });
  assert.match(await menu.locator(".world-menu-label").textContent(), /Слой 1/);
  await item(menu, "hide").click();
  await open();
  assert.equal(await item(menu, "hide").isVisible(), false);
  assert.equal(await item(menu, "show").isVisible(), true);
  await item(menu, "show").click();
  assert.equal(await page.locator("#scene-layer-list .dim").count(), 0);
});
