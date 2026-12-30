import test from "node:test";
import assert from "node:assert/strict";
import { VoxelDocument } from "../src/model/document.ts";
import { VoxelVolume } from "../src/model/volume.ts";
import {
  defaultSettings,
  normalizeSettings,
  normalizeMaterial,
  normalizeMaterials,
  materialFromVox,
  materialToVox,
  settingsFromVox,
  settingsToVox,
  emissionEnergy,
} from "../src/model/materials.ts";
import { OrbitCamera } from "../src/view/camera.ts";
import {
  materialTable,
  packVolume,
  imageRay,
  viewParameters,
  pathKey,
  resolution,
} from "../src/render/scene.ts";

test("render project data is sparse, bounded and independent per index", () => {
  assert.deepEqual(normalizeSettings(defaultSettings), {});
  assert.deepEqual(
    normalizeSettings({
      samples: -4,
      bounces: 300,
      specularDepth: 300,
      antiAlias: 1,
      width: 18.9,
      tone: "bogus",
      unknown: true,
      floorGloss: NaN,
    }),
    { samples: 1, bounces: 256, specularDepth: 256, width: 19 },
  );
  assert.deepEqual(normalizeMaterial({ type: "constructor" }), { type: "diffuse" });
  const glass = { type: "glass", ior: 6, transmission: 0.8, density: 0, roughness: 0 };
  const entries = normalizeMaterials({
    0: glass,
    7: glass,
    9: glass,
    11: { type: "diffuse" },
    256: glass,
  });
  assert.deepEqual(Object.keys(entries), ["7", "9"]);
  assert.equal(entries[7].ior, 3);
  entries[7].density = 0.9;
  assert.equal(entries[9].density, 0);
  assert.equal(glass.ior, 6);
});

test("MATL modern dictionaries and legacy properties convert to render data", () => {
  for (const raw of [
    { type: "diffuse" },
    { type: "metal", roughness: 0.07, specular: 0.4 },
    { type: "glass", transmission: 0.8, ior: 1.45, density: 0.05 },
    { type: "emit", emission: 42 },
    { type: "blend", metalness: 0.4, transmission: 0.25 },
    { type: "media", medium: "sss", phase: -0.4 },
  ]) {
    const m = normalizeMaterial(raw);
    const dict = materialToVox(m);
    assert.ok(Object.values(dict).every((v) => typeof v === "string"));
    assert.deepEqual(materialFromVox(dict), m);
  }
  assert.equal(materialFromVox({ _type: "_metal", _weight: ".7" }).metalness, 0.7);
  assert.equal(materialFromVox({ _type: "_glass", _ior: ".5" }).ior, 1.5);
  assert.equal(materialFromVox({ _type: "_glass", _ri: "1.2", _ior: ".8" }).ior, 1.2);
  const clear = materialFromVox({ _type: "_glass", _trans: "1", _alpha: "1" });
  assert.equal(clear.ior, 1);
  assert.equal(clear.density, 0);
  assert.equal(normalizeMaterial({ type: "glass" }).ior, 1.5);
  const source = materialFromVox({ _type: "_emit", _emit: ".2", _flux: "2" });
  assert.deepEqual(source, { type: "emit", emission: 0.2, flux: 2 });
  assert.equal(emissionEnergy(source), 20);
});

test("TR-Shadow follows native defaults only on native scene import and round-trips an explicit choice", () => {
  const native = [
    { _type: "_bounce", _diffuse: "4" },
    { _type: "_setting", _ground: "1" },
  ];
  assert.equal(settingsFromVox(native, { sceneLens: true }).translucentShadows, false);
  assert.equal(settingsFromVox(native).translucentShadows, undefined);
  assert.equal(settingsFromVox([], { sceneLens: true }).translucentShadows, undefined);
  for (const flag of [false, true]) {
    const records = settingsToVox({ translucentShadows: flag });
    const after = settingsFromVox(records, { sceneLens: true });
    assert.equal(after.translucentShadows ?? true, flag);
    for (const d of records) delete d._vb_tr;
    assert.equal(settingsFromVox(records, { sceneLens: true }).translucentShadows, undefined);
  }
});

