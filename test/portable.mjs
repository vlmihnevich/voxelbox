// Open an extracted release in an empty temporary directory. The test has
// neither a running app server nor a project tree in the portable folder.
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readdir, readFile, writeFile, mkdir, rm } from "node:fs/promises";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";
import { createHash } from "node:crypto";
import { unzipSync } from "three/examples/jsm/libs/fflate.module.js";
import { launch, preferRussian } from "./browser/launch.js";
import { decodeWorkspace, encodeWorkspace } from "../src/io/project.ts";
import { decodeSceneVox, encodeSceneVox } from "../src/io/vox-scene.ts";
import { observe } from "./reference/observed.mjs";
import { eventsFrom } from "../parity/ledger.js";
import { dioramas, gallery } from "../src/scene/examples.ts";
import { exampleLayers } from "../src/scene/example-layers.ts";

test("the portable archive opens the sample projects and handbook, videos, comparison and history offline", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "Voxelbox без сети "));
  t.after(() => rm(root, { recursive: true, force: true }));
  const files = unzipSync(await readFile(new URL("../out/Voxelbox.zip", import.meta.url)));
  for (const [key, bytes] of Object.entries(files)) {
    assert.match(
      key,
      /^Voxelbox\/(?:licenses\/|gestures\/|examples\/|media\/)?[A-Za-z0-9_-]+\.[A-Za-z0-9]+$/,
    );
    const path = join(root, key);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, bytes);
  }
  const dir = join(root, "Voxelbox");
  const name = (p) => join(dir, p);
  const manifest = JSON.parse(await readFile(name("manifest.json"), "utf8"));
  assert.equal(Object.keys(manifest.files).length, Object.keys(files).length - 1);
  for (const [key, file] of Object.entries(manifest.files)) {
    const data = await readFile(name(key));
    assert.equal(data.length, file.bytes);
    assert.equal(createHash("sha256").update(data).digest("hex"), file.sha256);
  }
  const media = new URL("../docs/media/", import.meta.url);
  for (const file of await readdir(media)) {
    if (!/\.(webp|mp4|webm)$/.test(file)) continue;
    const source = await readFile(new URL(file, media));
    assert.ok(source.equals(files["Voxelbox/media/" + file]), file);
  }
  const history = eventsFrom(await readFile(new URL("../parity/INDEX.md", import.meta.url), "utf8"));
  assert.equal(manifest.events, history.length);
  const examples = unzipSync(await readFile(new URL("../out/Examples.zip", import.meta.url)));
  assert.equal(Object.keys(examples).length, dioramas.length * 2 + 1);
  for (const entry of dioramas) {
    const { data, view } = entry.create();
    for (const [extension, bytes] of [
      ["vbox", encodeWorkspace(data, view)],
      ["vox", encodeSceneVox(exampleLayers(data))],
    ]) {
      const key = "examples/" + entry.id + "." + extension;
      assert.ok(Buffer.from(bytes).equals(examples[key]), key);
      assert.ok(Buffer.from(bytes).equals(files["Voxelbox/" + key]), key);
    }
  }
  for (const path of ["Harbor.vbox", "Beacon.vbox"]) {
    const { data } = decodeWorkspace(await readFile(name(path)));
    assert.equal(data.nodes.length, path === "Harbor.vbox" ? 12 : 1);
  }
  for (const file of ["Harbor-24.vox", "Harbor-24-Resaved.vox"]) {
    const input = await readFile(name(file));
    const { data } = decodeSceneVox(input);
    // The two wing tracks use the same three physical records in opposite
    // order. After a native save their editing identities are independent.
    for (const bytes of [input, encodeSceneVox(data)]) {
      const raw = observe(bytes);
      assert.equal(raw.models.length, 11);
      assert.equal(
        raw.models.reduce((n, model) => n + model.n, 0),
        42459,
      );
      const tracks = raw.shapes.filter((s) => s.keys.length > 1);
      assert.equal(tracks.length, 2);
      const indices = tracks.map((track) => track.keys.map((k) => k.model));
      assert.deepEqual(indices[1], [indices[0][2], indices[0][1], indices[0][0], indices[0][1]]);
    }
    assert.equal(
      new Set([...data.models.values()].map((doc) => doc.visibleVolume.storageIdentity)).size,
      11,
    );
    if (file.includes("Resaved")) {
      const [first, second] = data.nodes.filter((n) => n.shapes.length);
      assert.equal(data.models.size, 14);
      assert.ok(first.shapes.every((a) => second.shapes.every((b) => a.model !== b.model)));
    }
    assert.equal(data.timeline.fps, 24);
    assert.equal(data.notes.length, 9);
  }
  const browser = await launch(true);
  t.after(() => browser.close());
  const page = await browser.newPage({ offline: true, viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url());
  });
  const open = async (path) => page.goto(pathToFileURL(name(path)).href);
  await preferRussian(page);
  const editor = pathToFileURL(name("Voxelbox.html")).href;
  await page.goto(editor + "#examples");
  await page.waitForSelector("#example-gallery [data-example=Guardian]");
  const covers = await page.locator("#example-gallery .example-cover").evaluateAll((tiles) =>
    Promise.all(
      tiles.map(async (tile) => {
        const image = new Image();
        image.src = getComputedStyle(tile).backgroundImage.slice(5, -2);
        await image.decode();
        return (
          image.src.startsWith("data:image/webp") &&
          image.naturalWidth === 512 &&
          image.naturalHeight === 768
        );
      }),
    ),
  );
  assert.equal(covers.length, gallery.length);
  assert.ok(covers.every(Boolean), "gallery cover not embedded in the standalone editor");
  await page.keyboard.press("Escape");
  await page.waitForSelector("#example-gallery", { state: "detached" });
  await page.waitForSelector(".layer-row.active");
  assert.equal(await page.locator(".layer-row").count(), 7);
  for (const example of dioramas) {
    await page.click("#file-button");
    await page.click("#demo");
    await page.click('[data-example="' + example.id + '"]');
    await page.waitForFunction(
      (n) => document.querySelector("#filename").textContent === n,
      example.name + ".vbox",
    );
    assert.equal(await page.textContent("#dirty"), "");
    assert.ok((await page.locator(".layer-row").count()) > 1);
  }
  await page.setInputFiles("#input", name("Harbor.vbox"));
  await page.waitForSelector("body[data-mode=world]");
  await page.waitForFunction(() => document.querySelector("#filename").textContent === "Harbor.vbox");
  await page.focus("#viewport");
  await page.keyboard.press("8");
  await page.keyboard.press("F2");
  await page.waitForFunction(
    () => Number(document.querySelector("#render-panel").dataset.samples) >= 1,
  );
  await page.keyboard.press("F2");
  await page.waitForSelector("body[data-mode=world]");
  await page.setInputFiles("#input", name("Beacon.vbox"));
  await page.waitForSelector("body[data-mode=model]");
  await page.keyboard.press("g");
  await page.waitForSelector("#depth");
  assert.equal(await page.textContent("#dirty"), "");
  await open("gestures/index.html");
  for (const video of await page.locator("video").all()) {
    await video.evaluate(async (el) => {
      await el.play();
      await new Promise((r) => el.requestVideoFrameCallback(r));
      el.pause();
    });
  }
  await page.click("footer a[href*=Comparison]");
  await page.click("button[data-camera=perspective]");
  await page.waitForFunction(() => document.getElementById("slot").textContent.includes("26°"));
  assert.ok(Number(await page.getAttribute("#percent", "data-value")) <= 5);
  assert.match(await page.textContent("#tolerance"), /Within the 5% tolerance/);
  await open("Actions.html");
  await page.waitForSelector('nav [aria-current][data-id="Esc"]');
  assert.equal(await page.textContent("#shape"), "0");
  assert.equal(await page.textContent("#count-b"), "357 voxels");
  await page.click("#before");
  assert.equal(await page.textContent("#shape"), "357");
  await page.click("#badge");
  await page.waitForSelector("#chart .node");
  assert.equal(await page.textContent("#task"), "GAP-01");
  await page.click("#figures a");
  await page.waitForSelector('nav [aria-current][data-id="Esc"]');
  assert.equal(await page.textContent("#count-a"), "357 voxels");
  await open("History.html");
  await page.waitForSelector("#chart .node");
  const download = page.waitForEvent("download");
  await page.click("#export");
  const data = JSON.parse(await readFile(await (await download).path(), "utf8"));
  assert.deepEqual(data, history);
  await page.goto(editor);
  await page.waitForSelector(".layer-row.active");
  assert.ok(await page.isVisible("#viewport"));
  await page.goto(editor + "#/docs/recipes/airship");
  const video = page.locator(".figure-airship video");
  const clip = await video.evaluate(async (v) => {
    const poster = new Image();
    poster.src = v.poster;
    await poster.decode();
    await v.play();
    await new Promise((done) => v.requestVideoFrameCallback(done));
    v.pause();
    return [v.currentSrc, v.poster];
  });
  assert.deepEqual(
    clip,
    ["mp4", "webp"].map((ext) => new URL("./media/airship." + ext, editor).href),
  );
  await page.goto(editor + "#/docs/recipes/panorama");
  const panorama = page.locator(".manual-panorama canvas");
  await panorama.waitFor();
  await page.waitForFunction(() => {
    const canvas = document.querySelector(".manual-panorama canvas");
    return canvas.getContext("2d").getImageData(120, 112, 1, 1).data[3] === 255;
  });
  const initial = await panorama.evaluate((c) => [
    ...c.getContext("2d").getImageData(120, 112, 4, 1).data,
  ]);
  await panorama.press("ArrowRight");
  await page.waitForFunction((before) => {
    const canvas = document.querySelector(".manual-panorama canvas");
    return canvas
      .getContext("2d")
      .getImageData(120, 112, 4, 1)
      .data.some((v, i) => before[i] !== v);
  }, initial);
  assert.deepEqual(errors, []);
  t.diagnostic(Object.keys(files).length + " files, " + history.length + " events");
});
