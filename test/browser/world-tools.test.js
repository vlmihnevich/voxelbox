import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { editor } from "./launch.js";
import { openPanel } from "./panels.js";
import { decodeWorkspace, encodeWorkspace } from "../../src/io/project.ts";
import { VoxelVolume } from "../../src/model/volume.ts";
import { VoxelDocument } from "../../src/model/document.ts";
import { initialData } from "../../src/scene/graph.ts";

async function start(t) {
  const { page, errors } = await editor(t, { width: 1280, height: 720 });
  t.after(() => assert.deepEqual(errors, []));
  const v = new VoxelVolume([8, 6, 4]);
  for (let x = 0; x < 8; x++) for (let y = 0; y < 6; y++) v.set(x, y, 0, 1);
  const data = initialData(new VoxelDocument(v), "Плита");
  const file = {
    name: "мир.vbox",
    mimeType: "application/octet-stream",
    buffer: Buffer.from(encodeWorkspace(data, { mode: "world" })),
  };
  await page.setInputFiles("#input", file);
  await page.waitForFunction(() => document.body.dataset.mode === "world");
  await page.evaluate(() =>
    Object.defineProperty(window, "showSaveFilePicker", { configurable: true, value: undefined }),
  );
  await page.locator("#viewport").focus();
  return page;
}
async function save(page) {
  const pending = page.waitForEvent("download");
  await page.click("#save");
  return decodeWorkspace(await readFile(await (await pending).path())).data;
}
const rows = (page) => page.locator("#objects .object-row");
const frame = (page) =>
  page.evaluate(
    () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))),
  );
const center = async (locator) => {
  const { x, y, width, height } = await locator.boundingBox();
  return [x + width / 2, y + height / 2];
};
async function drag(page, from, to, modifiers = []) {
  for (const key of modifiers) await page.keyboard.down(key);
  await page.mouse.move(...from);
  await page.mouse.down();
  await page.mouse.move(...to, { steps: 4 });
  await page.mouse.up();
  for (const key of modifiers) await page.keyboard.up(key);
}

test("Повтор по осям, двусторонний режим и интервалы с Enter, Esc и единой отменой", async (t) => {
  const page = await start(t);
  await page.keyboard.press("n");
  await frame(page);
  const handle = page.locator("#world-gizmo .world-axes > g").first();
  const x = await center(handle.locator("circle"));
  await drag(page, x, [x[0] + 60, x[1] + 20], ["Shift"]);
  assert.equal(await page.locator("#array-both").isChecked(), true);
  assert.equal(await page.locator("#array-count input").first().inputValue(), "1");
  const gap = await center(handle.locator("rect"));
  await drag(page, gap, [gap[0] + 58, gap[1] + 18]);
  assert.ok(+(await page.locator("#array-gap input").first().inputValue()) > 0);
  assert.equal(await rows(page).count(), 1);
  assert.equal(await page.textContent("#dirty"), "");
  await page.keyboard.press("Escape");
  assert.equal(await page.isVisible("#world-array"), false);
  assert.ok(await page.isDisabled("#undo"));
  await page.keyboard.press("n");
  await page.locator("#array-count input").first().fill("1");
  await page.locator("#array-count input").nth(1).fill("-1");
  await page.locator("#array-gap input").nth(1).fill("3");
  await page.keyboard.press("Enter");
  assert.equal(await rows(page).count(), 4);
  const data = await save(page);
  assert.deepEqual(
    data.nodes.map((n) => n.t),
    [
      [0, 0, 2],
      [8, 0, 2],
      [0, -9, 2],
      [8, -9, 2],
    ],
  );
  assert.equal(data.models.size, 1);
  await page.keyboard.press("Control+z");
  assert.equal(await rows(page).count(), 1);
  assert.ok(await page.isDisabled("#undo"));
  await page.keyboard.press("n");
  await page.locator("#array-count input").first().fill("70");
  assert.ok(await page.isDisabled("#array-apply"));
  await page.keyboard.press("Escape");
  assert.ok(await page.isEnabled("#redo"));
});

test("Штамп вращается без правки модели, Esc прерывает жест, Ctrl+Alt ставит образец в группу", async (t) => {
  const page = await start(t);
  await page.click("#group");
  await page.click("#enter-model");
  await page.click("#world-library");
  await page.click("#lib-link");
  await page.click("#lib-stamp-world");
  await page.check("#stamp-linked");
  const [x, y] = await center(page.locator("#viewport"));
  await page.mouse.move(x, y);
  await page.keyboard.press("9");
  await page.mouse.down();
  await page.mouse.move(x + 40, y + 10);
  await page.keyboard.press("Escape");
  await page.mouse.up();
  assert.equal(await rows(page).count(), 1);
  await page.keyboard.press("p");
  await page.keyboard.press("Home");
  await page.keyboard.press("9");
  await page.mouse.click(x, y);
  assert.equal(await rows(page).count(), 2);
  await page.keyboard.press("Escape");
  await drag(page, [x, y], [x + 240, y + 80], ["Control", "Alt"]);
  assert.equal(await rows(page).count(), 3);
  const data = await save(page);
  const group = data.nodes.find((n) => !n.model);
  assert.equal(data.models.size, 1);
  assert.deepEqual(
    data.nodes.filter((n) => n.model).map((n) => n.parent),
    [group.id, group.id, group.id],
  );
  assert.deepEqual(data.nodes.at(-2).r, [1, 3, -2]);
  await page.keyboard.press("Control+z");
  assert.equal(await rows(page).count(), 2);
  await page.click("#leave-group");
  await page.keyboard.press("Control+Shift+t");
  assert.equal((await save(page)).models.size, 2);
});

