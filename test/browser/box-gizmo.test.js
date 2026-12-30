import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { editor } from "./launch.js";
import { decodeWorkspace } from "../../src/io/project.ts";
import { OrbitCamera } from "../../src/view/camera.ts";

const idle = (page) =>
  page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
const values = (page, id = "values") =>
  page.locator("#transform-" + id + " input").evaluateAll((fs) => fs.map((f) => f.valueAsNumber));
async function blank(t) {
  const { page, errors } = await editor(t);
  t.after(() => assert.deepEqual(errors, []));
  await page.evaluate(() => Object.defineProperty(window, "showSaveFilePicker", { value: undefined }));
  await page.click("#file-button");
  await page.click("#new");
  await page.click('.vb-dialog button[value="create"]');
  await page.click("#views");
  await page.click('#view-menu [data-view="top"]');
  const rect = await page.locator("#viewport").boundingBox();
  const k = Math.min(rect.width * 0.68, rect.height * 0.76) / 32;
  const cell = (x, y) => [
    rect.x + rect.width / 2 + (x + 0.5 - 16) * k,
    rect.y + rect.height / 2 - (y + 0.5 - 16) * k,
  ];
  async function drag(from, to, { shift = false, button = "left", hold = false } = {}) {
    await page.mouse.move(...from);
    if (shift) await page.keyboard.down("Shift");
    await page.mouse.down({ button });
    await page.mouse.move(...to, { steps: 4 });
    if (!hold) await page.mouse.up({ button });
    if (shift) await page.keyboard.up("Shift");
    await idle(page);
  }
  async function grip(side, part, dx, dy, settings) {
    await idle(page);
    const handle = page.locator('[data-box-side="' + side + '"] [data-box-action="' + part + '"]');
    const { x, y, width, height } = await handle.boundingBox();
    const p = [x + width / 2, y + height / 2];
    await drag(p, [p[0] + dx * k, p[1] + dy * k], settings);
  }
  async function save() {
    const download = page.waitForEvent("download");
    await page.click("#save");
    const workspace = decodeWorkspace(await readFile(await (await download).path()));
    return workspace.data.models.get("m1").layers[0].volume;
  }
  return { page, cell, drag, grip, save };
}

test("B stays immediate by default. Six opted-in handles edit a draft and Enter commits exactly one step", async (t) => {
  const { page, cell, drag, grip, save } = await blank(t);
  await page.keyboard.press("b");
  assert.equal(await page.isChecked("#gizmo"), false);
  await drag(cell(11, 12), cell(13, 14));
  assert.equal(await page.textContent("#count"), "9");
  assert.ok(await page.isHidden("#manipulator"));
  await page.click("#undo");
  await page.check("#gizmo");
  await page.fill("#depth", "3");
  await drag(cell(10, 11), cell(14, 14));
  assert.deepEqual(await values(page), [5, 4, 3]);
  assert.deepEqual(await values(page, "origin"), [10, 11, 0]);
  assert.equal(await page.locator("#box-gizmo [data-box-side]").count(), 6);
  assert.equal(await page.textContent("#dirty"), "");
  assert.equal(await page.textContent("#count"), "0");
  assert.ok(await page.isDisabled("#undo"));
  assert.ok(await page.isDisabled("#redo"));
  await grip("+x", "move", 2, 0);
  assert.deepEqual(await values(page, "origin"), [12, 11, 0]);
  await grip("-x", "resize", -2, 0);
  assert.deepEqual(await values(page), [7, 4, 3]);
  assert.deepEqual(await values(page, "origin"), [10, 11, 0]);
  await grip("+y", "resize", 0, -2, { shift: true });
  assert.deepEqual(await values(page), [7, 8, 3]);
  assert.deepEqual(await values(page, "origin"), [10, 9, 0]);
  await grip("+z", "resize", Math.SQRT2, -Math.SQRT2);
  assert.deepEqual(await values(page), [7, 8, 5]);
  await page.keyboard.press("Control+z");
  assert.deepEqual(await values(page), [7, 8, 3]);
  await page.click("#redo");
  assert.deepEqual(await values(page), [7, 8, 5]);
  await page.click("#undo");
  await page.keyboard.press("Control+y");
  assert.equal(await page.textContent("#dirty"), "");
  await page.keyboard.press("Enter");
  assert.ok(await page.isHidden("#manipulator"));
  assert.equal(await page.textContent("#count"), "280");
  assert.equal(await page.textContent("#dirty"), "●");
  await page.click("#undo");
  assert.equal(await page.textContent("#count"), "0");
  assert.equal(await page.textContent("#dirty"), "");
  await page.click("#redo");
  const v = await save();
  assert.equal(v.count, 280);
  assert.equal(v.get(10, 9, 0), 1);
  assert.equal(v.get(16, 16, 4), 1);
  assert.equal(v.get(17, 16, 4), 0);
});

