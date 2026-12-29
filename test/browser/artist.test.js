import test from "node:test";
import assert from "node:assert/strict";
import { editor } from "./launch.js";
import { openPanel, layerOptions } from "./panels.js";

async function workspace(t, width, height) {
  const { page, errors } = await editor(t, { width, height });
  t.after(() => assert.deepEqual(errors, []));
  await page.waitForSelector("#layer-list .layer-row.active");
  return page;
}

const count = async (page) => Number((await page.textContent("#count")).replace(/\s/g, ""));
const center = ({ x, y, width, height }) => [x + width / 2, y + height / 2];

async function drag(page, from, to) {
  await page.mouse.move(...from);
  await page.mouse.down();
  await page.mouse.move(...to, { steps: 6 });
  await page.mouse.up();
}

// Playwright's click() scrolls automatically. Check both edges before the first click
// so the footer cannot cover a command without the test noticing.
async function reachable(page, selectors) {
  for (const selector of selectors) {
    const visible = await page.locator(selector).evaluate((node) => {
      const box = node.getBoundingClientRect();
      return [box.top + 2, box.bottom - 2].every((y) =>
        node.contains(document.elementFromPoint(box.x + box.width / 2, y)),
      );
    });
    assert.ok(visible, selector + " must be reachable without scrolling");
  }
}

test("the short laptop layout keeps layer and object commands in reach", async (t) => {
  const page = await workspace(t, 1024, 600);
  for (const height of [600, 650]) {
    await page.setViewportSize({ width: 1024, height });
    await reachable(page, ["#add-layer", "#paint-layer", "#objects-tab"]);
    await page.click("#objects-tab");
    await reachable(page, ["#model-tree-add", "#model-tree-copy", "#model-tree-world", "#layers-tab"]);
    await page.click("#layers-tab");
  }
  await page.setViewportSize({ width: 1024, height: 600 });
  await page.click("#objects-tab");
  const { width, height } = await page.locator("#viewport").boundingBox();
  // The water under the bow is on the bottom layer, outside the visible list.
  await page.click("#viewport", {
    position: { x: width / 2, y: height * 0.823 },
    modifiers: ["Shift", "Alt"],
  });
  assert.equal(await page.inputValue("#layer-name"), "Вода");
  await page.click("#layers-tab");
  const activeVisible = () =>
    page.waitForFunction(() => {
      const list = document.querySelector("#layer-list").getBoundingClientRect();
      const row = document.querySelector("#layer-list .active").getBoundingClientRect();
      return row.top >= list.top && row.bottom <= list.bottom;
    });
  await activeVisible();
  await reachable(page, ["#layer-list .active .lock"]);
  await page.click("#layer-list .active .lock");
  await page.waitForSelector("#layer-warning");
  await activeVisible();
  await reachable(page, ["#layer-list .active .lock"]);
  await page.keyboard.press("Control+z");
  assert.equal(await page.textContent("#dirty"), "");
});

test("a cancelled copy, a layer stroke and a second model keep separate undo boundaries", async (t) => {
  const page = await workspace(t, 1180, 680);
  await page.click("#file-button");
  await page.click("#new");
  await page.click("button[value=create]");
  await page.click("#views");
  await page.click('[data-view="top"]');
  const box = await page.locator("#viewport").boundingBox();
  const [x, y] = center(box);
  const pitch = Math.min(box.width * 0.68, box.height * 0.76) / 32;
  const cell = (i, j) => [x + (i - 15.5) * pitch, y - (j - 15.5) * pitch];
  await drag(page, cell(5, 16), cell(12, 16));
  assert.equal(await count(page), 8);
  await page.keyboard.press("Control+z");
  assert.equal(await count(page), 0);
  assert.equal(await page.textContent("#dirty"), "");
  await page.keyboard.press("Control+Shift+z");
  await page.click("#add-layer");
  await layerOptions(page);
  await page.fill("#layer-name", "Свет");
  await page.press("#layer-name", "Enter");
  await openPanel(page, "palette");
  await page.locator("#swatches .chip").nth(136).click();
  await openPanel(page, "tools");
  await page.click('[data-brush="box"]');
  await drag(page, cell(5, 13), cell(9, 15));
  assert.equal(await count(page), 23);
  await page.keyboard.press("m");
  await drag(page, cell(4, 12), cell(10, 17));
  assert.match(await page.textContent("#strip-info"), /^15\D/);
  await page.click('[data-quick="duplicate"]');
  await page.waitForSelector("#placement");
  await page.keyboard.press("Escape");
  assert.ok(await page.isHidden("#placement"));
  await page.keyboard.press("Control+z");
  assert.equal(await count(page), 8);
  await page.keyboard.press("Control+Shift+z");
  await page.keyboard.press("v");
  await page.click("#objects-tab");
  await page.click("#model-tree-add");
  await page.click("button[value=create]");
  await page.mouse.click(x, y);
  assert.equal(await count(page), 1);
  const models = page.locator("#model-object-list .object-title");
  await models.last().click();
  assert.equal(await count(page), 23);
  assert.equal(await page.inputValue("#layer-name"), "Свет");
  await models.first().click();
  assert.equal(await count(page), 1);
  await page.keyboard.press("Control+z");
  assert.equal(await count(page), 0);
  await page.keyboard.press("Control+z");
  assert.equal(await models.count(), 1);
  assert.equal(await count(page), 23);
  assert.equal(await page.getAttribute("body", "data-mode"), "model");
  assert.match(await page.textContent("#message"), /Отменено/);
  assert.ok((await page.textContent("#message")).includes(await page.inputValue("#model-object-name")));
});

