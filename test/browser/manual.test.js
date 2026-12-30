import { test } from "node:test";
import assert from "node:assert/strict";
import { readChapters } from "../../scripts/manual.mjs";
import { editor } from "./launch.js";
import { openMenu } from "./menubar.js";

async function open(t) {
  const { page, errors } = await editor(t, {
    width: 1360,
    height: 820,
    hardware: process.env.VOXELBOX_METAL === "1",
  });
  t.after(() => assert.deepEqual(errors, []));
  page.setDefaultTimeout(20000);
  await page.waitForSelector(".layer-row.active");
  return page;
}
const ready = async (p) => p.waitForSelector("#manual[open] h1");
const visit = async (p, sub = "") => {
  await p.goto(new URL("/docs" + sub, p.url()).href);
  await ready(p);
};
async function find(p, term) {
  await p.keyboard.press("Control+k");
  await p.locator(".manual-query input").fill(term);
  await p.keyboard.press("Enter");
}

test("deep links work without initializing WebGL, chapter search, copy, missing and mobile navigation", async (t) => {
  const page = await open(t);
  await visit(page, "/recipes/waterfall");
  assert.equal(await page.locator(".layer-row").count(), 0);
  assert.equal(await page.locator("#manual video").count(), 1);
  assert.ok(
    await page.evaluate(
      () =>
        !performance
          .getEntriesByType("resource")
          .some((e) => e.name.endsWith("/src/app.ts") || e.name.includes("three.module")),
    ),
  );
  await page.locator("#manual video").evaluate(async (v) => {
    await v.play();
    await new Promise((done) => v.requestVideoFrameCallback(done));
    v.pause();
  });
  assert.match(await page.title(), /Башня у водопада/);
  await page.locator(".manual-outline a").last().click();
  await page.waitForURL(/section=part-3$/);
  await page.reload();
  await ready(page);
  await page.waitForFunction(() => document.getElementById("manual-scroll").scrollTop > 500);
  await page.locator(".manual-markdown a[href*='monochrome']").click();
  await page.waitForURL(/monochrome$/);
  await page.goBack();
  await page.waitForSelector("#manual .figure-waterfall");
  await find(page, "Сигнальный огонь");
  await page.waitForURL(/docs\/console\?section=/);
  await page.waitForSelector("button[data-copy-code]");
  await page.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (text) => {
          window.copied = text;
        },
      },
    }),
  );
  await page.locator("button[data-copy-code]").first().click();
  assert.match(await page.evaluate(() => window.copied), /layer new "Сигнальный огонь"/);
  await page.setViewportSize({ width: 320, height: 568 });
  await page.click(".manual-toggle");
  await page.click("#manual-chapters a[href='/docs/recipes']");
  await page.waitForSelector(".manual-card");
  assert.equal(await page.locator(".manual-card").count(), 14);
  await page.click(".manual-search");
  await page.locator(".manual-query input").fill("несуществующийаргумент");
  assert.ok(await page.isVisible(".manual-results [role=status]"));
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#manual[open]").count(), 1);
  await page.keyboard.press("/");
  await page.locator(".manual-query input").fill("9:16");
  await page.keyboard.press("ArrowDown");
  const expectedChoice = await page.locator("#doc-hit-1").evaluate((el) => el.href);
  assert.equal(await page.getAttribute(".manual-query input", "aria-activedescendant"), "doc-hit-1");
  await page.keyboard.press("Enter");
  await page.waitForURL(expectedChoice);
  await visit(page, "/missing");
  assert.match(await page.textContent("#manual h1"), /Такой главы нет/);
  await page.click("#manual .manual-primary");
  await page.waitForURL(/\/docs$/);
});

test("returning to a draft keeps history, resumes the lesson, and a demo still asks about unsaved edits", async (t) => {
  const p = await open(t);
  await p.click("#add-layer");
  await p.focus("#viewport");
  await p.keyboard.press("Shift+F1");
  await ready(p);
  await p.click('.manual-card[href="/docs/recipes/monochrome"]');
  await p.waitForSelector("#manual .manual-article");
  await p.keyboard.press("Control+z");
  await p.keyboard.press("F2");
  assert.equal(await p.getAttribute("body", "data-mode"), "model");
  assert.equal(await p.locator(".layer-row").count(), 8);
  const position = await p.locator("#manual-scroll").evaluate((el) => {
    el.scrollTop = 487;
    return el.scrollTop;
  });
  assert.ok(position > 400);
  await p.keyboard.press("Escape");
  await p.waitForSelector("#manual", { state: "hidden" });
  assert.equal(await p.textContent("#dirty"), "●");
  assert.equal(await p.locator(".layer-row").count(), 8);
  await p.click("#read-guide");
  await p.waitForSelector("#manual .figure-monochrome");
  await p.waitForFunction((y) => document.getElementById("manual-scroll").scrollTop === y, position);
  await p.click("#manual .manual-primary");
  await p.click('dialog.vb-dialog button[value="cancel"]');
  assert.equal(await p.textContent("#filename"), "Маяк.vbox");
  assert.equal(await p.textContent("#dirty"), "●");
  await p.click("#undo");
  assert.equal(await p.textContent("#dirty"), "");
  await openMenu(p, "view");
  await p.click("#file-manual");
  await ready(p);
  await p.click("#manual .manual-primary");
  await p.waitForSelector("body[data-mode=render] #rt-video");
  assert.equal(await p.textContent("#filename"), "Орбитальная верфь.vbox");
  // The lazy panel mounts before its first draw populates the fields.
  await p.waitForFunction(() => Boolean(document.querySelector("#rt-saturation")?.value));
  assert.equal(await p.inputValue("#rt-saturation"), "0");
  assert.equal(await p.inputValue("#rt-sizeMode"), "square");
  assert.equal(await p.textContent("#dirty"), "");
  await p.click("#rt-video");
  for (const [key, val] of Object.entries({
    type: "mp4",
    engine: "trace",
    source: "orbit",
    count: 120,
    angle: 48,
    shutter: 90,
    samples: 24,
    fps: 24,
  }))
    assert.equal(await p.inputValue("#seq-" + key), String(val), key);
  assert.equal(await p.isChecked("#seq-reverse"), false);
  assert.equal(await p.getAttribute("#sequence-dialog h2 a", "href"), "/docs/video");
  await p.keyboard.press("Escape");
  await p.locator(".rt-actions .rt-menu-trigger").click();
  await p.getByRole("menuitem", { name: "Уроки рендера" }).click();
  await p.waitForSelector(".manual-card");
  assert.match(p.url(), /\/docs\/recipes$/);
  await p.click('.manual-card[href="/docs/recipes/waterfall"]');
  await p.click("#manual .manual-primary");
  await p.waitForFunction(
    () => document.getElementById("filename").textContent === "Башня водопада.vbox",
  );
  await p.click("#rt-video");
  assert.equal(await p.inputValue("#seq-angle"), "28");
  assert.equal(await p.isChecked("#seq-reverse"), true);
  assert.equal(await p.inputValue("#rt-exposure"), "-0.95");
});

