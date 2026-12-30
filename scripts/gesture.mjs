// A real recording of the editor. The only added element is the pointer,
// because native Playwright video does not include an operating system cursor.
import { launch, preferRussian } from "../test/browser/launch.js";
import english from "../src/ui/i18n/en.ts";
import { translator } from "../src/ui/i18n/messages.ts";
import { server } from "./server.mjs";
import { decodeWorkspace, encodeWorkspace } from "../src/io/project.ts";
import { OrbitCamera } from "../src/view/camera.ts";
import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, copyFile, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { performance } from "node:perf_hooks";
import assert from "node:assert/strict";
import { writeGallery } from "./gesture-gallery.mjs";

const viewport = { width: 1440, height: 900 };
const russian = process.argv.includes("--ru");
const out = "out/gestures";
const temp = await mkdtemp(join(tmpdir(), "voxelbox-gesture-"));
const host = server();
const browser = await launch(!process.argv.includes("--software"));
let start, duration, video;
try {
  await new Promise((resolve) => host.listen(0, "127.0.0.1", resolve));
  const context = await browser.newContext({ viewport, recordVideo: { dir: temp, size: viewport } });
  const before = performance.now();
  const page = await context.newPage(),
    errors = [];
  video = page.video();
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  const url = "http://127.0.0.1:" + host.address().port + "/";
  page.on("request", (r) => {
    if (/^https?:/.test(r.url()) && !r.url().startsWith(url)) errors.push(r.url());
  });
  if (russian) await preferRussian(page);
  await page.goto(url);
  await page.waitForSelector("#layer-list .layer-row");
  const { data, view } = decodeWorkspace(await readFile("out/Beacon.vbox"));
  // This recording loads a temporary project, so translate only the names
  // in this copy of the example. User-file labels remain literal on import.
  if (!russian) {
    const t = translator(english);
    for (const model of data.models.values())
      for (const layer of model.layers) layer.name = t(layer.name);
    for (const item of [...data.nodes, ...data.layers]) item.name = t(item.name);
  }
  const camera = new OrbitCamera([72, 72, 66]);
  camera.target = [32, 40, 58.5];
  camera.zoom = 3.15;
  const buffer = Buffer.from(
    encodeWorkspace(data, { ...view, layer: 6, color: 25, camera: camera.snapshot() }),
  );
  const name = russian ? "Флажок.vbox" : "Flag.vbox";
  await page.setInputFiles("#input", {
    name,
    mimeType: "application/octet-stream",
    buffer,
  });
  await page.waitForFunction(
    (filename) => document.querySelector("#filename").textContent === filename,
    name,
  );
  // The measurement and the edge of the flag should remain legible while
  // the camera orbits. Hide the model grid for this recording only.
  if ((await page.getAttribute("#grid", "aria-pressed")) === "true") await page.click("#grid");
  await page.focus("#viewport");
  await page.keyboard.press("g");
  await page.waitForSelector("#depth");
  await page.evaluate(async () => {
    await document.fonts.ready;
    const pin = document.createElement("div");
    pin.style.cssText =
      "position:fixed;top:0;left:0;z-index:9999;pointer-events:none;width:26px;height:26px;transform:translate(-60px,-60px);filter:drop-shadow(0 1px 2px #0008)";
    pin.innerHTML =
      '<svg width="26" height="26" viewBox="0 0 26 26"><path fill="white" stroke="#162024" stroke-width="1.5" stroke-linejoin="round" d="M1 1L19 14L11.5 15L8 22Z"/></svg>';
    document.body.append(pin);
    for (const type of ["pointerdown", "pointermove", "pointerup"])
      window.addEventListener(
        type,
        (e) => {
          pin.style.transform = "translate(" + e.clientX + "px," + e.clientY + "px)";
          pin.querySelector("path").setAttribute("fill", e.buttons ? "#80f3d7" : "#fff");
        },
        true,
      );
  });
  const box = await page.locator("#viewport").boundingBox();
  const flag = (d) => {
    const [x, y] = camera.screen([31 + d, 40.5, 64.5], box.width, box.height);
    return [box.x + x, box.y + y];
  };
  let point = [box.x + box.width * 0.68, box.y + box.height * 0.43];
  await page.mouse.move(...point);
  const pause = (ms) => page.waitForTimeout(ms);
  async function move(to, ms) {
    const count = Math.max(1, Math.round(ms / 30)),
      t0 = performance.now();
    for (let i = 1; i <= count; i++) {
      const x = i / count,
        ease = x * x * (3 - 2 * x);
      await page.mouse.move(...point.map((v, j) => v + (to[j] - v) * ease));
      await pause(Math.max(0, t0 + ms * x - performance.now()));
    }
    point = to;
  }
  const cells = async (n) =>
    assert.equal(Number((await page.textContent("#count")).replace(/\D/g, "")), 40129 + n);
  async function readout(x) {
    await page.waitForFunction(
      (n) => {
        const readout = document.querySelector("#guide-info");
        return (
          !readout.hidden &&
          readout.hasAttribute("data-extrusion") &&
          [...readout.querySelectorAll("b")].map((b) => Number(b.textContent)).join() === n + ",0,0" &&
          document.querySelector("#guide-volume").textContent.startsWith(n ? "+" + n * 2 : "0")
        );
      },
      x,
      { timeout: 3000 },
    );
    await cells(0);
  }
  await pause(550);
  start = (performance.now() - before) / 1000;
  await page.screenshot({ path: join(temp, "Poster.png") });
  await move(flag(0), 720);
  await pause(370);
  await page.mouse.down();
  await move(flag(6), 970);
  await readout(6);
  await pause(480);
  await move(flag(4), 570);
  await readout(4);
  await pause(920);
  await page.screenshot({ path: join(temp, "Extrusion.png") });
  await page.mouse.up();
  await cells(8);
  await move([point[0] + 70, point[1] + 36], 380);
  await pause(540);
  await page.keyboard.press("Control+z");
  await cells(0);
  await pause(540);
  const end = [point[0] - 204, point[1] - 21];
  await page.mouse.down({ button: "right" });
  await move(end, 1450);
  await page.mouse.up({ button: "right" });
  camera.orbit(-204, -21);
  await pause(400);
  await move(flag(0), 610);
  await page.mouse.down();
  await move(flag(5), 970);
  await readout(5);
  await pause(760);
  await move(flag(0), 950);
  await readout(0);
  await pause(550);
  await page.mouse.up();
  await move([point[0] - 100, point[1] + 85], 480);
  await cells(0);
  assert.ok(await page.isDisabled("#undo"));
  await pause(680);
  duration = (performance.now() - before) / 1000 - start;
  assert.deepEqual(errors, []);
  await context.close();
} finally {
  await browser.close();
  host.close();
}
const raw = await video.path();
const info = (name) =>
  JSON.parse(
    execFileSync(
      "ffprobe",
      [
        "-v",
        "error",
        "-show_entries",
        "stream=codec_type,codec_name,width,height,nb_frames:format=duration",
        "-of",
        "json",
        name,
      ],
      { encoding: "utf8" },
    ),
  );