test("F1 controls the same local timeline and console focus never commits a box", async (t) => {
  const { page, cell, drag } = await blank(t);
  const field = page.locator("#command-console input");
  const run = async (line) => {
    await field.fill(line);
    await field.press("Enter");
    await page.waitForFunction(() => !document.querySelector("#command-console form button").disabled);
    assert.equal(await page.locator("#command-console .command-error").count(), 0);
  };
  await page.keyboard.press("F1");
  await run("set b_mode box | set b_gizmo 1");
  await field.press("Escape");
  assert.ok(await page.isChecked("#gizmo"));
  await drag(cell(12, 13), cell(15, 16));
  await page.selectOption("#box-direction", "-1");
  const width = page.locator("#transform-values input").first();
  await width.fill("6");
  await width.blur();
  assert.deepEqual(await values(page, "origin"), [10, 13, 0]);
  await page.keyboard.press("F1");
  await run("cmd undo_brush");
  assert.deepEqual(await values(page), [4, 4, 1]);
  await run("cmd redo_brush");
  assert.deepEqual(await values(page), [6, 4, 1]);
  await page.locator("#viewport").focus();
  await page.keyboard.press("Enter");
  assert.ok(await page.isVisible("#manipulator"));
  assert.equal(await page.textContent("#count"), "0");
  await field.press("Escape");
  assert.ok(await page.isVisible("#manipulator"));
  await page.keyboard.press("Escape");
  assert.equal(await page.textContent("#dirty"), "");
  assert.ok(await page.isHidden("#manipulator"));
});

test("volume selection, mask and live mirror changes use the same bounds without a document edit until applied", async (t) => {
  const { page, cell, drag, save } = await blank(t);
  await page.keyboard.press("m");
  await page.click('[data-select="box"]');
  await page.check("#gizmo");
  await drag(cell(10, 10), cell(15, 14));
  assert.deepEqual(await values(page), [6, 5, 1]);
  await page.click("#transform-commit");
  assert.match(await page.textContent("#region-info"), /6 × 5 × 1/);
  assert.equal(await page.textContent("#dirty"), "");
  await page.keyboard.press("b");
  await drag(cell(8, 11), cell(13, 12));
  await page.click('[data-mirror="x"]');
  await page.click("#transform-commit");
  assert.equal(await page.textContent("#count"), "8");
  const v = await save();
  assert.equal(v.get(10, 11, 0), 1);
  assert.equal(v.get(9, 11, 0), 0);
  assert.equal(v.get(21, 11, 0), 0);
  await page.selectOption("#mask", "off");
  await drag(cell(9, 10), cell(12, 10));
  await page.keyboard.press("Enter");
  const mirrored = await save();
  assert.equal(mirrored.get(9, 10, 0), 1);
  assert.equal(mirrored.get(22, 10, 0), 1);
});

test("camera orbit, interrupted grip, tool switch and frame change leave no stale brush edit", async (t) => {
  const { page, cell, drag, grip } = await blank(t);
  await page.keyboard.press("b");
  await page.check("#gizmo");
  await drag(cell(12, 12), cell(14, 14));
  await grip("+x", "resize", 2, 0, { hold: true });
  await page.keyboard.press("Control+z");
  await page.mouse.up();
  assert.deepEqual(await values(page), [3, 3, 1]);
  await grip("+x", "resize", 1, 0, { hold: true });
  await page.keyboard.press("Escape");
  await page.mouse.up();
  assert.equal(await page.textContent("#dirty"), "");
  await drag(cell(12, 12), cell(14, 14));
  await page.keyboard.press("v");
  assert.ok(await page.isHidden("#manipulator"));
  await page.mouse.click(...cell(9, 15));
  assert.equal(await page.textContent("#count"), "1");
  await page.click("#undo");
  await page.keyboard.press("b");
  await drag(cell(12, 12), cell(14, 14));
  const marker = page.locator('[data-box-side="+x"] rect');
  const before = await marker.boundingBox();
  await grip("+x", "resize", 3, 1, { button: "right" });
  assert.notDeepEqual(await marker.boundingBox(), before);
  assert.deepEqual(await values(page), [3, 3, 1]);
  await page.click("#timeline-toggle");
  await page.click("#frame-next");
  assert.ok(await page.isHidden("#manipulator"));
  assert.equal(await page.textContent("#dirty"), "");
  assert.equal(await page.locator(".frame-mark").count(), 0);
});

