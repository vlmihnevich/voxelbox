import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { editor } from "./launch.js";
import { openPanel } from "./panels.js";

const mode = (page, name) => page.locator('#modes [data-mode="' + name + '"]').click();
const done = (page, n) =>
  page.waitForFunction((n) => Number(document.getElementById("render-panel").dataset.samples) >= n, n);
const samples = (page) => page.locator("#render-panel").getAttribute("data-samples");

test("render is lazy, accumulates paths, responds to controls and exports transparent PNG", async (t) => {
  const { page, errors } = await editor(t, { width: 1200, height: 760 });
  const imports = () =>
    page.evaluate(
      () =>
        performance
          .getEntriesByType("resource")
          .filter((x) => x.name.includes("/src/render/") || x.name.endsWith("/src/ui/render.ts"))
          .length,
    );
  assert.equal(await imports(), 0);
  await mode(page, "world");
  assert.equal(await imports(), 0);
  await mode(page, "model");
  await mode(page, "render");
  await openPanel(page, "palette");
  await page.locator("#rt-type").waitFor();
  await openPanel(page, "tools");
  assert.ok((await imports()) > 0);
  await page.evaluate(() => {
    for (const [key, value] of Object.entries({
      sizeMode: "custom",
      width: 180,
      height: 128,
      samples: 12,
    })) {
      const input = document.getElementById("rt-" + key);
      input.value = value;
      input.dispatchEvent(new Event("change", { bubbles: true }));
    }
  });
  await done(page, 12);
  const panel = page.locator("#render-panel");
  assert.equal(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth), true);
  await panel.getByRole("button", { name: "Эффекты" }).click();
  await page.locator("#rt-exposure").fill("1.5");
  await page.locator("#rt-exposure").press("Enter");
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  assert.equal(await samples(page), "12", "post-processing reuses accumulated HDR");
  const track = await page
    .locator("#rt-exposure")
    .locator("..")
    .locator("input[type=range]")
    .boundingBox();
  await page.mouse.move(track.x + 15, track.y + track.height / 2);
  await page.mouse.down();
  await page.mouse.move(track.x + track.width - 10, track.y + track.height / 2, { steps: 7 });
  await page.mouse.up();
  assert.notEqual(await page.locator("#rt-exposure").inputValue(), "1.5");
  await page.locator("#undo").click();
  await page.waitForFunction(() => document.getElementById("rt-exposure").value === "1.5");
  async function saveFiltered(label) {
    await panel.getByRole("button", { name: label, exact: true }).click();
    const pending = page.waitForEvent("download");
    await page.locator("#rt-save").click();
    return readFile(await (await pending).path());
  }
  const raw = await saveFiltered("До");
  const filtered = await saveFiltered("После");
  const split = await saveFiltered("Сравнить");
  assert.notDeepEqual(raw, filtered);
  assert.deepEqual(filtered, split, "split marker is a preview-only overlay");
  assert.equal(await samples(page), "12");
  await panel.getByRole("button", { name: "После", exact: true }).click();
  await openPanel(page, "palette");
  await page.locator("#rt-type").selectOption("glass");
  assert.ok(await page.locator("#rt-ior").isVisible());
  await page.locator("#undo").click();
  await page.waitForFunction(() => document.getElementById("rt-type").value === "diffuse");
  await openPanel(page, "tools");
  await panel.getByRole("button", { name: "Кадр", exact: true }).click();
  await page.locator("#rt-transparent").check();
  await done(page, 12);
  const pending = page.waitForEvent("download");
  await page.locator("#rt-save").click();
  const dl = await pending;
  const bytes = await readFile(await dl.path());
  assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], [180, 128]);
  const counts = await page.evaluate(async (b64) => {
    const img = await createImageBitmap(new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))]));
    const ctx = new OffscreenCanvas(img.width, img.height).getContext("2d");
    ctx.drawImage(img, 0, 0);
    const pixels = ctx.getImageData(0, 0, img.width, img.height).data;
    let clear = 0,
      opaque = 0;
    for (let i = 3; i < pixels.length; i += 4) {
      if (pixels[i] === 0) clear++;
      if (pixels[i] === 255) opaque++;
    }
    return [clear, opaque];
  }, bytes.toString("base64"));
  assert.ok(
    counts.every((n) => n > 500),
    "transparent background and visible model",
  );
  await page.locator("#rt-samples").fill("1024");
  await page.locator("#rt-samples").press("Enter");
  await done(page, 13);
  await panel.getByRole("button", { name: "Пауза", exact: true }).click();
  const paused = await samples(page);
  await page.waitForTimeout(120);
  assert.equal(await samples(page), paused);
  await panel.getByRole("button", { name: "Продолжить" }).click();
  await done(page, Number(paused) + 1);
  const area = await page.locator("#viewport").boundingBox();
  await page.mouse.move(area.x + 200, area.y + 100);
  await page.mouse.down({ button: "right" });
  await page.mouse.move(area.x + 300, area.y + 120, { steps: 4 });
  await page.mouse.up({ button: "right" });
  await page.waitForFunction(
    () => Number(document.getElementById("render-panel").dataset.samples) < 10,
  );
  await mode(page, "model");
  const after = await samples(page);
  await page.waitForTimeout(120);
  assert.equal(await samples(page), after);
  assert.equal(await page.locator("#render-canvas").isVisible(), false);
  await mode(page, "render");
  await done(page, 2);
  await mode(page, "world");
  assert.equal(await page.locator("#render-canvas").isVisible(), false);
  assert.deepEqual(errors, []);
});

