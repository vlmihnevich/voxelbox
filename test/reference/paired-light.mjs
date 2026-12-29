// A second scene for the image tolerance test. All variants have exactly
// the same camera, palette, geometry and lighting. Only three materials vary.
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import assert from "node:assert/strict";
import { initialData } from "../../src/scene/graph.ts";
import { VoxelDocument } from "../../src/model/document.ts";
import { VoxelVolume } from "../../src/model/volume.ts";
import { OrbitCamera } from "../../src/view/camera.ts";
import { encodeSceneVox } from "../../src/io/vox-scene.ts";
import { imageFromEditor, openReference } from "./render.mjs";
import { editor } from "../browser/launch.js";
import { observe } from "./observed.mjs";

const surfaces = {
  Metal: { type: "metal", metalness: 1, roughness: 0.18 },
  Glass: { type: "glass", ior: 1.52, density: 0.08, roughness: 0 },
  Emit: { type: "emit", emission: 3, ldr: 0.5 },
};
const variants = ["Flat", "Optics", ...Object.keys(surfaces), "Glazing"];
const samples = (id) => (id === "Glazing256" ? 256 : 64);
const saved = (id) => (id === "Glazing256" ? "Glazing" : id) + "Saved.vox";
const referenceShots = ["Harbor", "Perspective", ...variants, "Glazing256"];
// Eight thicknesses and five tints at normal incidence, a uniform white
// environment behind them. Gamma is varied independently of optical depth.
const plates = ["Tint", "TintGamma", "TintBend"];
function attenuationChart(id) {
  const doc = new VoxelDocument(new VoxelVolume([48, 40, 20]));
  for (const [row, color] of [0x000000, 0x808080, 0x80ccee, 0xffd569, 0xffffff].entries()) {
    const i = 1 + row;
    doc.palette[i] = color;
    doc.materials[i] = {
      type: "glass",
      ior: id === "TintBend" ? 1.52 : 1,
      density: 0.08,
      roughness: 0,
    };
    for (const [col, depth] of [0, 1, 2, 4, 6, 8, 12, 16].entries()) {
      for (let x = 0; x < 6; x++)
        for (let y = 0; y < 8; y++)
          for (let z = 0; z < depth; z++) {
            doc.layers[0].volume.set(6 * col + x, 8 * row + y, z, i);
          }
    }
  }
  const data = initialData(doc, "Glass plates");
  const camera = new OrbitCamera(doc.size);
  camera.setView("top");
  camera.target = [0, 0, 8];
  camera.fitByHeight = true;
  camera.zoom = 48 / (0.68 * 40);
  data.cameras = { 0: camera.snapshot() };
  data.render = {
    antiAlias: false,
    sky: "uniform",
    skyColor: 0xffffff,
    skyPower: 0.8,
    ground: false,
    sun: false,
    tone: "linear",
    colorProfile: "power",
    gamma: id === "TintGamma" ? 2.2 : 1,
    exposure: 0,
    denoise: 0,
    bloom: 0,
  };
  return data;
}
function pixels(id, editor) {
  const data = execFileSync(
    "ffmpeg",
    [
      "-v",
      "error",
      "-i",
      join(dir, id + "-" + editor + ".png"),
      "-f",
      "rawvideo",
      "-pix_fmt",
      "rgb24",
      "pipe:1",
    ],
    { maxBuffer: 4_000_000 },
  );
  assert.equal(data.length, 960 * 800 * 3);
  return data;
}
function measure(a, b) {
  const counts = new Uint32Array(766);
  let total = 0,
    brightness = 0;
  for (let i = 0; i < a.length; i += 3) {
    let diff = 0;
    for (let k = i; k < i + 3; k++) {
      diff += Math.abs(a[k] - b[k]);
      brightness += b[k] - a[k];
    }
    counts[diff]++;
    total += diff;
  }
  function quantile(q) {
    let sum = 0;
    for (const [k, n] of counts.entries()) if ((sum += n) >= (q * a.length) / 3) return k / 3;
  }
  const mae = total / a.length,
    percent = (100 * mae) / 255;
  return {
    mae,
    percent,
    median: quantile(0.5),
    p95: quantile(0.95),
    signed: brightness / a.length,
    within: percent <= 5,
  };
}
function chart(id) {
  const v = new VoxelVolume([48, 32, 22]);
  // A checkerboard is visible both directly and through the central block.
  for (let x = 0; x < 48; x++)
    for (let y = 0; y < 32; y++) {
      v.set(x, y, 0, 1 + ((Math.floor(x / 4) + Math.floor(y / 4)) % 2));
      for (let z = 1; z <= 19; z++) {
        if (y === 31) v.set(x, y, z, z % 6 === 1 ? 2 : 1);
        for (const [index, center] of [8, 23, 38].entries()) {
          const side = Math.max(Math.abs(x - center - 0.5), Math.abs(y - 14.5));
          if (z <= 2 && side < 7) v.set(x, y, z, 3);
          if (z >= 3 && z <= 16 && side < 6 && side + Math.abs(z - 9.5) < 11) v.set(x, y, z, 4 + index);
        }
      }
    }
  const doc = new VoxelDocument(v);
  for (const [i, c] of [0x496284, 0xffecbd, 0xf1eeeb, 0xe88b56, 0x80ccee, 0xffd569].entries())
    doc.palette[i + 1] = c;
  for (const [i, name] of Object.keys(surfaces).entries()) {
    if (id === "Optics" || id === name) doc.materials[4 + i] = surfaces[name];
    if (id === "Glazing") doc.materials[4 + i] = surfaces.Glass;
  }
  const data = initialData(doc, "Chart");
  const camera = new OrbitCamera(v.size);
  camera.target = [0, 0, 8];
  camera.fitByHeight = true;
  camera.yaw = -1.33;
  camera.pitch = 0.36;
  camera.zoom = 48 / (0.68 * 33);
  data.cameras = { 0: camera.snapshot() };
  data.render = {
    samples: 64,
    sky: "uniform",
    skyColor: 0xffffff,
    skyPower: 0.44,
    sun: true,
    sunPower: 1.65,
    sunPitch: 52,
    sunYaw: -135,
    sunSize: 6,
    ground: true,
    groundColor: 0x9ca4b9,
    tone: "aces",
    exposure: -0.9,
    gamma: 2.2,
    colorProfile: "power",
    denoise: 0,
    bloom: 0,
  };
  return data;
}
// The default Win64 window on the isolated 1440×900 desktop shows a
// blue line across the full width of the viewport once all samples finish.
function accumulated(path) {
  const line = execFileSync("ffmpeg", [
    "-v",
    "error",
    "-i",
    path,
    "-filter:v",
    "crop=610:1:299:89",
    "-pix_fmt",
    "rgb24",
    "-f",
    "rawvideo",
    "pipe:1",
  ]);
  return (
    line.length === 610 * 3 && line.equals(Buffer.alloc(line.length, Buffer.from("64b4ff", "hex")))
  );
}
async function capture(id) {
  const box = (...args) =>
    execFileSync(process.execPath, [fileURLToPath(new URL("./box.mjs", import.meta.url)), ...args], {
      env: { ...process.env, VOXELBOX_REFERENCE_SLOT: "world" },
      stdio: "inherit",
    });
  const name = saved(id);
  const repeat = id === "Glazing256";
  // The 256-sample check reuses the exact VOX from the 64-sample pair.
  box("put", join(dir, repeat ? name : id + ".vox"), id + ".vox");
  box("load", id + ".vox");
  box("pointer", "mousemove", "546", "362", "sleep", "0.5");
  if (!repeat) {
    box("saveas", name);
    box("get", "vox/" + name, join(dir, name));
  }
  box("key", "8");
  box("pointer", "sleep", "0.75");
  box("command", "set pt_spp " + samples(id));
  box("pointer", "mousemove", "110", "41", "click", "1", "sleep", "0.32", "mousemove", "551", "357");
  const proof = join(dir, id + "-desktop.png");
  let ready = false;
  for (let attempt = 0; attempt < (100 * samples(id)) / 64 && !ready; attempt++) {
    await delay(2500);
    box("screenshot", proof);
    ready = accumulated(proof);
  }
  assert.ok(ready, "Check render progress in " + proof);
  box("key", "6");
  box("pointer", "sleep", "1");
  box("export-name", id + ".png");
  box("get", "export/" + id + ".png", join(dir, id + "-MagicaVoxel.png"));
  box("pointer", "sleep", "0.6", "mousemove", "33", "41", "click", "1", "sleep", "1");
}
const [mode, folder, ...names] = process.argv.slice(2);
if (!folder) throw Error("Use paired-light.mjs fixtures|native|web|measure DIR [Flat Optics ...]");
const dir = resolve(folder);
await mkdir(dir, { recursive: true });
for (const id of names.length ? names : mode === "measure" ? referenceShots : variants) {
  if (mode === "measure") {
    assert.ok(referenceShots.includes(id));
    if (variants.includes(id) || id === "Glazing256") {
      const expected = observe(encodeSceneVox(chart("Flat"))),
        actual = observe(await readFile(join(dir, saved(id))));
      assert.deepEqual(actual.sizes, expected.sizes);
      assert.deepEqual(actual.palette, expected.palette);
      const order = ([x, y, z, n]) => x + 48 * (y + 32 * (z + 22 * n));
      assert.deepEqual(
        actual.points[0].map(order).sort((a, b) => a - b),
        expected.points[0].map(order).sort((a, b) => a - b),
      );
    }
    console.log(id, JSON.stringify(measure(pixels(id, "MagicaVoxel"), pixels(id, "Voxelbox"))));
    if (id === "Glazing256")
      for (const name of ["MagicaVoxel", "Voxelbox"])
        console.log(
          name,
          "64/256",
          measure(pixels("Glazing", name), pixels("Glazing256", name)).percent,
        );
    continue;
  }
  assert.ok(
    variants.includes(id) || plates.includes(id) || (id === "Glazing256" && mode !== "fixtures"),
  );
  if (mode === "fixtures") {
    await writeFile(
      join(dir, id + ".vox"),
      encodeSceneVox(plates.includes(id) ? attenuationChart(id) : chart(id)),
      { flag: "wx" },
    );
  } else if (mode === "native") {
    await capture(id);
  } else if (mode === "web") {
    const clean = [];
    try {
      const { page, errors } = await editor({ after: (f) => clean.unshift(f) }, { hardware: true });
      await openReference(page, await readFile(join(dir, saved(id))));
      const image = await imageFromEditor(page, 960, 800, samples(id), { denoise: 0 });
      await image.saveAs(join(dir, id + "-Voxelbox.png"));
      assert.deepEqual(errors, []);
    } finally {
      for (const close of clean) await close();
    }
  } else throw Error("Unknown mode");
  console.log(id, mode, "ok");
}
