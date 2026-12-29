import { openMenu } from "./menubar.js";
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { zipSync } from "three/examples/jsm/libs/fflate.module.js";
import { editor } from "./launch.js";
import { decodeWorkspace, encodeWorkspace } from "../../src/io/project.ts";
import { decodeSceneVox } from "../../src/io/vox-scene.ts";
import { VoxelVolume } from "../../src/model/volume.ts";
import { studioPalette } from "../../src/model/palette.ts";
import { VoxelDocument } from "../../src/model/document.ts";
import { initialData } from "../../src/scene/graph.ts";

const file = (name, bytes) => ({
  name,
  buffer: Buffer.from(bytes),
  mimeType: "application/octet-stream",
});
const archive = (files, level = 6) =>
  file("bundle.zip", zipSync(Object.fromEntries(files.map((f) => [f.name, f.buffer])), { level }));

async function start(t) {
  const { page, errors } = await editor(t, { width: 1140, height: 800 });
  t.after(() => assert.deepEqual(errors, []));
  await page.evaluate(() =>
    Object.defineProperty(window, "showSaveFilePicker", { value: undefined, configurable: true }),
  );
  return page;
}

async function png(page, width, height, bytes) {
  return Buffer.from(
    await page.evaluate(
      async ({ width, height, bytes }) => {
        const canvas = new OffscreenCanvas(width, height);
        const ctx = canvas.getContext("2d");
        ctx.putImageData(new ImageData(Uint8ClampedArray.from(bytes), width, height), 0, 0);
        return [...new Uint8Array(await (await canvas.convertToBlob()).arrayBuffer())];
      },
      { width, height, bytes },
    ),
  );
}

async function accept(page, name) {
  await page.click("#exchange-submit");
  await page.waitForFunction(
    (expected) =>
      document.querySelector("#filename").textContent === expected ||
      document.querySelector("#exchange-error").textContent,
    name + ".vbox",
  );
  assert.equal(await page.textContent("#exchange-error"), "");
  const download = page.waitForEvent("download");
  await page.click("#save");
  const { data } = decodeWorkspace(await readFile(await (await download).path()));
  return data.models.values().next().value;
}

test("OBJ ZIP preserves palette slot 255, identical colors and customized orientation and scale", async (t) => {
  const page = await start(t);
  const volume = new VoxelVolume([3, 2, 1]);
  volume.set(0, 0, 0, 255);
  volume.set(1, 0, 0, 1);
  volume.set(1, 1, 0, 7);
  volume.set(2, 1, 0, 7);
  const palette = studioPalette();
  palette[1] = palette[255] = 0x501122;
  palette[7] = 0x01efac;
  const original = encodeWorkspace(initialData(new VoxelDocument(volume, palette)));
  await page.setInputFiles("#input", file("original.vbox", original));
  await page.waitForFunction(() => document.querySelector("#filename").textContent === "original.vbox");
  await openMenu(page, "export");
  await page.click("#export-more");
  await page.selectOption("#export-format", "obj");
  await page.selectOption("#export-profile", "magic");
  await page.selectOption("#export-axis", "XYZ");
  await page.fill("#export-scale", "0.25");
  await page.check("#export-cw");
  const pending = page.waitForEvent("download");
  await page.click("#export-confirm");
  const download = await pending;
  const saved = file(download.suggestedFilename(), await readFile(await download.path()));
  assert.ok(saved.name.endsWith(".zip"));
  await page.setViewportSize({ width: 320, height: 640 });
  await page.setInputFiles("#mesh-files", saved);
  await page.locator("#exchange-mesh").waitFor();
  assert.ok(await page.locator("#exchange-dialog").evaluate((el) => el.scrollWidth <= el.clientWidth));
  assert.equal(await page.inputValue("#exchange-up"), "Z");
  assert.equal(await page.getAttribute("#exchange-size", "placeholder"), "Авто");
  assert.equal(await page.isChecked("#exchange-textures"), true);
  assert.match(await page.textContent("#exchange-help"), /0\.25/);
  const doc = await accept(page, "model");
  assert.deepEqual(doc.size, volume.size);
  assert.deepEqual([...doc.visibleVolume.occupied()], [...volume.occupied()]);
  assert.deepEqual(doc.palette.slice(1), palette.slice(1));
});

