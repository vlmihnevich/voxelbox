import { openMenu } from "./menubar.js";
import test from "node:test";
import assert from "node:assert/strict";
import { editor } from "./launch.js";
import { openPanel } from "./panels.js";

test("native console and render inspector agree on fog, IBL, gamma and bloom across undo", async (t) => {
  const { page, errors } = await editor(t, { width: 1180, height: 800 });
  await page.focus("#viewport");
  await page.keyboard.press("F1");
  const field = page.locator("#command-console input");
  await field.fill(
    "set pt_image 80x80 | set pt_spp 2 | set pt_fog_et 5 | set pt_env 2 | set pt_gamma 5 | set pt_bloom_thr 100 | set pt_bloom_asp .25 | set pt_bloom_mix .6 | set pt_bloom 0",
  );
  await field.press("Enter");
  await page.waitForFunction(() => !document.querySelector("#command-console form button").disabled);
  const last = page.locator("#command-console [role=log] p").last();
  assert.equal(await last.getAttribute("class"), "command-out", await last.textContent());
  await field.press("Escape");
  await page.click('#modes [data-mode="render"]');
  await openPanel(page, "tools");
  const panel = page.locator("#render-panel");
  const done = () =>
    page.waitForFunction(() => document.querySelector("#render-panel").dataset.samples === "2");
  await done();
  await panel.getByRole("button", { name: "Эффекты" }).click();
  assert.equal(await page.inputValue("#rt-gamma"), "5");
  assert.equal(await page.inputValue("#rt-threshold"), "100");
  assert.equal(await page.inputValue("#rt-bloomAspect"), "1.75");
  assert.equal(await page.isChecked("#rt-bloomEnabled"), false);
  await page.check("#rt-bloomEnabled");
  assert.equal(await page.inputValue("#rt-bloom"), "0.6");
  assert.equal(await panel.getAttribute("data-samples"), "2");
  await page.click("#undo");
  await page.waitForFunction(() => !document.querySelector("#rt-bloomEnabled").checked);
  await panel.getByRole("button", { name: "Свет", exact: true }).click();
  assert.equal(await page.inputValue("#rt-environmentMode"), "ibl");
  assert.ok(await page.isVisible("#rt-environmentPower"));
  assert.match(await page.textContent(".rt-hdr + .hint"), /Загрузите/);
  await page.selectOption("#rt-environmentMode", "sky");
  assert.ok(await page.isVisible("#rt-sky"));
  assert.equal(await page.isVisible("#rt-environmentPower"), false);
  await panel.getByText("Туман", { exact: true }).click();
  assert.equal(await page.inputValue("#rt-fog"), "5");
  assert.equal(await page.getAttribute("#rt-fog", "max"), "5000");
  await page.fill("#rt-fog", "1000");
  await page.press("#rt-fog", "Enter");
  assert.equal(await page.inputValue("#rt-fog"), "1000");
  await page.click("#undo");
  await page.waitForFunction(() => document.querySelector("#rt-fog").value === "5");
  await done();
  assert.ok(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth));
  assert.deepEqual(errors, []);
});

