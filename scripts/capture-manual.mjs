// Real UI only. These captures also update the handbook after changes to
// editor labels, panel layout, the examples gallery or keyboard bindings.
import { editor } from "../test/browser/launch.js";
import { openPanel } from "../test/browser/panels.js";
import { isLocale } from "../src/ui/i18n/locale.ts";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import assert from "node:assert/strict";

const code = process.argv.find((arg) => arg.startsWith("--locale="))?.slice(9) ?? "ru";
if (!isLocale(code)) throw new Error("Unknown locale " + code);
const localized = code !== "ru";
const path = (name) => fileURLToPath(new URL("../" + name, import.meta.url));
const dir = await mkdtemp(join(tmpdir(), "voxelbox-manual-"));
const end = [() => rm(dir, { recursive: true, force: true })];
const { page, errors } = await editor(
  { after: (fn) => end.unshift(fn) },
  { hardware: true, width: 1240, height: 820 },
);
const root = page.url();
page.setDefaultTimeout(45000);
async function wait() {
  await page.mouse.move(1, 1);
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.querySelectorAll("#manual img")].map((img) => img.decode()));
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
  await page.waitForTimeout(100);
}
async function shot(name) {
  await wait();
  await page.screenshot({ path: path("out/" + name + ".png"), animations: "disabled" });
  console.log(name);
}
async function webp(name, selector) {
  await wait();
  const file = join(dir, name + ".png");
  await (selector ? page.locator(selector) : page).screenshot({ path: file, animations: "disabled" });
  const stem = localized ? name + "-" + code.toLowerCase() : name;
  // Keep the text at native resolution in every language.
  execFileSync("cwebp", [
    "-quiet",
    "-q",
    localized ? "84" : "95",
    file,
    "-o",
    path("docs/media/" + stem + ".webp"),
  ]);
  console.log(stem);
}
async function visit(slug) {
  await page.goto(new URL("/docs" + (slug ? "/" + slug : ""), root).href);
  await page.waitForSelector("#manual h1");
}
async function sample(id, detail = false) {
  await page.click("#file-button");
  await page.click("#demo");
  await page.waitForSelector(".example-cover");
  if (detail) await page.locator(".example-views button").nth(1).click();
  await page.click("[data-example=" + id + "]");
  await page.waitForSelector("#example-gallery", { state: "detached" });
  await wait();
}
async function editorImages() {
  if (localized) {
    await page.click("#language-toggle");
    await page.click('#language-menu [lang="' + code + '"]');
    await page.waitForFunction((lang) => document.documentElement.lang === lang, code);
  }
  await page.click("#file-button");
  await page.click("#demo");
  await page.waitForSelector(".example-cover");
  await page.locator(".example-cover").evaluateAll((els) =>
    Promise.all(
      els.map((el) => {
        const img = new Image();
        img.src = getComputedStyle(el).backgroundImage.slice(5, -2);
        return img.decode();
      }),
    ),
  );
  await webp("example-gallery", "#example-gallery");
  await page.keyboard.press("Escape");
  await sample("Citadel");
  await page.click("#view-settings");
  await page.waitForSelector("#view-options");
  await webp("camera");
  await page.keyboard.press("Escape");
  await sample("Beacon", true);
  await webp("start");
  await openPanel(page, "palette");
  await webp("palette");
  await openPanel(page, "tools");
  await page.click("#tools [data-tool=select]");
  await webp("selection");
  await page.focus("#viewport");
  await page.keyboard.press("F2");
  await page.waitForSelector("#rt-video");
  await page.waitForFunction(() => +document.getElementById("render-panel").dataset.samples >= 64);
  await page.click(".rt-quick-format");
  await page.waitForSelector(".action-menu");
  await webp("render");
  if (!localized) await shot("Formats");
  await page.keyboard.press("Escape");
  await openPanel(page, "palette");
  await page.waitForSelector("#rt-type");
  await webp("materials");
}
async function manualPages() {
  await page.setViewportSize({ width: 1512, height: 982 });
  await visit("");
  await shot("Handbook");
  await visit("recipes/monochrome");
  await page.waitForFunction(() => document.querySelector("#manual video")?.duration === 5);
  await shot("Monochrome");
  await page.click("#manual .manual-primary");
  await page.click("#rt-video");
  await page.waitForSelector("#sequence-dialog button[value=start]:enabled");
  await shot("Video");
  await page.keyboard.press("Escape");
  await page.click("#read-guide");
  await page.waitForSelector(".figure-monochrome");
  await page.locator('[data-doc-command="rt-saturation"]').first().click();
  await page.waitForSelector("#rt-saturation[data-guide-target]");
  await page.waitForFunction(() => +document.getElementById("render-panel").dataset.samples >= 6);
  await shot("GuideStep");
  await page.click("#coach-indicator [data-action=return]");
  await page.locator('[data-doc-command="export-video"]').first().click();
  await page.waitForSelector("#export-video[data-guide-target]");
  await shot("GuideMenu");
  await visit("extrude?section=part-1&control=face");
  await page.waitForSelector(".manual-current[data-doc-command=face]");
  await page.waitForTimeout(1350);
  await shot("GuideKeys");
  await visit("recipes/panorama");
  await page.waitForSelector(".manual-panorama canvas");
  await shot("Panorama");
  await visit("videos?clip=viaduct");
  await page.waitForFunction(() => document.querySelector(".film-screen video")?.duration === 6);
  await shot("Videos");
  await visit("recipes");
  await page.setViewportSize({ width: 1430, height: 1790 });
  await shot("RenderLessons");
}
try {
  await page.waitForSelector(".layer-row.active");
  if (!process.argv.includes("--pages")) await editorImages();
  if (!localized) await manualPages();
  assert.deepEqual(errors, []);
} finally {
  for (const f of end) await f();
}
