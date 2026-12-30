import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { Input, BufferSource, ALL_FORMATS } from "mediabunny";
import { editor } from "./launch.js";
import { openMenu } from "./menubar.js";
import { frameFormats } from "../../src/model/frame-size.ts";

async function setup(t) {
  const { page, errors } = await editor(t, {
    width: 1220,
    height: 784,
    hardware: process.env.VOXELBOX_METAL === "1",
  });
  t.after(() => assert.deepEqual(errors, []));
  page.setDefaultTimeout(30000);
  await page.waitForSelector(".layer-row.active");
  return page;
}
const start = "#sequence-dialog [value=start]";
async function video(p) {
  await openMenu(p, "export");
  await p.click("#export-video");
  await p.waitForSelector("#seq-type");
}
const format = (p, id) => p.selectOption("#seq-type", id);

test("the live resolution opens formats from lighting and one undo restores both axes", async (t) => {
  const p = await setup(t);
  await p.keyboard.press("F2");
  const size = p.locator(".rt-state .rt-quick-format");
  await size.click();
  await p.waitForSelector(".action-menu [role=menuitem]");
  assert.equal(await p.locator(".action-menu [role=menuitem] svg").count(), frameFormats.length);
  await p.getByRole("menuitem", { name: /Вертикальный · 9:16/ }).click();
  await p.waitForFunction(() => document.querySelector("#rt-height").value === "1920");
  assert.equal(await p.inputValue("#rt-width"), "1080");
  assert.equal(await p.inputValue("#rt-sizeMode"), "vertical");
  await p.click("#undo");
  await p.waitForFunction(() => document.querySelector("#rt-sizeMode").value === "view");
  assert.equal(await p.textContent("#dirty"), "");
  await p.locator("#render-panel").getByRole("button", { name: "Кадр", exact: true }).click();
  await p.selectOption("#rt-sizeMode", "full-hd");
  await p.selectOption("#rt-sizeMode", "custom");
  assert.equal(await p.inputValue("#rt-sizeMode"), "custom");
  assert.ok(await p.isVisible("#rt-width"));
  await p.fill("#rt-width", "1240");
  await p.press("#rt-width", "Tab");
  await p.click("#rt-video");
  assert.match(await p.textContent("#seq-info"), /1240 × 1080/);
  await p.selectOption("#seq-size", "portrait-hd");
  await p.fill("#seq-fps", "30");
  assert.match(await p.textContent("#seq-info"), /720 × 1280.*4 с/);
  await p.keyboard.press("Escape");
  assert.equal(await p.inputValue("#rt-width"), "1240");
});

test("export is still usable without an encoder, pending checks cannot enable an invalid movie", async (t) => {
  const p = await setup(t);
  await p.evaluate(() =>
    Object.defineProperty(window, "VideoEncoder", { configurable: true, value: undefined }),
  );
  await video(p);
  await p.waitForSelector("#seq-warning:not(:empty)");
  assert.match(await p.textContent("#seq-warning"), /ZIP/);
  assert.ok(await p.isDisabled(start));
  await format(p, "webm");
  await p.waitForSelector("#seq-warning:not(:empty)");
  assert.ok(await p.isDisabled(start));
  await format(p, "zip");
  assert.ok(await p.isEnabled(start));
  assert.ok(await p.isHidden("#seq-size"));
  await p.selectOption("#seq-source", "frames");
  await p.fill("#seq-start", "20");
  await p.fill("#seq-end", "5");
  assert.ok(await p.locator("#seq-end").evaluate((el) => !el.validity.valid));
  await p.setViewportSize({ width: 320, height: 508 });
  for (const type of ["atlas", "zip", "mp4"]) {
    await format(p, type);
    assert.ok(
      await p.locator("#sequence-dialog").evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    );
  }
  await p.click("#sequence-dialog button[value=cancel]");
  assert.equal(await p.locator("dialog[open]").count(), 0);
  assert.ok(await p.isDisabled("#undo"));
});

test("direct MP4 and WebM exports encode exact frame counts, orientations and durations and preserve the draft", async (t) => {
  const p = await setup(t);
  const stage = () => p.locator("#viewport").evaluate((el) => [el.width, el.height]);
  const before = await stage();
  const zoom = await p.inputValue("#zoom-value");
  await p.click("#add-layer");
  let count = 0;
  for (const [type, codec, engine, w, h, fps] of [
    ["mp4", "avc", "raster", 720, 1280, 24],
    ["webm", "vp9", "trace", 1280, 720, 30],
  ]) {
    await video(p);
    await format(p, type);
    await p.selectOption("#seq-engine", engine);
    await p.selectOption("#seq-size", w > h ? "hd" : "portrait-hd");
    await p.fill("#seq-count", "4");
    await p.fill("#seq-angle", "35");
    await p.fill("#seq-fps", String(fps));
    if (engine === "trace") await p.fill("#seq-samples", "1");
    await p.waitForSelector(start + ":enabled, #seq-warning:not(:empty)");
    if (await p.isDisabled(start)) {
      t.diagnostic(type + " unavailable on this machine");
      await p.keyboard.press("Escape");
      continue;
    }
    const pending = p.waitForEvent("download", { timeout: 90000 });
    await p.click(start);
    const file = await pending;
    assert.ok(file.suggestedFilename().endsWith("-orbit." + type));
    const input = new Input({
      formats: ALL_FORMATS,
      source: new BufferSource(await readFile(await file.path())),
    });
    try {
      const track = await input.getPrimaryVideoTrack();
      assert.equal(await track.getCodec(), codec);
      assert.deepEqual([await track.getDisplayWidth(), await track.getDisplayHeight()], [w, h]);
      assert.equal((await track.computePacketStats()).packetCount, 4);
      assert.ok(Math.abs((await track.computeDuration()) - 4 / fps) < 0.002);
      assert.deepEqual(await input.getAudioTracks(), []);
    } finally {
      input.dispose();
    }
    await p.waitForSelector("body[data-mode=model]");
    await p.waitForFunction(() =>
      document.getElementById("message").textContent.includes("Сохранено видео"),
    );
    assert.equal(await p.textContent("#dirty"), "●");
    assert.equal(await p.inputValue("#zoom-value"), zoom);
    assert.deepEqual(await stage(), before);
    count++;
  }
  if (!count) t.skip("No WebCodecs encoder present. The fallback is verified separately.");
  await p.click("#undo");
  assert.equal(await p.textContent("#dirty"), "");
});

test("stopping video leaves no partial file, changed view or new undo entry", async (t) => {
  const p = await setup(t);
  const downloads = [];
  p.on("download", (d) => downloads.push(d.suggestedFilename()));
  await video(p);
  await p.selectOption("#seq-type", "webm");
  await p.selectOption("#seq-size", "hd");
  await p.fill("#seq-count", "320");
  await p.waitForSelector(start + ":enabled, #seq-warning:not(:empty)");
  if (await p.isDisabled(start)) return t.skip("VP9 not present");
  await p.click(start);
  await p.waitForFunction(() => document.querySelector("#sequence-progress progress")?.value > 0);
  await p.click("#sequence-progress button");
  await p.waitForSelector("#sequence-progress", { state: "detached" });
  await p.waitForFunction(() =>
    document.getElementById("message").textContent.includes("Экспорт остановлен"),
  );
  assert.deepEqual(downloads, []);
  assert.equal(await p.textContent("#dirty"), "");
  assert.ok(await p.isDisabled("#undo"));
});