test("OBJ per-corner UV, missing texture, rejected external maps, cancellation and explicit Kd fallback", async (t) => {
  const page = await start(t);
  const requests = [];
  page.on("request", (request) => {
    if (request.url().includes("example.invalid")) requests.push(request.url());
  });
  const obj = file(
    "quad.obj",
    "mtllib colors.mtl\nv 0 0 0\nv 1 0 0\nv 1 1 0\nv 0 1 0\nvt 0 0\nvt 1 0\nvt 1 1\nvt 0 1\nusemtl tile\nf 1/1 2/2 3/3 4/4",
  );
  const mtl = (name, tint = "1 1 1") =>
    file("colors.mtl", "newmtl tile\nKd " + tint + "\nmap_Kd " + name);
  const map = file(
    "leaf.png",
    await png(page, 2, 2, [240, 70, 15, 255, 14, 117, 53, 255, 16, 16, 40, 255, 0, 0, 0, 0]),
  );
  const original = await page.textContent("#filename");
  await page.setInputFiles("#mesh-files", archive([obj, file("second.obj", obj.buffer), map]));
  await page.waitForFunction(() =>
    document.querySelector("#message").textContent.includes("одним OBJ"),
  );
  assert.equal(await page.isVisible("#exchange-dialog"), false);
  assert.equal(await page.textContent("#filename"), original);
  for (const name of ["https://example.invalid/leaf.png", "../leaf.png", "missing.png", "tile.jpg"]) {
    await page.setInputFiles("#mesh-files", [map, obj, mtl(name)]);
    await page.click("#exchange-submit");
    await page.locator("#exchange-error").waitFor();
    assert.match(await page.textContent("#exchange-error"), /локаль|текстуры/);
    await page.click("#exchange-cancel");
    assert.equal(await page.textContent("#filename"), original);
  }
  assert.deepEqual(requests, []);
  await page.setInputFiles("#mesh-files", [obj, mtl("missing.png", "0 1 0")]);
  await page.uncheck("#exchange-textures");
  await page.fill("#exchange-size", "2");
  const plain = await accept(page, "quad");
  assert.equal(plain.palette[plain.visibleVolume.get(0, 0, 0)], 0x00ff00);
  await page.setInputFiles(
    "#mesh-files",
    archive([
      file("nested/tile.obj", obj.buffer),
      file("nested/colors.mtl", mtl("leaf.png").buffer),
      file("nested/leaf.png", map.buffer),
    ]),
  );
  await page.fill("#exchange-size", "2");
  const doc = await accept(page, "tile");
  const color = (x, y) => doc.palette[doc.visibleVolume.get(x, y, 0)];
  assert.deepEqual(doc.size, [2, 2, 1]);
  assert.equal(doc.visibleVolume.count, 3);
  assert.equal(color(0, 1), 0xf0460f);
  assert.equal(color(1, 1), 0x0e7535);
  assert.equal(color(0, 0), 0x101028);
  assert.equal(doc.visibleVolume.get(1, 0, 0), 0);
});

const controls = process.env.VOXELBOX_CONTROL_DIR;
if (controls)
  test("MagicaVoxel Win64 OBJ controls retain every occupied voxel, index and RGB", async (t) => {
    const page = await start(t);
    for (const [base, source] of [
      ["SampleUnit", "Unit"],
      ["Duo-obj", "Duo"],
    ]) {
      const files = await Promise.all(
        ["png", "mtl", "obj"].map(async (ext) =>
          file(base + "." + ext, await readFile(join(controls, base + "." + ext))),
        ),
      );
      const { data } = decodeSceneVox(await readFile(join(controls, source + ".vox")));
      const expected = data.models.values().next().value;
      const cells = [...expected.visibleVolume.occupied()];
      const min = expected.size.map((_, axis) => Math.min(...cells.map((p) => p[axis])));
      const size = expected.size.map(
        (_, axis) => Math.max(...cells.map((p) => p[axis])) - min[axis] + 1,
      );
      for (const [input, label] of [
        [files, base],
        [
          archive(files.map((f) => (f.name.endsWith(".obj") ? file("again.obj", f.buffer) : f))),
          "again",
        ],
      ]) {
        await page.setInputFiles("#mesh-files", input);
        await page.locator("#exchange-mesh").waitFor();
        assert.equal(await page.inputValue("#exchange-up"), "Y");
        const doc = await accept(page, label);
        assert.deepEqual(doc.size, size);
        assert.equal(doc.visibleVolume.count, cells.length);
        for (const [x, y, z, i] of cells) {
          assert.equal(doc.visibleVolume.get(x - min[0], y - min[1], z - min[2]), i);
          assert.equal(doc.palette[i], expected.palette[i]);
        }
      }
    }
  });
