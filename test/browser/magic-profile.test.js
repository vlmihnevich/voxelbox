import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { decodeWorkspace } from "../../src/io/project.ts";
import { editor } from "./launch.js";
import { openPanel } from "./panels.js";

// Two isolated voxels of one colour distinguish a connected selection from
// an operation over every occurrence of a palette index.
async function pair(t) {
  const { page, errors } = await editor(t);
  t.after(() => assert.deepEqual(errors, []));
  await page.waitForSelector(".layer-row.active");
  await page.evaluate(() => Object.defineProperty(window, "showSaveFilePicker", { value: undefined }));
  const key = async (code) => {
    await page.focus("#viewport");
    await page.keyboard.press(code);
  };
  const profile = async (value) => {
    await page.click("#help");
    await page.selectOption("#key-profile", value);
    await page.keyboard.press("Escape");
  };
  await profile("magic");
  await page.click("#file-button");
  await page.click("#new");
  await page.click("button[value=create]");
  await page.click("#views");
  await page.click('[data-view="top"]');
  const { x, y, width, height } = await page.locator("#viewport").boundingBox();
  const scale = Math.min(width * 0.68, height * 0.76) / 32;
  const point = (i) =>
    page.mouse.click(x + width / 2 + (i + 0.5 - 16) * scale, y + height / 2 + 7.5 * scale);
  const colour = async (index) => {
    await openPanel(page, "palette");
    await page
      .locator("#swatches .chip")
      .nth(index - 1)
      .click();
  };
  const command = async (line) => {
    await key("F1");
    const field = page.locator("#command-console input");
    await field.fill(line);
    await field.press("Enter");
    await page.waitForFunction(() => !document.querySelector("#command-console form button").disabled);
    const last = page.locator("#command-console [role=log] p").last();
    assert.equal(
      await last.getAttribute("class"),
      "command-out",
      line + " → " + (await last.textContent()),
    );
    await page.keyboard.press("Escape");
  };
  const mask = async (count) => {
    assert.equal(await page.isVisible("#selection-strip"), !!count);
    if (count) assert.equal(Number((await page.innerText("#strip-info")).replace(/\D/g, "")), count);
  };
  const cells = async (a, b, extra = []) => {
    const download = page.waitForEvent("download");
    await key("Control+s");
    const { data } = decodeWorkspace(await readFile(await (await download).path()));
    const [model] = data.models.values();
    assert.equal(model.layers.length, 1);
    const { volume } = model.layers[0];
    assert.equal(volume.count, [a, b].filter(Boolean).length + extra.length);
    for (const [x, z, index] of [[8, 0, a], [21, 0, b], ...extra]) {
      assert.equal(volume.get(x, 8, z), index, "voxel " + [x, 8, z]);
    }
  };
  await key("v");
  await key("t");
  await point(8);
  await point(21);
  await colour(127);
  return { page, key, point, colour, command, mask, cells, profile };
}

test("magic: T, R and G leave global colour replacement before the next click", async (t) => {
  const { key, command, point, cells } = await pair(t);
  for (const action of ["t", "r", "g"]) {
    await command("set b_type replace | set b_region 0");
    await key(action);
    await point(8);
    if (action === "t") await cells(1, 1, [[8, 1, 127]]);
    if (action === "r") await cells(0, 1);
    if (action === "g") await cells(127, 1);
    await key("Control+z");
    await cells(1, 1);
  }
});

test("magic: quick paint, I and G keep the connected mask across undo and redo", async (t) => {
  const { page, key, command, point, mask, cells, colour } = await pair(t);
  await command("set b_region 1");
  await key("n");
  await point(8);
  await mask(1);
  for (const action of ["quick", "i", "g"]) {
    if (action === "quick") await page.click("[data-quick=paint]");
    else await key(action);
    if (action === "g") await point(8);
    await cells(127, 1);
    await key("Control+z");
    await mask(1);
    await cells(1, 1);
  }
  await point(21);
  await cells(1, 1);
  await key("Control+y");
  await mask(1);
  await cells(127, 1);
  await key("Control+z");
  await colour(78);
  await key("i");
  await cells(78, 1);
});

test("magic: face paint leaves the active mask in place on undo", async (t) => {
  const { key, command, point, mask, cells } = await pair(t);
  await command("set b_region 1");
  await key("n");
  await point(8);
  await key("g");
  await key("f");
  await point(8);
  await cells(127, 1);
  await key("Control+z");
  await mask(1);
  await cells(1, 1);
});

test("magic: M, N and L recall the chosen variant after returning to voxel mode", async (t) => {
  const { page, key, command, point, mask } = await pair(t);
  for (const [setup, shortcut, selector] of [
    ["set b_type msel | set b_msel msel_box", "m", "[data-select=box]"],
    ["set b_type asel | set b_region 0", "n", "[data-select=color]"],
    ["set b_mode geo | set b_geo circle", "l", "[data-brush=ellipse]"],
  ]) {
    await command(setup);
    await key("v");
    await key(shortcut);
    assert.equal(await page.getAttribute(selector, "aria-pressed"), "true", shortcut);
    if (shortcut === "n") {
      await point(8);
      await mask(2);
      await key("Control+d");
      await mask(0);
    }
  }
});

test("magic: F1 fill and I recolour only occupied cells while Voxelbox keeps its empty-space fill", async (t) => {
  const { key, command, profile, cells } = await pair(t);
  const box = "box 8 8 0 9 8 0";
  for (const action of ["fill", "i"]) {
    await command(box);
    if (action === "fill") await command("fill");
    else await key("i");
    await cells(127, 1);
    await key("Control+z");
  }
  await profile("voxelbox");
  await command(box);
  await command("fill");
  await cells(1, 1, [[9, 0, 127]]);
});
