import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { decodeWorkspace } from "../../src/io/project.ts";
import { Project } from "../../src/scene/project.ts";
import { editor } from "./launch.js";

test("F5 and key shape keep existing links across mixed selection, saves and undo", async (t) => {
  const { page, errors } = await editor(t, { width: 1280, height: 800 });
  t.after(() => assert.deepEqual(errors, []));
  await page.evaluate(() => Object.defineProperty(window, "showSaveFilePicker", { value: undefined }));
  await page.click("#file-button");
  await page.click("#new");
  await page.click("button[value=create]");
  await page.focus("#viewport");
  await page.keyboard.press("F1");
  const panel = page.locator("#command-console");
  const input = panel.locator("input");
  async function run(line) {
    await input.fill(line);
    await input.press("Enter");
    await panel.locator("form button:enabled").waitFor();
    const result = panel.locator("[role=log] p").last();
    assert.equal(
      await result.getAttribute("class"),
      "command-out",
      line + " → " + (await result.textContent()),
    );
    return result.textContent();
  }
  async function f5() {
    await page.focus("#viewport");
    await page.keyboard.press("F5");
    await page.waitForSelector("#frame-marks .chosen");
  }
  async function save() {
    const pending = page.waitForEvent("download");
    await page.click("#save");
    const file = await pending;
    const { data } = decodeWorkspace(await readFile(await file.path()));
    return new Project(data);
  }
  await run("voxel 1 2 3 5");
  await run("key shape");
  await run("object link");
  await save();
  assert.match(await run("key shape"), /уже существует/);
  await f5();
  assert.equal(await page.textContent("#dirty"), "");
  await run("voxel 1 2 3 8");
  assert.equal(await run("log colors"), "8 × 2");
  await f5();
  await page.click("#undo");
  assert.equal(await run("log colors"), "5 × 2");
  await f5();
  await page.click("#redo");
  assert.equal(await run("log colors"), "8 × 2");
  await run('set oname "Вторая" | object new 8 8 8 | object toggle "Вторая"');
  await f5();
  const saved = await save();
  assert.equal(saved.graph.items[0].doc, saved.graph.items[1].doc);
  assert.deepEqual(
    saved.state.nodes.map((n) => n.shapes.length),
    [1, 1, 1],
  );
  await f5();
  assert.equal(await page.textContent("#dirty"), "");
  await page.click("#undo");
  const previous = await save();
  assert.deepEqual(
    previous.state.nodes.map((n) => n.shapes.length),
    [1, 1, 0],
  );
});
