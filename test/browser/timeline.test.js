import { test } from "node:test";
import assert from "node:assert/strict";
import { editor } from "./launch.js";

async function workspace(t) {
  const { page, errors } = await editor(t, { width: 1280, height: 720 });
  await page.waitForSelector("#layer-list .active");
  await page.click("#timeline-toggle");
  await page.waitForSelector("#frame-strip");
  t.after(() => assert.deepEqual(errors, []));
  return page;
}
const frames = (page) =>
  page
    .locator("#frame-marks .frame-mark")
    .evaluateAll((nodes) => nodes.map((node) => +node.dataset.frame).sort((a, b) => a - b));
async function set(page, id, value) {
  await page.fill(id, String(value));
  await page.press(id, "Enter");
}

test("time changes cancel a draft even when consecutive frames share one model", async (t) => {
  const page = await workspace(t);
  await page.click("#manipulate");
  await page.locator("#transform-values input").first().fill("1");
  await page.click("#frame-next");
  assert.equal(await page.isVisible("#manipulator"), false);
  assert.equal(await page.textContent("#dirty"), "");
  await page.click("#manipulate");
  await page.locator("#transform-values input").first().fill("2");
  await page.click("#frame-play");
  await page.waitForFunction(() => document.querySelector("#frame-current").valueAsNumber > 1);
  assert.equal(await page.isVisible("#manipulator"), false);
  await page.keyboard.press("j");
  assert.equal(await page.getAttribute("#frame-play", "aria-pressed"), "false");
  assert.equal(await page.isVisible("#manipulator"), true);
  await page.keyboard.press("Escape");
  assert.equal(await page.textContent("#dirty"), "");
  assert.deepEqual(await frames(page), []);
});

test("geometry keys keep independent voxel layers, group edits are atomic", async (t) => {
  const page = await workspace(t);
  const initial = await page.locator(".layer-row").count();
  await set(page, "#frame-current", 5);
  await page.click("#frame-key");
  await page.click("#add-layer");
  assert.equal(await page.locator(".layer-row").count(), initial + 1);
  await set(page, "#frame-current", 0);
  assert.equal(await page.locator(".layer-row").count(), initial);
  await set(page, "#frame-current", 5);
  assert.equal(await page.locator(".layer-row").count(), initial + 1);
  await set(page, "#frame-current", 12);
  await page.click("#frame-key");
  await set(page, "#frame-current", 30);
  await page.click("#frame-edit");
  await page.click("#frame-add-keys");
  await page.click("#frame-select-all");
  assert.deepEqual(await frames(page), [5, 12, 30]);
  await set(page, "#frame-delta", 7);
  await page.click('[data-key-op="copy"]');
  assert.deepEqual(await frames(page), [5, 12, 30], "occupied frame prevents copying the whole group");
  await set(page, "#frame-delta", 3);
  await page.click('[data-key-op="move"]');
  assert.deepEqual(await frames(page), [8, 15, 33]);
  await page.click('[data-key-op="reverse"]');
  assert.deepEqual(await frames(page), [8, 26, 33]);
  await page.click('[data-key-op="delete"]');
  assert.deepEqual(await frames(page), []);
  await page.click("#undo");
  assert.deepEqual(await frames(page), [8, 26, 33]);
  await page.click("#frame-edit");
  await page.selectOption("#frame-channel", "keys");
  assert.deepEqual(await frames(page), [8]);
  await page.selectOption("#frame-channel", "shapes");
  assert.deepEqual(await frames(page), [26, 33]);
});

test("timeline drag, local view, pause and a bounded play range", async (t) => {
  const page = await workspace(t);
  await page.click('#modes [data-mode="world"]');
  await set(page, "#frame-current", 10);
  await page.click("#frame-key");
  await page.click("#add-object");
  await page.click('dialog button[value="create"]');
  await page.waitForFunction(() => document.querySelectorAll("#objects .object-row").length === 2);
  await page.click("#frame-scope");
  assert.deepEqual(await frames(page), []);
  await page.click("#frame-scope");
  assert.deepEqual(await frames(page), [10]);
  const strip = page.locator("#frame-strip");
  const rect = await strip.boundingBox();
  await page.mouse.move(rect.x + (rect.width * 10) / 60, rect.y + 26);
  await page.mouse.down();
  await page.mouse.move(rect.x + (rect.width * 20) / 60, rect.y + 26, { steps: 6 });
  await page.mouse.up();
  assert.deepEqual(await frames(page), [20]);
  await page.click("#frame-config");
  await set(page, "#frame-start", 18);
  await set(page, "#frame-end", 23);
  await set(page, "#frame-fps", 12);
  await page.uncheck("#frame-loop-option");
  await page.keyboard.press("Escape");
  await page.click("#frame-first");
  assert.equal(await page.inputValue("#frame-current"), "18");
  await page.click("#frame-play");
  await page.waitForFunction(
    () =>
      document.querySelector("#frame-current").value === "23" &&
      document.querySelector("#frame-play").getAttribute("aria-pressed") === "false",
  );
  await page.click("#frame-config");
  await page.check("#frame-loop-option");
  await page.keyboard.press("Escape");
  await page.keyboard.press("Shift+Space");
  await page.waitForFunction(() => document.querySelector("#frame-current").value !== "23");
  await page.keyboard.press("Shift+Space");
  const paused = await page.inputValue("#frame-current");
  await page.waitForTimeout(180);
  assert.equal(await page.inputValue("#frame-current"), paused);
  await page.click("#frame-export");
  assert.equal(await page.inputValue("#seq-start"), "18");
  assert.equal(await page.inputValue("#seq-end"), "23");
  await page.keyboard.press("Escape");
  for (const [width, height] of [
    [320, 640],
    [390, 844],
    [740, 600],
    [1024, 700],
    [1390, 800],
  ]) {
    await page.setViewportSize({ width, height });
    assert.ok(
      await page.locator("#timeline").evaluate((e) => e.scrollWidth <= e.clientWidth),
      "timeline width " + width,
    );
  }
});

