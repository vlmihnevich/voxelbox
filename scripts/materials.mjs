// Generate the UI swatches using Voxelbox's tracer. All eight subjects share
// a camera, real volume, and a procedural HDR studio environment.
import { writeFile } from "node:fs/promises";
import { editor } from "../test/browser/launch.js";
const cleanup = [];
const { page, errors } = await editor({ after: (f) => cleanup.unshift(f) }, { hardware: true });
const preview = process.argv[2] ?? "clay";
try {
  const url = await page.evaluate(async (shape) => {
    const { PathGPU } = await import("/src/render/gpu.ts");
    const { presetsByName } = await import("/src/render/presets.ts");
    const { defaultSettings } = await import("/src/model/materials.ts");
    const { materialTable, packVolume, viewParameters } = await import("/src/render/scene.ts");
    const { packSurface, isSurface } = await import("/src/render/isosurface.ts");
    const { OrbitCamera } = await import("/src/view/camera.ts");
    const { VoxelDocument } = await import("/src/model/document.ts");
    const { VoxelVolume } = await import("/src/model/volume.ts");
    const { DataUtils } = await import("three");
    const W = 96,
      H = 96,
      N = 12;
    const canvas = document.createElement("canvas"),
      gpu = new PathGPU(canvas);
    const atlas = document.createElement("canvas"),
      ctx = atlas.getContext("2d");
    atlas.width = W * 4;
    atlas.height = H * 2;
    const size = [N, N, N];
    const cam = new OrbitCamera(size);
    cam.target = [6, 6, 6];
    cam.pitch = 0.48;
    cam.yaw = -1;
    cam.zoom = 1.044;
    const settings = {
      ...defaultSettings,
      shape,
      transparent: true,
      width: W,
      height: H,
      samples: 768,
      skyPower: 1,
      environmentPower: 1,
      sun: true,
      sunPitch: 50,
      sunYaw: -142,
      sunSize: 14,
      sunPower: 1.6,
      groundColor: 0x464f62,
      exposure: -0.54,
      groundLevel: -0.1,
      bounces: 12,
      denoise: 0.52,
      clamp: 32,
      saturation: 1.13,
      contrast: 1.05,
    };
    const swatches = [0x16dae7, 0xd1edff, 0xe0e7e8, 0xf15735, 0xffa133, 0xa6acb7, 0xf7c798, 0xcbfce8];
    const env = { width: 256, height: 128, data: new Uint16Array(256 * 128 * 4) };
    const box = (x, y, cx, cy, w, h) => Math.abs(x - cx) <= w / 2 && Math.abs(y - cy) <= h / 2;
    for (let y = 0; y < 128; y++)
      for (let x = 0; x < 256; x++) {
        const v = y / 128,
          u = x / 256;
        let lum = v < 0.5 ? 0.11 + (0.5 - v) * 0.39 : 0.018;
        if (box(u, v, 0.15, 0.29, 0.128, 0.19) || box(u, v, 0.73, 0.23, 0.054, 0.16)) lum = 7.2;
        if (box(u, v, 0.46, 0.33, 0.045, 0.29)) lum = 3.5;
        if (box(u, v, 0.68, 0.45, 0.62, 0.04)) lum = 1.5;
        if (box(u, v, 0.865, 0.35, 0.033, 0.18)) lum = 0.95;
        if (box(u, v, 0.57, 0.405, 0.19, 0.07)) lum = 1.9;
        if (v >= 0.47 && v < 0.54) lum = 0.028;
        for (let c = 0; c < 4; c++)
          env.data[4 * (x + 256 * y) + c] = DataUtils.toHalfFloat(
            c === 3 ? 1 : lum * [0.82, 0.95, 1.17][c],
          );
      }
    gpu.environment(env);
    const v = new VoxelVolume(size);
    for (let x = 0; x < N; x++)
      for (let y = 0; y < N; y++)
        for (let z = 0; z < N; z++) {
          const r = Math.hypot(...[x, y, z].map((n) => Math.max(0, Math.abs(n - 5.5) - 2.7)));
          if (r < 3.21) v.set(x, y, z, 1);
        }
    const doc = new VoxelDocument(v);
    const view = viewParameters(cam, W, H, size, "camera", settings);
    let i = 0;
    for (const material of Object.values(presetsByName)) {
      doc.palette[1] = swatches[i];
      doc.materials[1] = material;
      const table = materialTable(doc);
      gpu.upload(isSurface(shape) ? packSurface(v) : packVolume(v, table), table);
      const exposure = [-0.03, 0.32, -0.64, -0.48, -2.7, 0.1, -0.15, -0.54][i];
      const s = { ...settings, exposure };
      gpu.reset(s, view, W, H, false);
      for (let j = 0; j < s.samples; j++) {
        gpu.tile();
        if ((j + 1) % 128 === 0) {
          gpu.fence();
          while (gpu.busy) await new Promise((res) => setTimeout(res, 3));
        }
      }
      gpu.show(s);
      ctx.drawImage(canvas, (i % 4) * W, Math.floor(i / 4) * H);
      i++;
    }
    gpu.dispose();
    return atlas.toDataURL().split(",")[1];
  }, preview);
  if (errors.length) throw Error(errors.join("\n"));
  await writeFile(process.argv[3] ?? "src/ui/materials.png", Buffer.from(url, "base64"));
  console.log(preview, "·", url.length, "base64 characters");
} finally {
  for (const fn of cleanup) await fn();
}
