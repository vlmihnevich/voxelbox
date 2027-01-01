import test from "node:test";
import assert from "node:assert/strict";
import { server } from "../scripts/server.mjs";
import { launch } from "./browser/launch.js";
import { openMenu } from "./browser/menubar.js";
import { gallery } from "../src/scene/examples.ts";
import english from "../src/ui/i18n/en.ts";

// Run the same checks against a nested static folder and a deployed project.
// No dev-server-only URL is allowed, even when the server happens to serve it.
test("Pages opens the editor and deep links from a subdirectory in a clean browser", async (t) => {
  let root = process.env.VOXELBOX_PAGES_URL;
  if (!root) {
    const app = server();
    await new Promise((done) => app.listen(0, "127.0.0.1", done));
    t.after(() => app.close());
    root = "http://127.0.0.1:" + app.address().port + "/dist/pages/";
  }
  const browser = await launch(process.env.VOXELBOX_METAL === "1");
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1390, height: 820 } });
  page.setDefaultTimeout(45000);
  const failures = [];
  const paths = [];
  page.on("pageerror", (error) => failures.push(error.message));
  page.on("request", (r) => {
    if (!/^https?:/.test(r.url())) return;
    if (!r.url().startsWith(root)) failures.push(r.url());
    paths.push(r.url().slice(root.length));
  });
  page.on("response", (r) => {
    if (r.status() >= 400) failures.push([r.status(), r.url()]);
  });
  await page.goto(root);
  await page.waitForSelector("#view-cube polygon");
  await page.waitForSelector(".layer-row.active");
  assert.equal(await page.getAttribute("html", "lang"), "en");
  assert.equal(await page.textContent("#filename"), "Lighthouse.vbox");
  assert.equal(await page.textContent("#view-label"), "Orthographic");
  assert.equal(await page.getAttribute("#language-toggle .language-flag", "lang"), "en");
  assert.equal(await page.locator("#viewport").evaluate((c) => !!c.getContext("webgl2")), true);
  assert.deepEqual(
    paths.filter((p) => /^(docs|out)\/|^assets\/(render-|oidn-)|\.tza$/.test(p)),
    [],
  );
  assert.doesNotMatch(await page.innerText("body"), /[а-яё]/iu);

  await page.click("#views");
  for (const [view, label] of [
    ["iso", "Isometric"],
    ["top", "Top"],
    ["bottom", "Bottom"],
  ])
    assert.ok((await page.innerText('[data-view="' + view + '"]')).startsWith(label));
  await page.click('[data-view="top"]');
  await page.click("#projection");
  assert.equal(await page.textContent("#view-label"), "Perspective");
  await openMenu(page, "file");
  await page.click("#demo");
  await page.waitForSelector("[data-example=Beacon]");
  for (const { id, name } of gallery)
    assert.ok((await page.innerText('[data-example="' + id + '"]')).includes(english[name]), id);
  await page.click("[data-example=Harbor]");
  await page.waitForFunction(() => document.getElementById("filename").textContent === "Bay.vbox");
  assert.ok(paths.some((p) => p.includes("example-worker-")));
  await page.click("#language-toggle");
  assert.equal(await page.locator("#language-menu .language-flag").count(), 7);
  await page.click('#language-menu button[lang="ru"]');
  await page.waitForFunction(() => document.getElementById("filename").textContent === "Бухта.vbox");
  await page.click("#read-guide");
  await page.waitForSelector("#manual h1");
  assert.match(page.url(), /#\/docs/);
  await page.selectOption("#manual .language-icon select", "en");
  await page.waitForFunction(() => document.documentElement.lang === "en");
  await page.click('.manual-chapters a[href="#/docs/videos"]');
  await page.click('[data-film="airship"]');
  await page.waitForSelector('[data-film="airship"][aria-pressed="true"]');
  assert.equal(await page.textContent(".film-caption h2"), "Airship over the city");
  const video = page.locator(".film-screen video");
  assert.ok((await video.evaluate((v) => v.src)).startsWith(root));
  const links = await page
    .locator(".film-downloads a")
    .evaluateAll((list) => list.map((link) => link.href));
  if (links.length) {
    assert.deepEqual(
      links,
      ["mp4", "webm", "vbox"].map((ext) => root + "out/tutorials/airship." + ext),
    );
    for (const url of links) assert.ok((await page.request.head(url)).ok());
  }
  await page.click(".film-tools a");
  await page.waitForSelector(".figure-airship");
  assert.equal(page.url(), root + "#/docs/recipes/airship");
  await page.reload();
  await page.waitForSelector(".figure-airship");
  assert.equal(await page.textContent(".manual-article h1"), "Airship over the city");
  assert.equal(await page.locator(".layer-row").count(), 0);
  await page.click(".manual-exit");
  await page.waitForSelector("#view-cube polygon");
  assert.equal(page.url(), root);
  // A shared example link must work in a fresh tab on static hosting.
  await page.goto("about:blank");
  await page.goto(root + "#examples/canyon?view=2");
  await page.waitForFunction(
    (name) => document.getElementById("filename")?.textContent === name,
    english["Каньон семи песков"] + ".vbox",
  );
  assert.equal(page.url(), root + "#examples/canyon?view=2");
  assert.deepEqual(failures, []);
});