test("rOBJ render fields preserve angles, colors, optics, film and flags", () => {
  assert.deepEqual(settingsFromVox(settingsToVox({})), {});
  assert.deepEqual(settingsFromVox(settingsToVox({ horizon: 0x7890af })), { horizon: 0x7890af });
  const source = {
    bounces: 160,
    specularDepth: 128,
    sunYaw: -50,
    sunPitch: 35,
    sunColor: 0xff2233,
    sky: "atmosphere",
    projection: "panorama",
    aperture: 0.35,
    blades: 5,
    transparent: true,
    ground: false,
    groundColor: 0x002200,
    exposure: 1,
    tone: "linear",
    grid: true,
  };
  const dicts = settingsToVox(source);
  assert.ok(dicts.every((d) => Object.values(d).every((v) => typeof v === "string")));
  const dest = settingsFromVox(dicts);
  for (const [key, value] of Object.entries(source)) assert.equal(dest[key], value);
  assert.deepEqual(settingsFromVox([{ _type: "_not_supported", _i: "999" }]), {});
});

test("native sunlight 0° faces -Y, 90° faces +X, with calibrated flat-surface radiance", () => {
  for (const [azimuth, local] of [
    [0, -90],
    [90, 0],
    [180, 90],
    [270, -180],
    [232, 142],
  ]) {
    const data = settingsFromVox([{ _type: "_inf", _angle: "45 " + azimuth, _i: "0.25", _area: "0" }]);
    assert.equal(data.sunYaw, local);
    const native = settingsToVox(data).find((d) => d._type === "_inf");
    assert.equal(native._angle, "45 " + azimuth);
    assert.ok(Math.abs(Number(native._i) - 0.25) < 1e-10);
    const linear = 0.12 + Math.SQRT1_2 * data.sunPower;
    assert.equal(Math.round(255 * linear ** (1 / 2.2)), 168);
  }
});

test("two-level grid handles partial blocks and only samples exposed light faces", () => {
  const doc = new VoxelDocument(new VoxelVolume([17, 10, 1]));
  const v = doc.visibleVolume;
  v.set(15, 9, 0, 1);
  v.set(16, 9, 0, 1);
  v.set(0, 0, 0, 255);
  doc.materials[1] = { type: "emit", emission: 4 };
  doc.palette[1] = 0xff0000;
  const table = materialTable(doc);
  assert.deepEqual([...table.slice(4, 8)], [1, 0, 0, 4]);
  const { cells, blocks, coarse, lightCount, lights } = packVolume(v, table);
  assert.deepEqual(coarse, [3, 2, 1]);
  assert.deepEqual([...blocks], [1, 0, 0, 0, 1, 1]);
  assert.equal(cells[0], 255);
  assert.equal(cells[169], 1);
  assert.equal(lightCount, 10);
  assert.equal(lights.length, 1024);
  assert.ok(lights[3] >= 8 && lights[3] < 14);
});

test("render projection and focus rays coincide with the interactive camera", () => {
  const camera = new OrbitCamera([24, 21, 8]);
  const canvas = { clientWidth: 960, clientHeight: 600 };
  camera.roll = 0.25;
  camera.target = [8, 5, 3];
  for (const mode of ["ortho", "perspective"]) {
    camera.projection = mode;
    const view = viewParameters(camera, 720, 600, [24, 21, 8], "camera");
    assert.equal(imageRay(50, 20, canvas, view, 720, 600, "camera"), null);
    for (const [x, y] of [
      [0, 0],
      [360, 300],
      [284, 172],
      [720, 600],
    ]) {
      const r = imageRay(x + 120, y, canvas, view, 720, 600, "camera");
      const expected = camera.ray(x, y, 720, 600);
      const offset = expected.origin.map((n, i) => n - r.origin[i]);
      const axial = offset.reduce((s, n, i) => s + n * r.direction[i], 0);
      for (let i = 0; i < 3; i++) {
        assert.ok(Math.abs(r.direction[i] - expected.direction[i]) < 1e-9);
        assert.ok(Math.abs(offset[i] - axial * r.direction[i]) < 1e-8);
      }
    }
  }
});