test("sprite sheet and VOX sequences use the project file dialog and independent frames", async (t) => {
  const page = await workspace(t);
  const sheet = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 8;
    c.height = 4;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#ffa000";
    ctx.fillRect(1, 1, 1, 1);
    ctx.fillStyle = "#0011ff";
    ctx.fillRect(5, 1, 2, 2);
    return c.toDataURL().split(",")[1];
  });
  await page.setInputFiles("#frame-files", {
    name: "sprite.png",
    mimeType: "image/png",
    buffer: Buffer.from(sheet, "base64"),
  });
  await page.fill('dialog input[name="columns"]', "2");
  await page.fill('dialog input[name="step"]', "5");
  await page.click('dialog button[value="open"]');
  await page.waitForFunction(() => document.querySelector("#count").textContent === "1");
  assert.deepEqual(await frames(page), [0, 5]);
  await page.keyboard.press("Control+Period");
  assert.equal(await page.inputValue("#frame-current"), "5");
  assert.equal(await page.textContent("#count"), "4");
  await page.keyboard.press("Control+Comma");
  assert.equal(await page.textContent("#count"), "1");
  const files = await page.evaluate(async () => {
    const { encodeVox } = await import("/src/io/vox.ts");
    const { VoxelDocument } = await import("/src/model/document.ts");
    return [2, 1].map((n) => {
      const doc = new VoxelDocument();
      for (let i = 0; i < n; i++) doc.layers[0].volume.set(i, 0, 0, n);
      const bytes = encodeVox({ volume: doc.visibleVolume, palette: doc.palette });
      return { n, data: [...bytes] };
    });
  });
  await page.setInputFiles(
    "#frame-files",
    files.map(({ n, data }) => ({
      name: n + ".vox",
      mimeType: "application/octet-stream",
      buffer: Buffer.from(data),
    })),
  );
  await page.click('dialog button[value="open"]');
  await page.waitForFunction(() => document.querySelector("#frame-range").textContent.includes("0–1 "));
  assert.equal(await page.textContent("#count"), "1");
  await page.click("#frame-next");
  assert.equal(await page.textContent("#count"), "2");
  await page.keyboard.press("F6");
  assert.deepEqual(await frames(page), [0]);
  await page.keyboard.press("F5");
  assert.deepEqual(await frames(page), [0, 1]);
});

test("pack and unpack selected objects through the timeline settings", async (t) => {
  const page = await workspace(t);
  await page.click('#modes [data-mode="world"]');
  await page.click("#clone-object");
  await page.click("#select-objects");
  const count = () => page.locator("#objects .object-row").count();
  assert.equal(await count(), 2);
  await page.click("#frame-config");
  await page.click("#frame-pack");
  await page.fill('dialog input[name="step"]', "8");
  await page.click('dialog button[value="create"]');
  await page.waitForFunction(() => document.querySelectorAll("#objects .object-row").length === 1);
  assert.deepEqual(await frames(page), [0, 8]);
  await page.click("#frame-config");
  await page.click("#frame-unpack");
  await page.click('dialog button[value="create"]');
  await page.waitForFunction(() => document.querySelectorAll("#objects .object-row").length === 2);
  assert.deepEqual(await frames(page), []);
  await page.click("#undo");
  assert.deepEqual(await frames(page), [0, 8]);
});

test("local geometry and pose cycles do not change the playback loop", async (t) => {
  const page = await workspace(t);
  await set(page, "#frame-current", 1);
  await page.click("#frame-key");
  await set(page, "#frame-current", 3);
  await page.click("#frame-key");
  await page.click("#add-layer");
  const layerCount = await page.locator(".layer-row").count();
  await page.click("#frame-edit");
  await page.click("#frame-add-keys");
  await page.keyboard.press("Escape");
  await page.click("#frame-config");
  await page.check("#loop-shape");
  await page.check("#loop-transform");
  assert.ok(await page.isChecked("#frame-loop-option"));
  await page.keyboard.press("Escape");
  await set(page, "#frame-current", 4);
  assert.equal(await page.locator(".layer-row").count(), layerCount - 1);
  await page.click("#undo");
  await page.click("#frame-config");
  assert.ok(await page.isChecked("#loop-shape"));
  assert.ok(!(await page.isChecked("#loop-transform")));
  await page.keyboard.press("Escape");
  await page.click("#undo");
  assert.equal(await page.locator(".layer-row").count(), layerCount);
});
