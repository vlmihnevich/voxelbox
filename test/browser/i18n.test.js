import { test } from "node:test";
import assert from "node:assert/strict";
import { editor } from "./launch.js";
import { layerOptions } from "./panels.js";
import { openMenu } from "./menubar.js";
import { languages } from "../../src/ui/i18n/locale.ts";

async function open(t, width = 1360) {
  const { page, errors } = await editor(t, { width, height: 820 });
  t.after(() => assert.deepEqual(errors, []));
  page.setDefaultTimeout(15000);
  await page.waitForSelector(".layer-row.active", { state: "attached" });
  return page;
}
async function ready(page, code) {
  await page.waitForFunction((value) => document.documentElement.lang === value, code);
}
async function choose(page, code) {
  await page.click("#language-toggle");
  await page.click('#language-menu [lang="' + code + '"]');
  await ready(page, code);
}

test("the toolbar changes the live workspace, preserves edits and remembers the language", async (t) => {
  const page = await open(t);
  const original = await page.textContent("#filename");
  const canvas = await page.locator("#viewport").elementHandle();
  await layerOptions(page);
  await page.fill("#layer-name", "Сохранить");
  await page.press("#layer-name", "Enter");
  await page.keyboard.press("Escape");
  await page.click("#language-toggle");
  assert.equal(await page.locator("#language-menu button").count(), 7);
  assert.equal(await page.getAttribute("#language-menu :focus", "lang"), "ru");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await ready(page, "en");
  assert.equal(await page.textContent("#save span"), "Save");
  assert.equal(await page.textContent("#filename"), original);
  assert.equal(await page.textContent(".layer-row.active .name"), "Сохранить");
  assert.equal(await page.textContent("#dirty"), "●");
  assert.equal(await canvas.evaluate((n) => n === document.getElementById("viewport")), true);
  await page.click("#undo");
  assert.equal(await page.textContent(".layer-row.active .name"), "Light and gallery");
  await openMenu(page, "file");
  assert.equal(await page.textContent("#new > span"), "New project…");
  await page.keyboard.press("Escape");
  await page.click("#theme-toggle");
  await page.selectOption("#appearance select", "ko");
  await ready(page, "ko");
  assert.equal(await page.textContent("#save span"), "저장");
  await page.keyboard.press("Escape");
  await page.reload();
  await ready(page, "ko");
  await page.waitForSelector(".layer-row.active", { state: "attached" });
  await choose(page, "ru");
  assert.equal(await page.textContent("#save span"), "Сохранить");
  assert.equal(await page.textContent("#brush-verb"), "Добавить");
  assert.match(await page.getAttribute("[data-tool=add]", "title"), /Добавлять воксели/);
});

test("seven locales fit the compact toolbar and work with storage disabled", async (t) => {
  const page = await open(t, 320);
  await page.evaluate(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new Error("Unavailable");
      },
    });
  });
  for (const [code, label] of Object.entries({
    en: "File",
    es: "Archivo",
    fr: "Fichier",
    de: "Datei",
    "zh-CN": "文件",
    ko: "파일",
    ru: "Файл",
  })) {
    await choose(page, code);
    assert.equal(await page.getAttribute("#file-button", "aria-label"), label);
    assert.equal(await page.getAttribute('#language-menu [aria-checked="true"]', "lang"), code);
    assert.ok(await page.locator("#language-toggle").isVisible());
    assert.ok(await page.locator(".topbar").evaluate((el) => el.scrollWidth <= el.clientWidth), code);
  }
});

