// Full resolution outputs are optional in the source-only zip. Run this
// release check after recording or refreshing the video library.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { Input, BufferSource, ALL_FORMATS } from "mediabunny";
import { movies, dimensions, ratio, prepareMovie } from "../src/model/movie-recipes.ts";
import { encodeWorkspace } from "../src/io/project.ts";
import { gallery } from "../src/scene/examples.ts";
import { launch } from "./browser/launch.js";
import { languages } from "../src/ui/i18n/locale.ts";
const root = new URL("../out/tutorials/", import.meta.url);
async function inspect(file, recipe, primary) {
  const input = new Input({ formats: ALL_FORMATS, source: new BufferSource(await readFile(file)) });
  try {
    assert.equal((await input.getTracks()).length, 1);
    const track = await input.getPrimaryVideoTrack();
    assert.ok(track);
    const width = await track.getDisplayWidth(),
      height = await track.getDisplayHeight();
    const expected = dimensions(recipe);
    assert.equal(width * expected.height, height * expected.width);
    if (primary) assert.deepEqual([width, height], [expected.width, expected.height]);
    const duration = await track.computeDuration();
    assert.ok(Math.abs(duration - recipe.frames / recipe.fps) < 0.005, file.pathname + " " + duration);
    assert.equal((await track.computePacketStats()).packetCount, recipe.frames);
    assert.equal(await track.getCodec(), file.pathname.endsWith(".mp4") ? "avc" : "vp9");
  } finally {
    input.dispose();
  }
}

for (const [id, recipe] of Object.entries(movies))
  test(
    id + " · " + ratio(recipe) + " · two movies, one preview and the original editable scene",
    async () => {
      const { data, view } = gallery.find((g) => g.id === recipe.example).create(recipe.plan);
      view.camera = { ...view.camera };
      prepareMovie(recipe, view.camera, data.render);
      const bytes = await readFile(new URL(id + ".vbox", root));
      assert.ok(bytes.equals(encodeWorkspace(data, view)), id + " project drifted");
      for (const ext of ["mp4", "webm"]) await inspect(new URL(id + "." + ext, root), recipe, true);
      await inspect(new URL("../docs/media/" + id + ".mp4", import.meta.url), recipe, false);
    },
  );

test("the file-based gallery plays full-resolution originals, changes language and needs no network", async (t) => {
  const browser = await launch(true);
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1440, height: 980 }, offline: true });
  const issues = [];
  page.on("pageerror", (e) => issues.push(e.message));
  page.on("request", (r) => {
    if (/^https?:/.test(r.url())) issues.push(r.url());
  });
  page.setDefaultTimeout(12000);
  await page.goto(new URL("index.html", root).href);
  assert.equal(await page.locator("article video").count(), Object.keys(movies).length);
  assert.equal(await page.locator("article nav button").count(), Object.keys(movies).length * 2);
  await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
  for (const code of Object.keys(languages)) {
    await page.selectOption("#languages", code);
    assert.equal(await page.getAttribute("html", "lang"), code);
    if (code !== "ru") assert.doesNotMatch(await page.innerText("main"), /[а-яё]/iu);
  }
  for (const [id, recipe] of Object.entries(movies)) {
    assert.equal(await page.textContent("#" + id + " nav code"), id + ".vbox");
    await page.click("#" + id + " figure button");
    await page.waitForFunction((k) => {
      const v = document.querySelector("#" + k + " video");
      return !v.paused && v.currentTime > 0;
    }, id);
    const size = await page
      .locator("#" + id + " video")
      .evaluate((el) => [el.videoWidth, el.videoHeight]);
    const dims = dimensions(recipe);
    assert.deepEqual(size, [dims.width, dims.height]);
    assert.equal(
      await page.evaluate(
        () => [...document.querySelectorAll("video")].filter((el) => !el.paused).length,
      ),
      1,
    );
  }
  await page.setViewportSize({ width: 320, height: 568 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  for (const format of ["WebM", "MP4"]) {
    const control = page.locator("#orbit nav").getByRole("button", { name: format });
    await control.click();
    await page.waitForFunction((ext) => {
      const v = document.querySelector("#orbit video");
      return v.currentSrc.endsWith("orbit." + ext) && !v.paused && v.currentTime > 0;
    }, format.toLowerCase());
    assert.equal(await control.getAttribute("aria-pressed"), "true");
    assert.equal(page.url(), new URL("index.html", root).href);
  }
  await page.reload();
  assert.equal(await page.getAttribute("html", "lang"), Object.keys(languages).at(-1));
  assert.deepEqual(issues, []);
});
