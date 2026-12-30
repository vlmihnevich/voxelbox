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
  assert.equal(original, "Маяк.vbox");
  assert.equal(await page.textContent("#filename"), "Lighthouse.vbox");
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

test("gesture and keymap recordings follow the guide language without autoplay", async (t) => {
  const page = await open(t);
  for (const [slug, clip] of [
    ["extrude", "extrude"],
    ["shortcuts", "keys-dark"],
  ]) {
    await page.goto(new URL("/docs/" + slug, page.url()).href);
    await page.waitForSelector("#manual h1");
    for (const code of ["en", "ru"]) {
      await page.selectOption("#manual .language-icon select", code);
      await ready(page, code);
      const stem = clip + (code === "en" ? "-en" : "");
      const video = page.locator('#manual video[src$="/' + stem + '.mp4"]');
      await video.waitFor();
      assert.ok((await video.getAttribute("poster")).endsWith("/" + stem + ".webp"));
      assert.ok(await video.evaluate((v) => v.paused));
    }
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

test("frame dimensions and the handbook preposition stay distinct after live locale changes", async (t) => {
  const page = await open(t);
  await choose(page, "en");
  assert.equal(await page.getAttribute("#redo", "aria-label"), "Redo");
  assert.equal(await page.getAttribute('[data-transform="repeat"]', "title"), "Repeat");
  assert.equal(await page.textContent("#world-repeat"), "Repeat");
  await page.click("#material-tab");
  await page.click("#pal-tune");
  assert.equal(await page.getAttribute("#pal-channel-0", "aria-label"), "Hue");
  await page.click('[data-space="rgb"]');
  assert.equal(await page.getAttribute("#pal-channel-0", "aria-label"), "Red");
  await page.keyboard.press("Escape");
  await page.click('#modes [data-mode="render"]');
  await page.waitForSelector("#rt-width", { state: "attached" });
  await page.click('[aria-controls="rt-page-3"]');
  assert.equal(await page.textContent('label[for="rt-pass"]'), "Render pass");
  assert.equal(await page.textContent('label[for="rt-sunPitch"]'), "Elevation");
  assert.equal(await page.textContent('label[for="rt-tone"]'), "Tone mapping");
  assert.equal(await page.textContent('#rt-type option[value="emit"]'), "Emission");
  assert.equal(
    await page.getAttribute('.rt-disclosure[data-i18n="rt-bloomEnabled"]', "aria-label"),
    "Bloom",
  );
  for (const [code, w, h, word] of [
    ["en", "W", "H", "In"],
    ["fr", "L", "H", "Dans"],
    ["es", "An", "Al", "En"],
    ["de", "B", "H", "In"],
    ["zh-CN", "宽", "高", "在"],
    ["ko", "너비", "높이", "항목"],
    ["ru", "Ш", "В", "В"],
  ]) {
    if (code !== "en") await choose(page, code);
    assert.equal(await page.textContent('label[for="rt-width"]'), w, code);
    assert.equal(await page.textContent('label[for="rt-height"]'), h, code);
    const fullHeight = await page.getAttribute("#rt-height", "aria-label");
    assert.ok(fullHeight && fullHeight !== h, code);
    await page.click("#read-guide");
    await page.waitForSelector("#manual h1");
    if (new URL(page.url()).pathname !== "/docs/recipes/viaduct")
      await page.click('.manual-chapters a[href="/docs/recipes/viaduct"]');
    await page.waitForSelector("#manual .figure-viaduct");
    const link = page.locator('.manual-article [data-doc-command="view-settings"]').first();
    await link.waitFor();
    assert.equal(await link.evaluate((b) => b.previousSibling.textContent.trim()), word, code);
    if (code === "en") {
      await page.click(".manual-search");
      await page.fill(".manual-query input", "Bloom");
      const hit = page.locator('.manual-results a[href*="control=rt-bloomEnabled"]');
      await hit.click();
      const command = page.locator('.manual-current[data-doc-command="rt-bloomEnabled"]');
      await command.waitFor();
      assert.equal(await command.textContent(), "Bloom");
      assert.equal(await command.getAttribute("title"), "Show in editor · Bloom");
    }
    await page.click("#manual .manual-exit");
  }
});

test("only built-in filenames follow language changes, never local project names", async (t) => {
  const { page, errors } = await editor(t, { firstRun: true, width: 1320, height: 820 });
  await page.waitForSelector(".layer-row.active");
  const filename = page.locator("#filename");
  assert.equal(await filename.textContent(), "Lighthouse.vbox");
  assert.equal(await filename.getAttribute("title"), "Lighthouse.vbox");
  await layerOptions(page);
  assert.equal(await page.inputValue("#layer-name"), "Light and gallery");
  await page.keyboard.press("Escape");
  assert.equal(await page.textContent("#dirty"), "");
  const visibleFlag = async () =>
    page
      .locator("#language-toggle .language-flag")
      .evaluate((el) => [el.lang, getComputedStyle(el).backgroundImage !== "none"]);
  assert.deepEqual(await visibleFlag(), ["en", true]);
  await choose(page, "fr");
  assert.deepEqual(await visibleFlag(), ["fr", true]);
  assert.equal(await filename.textContent(), "Phare.vbox");
  await page.reload();
  await ready(page, "fr");
  await page.waitForSelector(".layer-row.active");
  assert.equal(await filename.textContent(), "Phare.vbox");

  const { gallery } = await import("../../src/scene/examples.ts");
  const { encodeWorkspace } = await import("../../src/io/project.ts");
  const { data, view } = gallery.find((item) => item.id === "Beacon").create();
  await page.setInputFiles("#input", {
    name: "Маяк.vbox",
    mimeType: "application/octet-stream",
    buffer: Buffer.from(encodeWorkspace(data, view)),
  });
  await page.waitForFunction(() => document.getElementById("filename").textContent === "Маяк.vbox");
  await choose(page, "en");
  assert.equal(await filename.textContent(), "Маяк.vbox");
  assert.deepEqual(await visibleFlag(), ["en", true]);
  await openMenu(page, "file");
  await page.click("#new");
  await page.click('dialog.vb-dialog button[value="create"]');
  await page.waitForFunction(() => document.getElementById("filename").textContent === "Untitled.vbox");
  await page.click("#add-layer");
  assert.equal(await page.textContent(".layer-row.active .name"), "Layer 2");
  assert.deepEqual(errors, []);
});

test("built-in world labels and palette notes are localized in editable fields", async (t) => {
  const { page, errors } = await editor(t, { firstRun: true });
  page.setDefaultTimeout(20000);
  await page.waitForSelector(".layer-row.active");
  await page.click('#modes [data-mode="world"]');
  assert.equal(await page.inputValue("#object-name"), "Lighthouse");
  await openMenu(page, "file");
  await page.click("#demo");
  await page.click('[data-example="Guardian"]');
  await page.waitForSelector("#example-gallery", { state: "detached" });
  await page.click("#material-tab");
  await page.waitForSelector("#pal-annotation");
  assert.equal(await page.textContent("#pal-annotation"), "Limestone and bronze");
  assert.doesNotMatch(await page.getAttribute("#swatches button", "aria-label"), /[а-яё]/iu);
  assert.equal(await page.inputValue("#pal-note"), "Limestone and bronze");
  await choose(page, "ru");
  assert.equal(await page.inputValue("#pal-note"), "Известняк и бронза");
  assert.equal(await page.textContent("#dirty"), "");
  assert.deepEqual(errors, []);
});

test("new layers, groups and copies are saved with names in the interface language", async (t) => {
  const { page, errors } = await editor(t, { firstRun: true, width: 1360, height: 820 });
  await page.waitForSelector(".layer-row.active");
  await ready(page, "en");
  await page.click("#add-layer");
  assert.equal(await page.inputValue("#layer-name"), "Layer 8");
  await page.locator("#viewport").focus();
  await page.keyboard.press("Tab");
  await page.waitForSelector("#object-name", { state: "attached" });
  for (const id of ["clone-object", "group", "add-scene-layer"])
    await page.locator("#" + id).evaluate((button) => button.click());
  const { decodeWorkspace } = await import("../../src/io/project.ts");
  const download = page.waitForEvent("download");
  await page.evaluate(() => delete window.showSaveFilePicker);
  await page.click("#save");
  const { readFile } = await import("node:fs/promises");
  const { data } = decodeWorkspace(await readFile(await (await download).path()));
  const [model] = data.models.values();
  assert.ok(model.layers.some((l) => l.name === "Layer 8"));
  assert.ok(data.nodes.some((n) => n.name === "Lighthouse · copy"));
  assert.ok(data.nodes.some((n) => n.name === "Group"));
  assert.ok(data.layers.some((l) => l.name === "Layer 2"));
  // The name is now the user's data and does not follow the interface.
  await choose(page, "ru");
  assert.ok((await page.locator("#scene-layer-list").textContent()).includes("Layer 2"));
  assert.deepEqual(errors, []);
});