test("Рамка выделения работает поверх модели, Ctrl+H возвращает скрытое, меню меняет имя и сворачивает группу", async (t) => {
  const page = await start(t);
  await page.keyboard.press("Control+h");
  assert.equal(await page.textContent("#count"), "0");
  await page.keyboard.press("Control+h");
  assert.equal(await page.textContent("#count"), "48");
  await page.click("#views");
  await page.click('[data-view="top"]');
  const [x, y] = await center(page.locator("#viewport"));
  await page.keyboard.press("m");
  await drag(page, [x - 50, y - 50], [x + 50, y + 50], ["Shift", "Alt"]);
  assert.equal(await page.locator("#objects .chosen").count(), 0);
  await drag(page, [x - 50, y - 50], [x + 50, y + 50], ["Shift"]);
  assert.equal(await page.locator("#objects .chosen").count(), 1);
  await page.keyboard.press("Escape");
  await page.click("#link-object");
  await page.click("#select-objects");
  await rows(page).first().click({ button: "right" });
  await page.click('#object-menu-popup [data-world-action="rename"]');
  await page.fill("#world-rename-prefix", "До-");
  await page.fill("#world-rename-suffix", "-После");
  await page.click('dialog button[value="rename"]');
  await page.waitForSelector("#world-rename-prefix", { state: "detached" });
  const names = await rows(page).locator(".object-title span").allTextContents();
  assert.deepEqual(names, ["До-Плита · ссылка-После", "До-Плита-После"]);
  await page.click("#group");
  await page.click("#object-menu");
  await page.click('#object-menu-popup [data-world-action="collapse"]');
  assert.equal(await rows(page).count(), 1);
  await page.click("#object-menu");
  await page.click('#object-menu-popup [data-world-action="expand-all"]');
  assert.equal(await rows(page).count(), 3);
  await openPanel(page, "layers");
  await page.click("#add-scene-layer");
  await page.locator("#scene-layer-list .object-row").last().click({ button: "right" });
  await page.click('#scene-layer-menu-popup [data-world-action="solo"]');
  assert.equal(await page.textContent("#count"), "0");
  await page.click("#undo");
  assert.equal(await page.textContent("#count"), "96");
  await openPanel(page, "tools");
  await page.click("#enter-model");
  assert.equal(await rows(page).count(), 2);
  await page.click("#object-structure > summary");
  await page.selectOption("#object-parent", "");
  await page.click("#reparent");
  assert.equal(await page.isVisible("#leave-group"), false);
  assert.equal(await rows(page).count(), 3);
  const moved = await save(page);
  assert.equal(moved.nodes.filter((n) => n.model && n.parent === null).length, 1);
  await page.keyboard.press("n");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Control+z");
  assert.equal(await page.textContent("#dirty"), "");
  assert.equal(await page.isVisible("#world-array"), false);
});

test("Закреплённый операнд доступен после смены выделения, основу можно заменить вручную", async (t) => {
  const page = await start(t);
  await page.click("#link-object");
  await page.click("#world-boolean > summary");
  await page.click("#mark-operands");
  assert.ok(await page.isDisabled("#bool-subtract"));
  await rows(page).last().locator(".object-title").click();
  assert.equal(await page.inputValue("#bool-base"), "n1");
  assert.equal(await page.locator("#objects .operand").count(), 1);
  await page.click("#bool-subtract");
  assert.equal(await rows(page).count(), 1);
  assert.equal(await page.textContent("#count"), "24");
  await page.click("#undo");
  await page.click("#select-objects");
  const second = await rows(page).first().getAttribute("data-id");
  await page.selectOption("#bool-base", second);
  await page.check("#keep-operands");
  await page.click("#bool-replace");
  const data = await save(page);
  assert.equal(data.nodes.length, 2);
  assert.deepEqual(data.nodes.at(-1).t, [2, 2, 2]);
  assert.equal(data.nodes[0].id, "n1");
});

test("a refused drag in the world explains itself and leaves the object and history intact", async (t) => {
  const page = await start(t);
  const v = new VoxelVolume([8, 6, 4]);
  for (let x = 0; x < 8; x++) for (let y = 0; y < 6; y++) v.set(x, y, 0, 1);
  const data = initialData(new VoxelDocument(v), "Плита");
  const limit = 1048576;
  data.nodes[0].t = [limit, limit, limit];
  await page.setInputFiles("#input", {
    name: "край.vbox",
    mimeType: "application/octet-stream",
    buffer: Buffer.from(encodeWorkspace(data, { mode: "world" })),
  });
  await page.waitForFunction(() => document.querySelector("#filename").textContent === "край.vbox");
  await frame(page);
  const from = await center(page.locator("#viewport"));
  for (const modifiers of [[], ["Shift"]]) {
    await page.evaluate(() => (document.querySelector("#message").textContent = ""));
    // In the default view, right is +X +Y, i.e. beyond the coordinate limit.
    await drag(page, from, [from[0] + 160, from[1]], modifiers);
    await frame(page);
    assert.equal(
      await page.textContent("#message"),
      "Проверьте границы координат и блокировки.",
      modifiers.join() || "move",
    );
  }
  assert.equal(await rows(page).count(), 1);
  assert.equal(await page.textContent("#dirty"), "");
  assert.deepEqual((await save(page)).nodes[0].t, [limit, limit, limit]);
});