start = Math.max(0, Number(info(raw).format.duration) - duration);
const encode = (name, ...params) =>
  execFileSync(
    "ffmpeg",
    [
      "-v",
      "error",
      "-ss",
      String(start),
      "-i",
      raw,
      "-t",
      String(duration),
      "-an",
      ...params,
      "-n",
      join(temp, name),
    ],
    { stdio: "inherit" },
  );
encode(
  "Extrusion.mp4",
  "-c:v",
  "libx264",
  "-pix_fmt",
  "yuv420p",
  "-movflags",
  "+faststart",
  "-crf",
  "18",
  "-preset",
  "fast",
);
encode(
  "Extrusion.webm",
  "-c:v",
  "libvpx-vp9",
  "-b:v",
  "0",
  "-crf",
  "28",
  "-row-mt",
  "1",
  "-cpu-used",
  "5",
);
encode(
  "Extrusion.gif",
  "-filter_complex",
  "fps=10,scale=768:-2:flags=lanczos,split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle",
  "-loop",
  "0",
);
const manifest = {
  language: russian ? "ru" : "en",
  frames: "Extrude the flag along +X, undo, orbit and drag back to zero.",
  videos: {},
};
for (const name of ["Extrusion.mp4", "Extrusion.webm", "Extrusion.gif"]) {
  const data = info(join(temp, name));
  assert.equal(data.streams.length, 1);
  assert.equal(data.streams[0].codec_type, "video");
  assert.ok(Math.abs(Number(data.format.duration) - duration) < 0.45);
  manifest.videos[name] = { ...data.streams[0], seconds: Number(data.format.duration) };
}
await mkdir(out, { recursive: true });
const clip = "docs/media/" + (russian ? "extrude" : "extrude-en");
encode(
  "preview.mp4",
  "-vf",
  "fps=20,scale=960:600:flags=lanczos",
  "-c:v",
  "libx264",
  "-crf",
  "20",
  "-pix_fmt",
  "yuv420p",
  "-movflags",
  "+faststart",
);
await copyFile(join(temp, "preview.mp4"), clip + ".mp4");
execFileSync("cwebp", [
  "-quiet",
  "-q",
  "91",
  "-resize",
  "960",
  "600",
  join(temp, "Extrusion.png"),
  "-o",
  clip + ".webp",
]);
for (const name of ["Extrusion.png", "Poster.png", ...Object.keys(manifest.videos)])
  await copyFile(join(temp, name), join(out, name));
await writeFile(join(out, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
await writeGallery();
console.log(JSON.stringify(manifest));
