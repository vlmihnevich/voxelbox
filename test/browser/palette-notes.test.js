import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { editor } from "./launch.js";
import { openPanel } from "./panels.js";
import { VoxelDocument } from "../../src/model/document.ts";
import { VoxelVolume } from "../../src/model/volume.ts";
import { initialData } from "../../src/scene/graph.ts";
import { encodeSceneVox } from "../../src/io/vox-scene.ts";

const chip = (page, index) => page.locator("#swatches .chip").nth(index - 1);
const note = "#pal-note",
  clear = "#pal-note-clear";

async function setup(t) {
  const { page, errors } = await editor(t);
  await openPanel(page, "palette");
  await page.waitForSelector("#swatches .chip:nth-child(255)");
  t.after(() => assert.deepEqual(errors, []));
  return page;
}

async function openRow(page, index) {
  await chip(page, index).click({ button: "right" });
  await page.click("#pal-notes-button");
  await page.focus(note);
}

async function checkRow(page, row, index, value) {
  assert.equal(await page.textContent("#pal-row-label"), "Заметка к ряду " + row + " из 16");
  assert.equal(await page.inputValue("#index"), String(index));
  assert.equal(await page.inputValue(note), value);
  assert.equal(await page.locator(note).evaluate((field) => field === document.activeElement), true);
}

async function exportPalette(page) {
  if (!(await page.isVisible("#pal-menu"))) await page.click("#pal-more");
  if (await page.isVisible("#pal-notes")) await page.click("#pal-notes .pal-back");
  await page.click("#pal-files-button");
  const [download] = await Promise.all([page.waitForEvent("download"), page.click("#pal-export")]);
  return JSON.parse(await readFile(await download.path(), "utf8"));
}

test("palette notes save on row navigation and Enter, with no history entry for Escape or unchanged text", async (t) => {
  const page = await setup(t);
  await openRow(page, 16);
  await page.keyboard.press("ArrowUp");
  await checkRow(page, 1, 16, "");
  await page.keyboard.press("Shift+Tab");
  assert.equal(await page.locator(note).evaluate((field) => field === document.activeElement), false);
  await page.focus(note);
  await page.keyboard.press("Tab");
  await checkRow(page, 2, 32, "");
  await page.keyboard.press("Shift+Tab");
  await checkRow(page, 1, 16, "");
  await page.fill(note, "Черновик");
  await page.keyboard.press("ArrowUp");
  await checkRow(page, 1, 16, "Черновик");
  await page.keyboard.press("Escape");
  assert.equal(await page.isVisible("#pal-menu"), false);
  assert.equal(await page.isDisabled("#undo"), true);
  assert.equal(await page.textContent("#dirty"), "");

  await openRow(page, 16);
  await page.fill(note, "  Крыша  ");
  await page.keyboard.press("Tab");
  await checkRow(page, 2, 32, "");
  await page.keyboard.press("ArrowUp");
  await checkRow(page, 1, 16, "Крыша");
  await page.fill(note, " Крыша ");
  await page.keyboard.press("ArrowDown");
  await checkRow(page, 2, 32, "");
  await page.click("#undo");
  assert.equal(await page.isDisabled("#undo"), true);
  assert.equal(await page.textContent("#dirty"), "");
  await page.click("#redo");

  await openRow(page, 240);
  await page.keyboard.press("ArrowDown");
  await checkRow(page, 16, 255, "");
  await page.keyboard.press("ArrowDown");
  await checkRow(page, 16, 255, "");
  await page.fill(note, "Окна");
  await page.keyboard.press("Enter");
  assert.equal(await page.isVisible("#pal-menu"), false);
  assert.equal(await page.textContent("#pal-annotation"), "Окна");
  await page.click("#undo");
  assert.equal(await page.textContent("#pal-annotation"), "");
  const { notes } = await exportPalette(page);
  assert.equal(notes[0], "Крыша");
  assert.equal(notes[15], "");
});

test("clearing all palette notes is one undoable action, including hidden VOX entries", async (t) => {
  const page = await setup(t);
  const doc = new VoxelDocument(new VoxelVolume([4, 4, 4]));
  doc.visibleVolume.set(0, 0, 0, 255);
  doc.materials = { 255: { type: "emit", emission: 5 } };
  doc.notes = Array(256).fill("");
  doc.notes[0] = "  Имя ряда  ";
  doc.notes[15] = "Последний видимый ряд";
  doc.notes[16] = "Первая скрытая заметка";
  doc.notes[255] = "Последняя заметка VOX";
  await page.setInputFiles("#input", {
    name: "notes.vox",
    mimeType: "application/octet-stream",
    buffer: Buffer.from(encodeSceneVox(initialData(doc))),
  });
  await page.waitForFunction(() => document.querySelector("#filename").textContent === "notes.vbox");
  await openPanel(page, "palette");

  await openRow(page, 1);
  await page.keyboard.press("Tab");
  assert.equal(await page.isDisabled("#undo"), true);
  await page.fill(note, "Новая заметка");
  await page.keyboard.press("ArrowUp");
  const before = await exportPalette(page);
  const edited = doc.notes.slice();
  edited[1] = "Новая заметка";
  assert.deepEqual(before.notes, edited);
  assert.equal(before.materials[255].type, "emit");
  await page.click("#undo");
  assert.equal(await page.isDisabled("#undo"), true);

  await openRow(page, 255);
  await page.fill(note, "Черновик перед очисткой");
  await page.click(clear);
  assert.equal(await page.inputValue(note), "");
  assert.equal(await page.isDisabled(clear), true);
  assert.equal(await page.textContent("#pal-annotation"), "");
  const cleared = await exportPalette(page);
  assert.deepEqual(cleared, { ...before, notes: Array(256).fill("") });
  await page.click("#undo");
  assert.equal(await page.isDisabled("#undo"), true);
  assert.equal(await page.textContent("#dirty"), "");
  assert.equal(
    await chip(page, 255).getAttribute("title"),
    "255 · " + before.colors[254].toUpperCase() + " · " + doc.notes[15],
  );
  assert.deepEqual(await exportPalette(page), { ...before, notes: doc.notes });
  await page.click("#redo");
  assert.deepEqual(await exportPalette(page), cleared);
});