test("compact inspector keeps the twelve box targets clear of the panel at low camera angles", async (t) => {
  const { page, cell, drag } = await blank(t);
  await page.keyboard.press("b");
  await page.check("#gizmo");
  await drag(cell(10, 11), cell(14, 14));
  await page.click("#views");
  await page.click('#view-menu [data-view="iso"]');
  for (const [width, height] of [
    [1280, 720],
    [390, 844],
    [320, 640],
  ]) {
    await page.setViewportSize({ width, height });
    await idle(page);
    const blocked = await page.locator("#box-gizmo [data-box-action]").evaluateAll((nodes) =>
      nodes
        .map((n) => {
          const { x, y, width, height } = n.getBoundingClientRect();
          return document.elementFromPoint(x + width / 2, y + height / 2)?.id;
        })
        .filter((id) => id !== "viewport"),
    );
    assert.deepEqual(blocked, [], String(width));
    assert.ok(await page.isVisible("#transform-commit"));
    assert.ok(await page.isVisible("#transform-cancel"));
  }
});

test("a long perspective grip drag measures cells at the moving face and reverses on lost capture", async (t) => {
  const { page, cell, drag } = await blank(t);
  await page.keyboard.press("b");
  await page.check("#gizmo");
  await page.fill("#depth", "7");
  await drag(cell(13, 12), cell(17, 16));
  await page.click("#views");
  await page.click('#view-menu [data-view="iso"]');
  await page.click("#projection");
  await idle(page);
  const viewport = await page.locator("#viewport").boundingBox();
  const camera = new OrbitCamera([32, 32, 32]);
  camera.target = [16, 16, 16];
  camera.setView("iso");
  camera.projection = "perspective";
  const projected = (z) => camera.screen([15.5, 14.5, z], viewport.width, viewport.height);
  const from = projected(7),
    to = projected(23);
  const grip = page.locator('[data-box-side="+z"]');
  const square = await grip.locator("rect").boundingBox();
  const p = [square.x + square.width / 2, square.y + square.height / 2];
  await drag(
    p,
    p.map((v, i) => v + to[i] - from[i]),
    { hold: true },
  );
  assert.deepEqual(await values(page), [5, 5, 23]);
  await grip.evaluate((el) =>
    el.addEventListener("pointermove", (e) => el.releasePointerCapture(e.pointerId), { once: true }),
  );
  await page.mouse.move(p[0], p[1] - 55);
  await page.mouse.up();
  assert.deepEqual(await values(page), [5, 5, 7]);
  assert.equal(await page.textContent("#dirty"), "");
});

test("Box picks both corners across the back walls, floor and existing faces", async (t) => {
  const { page, drag, save } = await blank(t);
  await page.keyboard.press("b");
  await page.click("#views");
  await page.click('#view-menu [data-view="iso"]');
  const { x, y, width, height } = await page.locator("#viewport").boundingBox();
  const camera = new OrbitCamera([32, 32, 32]);
  camera.target = [16, 16, 16];
  camera.setView("iso");
  const point = (...position) => {
    const [u, v] = camera.screen(position, width, height);
    return [x + u, y + v];
  };
  const wall = point(0, 16.5, 10.5);
  const floor = point(7.5, 11.5, 0);
  await drag(wall, floor, { hold: true });
  assert.deepEqual(await page.locator("#guide-info b").allTextContents(), ["8", "6", "11"]);
  await page.mouse.up();
  await idle(page);
  assert.equal(await page.textContent("#count"), "528");
  const volume = await save();
  assert.equal(volume.count, 528);
  assert.ok(volume.get(0, 16, 10));
  assert.ok(volume.get(7, 11, 0));
  await page.click("#undo");
  await page.check("#gizmo");
  await drag(floor, wall);
  assert.deepEqual(await values(page), [8, 6, 11]);
  assert.deepEqual(await values(page, "origin"), [0, 11, 0]);
  await page.keyboard.press("Enter");
  await idle(page);
  await drag(point(8, 13.5, 6.5), point(12.5, 9.5, 0));
  assert.deepEqual(await values(page), [5, 5, 7]);
  assert.deepEqual(await values(page, "origin"), [8, 9, 0]);
  await page.keyboard.press("Escape");
  await drag(point(15.5, 32, 12.5), point(20.5, 32, 18.5));
  assert.deepEqual(await values(page), [6, 1, 7]);
});
