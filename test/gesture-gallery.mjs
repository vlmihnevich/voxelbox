import test from "node:test";
import assert from "node:assert/strict";
import { server } from "../scripts/server.mjs";
import { readFile, access } from "node:fs/promises";
import { launch } from "./browser/launch.js";

async function listen(t) {
  const host = server();
  await new Promise((resolve) => host.listen(0, "127.0.0.1", resolve));
  t.after(() => host.close());
  return new URL("http://127.0.0.1:" + host.address().port + "/out/gestures/");
}

test("the movie endpoints serve clips, seek requests and valid suffix ranges", async (t) => {
  const base = await listen(t);
  for (const file of ["Extrusion.mp4", "Extrusion.webm", "../Harbor.mp4", "../Harbor.webm"]) {
    const source = await readFile(new URL("../out/gestures/" + file, import.meta.url));
    const url = new URL(file, base);
    const head = await fetch(url, { method: "HEAD" });
    assert.equal(head.status, 200);
    assert.match(head.headers.get("content-type"), /^video\//);
    assert.equal(Number(head.headers.get("content-length")), source.length);
    const get = (range) => fetch(url, { headers: { range: "bytes=" + range } });
    for (const [range, a, b] of [
      ["0-1", 0, 2],
      ["17-54", 17, 55],
      ["-87", source.length - 87, source.length],
      [source.length - 3 + "-", source.length - 3, source.length],
    ]) {
      const r = await get(range);
      assert.equal(r.status, 206);
      assert.equal(r.headers.get("content-range"), "bytes " + a + "-" + (b - 1) + "/" + source.length);
      assert.deepEqual(Buffer.from(await r.arrayBuffer()), source.subarray(a, b));
    }
    assert.equal((await get("17-2")).status, 416);
    assert.equal((await get(source.length + "-")).status, 416);
  }
});

test("local demos are playable with sound off, files and chapters fit on desktop and phone", async (t) => {
  const url = await listen(t);
  const browser = await launch();
  t.after(() => browser.close());
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (/^https?:/.test(r.url()) && !r.url().startsWith(url.origin + "/")) errors.push(r.url());
  });
  for (const width of [1440, 320]) {
    const local = new URL("../out/gestures/index.html", import.meta.url);
    await page.setViewportSize({ width, height: width === 320 ? 740 : 950 });
    await page.goto((width === 320 ? local : url).href);
    await page.evaluate(() => document.fonts.ready);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    for (const path of await page
      .locator("a")
      .evaluateAll((nodes) => nodes.map((n) => n.getAttribute("href"))))
      await access(new URL(path, local));
    if (process.env.GALLERY_SHOTS)
      await page.screenshot({ path: process.env.GALLERY_SHOTS + "-" + width + ".png", fullPage: true });
    for (const id of ["gesture", "orbit"]) {
      const duration = await page.locator("#" + id).evaluate(async (video) => {
        if (!video.paused || !video.muted) throw Error("Unexpected automatic playback");
        await video.play();
        await new Promise((resolve) => video.requestVideoFrameCallback(resolve));
        video.pause();
        const seeked = new Promise((resolve) =>
          video.addEventListener("seeked", resolve, { once: true }),
        );
        video.currentTime = video.duration * 0.6;
        await seeked;
        if (video.readyState < 2 || !video.videoWidth) throw Error("No frame after seeking");
        return video.duration;
      });
      assert.ok(Math.abs(duration - (id === "gesture" ? 12.5 : 8)) < 1, duration);
    }
  }
  assert.deepEqual(errors, []);
});