test("translated guide search, video routes, settings and live shortcuts", async (t) => {
  const page = await open(t);
  await page.goto(new URL("/docs", page.url()).href);
  await page.waitForSelector("#manual h1");
  assert.equal(await page.locator(".layer-row").count(), 0);
  await page.selectOption("#manual .language-icon select", "en");
  await ready(page, "en");
  assert.equal(await page.textContent("#manual h1"), "Voxelbox user guide");
  await page.click(".manual-search");
  await page.fill(".manual-query input", "face");
  await page.waitForSelector('.manual-results a[href*="control=face"]');
  await page.keyboard.press("Escape");
  await page.click('.manual-chapters a[href="/docs/videos"]');
  await page.waitForSelector('[data-film="airship"]');
  assert.equal(await page.textContent(".film-library h1"), "Video examples");
  await page.click('[data-film="airship"]');
  await page.waitForSelector('[data-film="airship"][aria-pressed=true]');
  assert.equal(await page.textContent(".film-caption h2"), "Airship over the city");
  await page.click('.manual-chapters a[href="/docs/video"]');
  await page.waitForSelector(".manual-film");
  const fields = page.locator(".manual-film select");
  await fields.nth(0).selectOption("vertical");
  await page.waitForURL(/format=vertical/);
  await fields.nth(1).selectOption("webm");
  await page.waitForURL(/container=webm/);
  assert.match(await page.textContent(".manual-film"), /File format/);
  await page.selectOption("#manual .language-icon select", "zh-CN");
  await ready(page, "zh-CN");
  assert.match(await page.textContent(".manual-film"), /文件格式/);
  assert.equal(await fields.nth(0).inputValue(), "vertical");
  assert.equal(await fields.nth(1).inputValue(), "webm");
  await page.reload();
  await ready(page, "zh-CN");
  await page.waitForSelector(".manual-film");
  assert.equal(await fields.nth(1).inputValue(), "webm");
  await page.click("#manual .manual-exit");
  await page.waitForSelector(".layer-row.active", { state: "attached" });
  await choose(page, "en");
  await page.click("#help");
  await page.fill("#key-search", "eyedropper");
  assert.ok(await page.locator('#key-list button[data-guide="pick"]').first().isVisible());
});

test("the handbook displays editor screenshots in the selected language without leaving the article", async (t) => {
  const page = await open(t);
  await page.goto(new URL("/docs/render", page.url()).href);
  for (const code of [...Object.keys(languages), "ru"]) {
    await page.selectOption("#manual .language-icon select", code);
    await ready(page, code);
    const suffix = code === "ru" ? "" : "-" + code.toLowerCase();
    const image = page.locator('.figure-render img[src$="/render' + suffix + '.webp"]');
    await image.waitFor();
    assert.equal(
      await image.evaluate(async (img) => {
        await img.decode();
        return img.naturalWidth;
      }),
      1240,
    );
    assert.equal(new URL(page.url()).pathname, "/docs/render");
  }
});

test("orbit export and all nine frame sizes are localized without changing option values", async (t) => {
  const page = await open(t);
  await choose(page, "en");
  await openMenu(page, "export");
  await page.click("#export-video");
  await page.waitForSelector("#seq-source");
  const sizes = page.locator("#seq-size");
  await page.selectOption("#seq-source", "orbit");
  await page.selectOption("#seq-engine", "trace");
  assert.equal(await page.textContent('#seq-source option[value="orbit"]'), "Camera orbit");
  assert.match(
    await page.textContent('#seq-size option[value="current"]'),
    /^Render resolution · \d+ × \d+$/,
  );
  assert.match(await page.textContent('#seq-size option[value="classic"]'), /Standard · 4:3/);
  assert.match(await page.textContent('#seq-size option[value="vertical"]'), /Vertical · 9:16/);
  assert.equal(await sizes.locator("option").count(), 10);
  await sizes.selectOption("classic");
  assert.equal(await sizes.inputValue(), "classic");
  assert.equal(await page.getAttribute("#seq-type optgroup:first-child", "label"), "Video");
  for (const label of ["Orbit frames", "Samples per pixel", "Play animation during orbit"]) {
    assert.ok((await page.textContent("#sequence-dialog")).includes(label), label);
  }
});
