// Record a round trip between the editor, the manual and the real keymap.
// Only the cursor is drawn separately, following the actual pointer events.
import { launch, preferRussian } from "../test/browser/launch.js";
import { server } from "./server.mjs";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, copyFile, writeFile, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const size = { width: 1440, height: 900 };
const russian = process.argv.includes("--ru");
const temp = await mkdtemp(join(tmpdir(), "voxelbox-help-"));
const out = "out/guide";
await mkdir(out, { recursive: true });
const host = server();
const browser = await launch(true);
const manifest = {
  language: russian ? "ru" : "en",
  summary: "Find help for the Face brush, reassign its shortcut and return to the tool.",
  clips: {},
};
const probe = (file) =>
  JSON.parse(
    execFileSync("ffprobe", [
      "-v",
      "error",
      "-show_entries",
      "stream=codec_name,width,height:format=duration",
      "-of",
      "json",
      file,
    ]),
  );
async function record(theme) {
  const context = await browser.newContext({ viewport: size, recordVideo: { dir: temp, size } });
  const start = performance.now();
  const p = await context.newPage();
  const video = p.video();
  const errors = [];
  const root = "http://127.0.0.1:" + host.address().port + "/";
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  p.on("request", (r) => {
    if (/^https?:/.test(r.url()) && !r.url().startsWith(root)) errors.push(r.url());
  });
  p.setDefaultTimeout(10000);
  if (russian) await preferRussian(p);
  await p.goto(root);
  await p.waitForSelector(".layer-row.active");
  if (theme === "light") {
    await p.click("#theme-toggle");
    await p.click('#appearance [value="light"]');
    await p.keyboard.press("Escape");
  }
  await p.click("#file-button");
  await p.click("#demo");
  await p.locator(".example-views button").last().click();
  await p.click('[data-example="Beacon"]');
  await p.waitForSelector("#example-gallery", { state: "detached" });
  await p.click("#read-guide");
  await p.waitForSelector(".manual-intro");
  await p.click(".manual-exit");
  await p.waitForSelector("#manual", { state: "hidden" });
  await p.evaluate(async () => {
    await document.fonts.ready;
    const pointer = document.createElement("div");
    pointer.style.cssText =
      "position:fixed;inset:0 auto auto 0;z-index:2147483647;pointer-events:none;width:24px;height:24px;filter:drop-shadow(0 1px 2px #0008)";
    pointer.innerHTML =
      '<svg width="24" height="24" viewBox="0 0 24 24"><path fill="#fff" stroke="#152033" stroke-width="1.6" stroke-linejoin="round" d="M1 1 20 14 11 15 8 22Z"/></svg>';
    for (const event of ["pointermove", "pointerdown", "pointerup"])
      window.addEventListener(
        event,
        (e) => {
          const layer =
            document.querySelector("#coach-indicator") ??
            document.querySelector("dialog[open]") ??
            document.body;
          if (pointer.parentElement !== layer) layer.append(pointer);
          pointer.style.transform = "translate(" + e.clientX + "px," + e.clientY + "px)";
          pointer.querySelector("path").setAttribute("fill", e.buttons ? "#57e2c6" : "#fff");
        },
        true,
      );
  });
  const sleep = (ms) => p.waitForTimeout(ms);
  let x = 465,
    y = 232;
  await p.mouse.move(x, y);
  await sleep(300);
  const timed = performance.now();
  async function click(selector, read = 760) {
    const link = p.locator(selector).first();
    await link.waitFor();
    await link.scrollIntoViewIfNeeded();
    const box = await link.boundingBox();
    const nx = box.x + box.width / 2,
      ny = box.y + box.height / 2;
    const length = Math.min(830, 285 + Math.hypot(nx - x, ny - y) * 0.56);
    const n = Math.round(length / 24),
      t0 = performance.now();
    for (let i = 1; i <= n; i++) {
      const a = i / n,
        t = a * a * (3 - 2 * a);
      await p.mouse.move(x + (nx - x) * t, y + (ny - y) * t);
      await sleep(Math.max(0, t0 + length * a - performance.now()));
    }
    x = nx;
    y = ny;
    await sleep(215);
    const reached = await link.evaluate(
      (el, [x, y]) => {
        const hit = document.elementFromPoint(x, y);
        return el.contains(hit) ? "" : (hit?.outerHTML ?? "outside").slice(0, 140);
      },
      [x, y],
    );
    if (reached) console.log("moved", selector, reached);
    if (reached) {
      const adjusted = await link.boundingBox();
      x = adjusted.x + adjusted.width / 2;
      y = adjusted.y + adjusted.height / 2;
      await p.mouse.move(x, y, { steps: 6 });
    }
    await p.mouse.down();
    await sleep(110);
    await p.mouse.up();
    console.log(selector, x, y, p.url().split("/docs").at(-1));
    await sleep(read);
  }
  await sleep(500);
  await click("#view-button", 520);
  await click("#inspect-control", 650);
  await click("[data-brush=face]", 1450);
  await p.screenshot({ path: join(temp, theme + "-context.png") });
  assert.match(p.url(), /control=face/);
  assert.ok(
    await p.locator(".manual-current").evaluate((el) => {
      const b = el.getBoundingClientRect();
      return b.y > 80 && b.bottom < innerHeight;
    }),
  );
  await click(".manual-current + [data-shortcut=face]", 900);
  await click("#binding-list [data-binding=face]", 460);
  await p.keyboard.press("y");
  assert.equal(await p.textContent("[data-binding=face]"), "Y");
  await sleep(900);
  await click("#keys-guide", 1100);
  assert.equal(await p.textContent(".manual-current + .manual-key kbd"), "Y");
  await click(".manual-current", 1250);
  await p.waitForSelector("[data-guide-target=face]");
  assert.equal(await p.textContent(".coach-heading kbd"), "Y");
  await click("[data-brush=face]", 1400);
  assert.equal(await p.getAttribute("[data-brush=face]", "aria-pressed"), "true");
  assert.equal(await p.textContent("#dirty"), "");
  const duration = (performance.now() - timed) / 1000;
  assert.deepEqual(errors, []);
  await context.close();
  const raw = await video.path();
  const offset = Math.max(0, +probe(raw).format.duration - duration);
  console.log(theme, Math.round(timed - start), duration);
  const encode = (name, ...args) =>
    execFileSync("ffmpeg", [
      "-v",
      "error",
      "-ss",
      String(offset),
      "-i",
      raw,
      "-t",
      String(duration),
      "-an",
      ...args,
      "-n",
      join(temp, name),
    ]);
  const name = theme === "dark" ? "Dark" : "Light";
  encode(
    name + ".mp4",
    "-c:v",
    "libx264",
    "-pix_fmt",
    "yuv420p",
    "-movflags",
    "+faststart",
    "-crf",
    "15",
    "-preset",
    "fast",
  );
  encode(
    name + ".webm",
    "-c:v",
    "libvpx-vp9",
    "-b:v",
    "0",
    "-crf",
    "26",
    "-row-mt",
    "1",
    "-cpu-used",
    "5",
  );
  encode(
    name + ".gif",
    "-filter_complex",
    "fps=10,scale=832:-2:flags=lanczos,split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle",
    "-loop",
    "0",
  );
  encode(name + ".png", "-frames:v", "1");
  execFileSync("cwebp", [
    "-quiet",
    "-q",
    "94",
    join(temp, name + ".png"),
    "-o",
    join(temp, name + ".webp"),
  ]);
  for (const [ext, codec] of [
    ["mp4", "h264"],
    ["webm", "vp9"],
    ["gif", "gif"],
  ]) {
    const key = name + "." + ext;
    const file = probe(join(temp, key));
    assert.equal(file.streams.length, 1);
    const [track] = file.streams;
    assert.equal(track.codec_name, codec);
    assert.ok(Math.abs(+file.format.duration - duration) < 0.5);
    if (ext !== "gif") assert.deepEqual([track.width, track.height], [size.width, size.height]);
    manifest.clips[key] = { ...track, seconds: +file.format.duration };
  }
  for (const ext of ["webp", "mp4", "gif", "webm"])
    await copyFile(join(temp, name + "." + ext), join(out, name + "." + ext));
}
try {
  await new Promise((r) => host.listen(0, "127.0.0.1", r));
  for (const theme of ["dark", "light"]) await record(theme);
  await writeFile(join(out, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
  await writeFile(join(out, "index.html"), await readFile("scripts/context-demo.html"));
  await import("./context-media.mjs");
} finally {
  await browser.close();
  host.close();
}
