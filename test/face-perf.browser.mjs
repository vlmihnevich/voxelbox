import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { editor } from "./browser/launch.js";
import { VoxelVolume } from "../src/model/volume.ts";
import { VoxelDocument } from "../src/model/document.ts";
import { OrbitCamera } from "../src/view/camera.ts";
import { initialData } from "../src/scene/graph.ts";
import { encodeWorkspace } from "../src/io/project.ts";

test("solid preview matches committed pixels, clean PNG omits it and its shadow", async (t) => {
  const { page, errors } = await editor(t, {
    width: 1366,
    height: 768,
    hardware: !!process.env.FACE_METAL,
  });
  await page.waitForSelector(".layer-row.active");
  const plane = new VoxelVolume([128, 128, 128]);
  for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) plane.set(x, y, 0, 2);
  const orbit = Object.assign(new OrbitCamera(plane.size), {
    target: [64, 64, 37],
    pitch: 0.53,
    zoom: 1,
  });
  const bytes = encodeWorkspace(initialData(new VoxelDocument(plane)), {
    camera: orbit.snapshot(),
    color: 25,
  });
  await page.setInputFiles("#input", {
    name: "Slab.vbox",
    mimeType: "application/octet-stream",
    buffer: Buffer.from(bytes),
  });
  await page.waitForFunction(() => document.querySelector("#filename").textContent === "Slab.vbox");
  const canvas = page.locator("#viewport");
  const rect = await canvas.boundingBox();
  const screen = (point) => orbit.screen(point, rect.width, rect.height).slice(0, 2);
  const at = (d) => screen([64.5, 64.5, 1 + d]).map((n, i) => n + (i ? rect.y : rect.x));
  const idle = () =>
    page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const clean = async () => {
    const wait = page.waitForEvent("download");
    await page.evaluate(() => document.querySelector("#export-png").click());
    const blob = await readFile(await (await wait).path());
    assert.ok(blob.length > 1000);
    await idle();
    return blob;
  };
  const samples = async (depth) => {
    await idle();
    const points = [];
    for (const x of [20, 38, 91, 108])
      for (const y of [25, 44, 83, 105]) points.push(screen([x + 0.4, y + 0.4, 1 + depth]));
    for (const s of [15, 35, 86, 110]) {
      const camera = orbit.update(rect.width, rect.height).position.toArray();
      points.push(screen([s + 0.4, camera[1] < 64 ? 0 : 128, 1 + depth * 0.58]));
      points.push(screen([camera[0] < 64 ? 0 : 128, s + 0.4, 1 + depth * 0.58]));
    }
    const bytes = await canvas.screenshot();
    return page.evaluate(
      async ({ url, points }) => {
        const image = await createImageBitmap(await (await fetch(url)).blob());
        const ctx = new OffscreenCanvas(image.width, image.height).getContext("2d", {
          willReadFrequently: true,
        });
        ctx.drawImage(image, 0, 0);
        return points.map(([x, y]) => Array.from(ctx.getImageData(x, y, 1, 1).data).slice(0, 3));
      },
      { url: "data:image/png;base64," + bytes.toString("base64"), points },
    );
  };
  const { keyboard, mouse } = page;
  await keyboard.press("g");
  await mouse.move(...at(0));
  await idle();
  const before = await clean();
  const base = await samples(52);
  await mouse.down();
  await mouse.move(...at(52));
  const first = await samples(52);
  assert.deepEqual(await clean(), before);
  assert.deepEqual(await clean(), before);
  await keyboard.press("Escape");
  await mouse.up();
  assert.ok(await page.isDisabled("#undo"));
  assert.deepEqual(await clean(), before);
  const equal = (a, b) => a.filter((rgb, i) => rgb.every((c, j) => Math.abs(b[i][j] - c) <= 4)).length;
  assert.ok(equal(first, base) < 4, "the preview must actually cover the original floor");
  for (const [depth, mirror] of [
    [2, false],
    [52, true],
  ]) {
    if (mirror) await page.click("[data-mirror=x]");
    await mouse.move(...at(0));
    await mouse.down();
    await mouse.move(...at(depth));
    const preview = await samples(depth);
    await mouse.up();
    await mouse.move(2, 2);
    const committed = await samples(depth);
    t.diagnostic("pixel matches at depth " + depth + ": " + equal(preview, committed) + "/24");
    assert.ok(equal(preview, committed) >= 21);
    assert.notDeepEqual(await clean(), before);
    await keyboard.press("Control+z");
    await idle();
    assert.deepEqual(await clean(), before);
  }
  assert.deepEqual(errors, []);
});
