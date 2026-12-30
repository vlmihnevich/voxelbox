// Capture the editor's exports from the exact controls reached by readers.
// Full size movies stay outside the editor. Only the small players are embedded.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { editor } from "../test/browser/launch.js";
import { openMenu } from "../test/browser/menubar.js";
const path = (s) => fileURLToPath(new URL("../" + s, import.meta.url));
const end = [];
const { page, errors } = await editor(
  { after: (f) => end.unshift(f) },
  { width: 1380, height: 860, hardware: true },
);
const root = page.url();
page.setDefaultTimeout(60000);
async function visit(slug) {
  await page.goto(new URL("/docs/" + slug, root).href);
  await page.waitForSelector("#manual .manual-article");
}
async function trains() {
  await visit("worlds");
  await page.getByRole("button", { name: "Неоновый меридиан" }).click();
  await page.locator(".manual-angles button").nth(1).click();
  await page.locator(".manual-world .manual-primary").click();
  await page.waitForFunction(
    () => document.getElementById("filename").textContent === "Неоновый меридиан.vbox",
  );
  await openMenu(page, "export");
  await page.click("#export-video");
  await page.selectOption("#seq-size", "hd");
  assert.equal(await page.inputValue("#seq-engine"), "raster");
  assert.equal(await page.inputValue("#seq-source"), "frames");
  assert.equal(await page.inputValue("#seq-start"), "0");
  assert.equal(await page.inputValue("#seq-end"), "239");
}
async function orbit() {
  await visit("recipes/orbit");
  await page.getByRole("button", { name: "Открыть с настройками" }).click();
  await page.click("#rt-video");
  assert.equal(await page.inputValue("#seq-source"), "orbit");
  assert.equal(await page.inputValue("#seq-engine"), "trace");
  assert.equal(await page.inputValue("#seq-count"), "192");
  assert.equal(await page.inputValue("#seq-angle"), "360");
  assert.equal(await page.inputValue("#seq-shutter"), "90");
  assert.equal(await page.inputValue("#seq-samples"), "24");
  assert.equal(await page.isChecked("#seq-animate"), true);
  assert.equal(await page.inputValue("#seq-end"), "191");
}
try {
  await mkdir(path("out/tutorials/"), { recursive: true });
  for (const [id, setup, frames, width, height] of [
    ["trains", trains, 240, 1280, 720],
    ["orbit", orbit, 192, 1920, 1080],
  ]) {
    if (process.argv.length > 2 && !process.argv.includes(id)) continue;
    await setup();
    assert.equal(await page.inputValue("#seq-fps"), "24");
    assert.equal(await page.inputValue("#seq-type"), "mp4");
    console.log(id, await page.textContent("#seq-info"));
    const file = path("out/tutorials/" + id + ".mp4");
    const download = page.waitForEvent("download", { timeout: 3600000 });
    await page.click("#sequence-dialog [value=start]");
    const timer = setInterval(
      async () =>
        console.log(
          id,
          await page
            .locator("#sequence-progress p")
            .textContent({ timeout: 1000 })
            .catch(() => ""),
        ),
      30000,
    );
    try {
      await page.waitForSelector("#sequence-progress", { state: "detached", timeout: 3600000 });
      assert.match(await page.textContent("#message"), /Сохранено видео/);
      await (await download).saveAs(file);
    } finally {
      clearInterval(timer);
    }
    const media = JSON.parse(
      execFileSync("ffprobe", ["-v", "error", "-count_frames", "-show_streams", "-of", "json", file]),
    );
    assert.equal(media.streams.length, 1);
    const [s] = media.streams;
    assert.deepEqual(
      [s.codec_name, s.width, s.height, s.r_frame_rate, +s.nb_read_frames, +s.duration],
      ["h264", width, height, "24/1", frames, frames / 24],
    );
    execFileSync("ffmpeg", [
      "-v",
      "error",
      "-y",
      "-i",
      file,
      "-vf",
      "scale=768:432:flags=lanczos",
      "-an",
      "-c:v",
      "libx264",
      "-pix_fmt",
      "yuv420p",
      "-crf",
      "22",
      "-movflags",
      "+faststart",
      path("docs/media/" + id + ".mp4"),
    ]);
    console.log(id, s.duration, s.width, s.height, s.nb_read_frames, errors);
  }
  assert.deepEqual(errors, []);
} finally {
  for (const f of end) await f();
}
