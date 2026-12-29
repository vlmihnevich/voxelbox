import assert from "node:assert/strict";
import test from "node:test";
import { editor } from "./launch.js";
import { openMenu } from "./menubar.js";
import { menus } from "../../src/ui/file-commands.ts";

async function app(t) {
  const { page, errors } = await editor(t);
  t.after(() => assert.deepEqual(errors, []));
  await page.waitForSelector(".layer-row.active");
  return page;
}
const focused = (page, id) =>
  page.waitForFunction((id) => document.activeElement?.id === id, id, { timeout: 2500 });

test("the first keyboard interaction opens the right menubar item and arrows never edit the model", async (t) => {
  const page = await app(t);
  const key = (s) => page.keyboard.press(s);
  const before = await page.textContent("#count");
  assert.equal(
    await page.evaluate(() =>
      performance.getEntriesByType("resource").some((row) => row.name.endsWith(".tsx")),
    ),
    false,
  );
  await page.focus("#viewport");
  await key("F10");
  await focused(page, "file-button");
  await key("ArrowDown");
  await focused(page, "new");
  await key("ArrowRight");
  await focused(page, "import-scene");
  await key("ArrowRight");
  await focused(page, "export");
  await key("End");
  await focused(page, "export-more");
  await key("Escape");
  await focused(page, "export-button");
  await key("ArrowLeft");
  await focused(page, "import-button");
  await key("ArrowUp");
  await focused(page, "component-open");
  await key("Escape");
  await page.click("#view-button");
  await page.click("#file-appearance");
  await page.waitForSelector("#appearance");
  await key("Escape");
  await focused(page, "theme-toggle");
  assert.equal(await page.textContent("#count"), before);
  assert.equal(await page.textContent("#dirty"), "");
  assert.ok(await page.isDisabled("#undo"));
});

test("four genuine menus, separate file formats and shortcuts, focus return and ordinary hover switching", async (t) => {
  const page = await app(t);
  await page.addInitScript(() => Object.defineProperty(navigator, "platform", { value: "Win32" }));
  await page.reload();
  await page.waitForSelector(".layer-row.active");
  await openMenu(page, "file");
  assert.equal(await page.getByRole("menubar").count(), 1);
  assert.equal(await page.locator("#file-menu [role=menuitem]").count(), 8);
  assert.equal(await page.textContent("#save-as kbd"), "Ctrl+Shift+S");
  assert.equal(await page.getAttribute("#save-as", "aria-keyshortcuts"), "Control+Shift+S");
  for (const [id, groups] of Object.entries(menus)) {
    await page.hover("#" + id + "-button");
    const popup = page.locator("#" + (await page.getAttribute("#" + id + "-button", "aria-controls")));
    await popup.waitFor();
    assert.equal(await page.locator('[data-slot="menubar-content"]').count(), 1);
    assert.deepEqual(
      await popup.locator('[role="menuitem"]').evaluateAll((items) => items.map((node) => node.id)),
      groups.flat().map(([id]) => id),
    );
    assert.ok(
      await popup.evaluate(
        (el) => el.scrollWidth === el.clientWidth && el.scrollHeight === el.clientHeight,
      ),
    );
    assert.equal(await popup.evaluate((el) => document.querySelectorAll("#" + el.id).length), 1);
  }
  await page.hover("#export-button");
  assert.equal(await page.textContent("#export-obj"), "Сетка OBJ");
  assert.equal(await page.textContent("#export-ply"), "Сетка PLY");
  assert.equal(await page.locator("#export-obj kbd").count(), 0);
  await page.click("#export-jpeg-file");
  await page.waitForSelector("#exchange-export[open]");
  assert.equal(await page.inputValue("#export-format"), "jpeg");
  await page.keyboard.press("Escape");
  await focused(page, "export-button");
  await page.click("#file-button");
  await page.waitForSelector("#file-menu");
  await page.click("#file-button");
  await page.waitForSelector("#file-menu", { state: "hidden" });
  await openMenu(page, "export");
  await page.click("#component-save");
  assert.equal(await page.getAttribute("#component-export", "aria-pressed"), "true");
  await page.keyboard.press("Escape");
  await openMenu(page, "import");
  await page.click("#component-open");
  assert.equal(await page.getAttribute("#component-import", "aria-pressed"), "true");
  await page.keyboard.press("Escape");
});

test("the header and menu contents stay reachable when switching between laptop, tablet and phone", async (t) => {
  const page = await app(t);
  for (const [width, height] of [
    [850, 640],
    [1440, 860],
    [1024, 768],
    [800, 500],
    [799, 550],
    [390, 720],
    [320, 500],
    [320, 384],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForFunction(
      (w) =>
        w >= 800
          ? document.querySelector("#import-button")?.clientWidth
          : !document.querySelector("#import-button")?.clientWidth,
      width,
    );
    const layout = await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll(".topbar button")).filter(
        (b) => b.offsetWidth,
      );
      const rects = buttons.map((b) => b.getBoundingClientRect());
      return {
        inside: rects.every((b) => b.left >= 0 && b.right <= innerWidth + 0.5),
        overlap: rects.some((r, i) => i && r.left < rects[i - 1].right - 0.5),
        name: document.querySelector("#file-button").innerText.trim(),
      };
    });
    assert.ok(layout.inside && !layout.overlap, width + " " + JSON.stringify(layout));
    if (width >= 800) assert.equal(layout.name, "Файл");
    for (const group of ["export", "import", "view", "file"]) {
      await openMenu(page, group);
      const menu = page.locator('[data-slot="menubar-content"]');
      await page.waitForFunction(
        (id) => document.querySelector('[data-slot="menubar-content"]')?.dataset.activeMenu === id,
        group,
      );
      assert.ok(
        await menu.evaluate((el) => {
          const b = el.getBoundingClientRect();
          return (
            b.x >= 0 &&
            b.y >= 0 &&
            b.right <= innerWidth + 1 &&
            b.bottom <= innerHeight + 1 &&
            el.scrollWidth <= el.clientWidth + 1
          );
        }),
        width + "px " + group,
      );
      await menu.locator('[role="menuitem"]').last().scrollIntoViewIfNeeded();
      await page.keyboard.press("Escape");
      await menu.waitFor({ state: "hidden" });
    }
  }
});

test("camera, canvas and controls tabs keep a stable selection, file picker also works in the timeline", async (t) => {
  const page = await app(t);
  await page.click("#view-settings");
  await focused(page, "view-camera-tab");
  await page.keyboard.press("ArrowRight");
  await focused(page, "view-canvas-tab");
  await page.selectOption("#plane", "2");
  await page.click("#view-controls-tab");
  assert.ok(await page.isVisible("#xy-step"));
  await page.keyboard.press("Escape");
  await page.click("#view-settings");
  await focused(page, "view-controls-tab");
  await page.keyboard.press("ArrowLeft");
  assert.equal(await page.inputValue("#plane"), "2");
  await page.keyboard.press("Escape");
  await page.click("#timeline-toggle");
  await page.click("#frame-config");
  const dialog = page.waitForEvent("filechooser", { timeout: 3000 });
  await page.click("#frame-open");
  assert.ok((await dialog).isMultiple());
  assert.equal(await page.textContent("#dirty"), "");
});
