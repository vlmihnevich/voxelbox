// Worked frames for the handbook. Every comparison uses a fixed camera,
// a full-resolution PNG download and explicitly selected recipe settings.
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
import { editor } from "../test/browser/launch.js";
import { applyLesson, recipeModel, photos } from "../src/ui/manual/lessons.ts";
import { movies } from "../src/model/movie-recipes.ts";
import { encodeWorkspace } from "../src/io/project.ts";
import { gallery } from "../src/scene/examples.ts";
import { defaultSettings } from "../src/model/materials.ts";

const directory = await mkdtemp(join(tmpdir(), "voxelbox-stills-"));
const wanted = process.argv.slice(2);
const include = (key) => !wanted.length || wanted.includes(key);
const cleanup = [() => rm(directory, { recursive: true, force: true })];
const { page, errors } = await editor(
  { after: (f) => cleanup.unshift(f) },
  { hardware: true, width: 1200, height: 765 },
);
page.setDefaultTimeout(90000);
async function capture(label, { data, view }, width, quality = 89) {
  await page.reload();
  await page.waitForSelector(".layer-row.active");
  const name = label + ".vbox";
  const s = { ...defaultSettings, ...data.render };
  await page.setInputFiles("#input", {
    name,
    mimeType: "application/octet-stream",
    buffer: Buffer.from(encodeWorkspace(data, view)),
  });
  await page.waitForFunction((n) => document.getElementById("filename").textContent === n, name);
  await page.focus("#viewport");
  await page.keyboard.press("F2");
  await page.waitForFunction(
    (n) => {
      const el = document.getElementById("rt-render-error");
      if (el?.textContent) throw Error(el.textContent);
      const root = document.getElementById("render-panel");
      return (
        +root.dataset.samples >= n && root.querySelector(".rt-state h2").textContent.includes("Готово")
      );
    },
    s.samples,
    { timeout: 480000 },
  );
  const pending = page.waitForEvent("download");
  await page.click("#rt-save");
  const png = join(directory, label + ".png");
  await (await pending).saveAs(png);
  const raw = await readFile(png);
  assert.deepEqual([raw.readUInt32BE(16), raw.readUInt32BE(20)], [s.width, s.height]);
  const dest = fileURLToPath(new URL("../docs/media/" + label + ".webp", import.meta.url));
  execFileSync("cwebp", [
    "-quiet",
    "-q",
    String(quality),
    "-resize",
    String(Math.min(s.width, width)),
    "0",
    png,
    "-o",
    dest,
  ]);
  console.log(label, s.width, s.height, s.samples, raw.length);
}
const before = {
  macro: { aperture: 0 },
  shadows: { sunPitch: 60 },
  denoise: { denoise: 0, guided: false },
  night: "original",
  studio: "original",
  monochrome: "original",
  relief: "original",
};
try {
  for (const key of [
    "denoise",
    "macro",
    "monochrome",
    "shadows",
    "night",
    "studio",
    "alpha",
    "panorama",
    "waterfall",
    "orbit",
    "airship",
    "viaduct",
    "relief",
  ]) {
    if (!include(key)) continue;
    const { id, recipe, plan } = recipeModel(key);
    const result = gallery.find((item) => item.id === id).create(plan);
    const original = { ...result.data.render };
    applyLesson(result, recipe);
    const width =
      key === "panorama"
        ? 2048
        : key in movies
          ? key === "waterfall"
            ? 540
            : 1080
          : key === "denoise"
            ? 1080
            : key in photos
              ? 1100
              : 960;
    const quality = key === "denoise" || key === "panorama" ? 94 : 89;
    await capture(key, result, width, quality);
    if (before[key]) {
      const { width: w, height: h, samples } = result.data.render;
      const baseline =
        before[key] === "original" ? original : { ...result.data.render, ...before[key] };
      result.data.render = { ...baseline, width: w, height: h, samples, sizeMode: "custom" };
      await capture(key + "-before", result, width, quality);
    }
  }
  if (include("framing")) {
    const result = gallery.find((item) => item.id === "Falls").create();
    applyLesson(result, "waterfall");
    for (const [id, width, height] of [
      ["wide", 864, 486],
      ["classic", 720, 540],
      ["square", 540, 540],
      ["portrait", 480, 600],
      ["pano", 904, 452],
    ]) {
      Object.assign(result.data.render, { width, height, samples: 32 });
      await capture("framing-" + id, result, width);
    }
  }
  assert.deepEqual(errors, []);
} finally {
  for (const f of cleanup) await f();
}