test("the model inspector cannot delete or copy a hidden second world selection", async (t) => {
  const page = await workspace(t, 1320, 820);
  await page.click("#objects-tab");
  for (let i = 0; i < 2; i++) {
    await page.click("#model-tree-add");
    await page.click("button[value=create]");
    await page.mouse.click(...center(await page.locator("#viewport").boundingBox()));
  }
  const tree = page.locator("#model-object-list");
  const titles = tree.locator(".object-title");
  const names = await titles.allTextContents();
  assert.equal(names.length, 3);
  for (const action of ["remove", "copy"]) {
    await titles.first().click();
    await titles.nth(1).click({ modifiers: ["Shift"] });
    assert.equal(await page.getAttribute("body", "data-mode"), "world");
    assert.equal(await page.locator("#objects .object-row.chosen").count(), 2);
    await page.click("#modes [data-mode=model]");
    assert.deepEqual(await tree.locator('.object-title[aria-pressed="true"]').allTextContents(), [
      names[1],
    ]);
    await page.click("#model-tree-" + action);
    if (action === "remove") assert.deepEqual(await titles.allTextContents(), [names[0], names[2]]);
    else assert.equal(await titles.count(), 4);
    await page.keyboard.press("Control+z");
    assert.deepEqual(await titles.allTextContents(), names);
  }
});

test("a Shift-drag links a second lighthouse and F2 previews the shared edit in the world", async (t) => {
  const page = await workspace(t, 1440, 900);
  const initial = await count(page);
  await page.click("#modes [data-mode=world]");
  await page.click("#views");
  await page.click('[data-view="top"]');
  const handle = page.locator("#world-gizmo .world-axes > g:first-child circle");
  await handle.waitFor();
  const [x, y] = center(await handle.boundingBox());
  await page.keyboard.down("Shift");
  await drag(page, [x, y], [x + 120, y]);
  await page.keyboard.up("Shift");
  assert.equal(await count(page), initial * 2);
  await page.keyboard.press("Control+z");
  assert.equal(await count(page), initial);
  assert.equal(await page.textContent("#dirty"), "");
  await page.keyboard.press("Control+Shift+z");
  const coordinate = page.locator("#world-xyz input").first();
  await coordinate.fill("78");
  await coordinate.press("Tab");
  await page.click("#reset");
  await page.click("#enter-model");
  await page.click("#add-layer");
  await page.mouse.click(...center(await page.locator("#viewport").boundingBox()));
  assert.equal(await count(page), initial + 1);
  await page.keyboard.press("Tab");
  assert.equal(await count(page), (initial + 1) * 2);
  await page.keyboard.press("F2");
  const waitSamples = (previous) =>
    page.waitForFunction(
      (n) => Number(document.querySelector("#render-panel").dataset.samples) > n,
      previous,
      { timeout: 20000 },
    );
  await waitSamples(0);
  await page.getByRole("button", { name: "Пауза", exact: true }).click();
  const samples = async () => Number(await page.getAttribute("#render-panel", "data-samples"));
  const paused = await samples();
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve))),
      ),
  );
  assert.equal(await samples(), paused);
  await page.getByRole("button", { name: "Продолжить", exact: true }).click();
  await waitSamples(paused);
  await page.keyboard.press("F2");
  assert.equal(await page.getAttribute("body", "data-mode"), "world");
  assert.equal(await coordinate.inputValue(), "78");
  await page.keyboard.press("Control+z");
  assert.equal(await count(page), initial * 2);
});

test("F2 exits a focused render field and the setting remains one undo step", async (t) => {
  const page = await workspace(t, 1260, 720);
  await page.keyboard.press("F2");
  await page.getByRole("button", { name: "Кадр", exact: true }).click();
  const samples = page.locator("#rt-samples");
  const original = await samples.inputValue();
  await samples.fill("4");
  await samples.press("Enter");
  await page.keyboard.press("F2");
  assert.equal(await page.getAttribute("body", "data-mode"), "model");
  assert.ok(await page.locator("#viewport").evaluate((v) => v === document.activeElement));
  await page.keyboard.press("F2");
  assert.equal(await samples.inputValue(), "4");
  await page.keyboard.press("Control+z");
  await page.waitForFunction((n) => document.querySelector("#rt-samples").value === n, original);
  assert.equal(await page.textContent("#dirty"), "");
});
