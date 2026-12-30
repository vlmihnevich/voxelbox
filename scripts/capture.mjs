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
  {
    width: 1600,
    height: 1000,
    hardware: !options.includes("--software"),
    firstRun: options.includes("--ui"),
  },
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
  await page.click('#key-categories button[value="Файл и история"]');
  await page.locator("#hotkeys").screenshot({ path: path("Shortcuts.png") });
  await close();
  await page.click("#language-toggle");
  await screenshot("Languages.png");
  await close();
  await page.click("#views");
  await screenshot("Camera.png");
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
// Keep a single, reproducible view of the four pages and the material
// inspector. Capture each at its actual laptop size with the same document.
async function inspector() {
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: 1280, height: 720 });
  await render();
  await finished(64);
  const top = await page.locator(".panel-switch").boundingBox();
  const area = await page.locator("main").boundingBox();
  const clip = { ...top, height: area.height };
  const images = [];
  async function capture() {
    await page.mouse.move(2, 2);
    await page.waitForTimeout(150);
    images.push(await page.screenshot({ clip }));
  }
  for (const tab of await page.locator(".rt-tabs button").all()) {
    await tab.click();
    await capture();
  }
  await page.locator(".rt-tabs button").first().click();
  await page.click("#material-tab");
  await page.selectOption("#rt-type", "glass");
  await page.waitForSelector("#rt-ior");
  await capture();
  await page.click("#undo");
  await page.click('#modes [data-mode="model"]');
  await page.setViewportSize(viewport);

  const sheet = await page.context().browser().newPage();
  const gap = 12;
  await sheet.setViewportSize({
    width: (clip.width + gap) * images.length + gap,
    height: clip.height + gap * 2,
  });
  await sheet.setContent(
    `<style>body{margin:${gap}px;display:flex;gap:${gap}px;background:#121418}</style>` +
      images.map((png) => '<img src="data:image/png;base64,' + png.toString("base64") + '">').join(""),
  );
  await sheet.screenshot({ path: path("Inspector.png") });
  await sheet.close();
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
    if (options.includes("--ui")) {
      await showMenus();
      await inspector();
    }
  }
  const orbit = options.includes("--orbit");
  const quick = options.includes("--proof");
  const ui = options.includes("--ui");
  const samples = quick ? 12 : orbit || ui ? 64 : 1024;
  const side = quick ? 640 : orbit || ui ? 960 : 1800;
  // Load a temporary print-resolution copy. The working example keeps its
  // regular quality settings and opens cleanly, including on slower hardware.
  if (ui) {
    await page.click("#file-button");
    await page.click("#demo");
    await page.click('[data-example="Harbor"]');
    await page.waitForSelector("#example-gallery", { state: "detached" });
  } else {
    const { data, view } = decodeWorkspace(await readFile(path("Harbor.vbox")));
    data.render = { ...data.render, sizeMode: "custom", width: side, height: side, samples };
    await page.setInputFiles("#input", {
      name: "Harbor.vbox",
      mimeType: "application/octet-stream",
      buffer: Buffer.from(encodeWorkspace(data, view)),
    });
    await page.waitForFunction(() => document.querySelector("#filename").textContent === "Harbor.vbox");
  }
  await page.waitForSelector("#objects .object-row");
  if (!orbit) await screenshot("World.png");
  if (!options.includes("--workspace")) {
    await page.keyboard.press("8");
    await page.waitForFunction(
      () =>
        document.querySelector("#message")?.textContent ===
        document.voxelboxTranslate("Ракурс восстановлен"),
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