test("RGBA8 fallback, scene replacement, cancellation and PNG capture", async (t) => {
  const { page, errors } = await editor(t);
  const result = await page.evaluate(async () => {
    const { renderPanel } = await import("/src/ui/render.ts");
    const { VoxelDocument } = await import("/src/model/document.ts");
    const { VoxelVolume } = await import("/src/model/volume.ts");
    const { OrbitCamera } = await import("/src/view/camera.ts");
    const canvas = document.createElement("canvas");
    canvas.style.cssText = "position:fixed;width:96px;height:96px;";
    document.body.append(canvas);
    const gl = canvas.getContext("webgl2", { premultipliedAlpha: false });
    const extension = gl.getExtension.bind(gl);
    gl.getExtension = (name) => (name === "EXT_color_buffer_float" ? null : extension(name));
    const root = document.createElement("aside");
    let doc = new VoxelDocument(new VoxelVolume([5, 5, 5]));
    const camera = new OrbitCamera(doc.size);
    const rt = renderPanel({
      canvas,
      root,
      camera,
      getSession: () => ({ doc }),
      getIndex: () => 1,
      status: console.log,
      refresh() {},
    });
    rt.draw();
    const signal = new AbortController();
    const abort = rt.capture({ samples: 4096, signal: signal.signal }).catch((e) => e.name);
    signal.abort();
    const first = await rt.capture({ samples: 3 });
    const before = root.querySelector(".rt-state").textContent;
    doc = new VoxelDocument(new VoxelVolume([5, 5, 5]));
    doc.render = { samples: 3 };
    doc.visibleVolume.set(2, 2, 0, 2);
    const image = await rt.capture({ samples: 3 });
    const pickedCell = rt.cellAt(48, 48);
    const outside = rt.cellAt(-1, 48);
    const orbit = await rt.capture({ samples: 3, shutter: Math.PI / 2 });
    const restored = await rt.capture({ samples: 3 });
    const size = [2048, 2048, 1024];
    const visibleVolume = {
      size,
      forEach(f) {
        f(2047, 2047, 1023, 2);
      },
    };
    doc = { ...doc, size, visibleVolume, render: { pass: "albedo", transparent: true } };
    camera.target = [2047.5, 2047.5, 1023.5];
    const sparse = await rt.capture({ samples: 2 });
    rt.stop();
    const encoded = await createImageBitmap(image);
    const ctx = new OffscreenCanvas(96, 96).getContext("2d");
    ctx.drawImage(encoded, 0, 0);
    const color = [...ctx.getImageData(48, 48, 1, 1).data];
    ctx.clearRect(0, 0, 96, 96);
    ctx.drawImage(await createImageBitmap(sparse), 0, 0);
    const edge = ctx.getImageData(48, 48, 1, 1).data[3];
    rt.dispose();
    return [
      await abort,
      first.size,
      image.size,
      before,
      color,
      gl.getError(),
      edge,
      orbit.size,
      restored.size,
      pickedCell,
      outside,
    ];
  });
  assert.equal(result[0], "AbortError");
  assert.notEqual(result[1], result[2]);
  assert.match(result[3], /8 бит/);
  assert.ok(result[4][0] > 0);
  assert.equal(result[5], 0);
  assert.equal(result[6], 255, "distant world brick visible");
  assert.notEqual(result[7], result[2], "camera exposure affects the image");
  assert.equal(result[8], result[2], "motion blur does not contaminate later frames");
  assert.deepEqual(result[9], [2, 2, 0]);
  assert.equal(result[10], null);
  assert.deepEqual(errors, []);
});

