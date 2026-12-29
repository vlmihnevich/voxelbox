// Generate only original Voxelbox examples. All image output is produced by
// the editor via its public open, render, screenshot and animation controls.
import { fileURLToPath } from "node:url";
import { editor } from "../test/browser/launch.js";
import { stat, readFile } from "node:fs/promises";
import { decodeWorkspace, encodeWorkspace } from "../src/io/project.ts";
import { performance } from "node:perf_hooks";
const options = process.argv.slice(2),
  contexts = [];
const path = (name) => fileURLToPath(new URL("../out/" + name, import.meta.url));
const { page, errors } = await editor(
  { after: (fn) => contexts.unshift(fn) },
  { width: 1600, height: 1000, hardware: !options.includes("--software") },
);
const start = performance.now();
const elapsed = () => ((performance.now() - start) / 1000).toFixed(1) + " s";
async function download(target, action, timeout = 900000) {
  const wait = page.waitForEvent("download", { timeout });
  await action();
  const file = await wait;
  await file.saveAs(path(target));
  console.log(target, (await stat(path(target))).size, elapsed());
}
async function render() {
  await page.click("#modes [data-mode=render]");
  await page.waitForSelector("#rt-save");
}
async function screenshot(name) {
  await page.mouse.move(2, 2);
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
  await page.screenshot({ path: path(name) });
}
async function showMenus() {
  const close = () => page.keyboard.press("Escape");
  await page.click("#file-button");
  await page.waitForSelector("#file-menu");
  await screenshot("Menu.png");
  await page.hover("#export-button");
  await page.waitForSelector("#export-menu");
  await screenshot("Export.png");
  await close();
  await page.click("#help");
  await page.locator("#key-categories button").filter({ hasText: "Файл и история" }).click();
  await page.locator("#hotkeys").screenshot({ path: path("Shortcuts.png") });
  await close();
  await page.click("#theme-toggle");
  await page.click('#appearance [value="light"]');
  await page.click('#appearance [value="blue"]');
  await screenshot("Appearance.png");
  await page.click('#appearance [value="dark"]');
  await page.click('#appearance [value="teal"]');
  await close();
}
async function finished(samples) {
  await page.waitForFunction(
    (n) => Number(document.querySelector("#render-panel")?.dataset.samples) >= n,
    samples,
    { timeout: 1200000 },
  );
}
try {
  await page.waitForSelector("#layer-list .layer-row");
  if (!options.includes("--orbit")) {
    await page.waitForFunction(() => {
      const previews = [...document.querySelectorAll("#layer-list canvas.layer-preview")];
      return (
        previews.length === 7 &&
        previews.every((c) =>
          c.getContext("2d").getImageData(0, 0, c.width, c.height).data.some(Boolean),
        )
      );
    });
    await screenshot("Editor.png");
    if (options.includes("--ui")) await showMenus();
  }
  const orbit = options.includes("--orbit");
  const quick = options.includes("--proof");
  const ui = options.includes("--ui");
  const samples = quick ? 12 : orbit || ui ? 64 : 1024;
  const side = quick ? 640 : orbit || ui ? 960 : 1800;
  // Load a temporary print-resolution copy. The working example keeps its
  // regular quality settings and opens cleanly, including on slower hardware.
  const { data, view } = decodeWorkspace(await readFile(path("Harbor.vbox")));
  data.render = { ...data.render, sizeMode: "custom", width: side, height: side, samples };
  await page.setInputFiles("#input", {
    name: "Harbor.vbox",
    mimeType: "application/octet-stream",
    buffer: Buffer.from(encodeWorkspace(data, view)),
  });
  await page.waitForFunction(() => document.querySelector("#filename").textContent === "Harbor.vbox");
  await page.waitForSelector("#objects .object-row");
  if (!orbit) await screenshot("World.png");
  if (!options.includes("--workspace")) {
    await page.keyboard.press("8");
    await page.waitForFunction(
      () => document.querySelector("#message")?.textContent === "Ракурс восстановлен",
    );
    await render();
    if (!orbit) {
      await finished(samples);
      if (!ui) await download(quick ? "proof.png" : "Harbor.png", () => page.click("#rt-save"));
      if (!quick) {
        await screenshot("Renderer.png");
        await page.click('button[data-panel="palette"]');
        await page.waitForSelector("#rt-type");
        await screenshot("Materials.png");
      }
    } else {
      await page.click("#timeline-toggle");
      await page.click("#frame-export");
      await page.selectOption("#seq-source", "orbit");
      await page.fill("#seq-count", quick ? "4" : "192");
      await page.fill("#seq-samples", String(samples));
      await page.fill("#seq-shutter", "90");
      if (await page.locator("#seq-animate").count()) await page.check("#seq-animate");
      const timer = setInterval(async () => {
        try {
          console.log(
            elapsed(),
            await page
              .locator("dialog[open] progress")
              .first()
              .evaluate((p) => p.value + " / " + p.max, {}, { timeout: 1000 }),
          );
        } catch {}
      }, 30000);
      try {
        await download(
          quick ? "test-orbit.zip" : "Harbor-frames.zip",
          () => page.click("dialog button[value=start]"),
          3600000,
        );
      } finally {
        clearInterval(timer);
      }
    }
  }
  if (errors.length) throw Error(errors.join("\n"));
} finally {
  for (const fn of contexts) await fn();
}
