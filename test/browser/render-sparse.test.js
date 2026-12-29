import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { editor } from "./launch.js";

const hardware = process.env.VOXELBOX_METAL === "1";

test("F1 pt_sv, the inspector and photos select the same atlas without restarting accumulation", async (t) => {
  const { page, errors } = await editor(t, { hardware, width: 1290, height: 800 });
  page.setDefaultTimeout(20000);
  await page.evaluate(() => {
    if (
      performance
        .getEntriesByType("resource")
        .some(({ name }) => /render\/atlas\.ts|mesh-isosurface\.ts/.test(name))
    )
      throw Error("early volume atlas");
    const api = WebGL2RenderingContext.prototype;
    const texImage = api.texImage3D;
    window.layout = [];
    api.texImage3D = function (...args) {
      if (this.canvas.id === "render-canvas" || !this.canvas.isConnected) {
        if (this.getParameter(this.ACTIVE_TEXTURE) === this.TEXTURE2) {
          window.layout.push({ photo: !this.canvas.isConnected, paged: args[2] === this.R32UI });
        }
      }
      return texImage.apply(this, args);
    };
  });
  await page.focus("#viewport");
  await page.keyboard.press("F1");
  const consolePanel = page.locator("#command-console");
  const run = async (line, fail = false) => {
    const input = consolePanel.locator("input");
    await input.fill(line);
    await input.press("Enter");
    await page.waitForFunction(() => !document.querySelector("#command-console form button").disabled);
    const last = consolePanel.locator("[role=log] p").last();
    const text = await last.textContent();
    assert.equal(
      await last.getAttribute("class"),
      fail ? "command-error" : "command-out",
      line + " → " + text,
    );
    return text;
  };
  const ready = async (paged) => {
    await page.waitForFunction(
      (paged) =>
        window.layout.filter((it) => !it.photo).at(-1)?.paged === paged &&
        document.querySelector("#render-panel").dataset.samples === "3",
      paged,
    );
    assert.equal(await page.isChecked("#rt-sparseVolume"), paged);
  };
  const download = async (command) => {
    const waiting = page.waitForEvent("download");
    await run(command);
    return readFile(await (await waiting).path());
  };
  assert.match(await run("set pt_sv"), /pt_sv 0$/);
  await run("set pt_sv 2", true);
  await run("set pt_image 164 109 | set pt_spp 3 | render denoise 0.4");
  await run("set pt_mode 1");
  await ready(false);
  const plain = await download("denoise save");
  const photo = await download("task photo");
  await page.waitForSelector(".rt-photo-status", { state: "detached" });
  assert.deepEqual(await page.evaluate(() => window.layout.at(-1)), { photo: true, paged: false });
  await page.evaluate(() => {
    const panel = document.querySelector("#render-panel");
    window.resetSamples = false;
    new MutationObserver(() => {
      if (panel.dataset.samples !== "3") window.resetSamples = true;
    }).observe(panel, { attributeFilter: ["data-samples"] });
  });
  await run("set pt_sv 1");
  await ready(true);
  assert.equal(await page.evaluate(() => window.resetSamples), false);
  assert.match(await run("set pt_sv"), /pt_sv 1$/);
  const uploads = await page.evaluate(() => window.layout.length);
  await run("set pt_sv 1");
  await run("cmd undo");
  await ready(false);
  assert.equal(await page.evaluate(() => window.layout.length), uploads + 1);
  await run("cmd redo");
  await ready(true);
  await run("set pt_sv 0");
  await ready(false);
  await run("set pt_sv ^");
  await ready(true);
  assert.equal(await page.evaluate(() => window.resetSamples), false);
  assert.ok(photo.equals(await download("task photo")));
  await page.waitForSelector(".rt-photo-status", { state: "detached" });
  assert.deepEqual(await page.evaluate(() => window.layout.at(-1)), { photo: true, paged: true });
  await consolePanel.locator("[data-close]").click();
  const panel = page.locator("#render-panel");
  await panel.getByRole("button", { name: "Кадр", exact: true }).click();
  await panel.getByText("Трассировка лучей", { exact: true }).click();
  await page.uncheck("#rt-sparseVolume");
  await ready(false);
  await page.check("#rt-sparseVolume");
  await ready(true);
  assert.equal(await page.evaluate(() => window.resetSamples), false);
  const restart = async () => {
    await panel.getByRole("button", { name: "Перезапустить расчёт" }).click();
    await page.waitForFunction(
      () => window.resetSamples && document.querySelector("#render-panel").dataset.samples === "3",
    );
  };
  const save = async () => {
    const event = page.waitForEvent("download");
    await page.click("#rt-save");
    return readFile(await (await event).path());
  };
  await restart();
  assert.ok(plain.equals(await save()));
  if (hardware) {
    await panel.getByRole("button", { name: "Эффекты" }).click();
    await page.check("#rt-oidn");
    await page.waitForSelector('#render-panel[data-oidn="ready"]');
    const sparse = await save();
    await panel.getByRole("button", { name: "Кадр", exact: true }).click();
    await page.uncheck("#rt-sparseVolume");
    await ready(false);
    await page.evaluate(() => (window.resetSamples = false));
    await restart();
    await page.waitForSelector('#render-panel[data-oidn="ready"]');
    assert.ok(sparse.equals(await save()));
    assert.ok(!sparse.equals(plain));
  }
  assert.deepEqual(errors, []);
});