test("a mirror behind 17 glass panes can return light after 69 specular events", async (t) => {
  const { page, errors } = await editor(t);
  const pixels = await page.evaluate(async () => {
    const { OrbitCamera } = await import("/src/view/camera.ts");
    const { VoxelDocument } = await import("/src/model/document.ts");
    const { VoxelVolume } = await import("/src/model/volume.ts");
    const { defaultSettings, normalizeSettings } = await import("/src/model/materials.ts");
    const { PathGPU } = await import("/src/render/gpu.ts");
    const { viewParameters, packVolume, materialTable } = await import("/src/render/scene.ts");
    const volume = new VoxelVolume([1, 1, 35]);
    const doc = new VoxelDocument(volume);
    doc.palette[1] = doc.palette[2] = 0xffffff;
    doc.materials[1] = { type: "metal", roughness: 0 };
    // Almost index-matched glass counts both interfaces without appreciable Fresnel losses.
    doc.materials[2] = { type: "glass", ior: 1.0001, density: 0 };
    volume.set(0, 0, 0, 1);
    for (let z = 2; z <= 34; z += 2) volume.set(0, 0, z, 2);
    const camera = new OrbitCamera(volume.size);
    camera.setView("top");
    const view = viewParameters(camera, 1, 1, volume.size, "camera");
    const gpu = new PathGPU(document.createElement("canvas"));
    const table = materialTable(doc);
    gpu.upload(packVolume(volume, table), table);
    function sample(bounces, specularDepth) {
      const settings = {
        ...defaultSettings,
        ...normalizeSettings({ bounces, specularDepth }),
        antiAlias: false,
        sun: false,
        ground: false,
        sky: "uniform",
        skyColor: 0xffffff,
      };
      gpu.reset(settings, view, 1, 1, false);
      for (let i = 0; i < 8; i++) gpu.tile();
      gpu.show(settings);
      const pixel = new Uint8Array(4);
      const gl = gpu.gl;
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      return pixel[0];
    }
    const result = [sample(64, 128), sample(128, 64), sample(128, 128)];
    gpu.dispose();
    return result;
  });
  assert.deepEqual(pixels.slice(0, 2), [0, 0]);
  assert.ok(pixels[2] > 100, JSON.stringify(pixels));
  assert.deepEqual(errors, []);
});

