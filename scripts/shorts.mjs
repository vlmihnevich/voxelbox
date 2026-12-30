// Reproduce the tutorials in a real, isolated editor and verify the timeline
// of the downloaded file, including its number of decodable video frames.
import { editor } from "../test/browser/launch.js";
import { shorts, shotTiming, prepareShort } from "../src/model/shorts.ts";
import { encodeWorkspace } from "../src/io/project.ts";
import { gallery } from "../src/scene/examples.ts";
import { mkdir, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";

const args = process.argv.slice(2);
const proof = args.includes("--proof");
const dir = new URL("../out/tutorials/", import.meta.url);
await mkdir(dir, { recursive: true });
const cleanup = [];
const { page, errors } = await editor(
  { after: (fn) => cleanup.unshift(fn) },
  { width: 1376, height: 918, hardware: true },
);
page.setDefaultTimeout(60000);
const { fps, shutter } = shotTiming;
const count = proof ? 6 : shotTiming.frames;
const expected = proof ? [720, 1280] : [1080, 1920];
try {
  for (const [id, recipe] of Object.entries(shorts)) {
    if (args.some((v) => v.startsWith("shorts-")) && !args.includes(id)) continue;
    await page.reload();
    await page.waitForSelector(".layer-row.active");
    const { data, view } = gallery.find((item) => item.id === recipe.example).create();
    prepareShort(recipe, view.camera, data.render);
    const bytes = Buffer.from(encodeWorkspace(data, view));
    if (!proof) await writeFile(new URL(id + ".vbox", dir), bytes);
    await page.setInputFiles("#input", {
      name: id + ".vbox",
      mimeType: "application/octet-stream",
      buffer: bytes,
    });
    await page.waitForFunction(
      (n) => document.getElementById("filename").textContent === n,
      id + ".vbox",
    );
    await page.focus("#viewport");
    await page.keyboard.press("F2");
    await page.click("#rt-video");
    await page.selectOption("#seq-source", "orbit");
    await page.selectOption("#seq-engine", "trace");
    await page.selectOption("#seq-type", "mp4");
    if (proof) await page.selectOption("#seq-size", "portrait-hd");
    for (const [key, v] of Object.entries({
      count,
      fps,
      angle: Math.abs(recipe.arc),
      samples: proof ? 3 : shotTiming.samples,
      shutter,
    }))
      await page.fill("#seq-" + key, String(v));
    await page.setChecked("#seq-reverse", recipe.arc < 0);
    await page.waitForSelector("#sequence-dialog button[value=start]:enabled");
    const dest = fileURLToPath(new URL(id + (proof ? "-proof" : "") + ".mp4", dir));
    const saved = page.waitForEvent("download", { timeout: 3600000 });
    await page.click("#sequence-dialog button[value=start]");
    const timer = setInterval(
      async () =>
        console.log(
          id,
          await page
            .locator("#sequence-progress p")
            .textContent({ timeout: 1000 })
            .catch(() => ""),
        ),
      20000,
    );
    try {
      await page.waitForSelector("#sequence-dialog", { state: "detached" });
      await page.waitForSelector("#sequence-progress", { state: "detached", timeout: 3600000 });
      const message = await page.textContent("#message");
      assert.match(message, /Сохранено видео/);
      await (await saved).saveAs(dest);
    } finally {
      clearInterval(timer);
    }
    const probe = JSON.parse(
      execFileSync("ffprobe", ["-v", "error", "-count_frames", "-show_streams", "-of", "json", dest]),
    );
    assert.equal(probe.streams.length, 1);
    const [s] = probe.streams;
    assert.deepEqual(
      [s.codec_name, s.width, s.height, s.r_frame_rate, +s.nb_read_frames],
      ["h264", ...expected, fps + "/1", count],
    );
    console.log(id, s.width, s.height, s.duration, s.nb_read_frames, errors);
  }
  assert.deepEqual(errors, []);
} finally {
  for (const f of cleanup) await f();
}