test("paged textures preserve every RGBA pixel and surface pick in all six geometry modes", async (t) => {
  const { page, errors } = await editor(t, { hardware });
  const result = await page.evaluate(async () => {
    const { packScene, materialTable, viewParameters } = await import("/src/render/scene.ts");
    const { PathGPU } = await import("/src/render/gpu.ts");
    const { VoxelDocument } = await import("/src/model/document.ts");
    const { VoxelVolume } = await import("/src/model/volume.ts");
    const { OrbitCamera } = await import("/src/view/camera.ts");
    const { defaultSettings } = await import("/src/model/materials.ts");
    const w = 105,
      h = 80,
      volume = new VoxelVolume([19, 18, 16]);
    const doc = new VoxelDocument(volume);
    for (let x = 1; x < 18; x++)
      for (let y = 1; y < 17; y++)
        for (let z = 0; z < (x < 8 ? 16 : 10); z++) volume.set(x, y, z, 1 + ((x + y + z) % 5));
    const table = materialTable(doc);
    const view = viewParameters(
      new OrbitCamera(volume.size),
      w,
      h,
      volume.size,
      "camera",
      defaultSettings,
    );
    const gpu = new PathGPU(document.createElement("canvas")),
      gl = gpu.gl;
    const ray = { origin: [7.5, 7.5, 22], direction: [0, 0, -1] };
    const results = [];
    for (const shape of ["cube", "sphere", "brick", "cylinder", "marching", "clay"]) {
      const frames = [false, true].map((sparseVolume) => {
        const settings = { ...defaultSettings, sparseVolume, shape, transparent: true, bounces: 2 };
        gpu.upload(packScene(volume, table, settings), table);
        gpu.reset(settings, view, w, h, false);
        gpu.tile();
        gpu.tile();
        gpu.show(settings);
        const data = new Uint8Array(w * h * 4);
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, data);
        return { data, pick: gpu.pick(ray, settings) };
      });
      const [a, b] = frames;
      results.push({
        shape,
        visible: a.data.some((n) => n !== 0),
        diff: a.data.reduce((sum, n, i) => sum + Number(n !== b.data[i]), 0),
        picks: [a.pick, b.pick],
        error: gl.getError(),
      });
    }
    gpu.dispose();
    return results;
  });
  for (const { shape, visible, diff, picks, error } of result) {
    assert.equal(error, 0, shape);
    assert.equal(visible, true, shape);
    assert.equal(diff, 0, shape);
    assert.ok(picks[0], shape);
    assert.deepEqual(picks[1], picks[0], shape);
  }
  assert.deepEqual(errors, []);
});