test("radiance responds to shadow, emission, mirror, glass and a local HDR panorama", async (t) => {
  const { page, errors } = await editor(t);
  const values = await page.evaluate(async () => {
    const { OrbitCamera } = await import("/src/view/camera.ts");
    const { VoxelDocument } = await import("/src/model/document.ts");
    const { VoxelVolume } = await import("/src/model/volume.ts");
    const { defaultSettings } = await import("/src/model/materials.ts");
    const { PathGPU } = await import("/src/render/gpu.ts");
    const { viewParameters, packVolume, materialTable } = await import("/src/render/scene.ts");
    const { readEnvironment } = await import("/src/render/environment.ts");
    const canvas = document.createElement("canvas");
    const gpu = new PathGPU(canvas),
      gl = gpu.gl;
    const volume = new VoxelVolume([8, 8, 8]),
      doc = new VoxelDocument(volume);
    const camera = new OrbitCamera(volume.size);
    camera.setView("top");
    camera.target = [4, 4, 2];
    doc.palette[1] = 0xffffff;
    doc.palette[2] = 0xff0000;
    doc.palette[3] = 0xffffff;
    for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) volume.set(x, y, 0, 1);
    const base = {
      ...defaultSettings,
      ground: false,
      sun: false,
      sky: "uniform",
      skyPower: 0,
      tone: "linear",
      gamma: 1,
      exposure: 0,
      denoise: 0,
      antiAlias: false,
    };
    const view = viewParameters(camera, 64, 64, volume.size, base.projection);
    function sample(changes = {}, paths = 1) {
      const s = { ...base, ...changes };
      const table = materialTable(doc);
      gpu.upload(packVolume(volume, table), table);
      gpu.reset(s, view, 64, 64, false);
      for (let i = 0; i < paths; i++) gpu.tile();
      gpu.show(s);
      const pixel = new Uint8Array(4);
      gl.readPixels(32, 32, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      return [...pixel];
    }
    const dark = sample();
    const beam = {
      sun: true,
      sunColor: 0xffffff,
      sunSize: 0,
      sunPitch: 45,
      sunYaw: 0,
      sunPower: 1,
      bounces: 1,
    };
    const lit = sample(beam);
    for (let y = 2; y <= 5; y++) volume.set(6, y, 3, 2);
    const shadow = sample(beam),
      disabled = sample({ ...beam, shadows: false });
    doc.materials = { 2: { type: "emit", emission: 20 } };
    const reflected = sample({}, 48);
    doc.materials[1] = { type: "metal", roughness: 0.55 };
    const glossy = sample({ misReflect: true, bounces: 1 }, 24);
    const glossyOff = sample({ misReflect: false, bounces: 1 }, 24);
    for (let z = 1; z <= 5; z++) volume.set(4, 4, z, 3);
    doc.materials[3] = { type: "media", medium: "scatter", density: 0.6 };
    const scatter = sample({ misScatter: true, bounces: 2 }, 48);
    const scatterOff = sample({ misScatter: false, bounces: 2 }, 48);
    for (let z = 1; z <= 5; z++) volume.set(4, 4, z, 0);
    for (let y = 2; y <= 5; y++) volume.set(6, y, 3, 0);
    volume.set(4, 4, 2, 3);
    doc.materials = { 1: { type: "emit", emission: 1 } };
    const opaque = sample({ bounces: 1 });
    doc.materials[3] = { type: "glass", density: 0, ior: 1.5, transmission: 1 };
    const through = sample({}, 16);
    const throughLimited = sample({ specularDepth: 1 }, 16);
    doc.materials[3] = { type: "metal", metalness: 1, roughness: 0 };
    const mirror = sample({ skyColor: 0x0000ff, skyPower: 1 });
    const mirrorLimited = sample({ skyColor: 0x0000ff, skyPower: 1, specularDepth: 0 });
    const header = "#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y 2 +X 4\n";
    const rgb = Uint8Array.from(Array(8).fill([0, 128, 0, 129]).flat());
    const image = await readEnvironment(new File([header, rgb], "test.hdr"));
    gpu.environment(image);
    const hdr = sample({ skyPower: 0, environmentPower: 1 });
    const error = gl.getError();
    gpu.dispose();
    return {
      dark,
      lit,
      shadow,
      disabled,
      reflected,
      opaque,
      through,
      mirror,
      hdr,
      error,
      glossy,
      glossyOff,
      scatter,
      scatterOff,
      throughLimited,
      mirrorLimited,
    };
  });
  const { dark, lit, shadow, disabled, reflected, opaque, through, mirror, hdr, error } = values;
  assert.equal(error, 0);
  assert.deepEqual(dark, [0, 0, 0, 255]);
  assert.ok(lit[0] > 170 && lit[0] < 190, JSON.stringify(values));
  assert.deepEqual(shadow, dark);
  assert.deepEqual(disabled, lit);
  assert.ok(reflected[0] > 20 && reflected[1] === 0, JSON.stringify(values));
  assert.ok(values.glossy[0] > values.glossyOff[0] && values.glossy[1] === 0, JSON.stringify(values));
  assert.ok(
    values.scatter[0] > values.scatterOff[0] && values.scatter[1] === 0,
    JSON.stringify(values),
  );
  assert.ok(through[0] > 160 && opaque[0] === 0, JSON.stringify(values));
  assert.deepEqual(values.throughLimited, dark);
  assert.deepEqual(values.mirrorLimited, dark);
  assert.deepEqual(mirror, [0, 0, 255, 255]);
  assert.ok(hdr[1] > 248 && hdr[0] === 0 && hdr[2] === 0, JSON.stringify(values));
  assert.deepEqual(errors, []);
});

