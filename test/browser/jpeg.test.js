import { openMenu } from "./menubar.js";
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { editor } from "./launch.js";

async function shoot(page) {
  const wait = page.waitForEvent("download");
  await page.click("#export-confirm");
  const download = await wait;
  const data = await readFile(await download.path());
  assert.match(download.suggestedFilename(), /\.jpg$/);
  assert.equal(data.readUInt16BE(0), 0xffd8);
  assert.equal(data.readUInt16BE(data.length - 2), 0xffd9);
  return page.evaluate(async (encoded) => {
    const image = new Image();
    image.src = "data:image/jpeg;base64," + encoded;
    await image.decode();
    const { width, height } = image;
    const ctx = new OffscreenCanvas(width, height).getContext("2d");
    ctx.drawImage(image, 0, 0);
    return {
      width,
      height,
      corner: [...ctx.getImageData(1, 1, 1, 1).data],
      center: [...ctx.getImageData(width >> 1, height >> 1, 1, 1).data],
    };
  }, data.toString("base64"));
}

test("JPEG takes a clean view, flattens alpha onto the selected background and leaves no edit", async (t) => {
  const { page, errors } = await editor(t);
  await page.waitForSelector(".layer-row.active");
  const size = await page.locator("#viewport").evaluate((c) => [c.width, c.height]);
  await page.keyboard.press("Shift+6");
  await page.waitForSelector("#exchange-export[open]");
  assert.equal(await page.inputValue("#export-format"), "jpeg");
  assert.ok(await page.isHidden("#export-scope"));
  await page.fill("#export-quality", "101");
  await page.click("#export-confirm");
  assert.equal(await page.isVisible("#exchange-export"), true);
  await page.fill("#export-quality", "98");
  await page.selectOption("#export-background", "color");
  await page.fill("#export-matte", "#ddaa33");
  const result = await shoot(page);
  assert.deepEqual([result.width, result.height], size);
  assert.ok(
    result.corner.every((v, i) => Math.abs(v - [221, 170, 51, 255][i]) <= 2),
    JSON.stringify(result),
  );
  assert.notDeepEqual(result.center, result.corner);
  assert.equal(await page.textContent("#dirty"), "");
  await openMenu(page, "export");
  await page.click("#export-more");
  await page.selectOption("#export-format", "iso");
  assert.ok(await page.isVisible("#export-turn"));
  assert.ok(await page.isHidden("#export-quality"));
  await page.keyboard.press("Escape");
  assert.deepEqual(errors, []);
});

test("JPEG renders the current output at its own resolution and does not save the transparency grid", async (t) => {
  const { page, errors } = await editor(t, { width: 1100, height: 700 });
  await page.waitForSelector(".layer-row.active");
  await page.keyboard.press("F2");
  await page.waitForSelector("#rt-save");
  await page.evaluate(() => {
    for (const [key, v] of Object.entries({
      sizeMode: "custom",
      width: 172,
      height: 134,
      samples: 2,
      transparent: true,
      ground: false,
    })) {
      const el = document.getElementById("rt-" + key);
      if (el.type === "checkbox") el.checked = v;
      else el.value = String(v);
      el.dispatchEvent(new Event("change", { bubbles: true }));
    }
  });
  await page.waitForFunction(() => document.querySelector("#render-panel").dataset.samples === "2");
  await openMenu(page, "export");
  await page.click("#export-more");
  await page.selectOption("#export-format", "jpeg");
  const result = await shoot(page);
  assert.deepEqual([result.width, result.height], [172, 134]);
  assert.deepEqual(result.corner, [255, 255, 255, 255]);
  assert.notDeepEqual(result.center, result.corner);
  assert.equal(await page.getAttribute("body", "data-mode"), "render");
  assert.deepEqual(errors, []);
});