test("all chapters, illustrations and tables remain readable at desktop and phone widths", async (t) => {
  const p = await open(t);
  await visit(p);
  const list = await readChapters();
  for (const width of [1440, 320]) {
    await p.setViewportSize({ width, height: 800 });
    for (const chapter of list) {
      const path = "/docs/" + (chapter.recipe ? "recipes/" : "") + chapter.slug;
      if (width < 826) await p.click(".manual-toggle");
      await p.locator('#manual-chapters a[href="' + path + '"]').click();
      await p.waitForFunction(
        (title) => document.querySelector(".manual-article h1")?.textContent === title,
        chapter.title,
      );
      const data = await p.evaluate(async () => {
        const article = document.querySelector("#manual .manual-article");
        await Promise.all([...article.querySelectorAll("img")].map((img) => img.decode()));
        const main = document.getElementById("manual-scroll");
        return {
          scroll: main.scrollWidth - main.clientWidth,
          overflow: document.querySelector(".manual-shell").scrollWidth - innerWidth,
          parts: article.querySelectorAll("section").length,
        };
      });
      assert.deepEqual(
        data,
        { scroll: 0, overflow: 0, parts: chapter.paragraphs.length },
        width + " " + chapter.slug,
      );
    }
  }
});

test("interactive frame sizes, timing, photo comparisons, and a panorama are usable without leaving the article", async (t) => {
  const page = await open(t);
  await visit(page, "/video");
  await page.locator(".manual-controls select").first().selectOption("full-hd");
  await page.locator(".manual-controls select").last().selectOption("30");
  await page.locator(".manual-controls input").fill("7");
  await page.waitForFunction(() =>
    document.querySelector(".manual-controls output")?.textContent.includes("210 кадров"),
  );
  const values = new URL(page.url()).searchParams;
  assert.deepEqual(
    [values.get("format"), values.get("fps"), values.get("seconds")],
    ["full-hd", "30", "7"],
  );
  await page.reload();
  await page.waitForSelector(".manual-controls output");
  assert.equal(await page.textContent(".manual-controls output"), "1920 × 1080 · 210 кадров");
  await page.locator(".manual-controls button").click();
  await page.click("#rt-video");
  assert.match(await page.textContent("#seq-info"), /1920 × 1080.*7 с.*210 кадров/);
  assert.equal(await page.inputValue("#seq-fps"), "30");
  await page.keyboard.press("Escape");
  await page.keyboard.press("Shift+F1");
  await page.waitForSelector(".manual-controls output");
  assert.equal(await page.textContent(".manual-controls output"), "1920 × 1080 · 210 кадров");
  await page.click('#manual-chapters [href="/docs/recipes/denoise"]');
  const split = page.locator(".manual-compare input");
  await split.press("Home");
  assert.equal(await split.inputValue(), "0");
  await page.getByRole("button", { name: "Сравнить", exact: true }).click();
  assert.equal(await split.inputValue(), "50");
  await page.click('#manual-chapters [href="/docs/recipes/panorama"]');
  const pano = page.locator(".manual-panorama canvas");
  await pano.waitFor();
  const sample = () => pano.evaluate((c) => [...c.getContext("2d").getImageData(120, 112, 4, 1).data]);
  await page.waitForFunction(() => {
    const c = document.querySelector(".manual-panorama canvas");
    return c?.getContext("2d").getImageData(120, 112, 1, 1).data[3] === 255;
  });
  const orig = await sample();
  await pano.press("ArrowRight");
  await page.waitForFunction((first) => {
    const c = document.querySelector(".manual-panorama canvas");
    return [...c.getContext("2d").getImageData(120, 112, 4, 1).data].some((v, i) => first[i] !== v);
  }, orig);
  await page.getByRole("button", { name: "Развёртка" }).click();
  assert.ok(await pano.isHidden());
  await page.getByRole("button", { name: "Смотреть 360°" }).click();
  await pano.press("Home");
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );
  assert.deepEqual(await sample(), orig);
});