test("all geometric modes shade real surfaces and tiled photos preserve pixels", async (t) => {
  const { page, errors } = await editor(t);
  const result = await page.evaluate(async () => {
    const { OrbitCamera } = await import("/src/view/camera.ts");
    const { VoxelDocument } = await import("/src/model/document.ts");
    const { VoxelVolume } = await import("/src/model/volume.ts");
    const { defaultSettings } = await import("/src/model/materials.ts");
    const { PathGPU } = await import("/src/render/gpu.ts");
    const { viewParameters, packVolume, materialTable } = await import("/src/render/scene.ts");
    const { packSurface, isSurface } = await import("/src/render/isosurface.ts");
    const { photo } = await import("/src/render/photo.ts");
    const canvas = document.createElement("canvas");
    const gpu = new PathGPU(canvas);
    const volume = new VoxelVolume([5, 6, 7]),
      doc = new VoxelDocument(volume);
    const camera = new OrbitCamera(volume.size);
    camera.target = [2, 3, 2];
    for (let x = 0; x < 4; x++)
      for (let y = 1; y < 6; y++)
        for (let z = 0; z < 5; z++) if (x + y + z < 9) volume.set(x, y, z, z === 2 ? 1 : 2);
    const materials = materialTable(doc);
    const view = viewParameters(camera, 64, 64, volume.size, "camera");
    const shapes = [];
    for (const shape of ["cube", "brick", "marching", "clay", "sphere", "cylinder"]) {
      const settings = { ...defaultSettings, shape, transparent: true, pass: "normal" };
      gpu.upload(isSurface(shape) ? packSurface(volume) : packVolume(volume, materials), materials);
      gpu.reset(settings, view, 64, 64, false);
      gpu.tile();
      gpu.show(settings);
      const pixels = new Uint8Array(64 * 64 * 4);
      const gl = gpu.gl;
      gl.readPixels(0, 0, 64, 64, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      shapes.push([pixels.reduce((s, c) => s + c, 0), gl.getError()]);
    }
    const settings = {
      ...defaultSettings,
      transparent: true,
      pass: "albedo",
      width: 811,
      height: 418,
      antiAlias: true,
      samples: 2,
    };
    const engine = { settings, materials, volume };
    const signal = new AbortController().signal;
    const { width, height } = settings;
    gpu.reset(
      settings,
      viewParameters(camera, width, height, volume.size, "camera"),
      width,
      height,
      false,
    );
    for (let i = 0; i < settings.samples; i++) gpu.tile();
    gpu.show(settings);
    const plain = await new Promise((resolve) => canvas.toBlob(resolve));
    const glowing = {
      ...settings,
      transparent: false,
      pass: "beauty",
      bloom: 0.4,
      threshold: 0.1,
      radius: 8,
      bloomAspect: 2,
    };
    gpu.reset(
      glowing,
      viewParameters(camera, width, height, volume.size, "camera"),
      width,
      height,
      false,
    );
    for (let i = 0; i < glowing.samples; i++) gpu.tile();
    gpu.show(glowing);
    const bloomPreview = await new Promise((resolve) => canvas.toBlob(resolve));
    gpu.dispose();
    const progress = [];
    const tiled = await photo(engine, camera, signal, (t) => progress.push(t));
    async function rgba(blob) {
      const img = await createImageBitmap(blob);
      const ctx = new OffscreenCanvas(img.width, img.height).getContext("2d");
      ctx.drawImage(img, 0, 0);
      return ctx.getImageData(0, 0, img.width, img.height).data;
    }
    const a = await rgba(plain),
      b = await rgba(tiled);
    const c = await rgba(bloomPreview);
    const d = await rgba(await photo({ ...engine, settings: glowing }, camera, signal, () => {}));
    let diff = 0;
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) diff++;
    let bloomDiff = 0;
    for (let i = 0; i < c.length; i++) if (c[i] !== d[i]) bloomDiff++;
    const large = { ...settings, width: 12000, height: 16, samples: 1 };
    const high = await photo({ ...engine, settings: large }, camera, signal, () => {});
    const img = await createImageBitmap(high);
    return { shapes, progress, diff, bloomDiff, size: [img.width, img.height] };
  });
  assert.ok(result.shapes.every(([sum, error]) => sum > 20000 && !error));
  assert.equal(new Set(result.shapes.map(([sum]) => sum)).size, 6);
  assert.deepEqual(result.size, [12000, 16]);
  assert.equal(result.diff, 0);
  assert.equal(result.bloomDiff, 0, "no bloom seams at tile boundaries");
  assert.equal(result.progress.at(-1), 1);
  assert.deepEqual(errors, []);
});