test("sampling resets depend on the scene and optics, not the display filter", () => {
  const key = (changes) => pathKey({ ...defaultSettings, ...changes }, {}, 300, 200);
  assert.equal(key({}), key({ samples: 128, exposure: 2, bloom: 0.8, denoise: 1, tone: "linear" }));
  for (const change of [
    { focus: 2 },
    { sun: false },
    { skyColor: 255 },
    { ground: false },
    { bounces: 6 },
  ])
    assert.notEqual(key({}), key(change));
  assert.deepEqual(resolution(defaultSettings, 500, 429), [500, 429]);
  assert.deepEqual(resolution({ ...defaultSettings, sizeMode: "custom" }, 20, 20), [1920, 1080]);
  assert.deepEqual(resolution({ ...defaultSettings, scale: 2 }, 4000, 2000), [4096, 2048]);
});

import { cameraFromVox, cameraToVox } from "../src/io/vox-camera.ts";

test("rCAM placeholders are skipped, while orbit views survive serialization", () => {
  const size = [24, 16, 10];
  const slot = {
    _mode: "pers",
    _angle: "0 0 0",
    _focus: "0 0 0",
    _radius: "0",
    _frustum: "0.414214",
    _fov: "45",
  };
  assert.equal(cameraFromVox(slot, size), null);
  assert.equal(cameraFromVox({ ...slot, _radius: "1" }, size), null);
  const center = cameraFromVox({ ...slot, _radius: "16" }, size);
  assert.deepEqual(center.target, [12, 8, 0]);
  assert.equal(center.yaw, -Math.PI / 2);
  const camera = new OrbitCamera(size);
  camera.target = [19, 7, 34.35];
  camera.zoom = 1.57;
  camera.roll = 0.31;
  for (const mode of ["ortho", "perspective"]) {
    camera.projection = mode;
    const snapshot = camera.snapshot();
    const encoded = cameraToVox(snapshot, size, [1, 2, 3]);
    const result = cameraFromVox(encoded, size, [1, 2, 3]);
    const after = new OrbitCamera(size);
    assert.equal(after.load(result), true);
    const p = [4, 9, 11];
    const beforeProjection = camera.screen(p, 720, 720);
    const afterProjection = after.screen(p, 720, 720);
    assert.ok(beforeProjection.every((n, i) => Math.abs(n - afterProjection[i]) < 1e-5));
  }
});

test("rCAM 0.99.7.2 scales an orthographic half-height and treats negative pitch as looking down", () => {
  const size = [64, 58, 5];
  const view = cameraFromVox(
    {
      _mode: "orth",
      _focus: "0 0 25",
      _angle: "-30.9397 35.28 0",
      _radius: "101.81",
      _frustum: "50.905",
      _fov: "36",
    },
    size,
    [0, 0, 0],
  );
  assert.ok(Math.abs(view.pitch - 0.54) < 1e-6);
  assert.ok(Math.abs(view.yaw + 0.304 * Math.PI) < 1e-6);
  const camera = new OrbitCamera(size);
  camera.load(view);
  camera.update(1000, 1000);
  assert.ok(Math.abs(camera.scale - 1000 / 101.81) < 1e-6);
  camera.update(1200, 1000);
  assert.ok(Math.abs(camera.scale - 1000 / 101.81) < 1e-6);
  camera.update(400, 1000);
  assert.ok(Math.abs(camera.scale - 1000 / 101.81) < 1e-6);
  const wire = cameraToVox(view, size, [0, 0, 0]);
  assert.equal(wire._angle, "-30.9397 35.28 0");
  assert.equal(wire._frustum, "50.905");
});

