// Render the exact two camera views used by the gallery. Use the editor's
// own path tracer, materials, filtering, colour transform and PNG export.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { gallery, dioramas } from "../src/scene/examples.ts";
import { fileURLToPath } from "node:url";
import { encodeWorkspace } from "../src/io/project.ts";
import { editor } from "../test/browser/launch.js";

const args = process.argv.slice(2);
const proof = args.includes("--proof");
const sheets = args.includes("--sheets");
const quiet = args.includes("--quiet");
const ids = args.filter((s) => !s.startsWith("--"));
const items = gallery.filter((item) => !ids.length || ids.includes(item.id));
for (const id of ids)
  assert.ok(
    items.some((item) => item.id === id),
    "Unknown example " + id,
  );
const output = new URL("../out/examples/", import.meta.url);
const worlds = new URL("../out/worlds/", import.meta.url);
await mkdir(worlds, { recursive: true });
const covers = new URL("../src/ui/examples/", import.meta.url);
await mkdir(output, { recursive: true });
await mkdir(covers, { recursive: true });
const cleanup = [];
const { page, errors } = await editor(
  { after: (fn) => cleanup.unshift(fn) },
  { width: 1328, height: 840, hardware: true },
);
page.setDefaultTimeout(60000);
const width = proof ? 720 : 1440,
  height = (width * 3) / 4,
  samples = proof ? 16 : 192;