test("world ground stays put when the only object is lifted", async (t) => {
  const { initialData } = await import("../../src/scene/graph.ts");
  const { VoxelDocument } = await import("../../src/model/document.ts");
  const { VoxelVolume } = await import("../../src/model/volume.ts");
  const { encodeWorkspace } = await import("../../src/io/project.ts");
  const { OrbitCamera } = await import("../../src/view/camera.ts");
  const v = new VoxelVolume([2, 2, 2]);
  for (let x = 0; x < 2; x++) for (let y = 0; y < 2; y++) for (let z = 0; z < 2; z++) v.set(x, y, z, 1);
  const doc = new VoxelDocument(v);
  doc.palette[1] = 0xff0000;
  doc.render = {
    sizeMode: "custom",
    width: 128,
    height: 128,
    samples: 1,
    antiAlias: false,
    denoise: 0,
    ground: true,
    groundLevel: 0,
    groundColor: 0xffffff,
    skyPower: 0,
    sun: true,
    sunPower: 1.4,
    sunPitch: 45,
    sunYaw: 0,
    sunSize: 0,
    sunColor: 0xffffff,
    bounces: 1,
    exposure: 0,
    tone: "linear",
    gamma: 1,
  };
  const data = initialData(doc, "Cube");
  const camera = new OrbitCamera(doc.size);
  camera.target = [0, 0, 1];
  camera.setView("top");
  camera.zoom = 0.14;
  const { page, errors } = await editor(t);
  async function observe(z) {
    data.nodes[0].t[2] = z + 1;
    const buffer = Buffer.from(encodeWorkspace(data, { mode: "world", camera: camera.snapshot() }));
    const name = "Cube-" + z + ".vbox";
    await page.locator("#input").setInputFiles({ name, mimeType: "application/octet-stream", buffer });
    await page.waitForFunction((n) => document.getElementById("filename").textContent === n, name);
    await mode(page, "render");
    await page.locator("#rt-save").waitFor();
    const pending = page.waitForEvent("download");
    await page.locator("#rt-save").click();
    const bytes = await readFile(await (await pending).path());
    assert.equal(await page.locator("#rt-groundLevel").inputValue(), "0");
    const row = await page.evaluate(async (b64) => {
      const img = await createImageBitmap(
        new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))]),
      );
      const ctx = new OffscreenCanvas(128, 128).getContext("2d");
      ctx.drawImage(img, 0, 0);
      const data = ctx.getImageData(0, 64, 128, 1).data;
      return Array.from({ length: 128 }, (_, i) =>
        data[i * 4] < 20 ? "." : data[i * 4 + 1] < 20 ? "R" : "W",
      ).join("");
    }, bytes.toString("base64"));
    await mode(page, "world");
    return row;
  }
  const floor = await observe(0),
    raised = await observe(5);
  assert.match(floor, /W{10,}\.{5,}R{8,}W{10,}/, "a shadow touches the grounded cube");
  assert.match(
    raised,
    /W{5,}\.{10,}W{10,}R{8,}W{10,}/,
    "a band of white floor separates the shadow and cube",
  );
  assert.deepEqual(errors, []);
});

