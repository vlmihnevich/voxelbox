import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { editor } from "./launch.js";
import { movies, dimensions } from "../../src/model/movie-recipes.ts";
import { frameFormats } from "../../src/model/frame-size.ts";
import { defaultSettings } from "../../src/model/materials.ts";
import { decodeWorkspace } from "../../src/io/project.ts";

async function setup(t, sub = "videos") {
  const { page, errors } = await editor(t, {
    width: 1400,
    height: 920,
    hardware: process.env.VOXELBOX_METAL === "1",
  });
  page.setDefaultTimeout(30000);
  t.after(() => assert.deepEqual(errors, []));
  await page.goto(new URL("/docs/" + sub, page.url()).href);
  await page.waitForSelector("#manual h1");
  return page;
}

test("the six video examples keep one player, show actual ratios and open matching projects", async (t) => {
  const page = await setup(t);
  const list = page.locator(".film-list [data-film]");
  assert.equal(await list.count(), 6);
  for (const [id, shot] of Object.entries(movies)) {
    const { width, height } = dimensions(shot);
    await page.click('[data-film="' + id + '"]');
    await page.waitForSelector('[data-film="' + id + '"][aria-pressed=true]');
    assert.equal(await page.locator(".film-screen video").count(), 1);
    const info = await page.locator(".film-caption span").textContent();
    assert.ok(info.includes(width + " × " + height), info);
    const player = page.locator(".film-screen video");
    await page.waitForFunction(
      (duration) => document.querySelector(".film-screen video")?.duration === duration,
      shot.frames / shot.fps,
    );
    assert.equal(await player.evaluate((v) => v.paused), true);
    if (id === "orbit") await page.press(".film-play", "Enter");
    else await page.click(".film-play");
    await page.waitForFunction(() => {
      const video = document.querySelector(".film-screen video");
      return video.controls && !video.paused && video.currentTime > 0;
    });
    assert.equal(await player.evaluate((v) => v.videoWidth / v.videoHeight), width / height, id);
    const files = page.locator(".film-downloads a");
    // A source-only npm checkout can run the editor with just embedded previews.
    if (await files.count()) {
      assert.equal(await files.count(), 3);
      for (const ext of ["mp4", "webm", "vbox"]) {
        const a = page.locator('.film-downloads a[href$=".' + ext + '"]');
        assert.equal(await a.getAttribute("href"), "/out/tutorials/" + id + "." + ext);
      }
      if (id === "monochrome") {
        const pending = page.waitForEvent("download");
        await page.click('.film-downloads [href$=".vbox"]');
        const file = await pending;
        const model = decodeWorkspace(await readFile(await file.path()));
        const render = { ...defaultSettings, ...model.data.render };
        assert.equal(render.sizeMode, "custom");
        assert.deepEqual([render.width, render.height], [width, height]);
        for (const ext of ["mp4", "webm"]) {
          const pendingMovie = page.waitForEvent("download");
          await page.click('.film-downloads [href$=".' + ext + '"]');
          const download = await pendingMovie;
          assert.equal(download.suggestedFilename(), id + "." + ext);
          const expected = new URL("../../out/tutorials/" + id + "." + ext, import.meta.url);
          assert.ok((await readFile(await download.path())).equals(await readFile(expected)));
        }
      }
    }
    assert.equal(await page.getAttribute(".film-tools a", "href"), "/docs/recipes/" + id);
  }
  await page.setViewportSize({ width: 320, height: 680 });
  await page.selectOption(".film-picker", "airship");
  await page.waitForURL(/clip=airship/);
  await page.reload();
  await page.waitForSelector(".film-screen video");
  assert.equal(await page.inputValue(".film-picker"), "airship");
  assert.ok(await page.locator("#manual-scroll").evaluate((el) => el.scrollWidth <= el.clientWidth));
});

test("old lesson addresses resolve to their new chapters without losing anchors", async (t) => {
  const p = await setup(t, "recipes/shorts-color?section=part-2");
  await p.waitForURL(/recipes\/waterfall\?section=part-2$/);
  assert.doesNotMatch(await p.innerText("#manual"), /Shorts|шортс/i);
  await p.goto(new URL("/docs/recipes/shorts-mono?control=rt-saturation", p.url()).href);
  await p.waitForURL(/recipes\/monochrome\?control=rt-saturation$/);
  await p.waitForSelector("#manual .manual-current[data-doc-command=rt-saturation]");
  assert.doesNotMatch(await p.innerText("#manual"), /Shorts|шортс/i);
  await p.goto(new URL("/docs/video?format=shorts", p.url()).href);
  await p.waitForSelector(".manual-film");
  assert.equal(await p.locator(".manual-controls select").first().inputValue(), "vertical");
});

test("a format, container and duration chosen in the video planner transfer as one request", async (t) => {
  const page = await setup(t, "video");
  const [size, file, rate] = await page.locator(".manual-controls select").all();
  assert.equal(await size.inputValue(), "full-hd");
  for (const f of frameFormats) {
    await size.selectOption(f.id);
    await page.waitForFunction(
      (id) => document.querySelector(".manual-controls select").value === id,
      f.id,
    );
    await page.locator(".manual-framing img").evaluate((i) => i.decode());
    assert.match(
      await page.textContent(".manual-controls output"),
      new RegExp(f.width + " × " + f.height),
    );
  }
  await size.selectOption("portrait");
  await file.selectOption("webm");
  await rate.selectOption("30");
  await page.fill(".manual-controls input", "7");
  await page.waitForURL(/seconds=7/);
  await page.reload();
  await page.click(".manual-film .manual-primary");
  await page.click("#rt-video");
  assert.equal(await page.inputValue("#rt-sizeMode"), "portrait");
  assert.equal(await page.inputValue("#seq-type"), "webm");
  assert.equal(await page.inputValue("#seq-fps"), "30");
  assert.equal(await page.inputValue("#seq-count"), "210");
  assert.equal(await page.inputValue("#seq-angle"), "28");
  assert.equal(await page.textContent("#dirty"), "");
});

for (const key of ["airship", "viaduct"])
  test(
    "video preset brings up the right camera, timing and export type · " + key,
    { skip: process.env.VOXELBOX_METAL !== "1" },
    async (t) => {
      const p = await setup(t, "videos?clip=" + key);
      await p.click(".film-tools .manual-primary");
      await p.click("#rt-video");
      const r = movies[key];
      assert.equal(await p.inputValue("#rt-sizeMode"), r.size);
      assert.equal(await p.inputValue("#seq-type"), r.format);
      assert.equal(await p.inputValue("#seq-source"), r.source);
      assert.equal(await p.isChecked("#seq-animate"), r.animate);
      assert.equal(await p.inputValue("#seq-count"), String(r.frames));
      assert.equal(await p.inputValue("#seq-angle"), String(r.arc));
      assert.equal(await p.inputValue("#seq-shutter"), String(r.shutter));
      assert.equal(await p.inputValue("#seq-fps"), String(r.fps));
      assert.equal(await p.textContent("#dirty"), "");
    },
  );