test("WebGL applies film gamma, fog, source selection, threshold, bloom toggle and stretch", async (t) => {
  const { page, errors } = await editor(t);
  const values = await page.evaluate(async () => {
    const { VoxelDocument } = await import("/src/model/document.ts");
    const { VoxelVolume } = await import("/src/model/volume.ts");
    const { defaultSettings, settingsFromVox } = await import("/src/model/materials.ts");
    const { PathGPU } = await import("/src/render/gpu.ts");
    const { materialTable, packVolume } = await import("/src/render/scene.ts");
    const { readEnvironment } = await import("/src/render/environment.ts");
    const gpu = new PathGPU(document.createElement("canvas")),
      gl = gpu.gl;
    const volume = new VoxelVolume([9, 9, 1]),
      doc = new VoxelDocument(volume);
    volume.set(4, 4, 0, 1);
    doc.palette[1] = 0xffffff;
    doc.materials[1] = { type: "emit", emission: 0.32 };
    const size = 97,
      middle = 48;
    const view = {
      eye: [4.5, 4.5, 100],
      distance: 100,
      orthographic: false,
      right: [1, 0, 0],
      up: [0, 1, 0],
      forward: [0, 0, -1],
      frustum: [0.05, 0.05, 0, 0],
      lensAngle: 0.1,
    };
    const base = {
      ...defaultSettings,
      bounces: 1,
      ground: false,
      sun: false,
      environmentMode: "sky",
      sky: "uniform",
      skyColor: 0xffffff,
      skyPower: 0,
      tone: "linear",
      gamma: 1,
      exposure: 0,
      denoise: 0,
      antiAlias: false,
    };
    function upload() {
      const table = materialTable(doc);
      gpu.upload(packVolume(volume, table), table);
    }
    function sample(changes) {
      const s = { ...base, ...changes };
      gpu.reset(s, view, size, size, false);
      gpu.tile();
      gpu.show(s);
      const pixels = new Uint8Array(size * size * 4);
      gl.readPixels(0, 0, size, size, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      const at = (x, y) => [...pixels.slice((y * size + x) * 4, (y * size + x) * 4 + 3)];
      let width = 0;
      for (let x = 0; x < size; x++)
        for (let y = 0; y < size; y++)
          if (pixels[(y * size + x) * 4]) width = Math.max(width, Math.abs(x - middle));
      return { center: at(middle, middle), corner: at(0, 0), width };
    }
    upload();
    const clear = sample({});
    const fog = sample(settingsFromVox([{ _type: "_fog_uni", _d: "5", _k: "0 0 0" }]));
    const film = sample({ skyPower: 1 / 32, gamma: 5 });
    const header = "#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y 1 +X 1\n";
    gpu.environment(
      await readEnvironment(new File([header, Uint8Array.of(0, 128, 0, 129)], "sky.hdr")),
    );
    const ibl = sample({ environmentMode: "ibl" });
    const sky = sample({ skyPower: 1, skyColor: 0xff0000 });
    doc.materials[1].emission = 40;
    upload();
    const glow = { bloom: 1, radius: 5, clamp: 50, threshold: 25 };
    const normal = sample(glow),
      off = sample({ ...glow, bloomEnabled: false });
    const high = sample({ ...glow, threshold: 100 });
    const wide = sample({ ...glow, ...settingsFromVox([{ _type: "_bloom", _aspect: "1" }]) });
    const error = gl.getError();
    gpu.dispose();
    return { clear, fog, film, ibl, sky, normal, off, high, wide, error };
  });
  assert.equal(values.error, 0);
  assert.ok(Math.abs(values.clear.center[0] - 82) <= 1, JSON.stringify(values));
  assert.ok(Math.abs(values.fog.center[0] - 50) <= 1, JSON.stringify(values));
  assert.ok(Math.abs(values.film.corner[0] - 128) <= 1);
  assert.deepEqual(values.ibl.corner, [0, 255, 0]);
  assert.deepEqual(values.sky.corner, [255, 0, 0]);
  assert.equal(values.off.width, values.high.width);
  assert.ok(values.normal.width > values.off.width);
  assert.ok(values.wide.width > values.normal.width);
  assert.deepEqual(errors, []);
});

test("native TXT shows appearance losses before download", async (t) => {
  const { page, errors } = await editor(t, { width: 390, height: 780 });
  await page.focus("#viewport");
  await page.keyboard.press("F1");
  const field = page.locator("#command-console input");
  await field.fill("set pt_prim sphr | render bloomAspect 0.4 | set pt_bloom 0");
  await field.press("Enter");
  await page.waitForFunction(() => !document.querySelector("#command-console form button").disabled);
  await field.press("Escape");
  await openMenu(page, "import");
  await page.click("#component-open");
  await page.click("#component-txt");
  await page.selectOption("#component-profile", "render");
  const message = await page.textContent("#component-detail");
  assert.match(message, /формы/);
  assert.match(message, /ореол/);
  assert.match(message, /флага/);
  assert.match(message, /JSON или VBOX/);
  assert.ok(await page.isEnabled("#components [type=submit]"));
  assert.ok(await page.locator("#components").evaluate((el) => el.scrollWidth <= el.clientWidth));
  assert.deepEqual(errors, []);
});
