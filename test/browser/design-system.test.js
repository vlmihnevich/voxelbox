import test from "node:test";
import assert from "node:assert/strict";
import { editor } from "./launch.js";

test("toggle groups skip hidden actions, keep one Tab stop and do not edit the model", async (t) => {
  const { page, errors } = await editor(t);
  await page.waitForSelector("#layer-list .active");
  const group = page.locator(".panel-switch");
  const selected = () => group.locator(":focus").getAttribute("data-panel");
  await group.locator("[data-panel=tools]").focus();
  await page.keyboard.press("ArrowRight");
  assert.equal(await selected(), "palette");
  assert.equal(await page.getAttribute("main", "data-panel"), "tools");
  await page.keyboard.press("ArrowRight");
  assert.equal(await selected(), "edit");
  await page.keyboard.press("Home");
  assert.equal(await selected(), "tools");
  await page.keyboard.press("ArrowLeft");
  assert.equal(await selected(), "edit");
  await page.keyboard.press("Enter");
  assert.equal(await page.getAttribute("main", "data-panel"), "edit");
  await page.keyboard.press("Tab");
  assert.equal(await group.locator(":focus").count(), 0);
  assert.equal(await group.locator('[tabindex="0"]').count(), 1);
  await page.setViewportSize({ width: 390, height: 844 });
  await group.locator("[data-panel=edit]").focus();
  await page.keyboard.press("ArrowLeft");
  assert.equal(await selected(), "layers");
  await page.keyboard.press("Space");
  assert.equal(await page.getAttribute("main", "data-panel"), "layers");
  assert.equal(await page.textContent("#dirty"), "");
  assert.ok(await page.isDisabled("#undo"));
  assert.deepEqual(errors, []);
});

test("shortcut help browses categories and finds complete key chords across sections", async (t) => {
  const { page, errors } = await editor(t, { width: 1120, height: 740 });
  await page.waitForSelector("#layer-list .active");
  await page.click("#help");
  const sections = page.locator("#key-list section:visible");
  assert.equal(await sections.count(), 1);
  const navigation = page.locator("#key-categories");
  await navigation.locator('[aria-pressed="true"]').focus();
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  assert.equal(await sections.locator("h3").textContent(), "Шкала времени");
  await page.fill("#key-search", "Ctrl+S");
  const matches = sections.locator("p:visible");
  assert.equal(await matches.count(), 1);
  assert.match(await matches.textContent(), /^Сохранить/);
  assert.equal(await matches.locator("kbd").count(), 2);
  await page.fill("#key-search", "нет такой команды");
  assert.equal(await page.isVisible("#key-empty"), true);
  await page.fill("#key-search", "");
  assert.equal(await sections.locator("h3").textContent(), "Шкала времени");
  await page.setViewportSize({ width: 320, height: 640 });
  await page.selectOption("#key-category", "Выделение");
  assert.equal(await sections.getAttribute("data-category"), "Выделение");
  const fits = await page
    .locator("#hotkeys")
    .evaluate((node) =>
      [node, ...node.querySelectorAll(".key-scroll, .shortcut-bar")].every(
        (part) => part.scrollWidth <= part.clientWidth + 1,
      ),
    );
  assert.ok(fits);
  await page.keyboard.press("Escape");
  assert.ok(await page.isHidden("#hotkeys"));
  assert.deepEqual(errors, []);
});

test("expanded view panels and long colour labels stay within their available space", async (t) => {
  const { page, errors } = await editor(t, { width: 1024, height: 600 });
  await page.waitForSelector("#layer-list .active");
  await page.click("#view-settings");
  await page.locator("#view-options summary").first().click();
  const fits = await page.locator("#view-options").evaluate((el) => {
    const rect = el.getBoundingClientRect();
    return rect.bottom <= innerHeight && rect.top >= 0 && el.scrollWidth <= el.clientWidth + 1;
  });
  assert.ok(fits);
  await page.keyboard.press("Escape");
  await page.click("#material-tab");
  await page.click("#pal-tune");
  const labels = await page
    .locator("#pal-channels span")
    .evaluateAll((nodes) => nodes.map((node) => node.scrollWidth <= node.clientWidth + 1));
  assert.deepEqual(labels, [true, true, true]);
  assert.deepEqual(errors, []);
});