const start = performance.now();
async function render(example, plan, lightsOff = false) {
  // Start each exposure with a fresh renderer. A previous project can
  // have the same image size and sample target, even in the other orbit.
  await page.reload();
  await page.waitForSelector(".layer-row.active");
  const slot = plan === "third" ? 2 : plan === "fourth" ? 3 : -1;
  const { data, view } = example.create(plan === "detail" ? "detail" : "overview");
  if (slot >= 0) view.camera = data.cameras[slot];
  // Only the capture gets the print size. Opening a large example in the
  // editor continues to respect its authored interactive resolution.
  data.render = { ...data.render, width, height, samples, sizeMode: "custom" };
  const name =
    example.id +
    (lightsOff ? "-Quiet" : plan === "detail" ? "-Detail" : slot >= 0 ? "-View" + (slot + 1) : "");
  await page.setInputFiles("#input", {
    name: name + ".vbox",
    mimeType: "application/octet-stream",
    buffer: Buffer.from(encodeWorkspace(data, view)),
  });
  await page.waitForFunction(
    (n) => document.getElementById("filename").textContent === n,
    name + ".vbox",
  );
  if (lightsOff) {
    assert.equal(await page.textContent(".layer-row.active .name"), "Янтарные жилы");
    await page.click(".layer-row.active .eye");
  }
  await page.focus("#viewport");
  await page.keyboard.press("F2");
  await page.waitForSelector("body[data-mode=render] #rt-save");
  await page.waitForFunction(
    (n) => {
      const error = document.querySelector("#rt-render-error").textContent;
      if (error) throw Error(error);
      const panel = document.getElementById("render-panel");
      return (
        Number(panel.dataset.samples) >= n &&
        panel.querySelector(".rt-state h2").textContent.includes("Готово")
      );
    },
    samples,
    { timeout: 600000 },
  );
  const download = page.waitForEvent("download");
  await page.click("#rt-save");
  const png = await readFile(await (await download).path());
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [width, height]);
  if (!proof && !["Beacon", "Harbor"].includes(example.id))
    await writeFile(new URL(name + ".png", example.scale ? worlds : output), png);
  if (lightsOff) await page.click("#undo");
  console.log(name, Math.round((performance.now() - start) / 100) / 10 + "s", png.length);
  return png.toString("base64");
}
async function overview() {
  const savePath = (name) => fileURLToPath(new URL("../" + name + ".png", output));
  await page.setViewportSize({ width: 1600, height: 1000 });
  await page.reload();
  await page.waitForSelector(".layer-row.active");
  await page.click("#file-button");
  await page.waitForSelector("#file-menu");
  await page.mouse.move(2, 2);
  await page.screenshot({ path: savePath("Menu"), animations: "disabled" });
  await page.click("#demo");
  await page.waitForSelector("#example-gallery [data-example]");
  await page.locator(".example-cover").evaluateAll((tiles) =>
    Promise.all(
      tiles.map((tile) => {
        const img = new Image();
        img.src = getComputedStyle(tile).backgroundImage.slice(5, -2);
        return img.decode();
      }),
    ),
  );
  await page
    .locator("#example-gallery")
    .screenshot({ path: savePath("ExampleGallery"), animations: "disabled" });
  // Display the six full-resolution files at the same scale, in menu order.
  const sheet = await page
    .context()
    .browser()
    .newPage({ viewport: { width: 1976, height: 1104 } });
  await sheet.goto(page.url() + "README.md");
  for (const suffix of ["", "-Detail"]) {
    const tiles = dioramas
      .map(
        ({ id, name }) =>
          `<figure><img alt="" src="/out/examples/${id}${suffix}.png"><figcaption>${name}</figcaption></figure>`,
      )
      .join("");
    await sheet.setContent(`<!doctype html><html lang="ru"><meta charset="utf-8"><style>
      @font-face {font-family: Golos;src:url("/src/ui/fonts/golos-text-cyrillic.woff2");font-weight:400 900}
      body {margin:0;background:#16191e;color:#eff1f5;display:grid;grid-template-columns:repeat(3,640px);gap:14px;padding:14px;font:520 22px/51px Golos,sans-serif}
      img {width:640px;height:480px;display:block}figure{margin:0}figcaption{padding-left:4px}
    </style><body>${tiles}</body></html>`);
    await sheet.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map((image) => image.decode()));
    });
    await sheet.screenshot({ path: savePath("Examples" + suffix) });
  }
  const rows = gallery
    .filter((w) => w.scale)
    .map(({ name, id, scale }) => {
      const number = (scale.occupied / 1e6).toLocaleString("ru", { maximumFractionDigits: 1 });
      const images = ["", "-Detail", "-View3", "-View4"]
        .map((s) => '<img alt="" src="/out/worlds/' + id + s + '.png">')
        .join("");
      return (
        "<section><header><h2>" +
        name +
        "</h2><span>" +
        scale.size.join(" × ") +
        " · " +
        number +
        " млн вокселей · " +
        scale.objects +
        " объектов</span></header>" +
        images +
        "</section>"
      );
    })
    .join("");
  await sheet.setViewportSize({ width: 1800, height: 960 });
  await sheet.setContent(`<!doctype html><html lang="ru"><meta charset="utf-8"><style>
   @font-face{font-family:Golos;src:url("/src/ui/fonts/golos-text-cyrillic.woff2");font-weight:400 900}
   body{background:#16191e;margin:0;color:#eff1f5;display:grid;gap:24px;padding:24px;grid-template-columns:repeat(2,1fr);font:450 18px/1.35 Golos,sans-serif}
   section{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
   header{display:flex;align-items:baseline;justify-content:space-between;grid-column:1/-1;height:36px}
   h2{font-weight:590;font-size:25px;margin:0;letter-spacing:-.025em}
   header span{color:#bbc3cc}img{width:100%;border-radius:6px}img:first-of-type{grid-column:1/-1}
  </style><body>${rows}</body></html>`);
  await sheet.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map((i) => i.decode()));
  });
  await sheet.screenshot({ path: savePath("Worlds"), fullPage: true });
  await sheet.close();
}
try {
  for (const example of sheets || quiet ? [] : items) {
    const full = await render(example, "overview");
    const detail = await render(example, "detail");
    // A double-height cover lets the user switch view without an extra
    // network request or eight new renderer contexts.
    const sheet = await page.evaluate(
      async (views) => {
        const canvas = document.createElement("canvas");
        const w = (canvas.width = 512),
          h = (w * 3) / 4;
        canvas.height = h * 2;
        const ctx = canvas.getContext("2d");
        ctx.imageSmoothingQuality = "high";
        for (const [i, view] of views.entries()) {
          const img = new Image();
          img.src = "data:image/png;base64," + view;
          await img.decode();
          ctx.drawImage(img, 0, i * h, w, h);
        }
        return canvas.toDataURL("image/webp", 0.94);
      },
      [full, detail],
    );
    assert.match(sheet, /^data:image\/webp;base64,/);
    await writeFile(new URL(example.id + ".webp", covers), Buffer.from(sheet.split(",")[1], "base64"));
    if (example.scale && !proof) {
      await render(example, "third");
      await render(example, "fourth");
    }
  }
  if (!proof && !sheets) {
    const obelisk = items.find(({ id }) => id === "Obelisk");
    if (obelisk) await render(obelisk, "overview", true);
  }
  if (!proof && (!ids.length || sheets) && !quiet) await overview();
  assert.deepEqual(errors, []);
} finally {
  for (const fn of cleanup) await fn();
}
