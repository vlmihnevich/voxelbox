import { openMenu } from "./menubar.js";
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { editor } from "./launch.js";
import { fixture, sceneContents } from "../reference/shape-fixtures.mjs";

for (const [source, expected, steps] of [
  ["QA-14/cp14", "QA-14/cpdirect", ["i"]],
  ["QA-14/rf14", "QA-14/rfdirect", ["i"]],
  ["QA-13/layer", "QA-13/rframe", ["F5", ".", "F5", "i", "F5"]],
  ["QA-13/rframe", "QA-13/oe3", [".", "Delete", "F5"]],
]) {
  test("MagicaVoxel scene links after editing " + source, async (t) => {
    const { page, errors } = await editor(t);
    page.on("response", (response) => {
      if (response.status() >= 400) t.diagnostic(response.url());
    });
    t.after(() => assert.deepEqual(errors, []));
    async function exportScene() {
      await openMenu(page, "export");
      const pending = page.waitForEvent("download");
      await page.click("#export-scene");
      return sceneContents(await readFile(await (await pending).path()));
    }
    await page.click("#help");
    await page.selectOption("#key-profile", "magic");
    await page.keyboard.press("Escape");
    await page.setInputFiles("#input", {
      name: "sample.vox",
      mimeType: "application/octet-stream",
      buffer: fixture(source),
    });
    await page.getByRole("button", { name: "Открыть копию" }).click();
    await page.getByText("sample.vbox", { exact: true }).first().waitFor();
    assert.deepEqual(await exportScene(), sceneContents(fixture(source)));
    await page.click("button[data-mode=world]");
    await page.getByText("Объект 2", { exact: true }).filter({ visible: true }).first().click();
    assert.equal(await page.inputValue("#object-layer"), "1");
    await page.click("#enter-model");
    await page.fill("#index", "79");
    await page.press("#index", "Enter");
    await page.focus("#viewport");
    for (const key of steps) await page.keyboard.press(key);
    const saved = await exportScene();
    assert.deepEqual(saved, sceneContents(fixture(expected)));
    await page.click("#undo");
    const undone = await exportScene();
    assert.notDeepEqual(undone, saved);
    await page.click("#redo");
    assert.deepEqual(await exportScene(), saved);
  });
}
