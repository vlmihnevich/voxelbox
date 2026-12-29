import { openMenu } from "./menubar.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { editor } from "./launch.js";
import { openPanel } from "./panels.js";
import { decodeVox } from "../../src/io/vox.ts";
import { decodeWorkspace } from "../../src/io/project.ts";
import { decodeSceneVox } from "../../src/io/vox-scene.ts";

async function workspace(t) {
  const { page, errors } = await editor(t);
  t.after(() => assert.deepEqual(errors, []));
  await page.waitForSelector("#swatches button:nth-child(255)", { state: "attached" });
  await page.evaluate(() =>
    Object.defineProperty(window, "showSaveFilePicker", { value: undefined, configurable: true }),
  );
  const file = async (id) => {
    await openMenu(page, id.startsWith("export") ? "export" : "file");
    await page.click("#" + id);
  };
  const snapshot = async (id) => {
    const wait = page.waitForEvent("download");
    if (id === "save") await page.click("#save");
    else await file(id);
    const download = await wait;
    return new Uint8Array(await readFile(await download.path()));
  };
  const vox = async () => decodeVox(await snapshot("export")).volume;
  async function blank() {
    await file("new");
    await page.click(".vb-dialog button[value=create]");
    await page.click("#views");
    await page.click('#view-menu [data-view="top"]');
    const box = await page.locator("#viewport").boundingBox();
    const k = Math.min(box.width * 0.68, box.height * 0.76) / 32;
    return (x, y) => [
      box.x + box.width / 2 + (x + 0.5 - 16) * k,
      box.y + box.height / 2 - (y + 0.5 - 16) * k,
    ];
  }
  async function drag(from, to, mod = null) {
    if (mod) await page.keyboard.down(mod);
    await page.mouse.move(...from);
    await page.mouse.down();
    await page.mouse.move(...to, { steps: 5 });
    await page.mouse.up();
    if (mod) await page.keyboard.up(mod);
  }
  return { page, file, blank, vox, snapshot, drag };
}