test("shortcut help uses the desktop platform's modifier order", async (t) => {
  const { page, errors } = await editor(t);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "platform", { value: sessionStorage.getItem("platform") });
  });
  for (const [platform, expected] of [
    ["MacIntel", ["⇧", "⌘", "S"]],
    ["Win32", ["Ctrl", "Shift", "S"]],
  ]) {
    await page.evaluate((name) => sessionStorage.setItem("platform", name), platform);
    await page.reload();
    await page.waitForSelector("#layer-list .active");
    await page.click("#help");
    await page.fill("#key-search", "Ctrl+Shift+S");
    const found = page.locator("#key-list p:visible");
    assert.equal(await found.count(), 1);
    assert.deepEqual(await found.locator("kbd").allTextContents(), expected);
  }
  assert.deepEqual(errors, []);
});

const chooseAppearance = async (page, value) => {
  const option = page.locator('#appearance [role="radio"][value="' + value + '"]');
  await option.click();
  assert.equal(await option.getAttribute("aria-checked"), "true");
};

test("appearance persists across reloads, follows the system only on request and preserves the scene", async (t) => {
  const { page, errors } = await editor(t);
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.waitForSelector("#layer-list .active");
  const scene = () =>
    page.evaluate(() => ({
      colors: Array.from(
        document.querySelectorAll("#swatches .chip"),
        (chip) => chip.style.backgroundColor,
      ),
      background: getComputedStyle(document.querySelector(".stage")).background,
      count: document.querySelector("#count").textContent,
      dirty: document.querySelector("#dirty").textContent,
    }));
  const state = () =>
    page.evaluate(() => {
      const root = document.documentElement;
      return [root.dataset.theme, root.dataset.accent, getComputedStyle(root).colorScheme];
    });
  const original = await scene();
  const primary = () =>
    page.locator("#save").evaluate((button) => getComputedStyle(button).backgroundColor);
  assert.deepEqual(await state(), ["dark", "teal", "dark"]);
  await page.click("#theme-toggle");
  await chooseAppearance(page, "light");
  const teal = await primary();
  await chooseAppearance(page, "blue");
  assert.notEqual(await primary(), teal);
  assert.deepEqual(await state(), ["light", "blue", "light"]);
  await page.keyboard.press("Escape");
  assert.ok(await page.isHidden("#appearance"));
  assert.deepEqual(await scene(), original);
  assert.ok(await page.isDisabled("#undo"));
  await page.reload();
  await page.waitForSelector("#layer-list .active");
  assert.deepEqual(await state(), ["light", "blue", "light"]);
  await page.click("#theme-toggle");
  await chooseAppearance(page, "system");
  await chooseAppearance(page, "violet");
  assert.deepEqual(await state(), ["system", "violet", "dark"]);
  await page.emulateMedia({ colorScheme: "light" });
  await page.waitForSelector("html.light");
  assert.deepEqual(await state(), ["system", "violet", "light"]);
  await chooseAppearance(page, "dark");
  await chooseAppearance(page, "amber");
  assert.deepEqual(await state(), ["dark", "amber", "dark"]);
  assert.deepEqual(await scene(), original);
  assert.deepEqual(errors, []);
});

test("blocked appearance storage leaves the selected theme usable for this window", async (t) => {
  const { page, errors } = await editor(t);
  await page.addInitScript(() => {
    for (const method of ["getItem", "setItem"]) {
      const original = Storage.prototype[method];
      Storage.prototype[method] = function (key, ...args) {
        if (key === "voxelbox.appearance.v1")
          throw new DOMException("Storage disabled", "SecurityError");
        return original.call(this, key, ...args);
      };
    }
  });
  await page.reload();
  await page.waitForSelector("#layer-list .active");
  await page.click("#theme-toggle");
  await chooseAppearance(page, "light");
  await chooseAppearance(page, "blue");
  await page.keyboard.press("Escape");
  assert.match(await page.textContent("#message"), /для этого окна/);
  assert.equal(await page.getAttribute("html", "data-accent"), "blue");
  assert.equal(await page.getAttribute("html", "data-theme"), "light");
  await page.click('#modes [data-mode="world"]');
  assert.equal(await page.getAttribute("html", "data-theme"), "light");
  assert.equal(await page.textContent("#dirty"), "");
  assert.deepEqual(errors, []);
});