test("lens FOVs, locked focus, explicit refocus and camera inheritance", async (t) => {
  const { initialData } = await import("../../src/scene/graph.ts");
  const { VoxelDocument } = await import("../../src/model/document.ts");
  const { VoxelVolume } = await import("../../src/model/volume.ts");
  const { encodeWorkspace } = await import("../../src/io/project.ts");
  const { OrbitCamera } = await import("../../src/view/camera.ts");
  const v = new VoxelVolume([8, 8, 8]),
    doc = new VoxelDocument(v);
  for (let x = 2; x < 6; x++) for (let y = 2; y < 6; y++) for (let z = 0; z < 6; z++) v.set(x, y, z, 1);
  doc.palette[1] = 0xff0000;
  doc.render = {
    sizeMode: "custom",
    width: 161,
    height: 161,
    samples: 1,
    antiAlias: false,
    transparent: true,
    pass: "albedo",
    denoise: 0,
  };
  const camera = new OrbitCamera(doc.size);
  camera.target = [4, 4, 2];
  camera.setView("top");
  const buffer = Buffer.from(
    encodeWorkspace(initialData(doc, "Focus"), { mode: "model", camera: camera.snapshot() }),
  );
  const { page, errors } = await editor(t, { width: 1260, height: 890 });
  await page.setInputFiles("#input", {
    name: "Focus.vbox",
    mimeType: "application/octet-stream",
    buffer,
  });
  await page.waitForFunction(() => document.getElementById("filename").textContent === "Focus.vbox");
  await mode(page, "render");
  await done(page, 1);
  const panel = page.locator("#render-panel");
  await panel.getByRole("button", { name: "Оптика" }).click();
  const field = (k) => page.locator("#rt-" + k);
  const setNumber = async (k, n) => {
    await field(k).fill(String(n));
    await field(k).press("Enter");
  };
  const box = await page.locator("#viewport").boundingBox();
  const center = () => page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await center();
  assert.equal(await field("focus").inputValue(), "-4");
  await field("focusLocked").check();
  const depth = await field("focusDistance").inputValue();
  assert.ok(Number(depth) > 0);
  await setNumber("focusDistance", 5);
  await center();
  assert.equal(await field("focusDistance").inputValue(), "5");
  await panel.getByRole("button", { name: "Выбрать точку фокуса" }).click();
  await center();
  assert.equal(await field("focusDistance").inputValue(), depth);
  await field("focusLocked").uncheck();
  assert.equal(await field("focus").inputValue(), "-4");
  async function shot(projection, fov) {
    await field("projection").selectOption(projection);
    if (fov) await setNumber("fov", fov);
    const pending = page.waitForEvent("download");
    await field("save").click();
    const bytes = await readFile(await (await pending).path());
    return page.evaluate(async (b64) => {
      const img = await createImageBitmap(
        new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))]),
      );
      const ctx = new OffscreenCanvas(img.width, img.height).getContext("2d");
      ctx.drawImage(img, 0, 0);
      const data = ctx.getImageData(0, 0, img.width, img.height).data;
      let red = 0;
      for (let i = 0; i < data.length; i += 4) if (data[i] > 240 && data[i + 3] === 255) red++;
      return { red, alpha: data[3], center: data[4 * (80 * 161 + 80)] };
    }, bytes.toString("base64"));
  }
  const normal = await shot("camera");
  const wide = await shot("fisheye", 360);
  const narrow = await shot("fisheye", 1);
  assert.ok(narrow.red > 19000 && narrow.red < 21000);
  assert.equal(narrow.alpha, 0);
  assert.ok(wide.red < narrow.red / 10);
  const panorama = await shot("panorama", 360);
  const panoNarrow = await shot("panorama", 1);
  assert.equal(panoNarrow.red, 161 ** 2);
  assert.ok(panorama.red > wide.red);
  for (const [p, max] of [
    ["stereo", 359],
    ["perspective", 179],
  ]) {
    const image = await shot(p, max);
    assert.equal(await field("fov").getAttribute("max"), String(max));
    assert.equal(image.center, 255);
  }
  assert.deepEqual(await shot("camera"), normal, "editing projection remains intact");
  assert.ok(await field("fov").isHidden());
  await mode(page, "model");
  assert.deepEqual(errors, []);
});

