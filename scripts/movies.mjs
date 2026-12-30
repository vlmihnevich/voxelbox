// Record complete timelines in the running editor, verify all decoded
// frames, then produce a lighter player and a still for the manual.
import { mkdir, writeFile, mkdtemp, copyFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { editor } from "../test/browser/launch.js";
import { openMenu } from "../test/browser/menubar.js";
import { encodeWorkspace, decodeWorkspace } from "../src/io/project.ts";
import { gallery } from "../src/scene/examples.ts";
import { movies, dimensions, prepareMovie } from "../src/model/movie-recipes.ts";

const args = process.argv.slice(2),
  proof = args.includes("--proof"),
  existing = args.includes("--from-files");
const requested = args.filter((v) => !v.startsWith("--"));
for (const key of requested) assert.ok(Object.hasOwn(movies, key), "Unknown movie " + key);
const selected = requested.length ? requested : Object.keys(movies);
const root = fileURLToPath(new URL("../", import.meta.url));
const folder = join(root, "out/tutorials");
const media = join(root, "docs/media");
await mkdir(media, { recursive: true });
await mkdir(folder, { recursive: true });
const temp = await mkdtemp(join(tmpdir(), "voxelbox-video-"));
const end = [() => rm(temp, { recursive: true, force: true })];
function verify(file, format, size, fps, frames) {
  const ff = JSON.parse(
    execFileSync("ffprobe", [
      "-v",
      "error",
      "-count_frames",
      "-show_streams",
      "-show_format",
      "-of",
      "json",
      file,
    ]),
  );
  const [s] = ff.streams;
  assert.equal(ff.streams.length, 1);
  assert.deepEqual(
    [s.codec_name, s.width, s.height, +s.nb_read_frames],
    [format === "mp4" ? "h264" : "vp9", size.width, size.height, frames],
  );
  const [n, d] = s.avg_frame_rate.split("/").map(Number);
  assert.ok(Math.abs(n / d - fps) < 0.02, s.avg_frame_rate);
  assert.ok(Math.abs(+ff.format.duration - frames / fps) < 0.005, ff.format.duration);
  console.log(
    file.split("/").at(-1),
    s.width + "×" + s.height,
    frames,
    "frames",
    fps + " fps",
    ff.format.duration + " s",
    ff.format.size,
    "bytes",
  );
}
const ffmpeg = (file, dest, ...values) =>
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", file, "-an", ...values, dest]);
const mp4 = ["-c:v", "libx264", "-pix_fmt", "yuv420p", "-movflags", "+faststart"];
const webm = [
  "-c:v",
  "libvpx-vp9",
  "-b:v",
  "0",
  "-row-mt",
  "1",
  "-cpu-used",
  "4",
  "-pix_fmt",
  "yuv420p",
];
async function derivatives(file, id, recipe) {
  const { frames, format, fps } = recipe,
    size = dimensions(recipe);
  const alt = format === "mp4" ? "webm" : "mp4";
  const companion = join(folder, id + "." + alt);
  ffmpeg(
    file,
    companion,
    ...(alt === "webm" ? [...webm, "-crf", "23"] : [...mp4, "-crf", "15", "-preset", "medium"]),
  );
  verify(companion, alt, size, fps, frames);
  const source = format === "mp4" ? file : companion;
  const dims = {
    classic: [768, 576],
    square: [600, 600],
    portrait: [576, 720],
    vertical: [432, 768],
    panorama: [880, 440],
  }[recipe.size] ?? [768, 432];
  const small = join(media, id + ".mp4");
  ffmpeg(
    source,
    small,
    "-vf",
    "scale=" + dims.join(":") + ":flags=lanczos",
    ...mp4,
    "-crf",
    "21",
    "-preset",
    "slow",
  );
  verify(small, "mp4", { width: dims[0], height: dims[1] }, fps, frames);
  const still = join(temp, id + ".png");
  ffmpeg(file, still, "-frames:v", "1");
  execFileSync("cwebp", [
    "-quiet",
    "-resize",
    String(Math.min(1080, size.width)),
    "0",
    "-q",
    "91",
    still,
    "-o",
    join(media, id + ".webp"),
  ]);
}
async function render(page, id, recipe, bytes, frames, target) {
  await page.reload();
  await page.waitForSelector(".layer-row.active");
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
  const orbit = recipe.source === "orbit";
  if (orbit) {
    await page.keyboard.press("F2");
    await page.click("#rt-video");
  } else {
    await openMenu(page, "export");
    await page.click("#export-video");
  }
  await page.selectOption("#seq-type", recipe.format);
  await page.selectOption("#seq-source", recipe.source);
  await page.selectOption("#seq-engine", orbit ? "trace" : "raster");
  const fill = (key, value) => page.fill("#seq-" + key, String(value));
  await fill("fps", recipe.fps);
  if (orbit) {
    await fill("count", frames);
    await fill("angle", Math.abs(recipe.arc));
    await page.setChecked("#seq-reverse", recipe.arc < 0);
    await page.setChecked("#seq-animate", recipe.animate);
    await fill("shutter", recipe.shutter);
    await fill("samples", proof ? 4 : 24);
  }
  if (!orbit || recipe.animate) {
    await fill("start", 0);
    await fill("end", frames - 1);
  }
  await page.waitForSelector("#sequence-dialog [value=start]:enabled, #seq-warning:not(:empty)");
  assert.ok(
    await page.isEnabled("#sequence-dialog [value=start]"),
    await page.textContent("#seq-warning"),
  );
  console.log(id, await page.textContent("#seq-info"));
  const download = page.waitForEvent("download", { timeout: 7200000 });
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
    await page.waitForSelector("#sequence-progress", { state: "detached", timeout: 7200000 });
    const notice = await page.textContent("#message");
    assert.match(notice, /Сохранено видео/);
    await (await download).saveAs(target);
  } finally {
    clearInterval(timer);
  }
}
try {
  const run = existing
    ? undefined
    : await editor({ after: (f) => end.unshift(f) }, { width: 1390, height: 880, hardware: true });
  run?.page.setDefaultTimeout(60000);
  for (const id of selected) {
    const recipe = movies[id],
      full = dimensions(recipe),
      frames = proof ? 6 : recipe.frames;
    // Use one scale factor for both axes. Rounding each to the nearest
    // even number independently would distort the 2048 × 1024 shot.
    const divisor = proof
      ? ([3, 4, 2].find((n) => full.width % (2 * n) === 0 && full.height % (2 * n) === 0) ?? 1)
      : 1;
    const size = { width: full.width / divisor, height: full.height / divisor };
    const { data, view } = gallery.find((item) => item.id === recipe.example).create(recipe.plan);
    view.camera = { ...view.camera };
    prepareMovie(recipe, view.camera, data.render, size);
    const bytes = Buffer.from(encodeWorkspace(data, view));
    assert.deepEqual(decodeWorkspace(bytes).view.camera.target, view.camera.target);
    const file = join(folder, id + "." + recipe.format);
    const pending = join(temp, id + "." + recipe.format);
    if (run) await render(run.page, id, recipe, bytes, frames, pending);
    verify(run ? pending : file, recipe.format, size, recipe.fps, frames);
    if (proof) continue;
    if (run) await copyFile(pending, file);
    await writeFile(join(folder, id + ".vbox"), bytes);
    await derivatives(file, id, recipe);
  }
  if (run) assert.deepEqual(run.errors, []);
} finally {
  for (const f of end) await f();
}
