import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { editor } from "./launch.js";
import { rod, ramp, flat } from "../reference/fixtures.mjs";
import { imageFromEditor, openReference } from "../reference/render.mjs";
import { encodeSceneVox } from "../../src/io/vox-scene.ts";

async function fixture(t, data) {
  const { page, errors } = await editor(t);
  await openReference(page, Buffer.from(encodeSceneVox(data)));
  t.after(() => assert.deepEqual(errors, []));
  return async (settings, positions, samples = 3, width = 256, height = 256) => {
    const file = await imageFromEditor(page, width, height, samples, { denoise: 0, ...settings });
    const bytes = (await readFile(await file.path())).toString("base64");
    return await page.evaluate(
      async ({ bytes, positions }) => {
        const image = new Image();
        image.src = "data:image/png;base64," + bytes;
        await image.decode();
        const ctx = new OffscreenCanvas(image.width, image.height).getContext("2d");
        ctx.drawImage(image, 0, 0);
        return positions.map(([x, y]) => Array.from(ctx.getImageData(x, y, 1, 1).data));
      },
      { bytes, positions },
    );
  };
}

test("the reference gray wedge matches measured ACES steps at gamma 1 and 2.2", async (t) => {
  const read = await fixture(t, ramp());
  const points = Array.from({ length: 16 }, (_, i) => [8 + 16 * i, 128]);
  // Samples taken from the center of flat swatches in the Win64 renderer.
  for (const [gamma, levels] of [
    [2.2, [0, 7, 16, 29, 46, 65, 86, 107, 127, 146, 162, 176, 188, 198, 206, 213]],
    [1, [0, 8, 23, 41, 59, 76, 92, 106, 118, 128, 138, 146, 154, 160, 166, 172]],
  ]) {
    const pixels = await read({ gamma }, points);
    const diff = pixels.map(([r], i) => Math.abs(r - levels[i]));
    assert.ok(Math.max(...diff) <= 1, JSON.stringify({ gamma, pixels, diff }));
    t.diagnostic("max deviation at gamma " + gamma + " = " + Math.max(...diff));
  }
});

test("a constant gray surface has the native radial falloff in a 960 by 800 photo", async (t) => {
  const read = await fixture(t, flat());
  const points = [
    [480, 400],
    [580, 400],
    [680, 400],
    [780, 400],
    [880, 400],
    [955, 400],
    [480, 10],
    [0, 0],
    [120, 40],
    [760, 200],
  ];
  const expected = [204, 175, 118, 70, 40, 27, 43, 12, 22, 55];
  const pixels = await read({}, points, 2, 960, 800);
  for (const [i, [r, g, b]] of pixels.entries()) {
    assert.equal(r, g);
    assert.equal(g, b);
    assert.ok(Math.abs(r - expected[i]) <= 1, JSON.stringify({ i, r, expected: expected[i] }));
  }
});

test("VOX sun illumination and top-view shadow directions match the native rod probe", async (t) => {
  const read = await fixture(t, rod());
  const points = [
    [128, 128],
    [20, 20],
    [128, 72],
    [72, 128],
  ];
  const [top, floor, shadow, side] = await read({}, points, 16);
  assert.ok(Math.abs(top[0] - 168) <= 1 && top[1] < 2, JSON.stringify(top));
  assert.ok(Math.abs(floor[1] - 112) <= 2, JSON.stringify(floor));
  assert.ok(shadow[1] < 77 && side[1] > 98, JSON.stringify({ shadow, side }));
  const [, , up, left] = await read({ sunYaw: 0 }, points, 16);
  assert.ok(up[1] > 98 && left[1] < 77, JSON.stringify({ up, left }));
});