test("a group property edit preserves other values and skips incompatible material types", async (t) => {
  const { initialData } = await import("../../src/scene/graph.ts");
  const { VoxelDocument } = await import("../../src/model/document.ts");
  const { encodeWorkspace } = await import("../../src/io/project.ts");
  const doc = new VoxelDocument();
  doc.visibleVolume.set(16, 16, 0, 2);
  doc.render = { sizeMode: "custom", width: 64, height: 64, samples: 1 };
  doc.materials = {
    1: { type: "metal", metalness: 0.88, roughness: 0.15, specular: 0.1 },
    2: { type: "metal", metalness: 0.23, roughness: 0.07, specular: 0.75 },
    3: { type: "glass", ior: 1.333, transmission: 0.86, density: 0.2, roughness: 0.06 },
  };
  const buffer = Buffer.from(encodeWorkspace(initialData(doc, "Materials"), { mode: "model" }));
  const { page, errors } = await editor(t);
  await page.setInputFiles("#input", {
    name: "Group.vbox",
    mimeType: "application/octet-stream",
    buffer,
  });
  await page.waitForFunction(() => document.getElementById("filename").textContent === "Group.vbox");
  const chip = (i) => page.locator("#swatches .chip").nth(i - 1);
  await openPanel(page, "palette");
  await chip(4).click();
  await chip(2).click({ modifiers: ["Shift"] });
  await chip(1).click({ modifiers: ["Control"] });
  assert.equal(await page.locator('#swatches [aria-pressed="true"]').count(), 4);
  await mode(page, "render");
  await openPanel(page, "palette");
  await page.fill("#rt-roughness", "0.42");
  await page.press("#rt-roughness", "Enter");
  await mode(page, "model");
  await openPanel(page, "palette");
  async function materials() {
    await page.click("#pal-more");
    await page.click("#pal-files-button");
    const pending = page.waitForEvent("download");
    await page.click("#pal-export");
    return JSON.parse(await readFile(await (await pending).path(), "utf8")).materials;
  }
  const result = await materials();
  for (const i of [1, 2, 3]) assert.deepEqual(result[i], { ...doc.materials[i], roughness: 0.42 });
  assert.equal(result[4], undefined);
  await page.click("#undo");
  assert.deepEqual(await materials(), doc.materials);
  assert.deepEqual(errors, []);
});

test("non-cubic focus and picking pass through the empty corners of a voxel", async (t) => {
  const { page, errors } = await editor(t);
  const results = await page.evaluate(async () => {
    const { OrbitCamera } = await import("/src/view/camera.ts");
    const { VoxelDocument } = await import("/src/model/document.ts");
    const { VoxelVolume } = await import("/src/model/volume.ts");
    const { EditorSession } = await import("/src/editor/session.ts");
    const { renderPanel } = await import("/src/ui/render.ts");
    const canvas = document.createElement("canvas");
    canvas.style.cssText = "position:fixed;width:100px;height:100px;";
    document.body.append(canvas);
    const root = document.createElement("div");
    const doc = new VoxelDocument(new VoxelVolume([1, 1, 1]));
    doc.visibleVolume.set(0, 0, 0, 5);
    const session = new EditorSession(doc);
    const camera = new OrbitCamera(doc.size);
    camera.setView("top");
    camera.target = [0.5, 0.5, 0.5];
    camera.zoom = 1 / 0.68;
    const rt = renderPanel({
      canvas,
      root,
      camera,
      getSession: () => session,
      getIndex: () => 5,
      refresh() {},
      status() {},
    });
    const output = [];
    for (const shape of ["cube", "sphere", "cylinder", "brick", "marching", "clay"]) {
      doc.render = { shape, samples: 1, antiAlias: false, ground: false, transparent: true };
      const blob = await rt.capture({ samples: 1 });
      const img = await createImageBitmap(blob);
      const ctx = new OffscreenCanvas(100, 100).getContext("2d");
      ctx.drawImage(img, 0, 0);
      const center = rt.pick(52.5, 49.5),
        cell = rt.cellAt(52.5, 49.5);
      const edge = rt.pick(0.5, 0.5),
        edgePixel = ctx.getImageData(0, 0, 1, 1).data[3];
      const hit = rt.focus(52.5, 49.5),
        focus = doc.render.focus;
      output.push({ shape, center, cell, edge, edgePixel, hit, focus });
    }
    rt.dispose();
    return output;
  });
  for (const row of results) {
    assert.equal(row.center, 5, JSON.stringify(row));
    assert.deepEqual(row.cell, [0, 0, 0]);
    assert.equal(row.edge, row.shape === "cube" ? 5 : 0, JSON.stringify(row));
    assert.equal(row.edgePixel, row.edge ? 255 : 0, JSON.stringify(row));
    assert.equal(row.hit, true);
    assert.ok(row.focus < -0.4 && row.focus >= -0.501, JSON.stringify(row));
  }
  assert.deepEqual(errors, []);
});
