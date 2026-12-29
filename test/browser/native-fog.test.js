import { test } from "node:test";
import assert from "node:assert/strict";
import { editor } from "./launch.js";

// Measured on a single grey 64x64 plane at a distance of 99. The working
// camera has a 36° FOV. The saved native render lens has a 45° FOV.
// A second, off-model probe distinguishes fog on a surface from a background
// overlay. The reference was exported from the Win64 program under Wine.
test("fog affects open sky paths, diffuse surfaces and the finite camera segment independently", async (t) => {
  const { page, errors } = await editor(t, { hardware: process.env.VOXELBOX_TEST_HARDWARE === "1" });
  const results = await page.evaluate(async () => {
    const { VoxelDocument } = await import("/src/model/document.ts");
    const { VoxelVolume } = await import("/src/model/volume.ts");
    const { defaultSettings, settingsFromVox } = await import("/src/model/materials.ts");
    const { OrbitCamera } = await import("/src/view/camera.ts");
    const { cameraFromVox } = await import("/src/io/vox-camera.ts");
    const { PathGPU } = await import("/src/render/gpu.ts");
    const { packVolume, materialTable, viewParameters } = await import("/src/render/scene.ts");
    const volume = new VoxelVolume([64, 64, 2]),
      doc = new VoxelDocument(volume);
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) volume.set(x, y, 0, 1);
    doc.palette[1] = 0xcccccc;
    const gpu = new PathGPU(document.createElement("canvas")),
      gl = gpu.gl;
    const table = materialTable(doc, 1);
    gpu.upload(packVolume(volume, table), table);
    const width = 120,
      height = 100;
    const camera = new OrbitCamera(volume.size);
    camera.load(
      cameraFromVox(
        {
          _mode: "pers",
          _fov: "36",
          _angle: "-90 0 0",
          _focus: "0 0 0",
          _radius: "100",
          _frustum: "0.32492",
        },
        volume.size,
      ),
    );
    const lens = settingsFromVox([{ _type: "_lens", _proj: "0", _fov: "45" }], { sceneLens: true });
    const view = viewParameters(camera, width, height, volume.size, lens.projection, {
      ...defaultSettings,
      ...lens,
    });
    function sample(density, fogColor, extra = {}, samples = 96) {
      const s = {
        ...defaultSettings,
        ...lens,
        antiAlias: false,
        denoise: 0,
        ground: false,
        sun: false,
        sky: "uniform",
        skyPower: 1,
        skyColor: 0xffffff,
        tone: "linear",
        exposure: 0,
        gamma: 1,
        colorProfile: "power",
        fogColor,
        fog: density / 1000,
        ...extra,
      };
      gpu.reset(s, view, width, height, false);
      for (let i = 0; i < samples; i++) gpu.tile();
      gpu.show(s);
      const pixels = new Uint8Array(width * height * 4);
      gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      const at = (x, y, r) => {
        const sum = [0, 0, 0, 0];
        for (let j = y - r; j <= y + r; j++)
          for (let i = x - r; i <= x + r; i++)
            for (let k = 0; k < 4; k++) sum[k] += pixels[(j * width + i) * 4 + k];
        return sum.map((c) => +(c / (2 * r + 1) ** 2).toFixed(2));
      };
      return [at(60, 50, 4), at(13, 50, 3)];
    }
    const results = {
      clear: sample(0, 0, {}, 1),
      dark: sample(5, 0, {}, 2),
      low: sample(1, 0x808080),
      middle: sample(5, 0x808080),
      high: sample(20, 0x808080),
      opaque: sample(100, 0x808080),
      white: sample(5, 0xffffff),
      tint: sample(5, 0xff8020),
      transparent: sample(5, 0x808080, { transparent: true }, 1),
      flat: sample(5, 0x808080, { background: "color", backgroundColor: 0x79b7a8 }, 1),
    };
    gpu.dispose();
    return results;
  });
  t.diagnostic(JSON.stringify(results));
  assert.deepEqual(errors, []);
  assert.deepEqual(results.clear, [
    [204, 204, 204, 255],
    [255, 255, 255, 255],
  ]);
  assert.deepEqual(results.dark, [
    [0, 0, 0, 255],
    [0, 0, 0, 255],
  ]);
  assert.deepEqual(results.transparent[1], [0, 0, 0, 0]);
  assert.deepEqual(results.flat[1], [121, 183, 168, 255]);
  // Region means on the stable Win64 image. Allow a few RGB levels for
  // independent path samples and the smaller WebGL regression resolution.
  for (const [key, surface, sky] of [
    ["low", 101.38, 126.21],
    ["middle", 101.28, 121.87],
    ["high", 111.28, 119.5],
    ["opaque", 123.14, 123.17],
    ["white", 201.7, 242.73],
  ]) {
    const [a, b] = results[key];
    assert.ok(
      Math.abs(surface - a[0]) < 4 && Math.abs(sky - b[0]) < 5,
      key + " " + JSON.stringify([a, b]),
    );
    assert.equal(a[0], a[2]);
  }
  for (const [i, value] of [201.7, 101.28, 25.31].entries())
    assert.ok(Math.abs(value - results.tint[0][i]) < 4);
});