test("continuous paint, erasure, mirror, cancellation and export share exact cells", async (t) => {
  const { page, blank, vox, drag } = await workspace(t);
  const cell = await blank();
  await drag(cell(4, 12), cell(22, 12));
  assert.equal((await vox()).count, 19);
  await page.click("#undo");
  assert.equal(await page.textContent("#count"), "0");
  await page.click("#redo");
  await page.keyboard.press("p");
  await openPanel(page, "palette");
  await page.click('#swatches button[value="37"]');
  await drag(cell(6, 12), cell(10, 12));
  let v = await vox();
  assert.equal(v.get(10, 12, 0), 37);
  assert.equal(v.get(11, 12, 0), 1);
  await page.keyboard.press("e");
  await page.mouse.move(...cell(10, 12));
  await page.mouse.down();
  await page.mouse.move(...cell(16, 12));
  await page.keyboard.press("Escape");
  await page.mouse.up();
  assert.equal((await vox()).count, 19);
  await page.mouse.click(...cell(10, 12));
  assert.equal((await vox()).count, 18);
  await page.keyboard.press("a");
  await openPanel(page, "tools");
  await page.click('[data-mirror="x"]');
  await page.mouse.click(...cell(3, 3));
  v = await vox();
  assert.equal(v.get(3, 3, 0), 37);
  assert.equal(v.get(28, 3, 0), 37);
});
test("drag a 3D box, extrude a face, marquee through depth, move and subtract a selection", async (t) => {
  const { page, blank, vox, drag } = await workspace(t);
  const cell = await blank();
  await page.keyboard.press("b");
  await page.fill("#depth", "3");
  await drag(cell(10, 10), cell(14, 14));
  assert.equal((await vox()).count, 75);
  await page.keyboard.press("g");
  await page.fill("#depth", "2");
  await page.mouse.click(...cell(12, 12));
  assert.equal((await vox()).count, 125);
  await page.keyboard.press("m");
  await page.click('[data-select="marquee"]');
  await drag(cell(9, 9), cell(15, 15));
  assert.match(await page.textContent("#region-info"), /125/);
  await page.click('[data-combine="subtract"]');
  await drag(cell(9, 9), cell(11.5, 15));
  assert.match(await page.textContent("#region-info"), /75/);
  await drag(cell(12, 12), cell(17, 12), "Control");
  let v = await vox();
  assert.equal(v.get(12, 12, 0), 0);
  assert.equal(v.get(17, 12, 0), 1);
  assert.equal(v.get(11, 12, 0), 1);
  await page.click("#undo");
  v = await vox();
  assert.equal(v.get(12, 12, 0), 1);
  assert.equal(v.get(17, 12, 0), 0);
});
test("screen lasso, palette selection, duplicate across layers and recover a backup", async (t) => {
  const { page, blank, vox, drag, file } = await workspace(t);
  const cell = await blank();
  await page.keyboard.press("b");
  await drag(cell(7, 7), cell(11, 11));
  await page.keyboard.press("m");
  await page.click('[data-select="lasso"]');
  await page.mouse.move(...cell(6, 6));
  await page.mouse.down();
  for (const p of [
    [9.5, 6],
    [9.5, 12],
    [6, 12],
    [6, 6],
  ])
    await page.mouse.move(...cell(...p), { steps: 3 });
  await page.mouse.up();
  assert.match(await page.textContent("#region-info"), /15/);
  await page.keyboard.press("Control+c");
  await page.click("#add-layer");
  await page.keyboard.press("Control+v");
  await page.locator("#placement input").first().fill("15");
  await page.keyboard.press("Enter");
  assert.equal((await vox()).count, 40);
  await page.waitForTimeout(1600);
  await page.reload();
  await file("recover");
  await page.click("button[value=restore]");
  assert.equal((await vox()).count, 40);
  assert.equal(await page.textContent("#dirty"), "●");
});
test("file replacement handles save as, malformed input, cancellation, .vbox and scene VOX", async (t) => {
  const { page, file, snapshot } = await workspace(t);
  const scene = decodeSceneVox(await snapshot("export-scene"));
  assert.equal(scene.data.models.size, 1);
  const bytes = await snapshot("save");
  assert.equal(decodeWorkspace(bytes).data.models.values().next().value.layers.length, 7);
  await page.click("#add-layer");
  await page.setInputFiles("#input", {
    name: "bad.vox",
    mimeType: "application/octet-stream",
    buffer: Buffer.from("corrupt"),
  });
  await page.waitForFunction(() => document.querySelector("#message").textContent.includes("VOX"));
  assert.equal(await page.locator(".layer-row").count(), 8);
  await file("new");
  await page.click("button[value=create]");
  await page.click("button[value=cancel]");
  assert.equal(await page.locator(".layer-row").count(), 8);
  const input = {
    name: "roundtrip.vbox",
    mimeType: "application/octet-stream",
    buffer: Buffer.from(bytes),
  };
  await page.setInputFiles("#input", input);
  await page.click("button[value=discard]");
  await page.waitForFunction(
    () => document.getElementById("filename").textContent === "roundtrip.vbox",
  );
  assert.equal(await page.locator(".layer-row").count(), 7);
  assert.equal(await page.textContent("#dirty"), "");
});
test("layer pick and Enter during Ctrl-drag do not leak a second click or leave stale gestures", async (t) => {
  const { page, blank, vox } = await workspace(t);
  const cell = await blank();
  await page.mouse.click(...cell(9, 9));
  await page.click("#add-layer");
  await page.keyboard.down("Shift");
  await page.keyboard.down("Alt");
  await page.mouse.dblclick(...cell(9, 9));
  await page.keyboard.up("Alt");
  await page.keyboard.up("Shift");
  assert.equal(await page.textContent("#count"), "1");
  assert.equal(await page.inputValue("#layer-name"), "Слой 1");
  await page.keyboard.down("Control");
  await page.mouse.down();
  await page.mouse.move(...cell(14, 9), { steps: 4 });
  await page.keyboard.press("Enter");
  await page.mouse.move(...cell(17, 9));
  await page.mouse.up();
  await page.keyboard.up("Control");
  const v = await vox();
  assert.equal(v.count, 1);
  assert.equal(v.get(14, 9, 0), 1);
  await page.keyboard.press("Control+z");
  assert.equal((await vox()).get(9, 9, 0), 1);
  await page.keyboard.press("Control+z");
  assert.equal(await page.locator("#layer-list .layer-row").count(), 1);
});
test("dragging the non-active member moves both selected layers in one transaction", async (t) => {
  const { page, blank, snapshot, drag } = await workspace(t);
  const cell = await blank();
  await page.mouse.click(...cell(8, 10));
  await page.click("#add-layer");
  await page.mouse.click(...cell(15, 10));
  await page
    .locator("#layer-list .layer-select")
    .last()
    .click({ modifiers: ["Control"] });
  assert.match(await page.textContent("#layer-count"), /2 \/ 2/);
  await drag(cell(15, 10), cell(21, 10), "Control");
  const model = async () =>
    decodeWorkspace(await snapshot("save"))
      .data.models.values()
      .next().value;
  const moved = await model();
  assert.equal(moved.layers[0].volume.get(14, 10, 0), 1);
  assert.equal(moved.layers[1].volume.get(21, 10, 0), 1);
  await page.click("#undo");
  const restored = await model();
  assert.equal(restored.layers[0].volume.get(8, 10, 0), 1);
  assert.equal(restored.layers[1].volume.get(15, 10, 0), 1);
});
test("selection brushes share the exact mirrored footprint and shape controls", async (t) => {
  const { page, blank, drag, vox } = await workspace(t);
  const cell = await blank();
  await openPanel(page, "tools");
  await page.click('[data-mirror="x"]');
  await page.mouse.click(...cell(7, 15));
  await page.keyboard.press("m");
  await page.click('[data-select="brush"]');
  await page.mouse.click(...cell(7, 15));
  assert.match(await page.textContent("#region-info"), /2 вокс/);
  await page.keyboard.press("l");
  assert.equal(await page.getAttribute('[data-tool="select"]', "aria-pressed"), "true");
  await drag(cell(6, 15), cell(8, 15));
  assert.match(await page.textContent("#region-info"), /2 вокс/);
  await page.keyboard.press("Delete");
  assert.equal((await vox()).count, 0);
  await page.click("#undo");
  assert.equal((await vox()).count, 2);
});
test("a held animation frame gets its own first key at edit time and undo removes that key", async (t) => {
  const { page, blank, snapshot } = await workspace(t);
  const cell = await blank();
  await page.mouse.click(...cell(8, 10));
  await page.keyboard.press("F5");
  await page.keyboard.press("Period");
  await page.waitForSelector("#held-frame");
  await page.mouse.click(...cell(16, 10));
  assert.equal(await page.isVisible("#held-frame"), false);
  const { data } = decodeWorkspace(await snapshot("save"));
  const shape = data.nodes[0].shapes;
  assert.equal(shape.length, 2);
  assert.equal(data.models.get(shape[0].model).visibleVolume.count, 1);
  assert.equal(data.models.get(shape[1].model).visibleVolume.count, 2);
  await page.click("#undo");
  assert.equal(await page.textContent("#count"), "1");
  assert.ok(await page.isVisible("#held-frame"));
});