test("a distant world page fits a sparse texture and keeps local cell offsets", () => {
  const world = {
    size: [2048, 2048, 1024],
    forEach(f) {
      f(0, 0, 0, 8);
      f(2047, 2047, 1023, 2);
      f(2040, 2040, 1016, 7);
    },
  };
  const packed = packVolume(world, materialTable(new VoxelDocument()));
  assert.equal(packed.paged, true);
  assert.equal(packed.cells.length, 65536);
  assert.equal(packed.blocks.byteLength, 33554432);
  assert.deepEqual([packed.blocks[0], packed.blocks.at(-1)], [1, 2]);
  assert.deepEqual([packed.cells[0], packed.cells[512], packed.cells[1023]], [8, 7, 2]);
});

test("render lens angles, focus lock and image limits survive normalization and VOX", async () => {
  const { focusDepth } = await import("../src/render/scene.ts");
  const max = {
    width: 12000,
    height: 1,
    samples: 100000,
    clamp: 5000,
    focusLocked: true,
    focusDistance: 47.41,
    projection: "fisheye",
    fov: 360,
  };
  assert.deepEqual(normalizeSettings(max), max);
  assert.deepEqual(normalizeSettings(normalizeSettings(max)), max);
  assert.deepEqual(normalizeSettings({ width: 0, height: -2, samples: 1e9, clamp: 1e6 }), {
    width: 1,
    height: 1,
    samples: 100000,
    clamp: 5000,
  });
  for (const [projection, angle] of [
    ["stereo", 359],
    ["perspective", 179],
    ["fisheye", 360],
    ["panorama", 360],
  ]) {
    const settings = { ...defaultSettings, ...normalizeSettings({ projection, fov: 500 }) };
    assert.equal(settings.fov, angle);
    assert.equal({ ...defaultSettings, ...normalizeSettings({ projection, fov: -1 }) }.fov, 1);
    const restored = {
      ...defaultSettings,
      ...settingsFromVox(settingsToVox({ ...max, projection, fov: angle })),
    };
    assert.equal(restored.projection, projection);
    assert.equal(restored.fov, angle);
    assert.equal(restored.focusLocked, true);
    assert.equal(restored.focusDistance, 47.41);
    assert.equal(restored.clamp, 5000);
  }
  assert.equal(focusDepth(max, { distance: 120 }), 47.41);
  assert.equal(focusDepth(max, { distance: 250 }), 47.41);
  assert.equal(focusDepth({ focus: 10 }, { distance: 250 }), 260);
});

test("fisheye, panorama, rectilinear and stereographic rays obey the requested angular extent", () => {
  const camera = new OrbitCamera([12, 12, 12]);
  const before = camera.snapshot();
  const canvas = { clientWidth: 320, clientHeight: 160 };
  for (const [projection, fov] of [
    ["panorama", 360],
    ["panorama", 1],
    ["stereo", 359],
    ["fisheye", 360],
    ["fisheye", 1],
    ["perspective", 179],
    ["perspective", 1],
  ]) {
    const settings = { ...defaultSettings, projection, fov };
    const view = viewParameters(camera, 320, 160, [12, 12, 12], projection, settings);
    const ray = (x, y) => imageRay(x, y, canvas, view, 320, 160, projection);
    const dot = ({ direction }) => direction.reduce((total, v, i) => total + view.forward[i] * v, 0);
    assert.ok(Math.abs(dot(ray(160, 80)) - 1) < 1e-10);
    const edge = projection === "panorama" ? ray(320, 80) : ray(160, 0);
    assert.ok(Math.abs(dot(edge) - Math.cos((fov * Math.PI) / 360)) < 1e-10);
    if (projection === "fisheye") assert.equal(ray(0, 0), null);
  }
  assert.deepEqual(camera.snapshot(), before);
});
