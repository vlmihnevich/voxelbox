// Explicit hardware check: node --test test/oidn-metal.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { unzipSync } from "../node_modules/three/examples/jsm/libs/fflate.module.js";
import { editor } from "./browser/launch.js";

test(
  "WebGPU OIDN reduces RGB RMSE against a 256-spp WebGL2 reference",
  { timeout: 90000 },
  async (t) => {
    const { page, errors } = await editor(t, { hardware: true });
    const result = await page.evaluate(async () => {
      const { VoxelVolume } = await import("/src/model/volume.ts");
      const { VoxelDocument } = await import("/src/model/document.ts");
      const { defaultSettings } = await import("/src/model/materials.ts");
      const { OrbitCamera } = await import("/src/view/camera.ts");
      const { PathGPU } = await import("/src/render/gpu.ts");
      const { viewParameters, materialTable, packVolume } = await import("/src/render/scene.ts");
      const { loadFilter } = await import("/src/render/oidn.ts");
      const width = 196,
        height = 137;
      const volume = new VoxelVolume([16, 16, 16]);
      const doc = new VoxelDocument(volume);
      for (let x = 1; x < 15; x++)
        for (let y = 2; y < 14; y++)
          for (let z = 0; z < (x < 5 ? 11 : y < 7 ? 6 : 3); z++)
            volume.set(x, y, z, x < 5 ? 1 : y < 7 ? 2 : 3);
      doc.palette[1] = 0xc52e1b;
      doc.palette[2] = 0xeeba41;
      doc.palette[3] = 0x2a67e1;
      const gpu = new PathGPU(document.createElement("canvas")),
        gl = gpu.gl;
      const renderer = gl.getParameter(
        gl.getExtension("WEBGL_debug_renderer_info").UNMASKED_RENDERER_WEBGL,
      );
      const table = materialTable(doc);
      gpu.upload(packVolume(volume, table), table);
      const s = {
        ...defaultSettings,
        denoise: 0,
        ground: true,
        sunSize: 20,
        skyPower: 0.7,
        sunPower: 3,
        bounces: 5,
      };
      const view = viewParameters(new OrbitCamera(doc.size), width, height, doc.size, s.projection, s);
      const frame = (cut = 0, settings = s) => {
        gpu.show(settings, cut);
        const data = new Uint8Array(width * height * 4);
        gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, data);
        return data;
      };
      const trace = (samples) => {
        while (gpu.samples < samples) gpu.tile();
      };
      gpu.reset(s, view, width, height, false);
      trace(3);
      const raw = frame();
      const start = performance.now();
      const model = await loadFilter();
      const loaded = performance.now();
      const { signal } = new AbortController();
      await model.filter(gpu, signal);
      const filtered = frame(),
        before = frame(1);
      const elapsed = performance.now() - loaded;
      const reexposed = frame(0, { ...s, exposure: 1.5 });
      trace(256);
      const ref = frame();
      const rmse = (a, b) => {
        let sum = 0;
        for (let i = 0; i < a.length; i++) if (i % 4 !== 3) sum += (a[i] - b[i]) ** 2;
        return Math.sqrt(sum / (width * height * 3));
      };
      s.transparent = true;
      gpu.reset(s, view, width, height, false);
      trace(3);
      const transparent = frame();
      await model.filter(gpu, signal);
      const alpha = frame().filter((_, i) => i % 4 === 3);
      const preserved = alpha.every((value, i) => value === transparent[i * 4 + 3]);
      const error = gl.getError();
      model.dispose();
      gpu.dispose();
      return {
        renderer,
        loadMs: Math.round(loaded - start),
        filterMs: Math.round(elapsed),
        raw: rmse(raw, ref),
        filtered: rmse(filtered, ref),
        before: rmse(before, raw),
        exposure: rmse(filtered, reexposed),
        preserved,
        partial: alpha.filter((a) => a > 0 && a < 255).length,
        error,
      };
    });
    t.diagnostic(JSON.stringify(result));
    assert.doesNotMatch(result.renderer, /SwiftShader|llvmpipe/i);
    assert.ok(result.filtered < result.raw * 0.85);
    assert.equal(result.before, 0);
    assert.ok(result.exposure > 5);
    assert.equal(result.preserved, true);
    assert.ok(result.partial > 10);
    assert.equal(result.error, 0);
    assert.deepEqual(errors, []);
  },
);

test(
  "real OIDN UI preserves samples, filters PNG, tiled photos and animation, cancels on F2",
  { timeout: 120000 },
  async (t) => {
    const { page, errors } = await editor(t, { hardware: true, width: 1240, height: 800 });
    page.setDefaultTimeout(20000);
    const panel = page.locator("#render-panel");
    const ready = () => page.waitForSelector('#render-panel[data-oidn="ready"]');
    const tab = (name) => panel.getByRole("button", { name, exact: true }).click();
    const set = async (values) =>
      page.evaluate((values) => {
        for (const [key, value] of Object.entries(values)) {
          const input = document.getElementById("rt-" + key);
          input.value = value;
          input.dispatchEvent(new Event("change", { bubbles: true }));
        }
      }, values);
    const save = async (selector = "#rt-save") => {
      const waiting = page.waitForEvent("download");
      await page.click(selector);
      return readFile(await (await waiting).path());
    };
    await page.click("#timeline-toggle");
    await page.click('#modes [data-mode="render"]');
    await page.waitForSelector("#rt-save");
    await set({ sizeMode: "custom", width: 811, height: 403, samples: 3, denoise: 0 });
    await page.waitForFunction(() => document.querySelector("#render-panel").dataset.samples === "3");
    await tab("Эффекты");
    const raw = await save();
    assert.equal(await page.isVisible(".rt-comparison"), false);
    await page.check("#rt-oidn");
    await ready();
    assert.equal(await panel.getAttribute("data-samples"), "3");
    const filtered = await save();
    assert.notDeepEqual(raw, filtered);
    await tab("До");
    assert.deepEqual(raw, await save());
    await tab("Сравнить");
    assert.deepEqual(filtered, await save());
    await tab("После");
    await tab("Кадр");
    const tiled = await save("#rt-photo");
    const difference = await page.evaluate(
      async ({ a, b }) => {
        async function decode(data) {
          const image = await createImageBitmap(
            new Blob([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))]),
          );
          const ctx = new OffscreenCanvas(image.width, image.height).getContext("2d");
          ctx.drawImage(image, 0, 0);
          return ctx.getImageData(0, 0, image.width, image.height).data;
        }
        const left = await decode(a),
          right = await decode(b);
        let max = 0,
          sum = 0;
        for (let i = 0; i < left.length; i++) {
          const d = Math.abs(left[i] - right[i]);
          max = Math.max(max, d);
          sum += d;
        }
        return { max, mean: sum / left.length };
      },
      { a: filtered.toString("base64"), b: tiled.toString("base64") },
    );
    t.diagnostic(JSON.stringify({ difference }));
    assert.ok(difference.mean < 0.2 && difference.max < 12);
    await page.click("#frame-export");
    await page.fill("#seq-end", "1");
    await page.fill("#seq-samples", "3");
    const images = Object.values(unzipSync(await save('dialog button[value="start"]')));
    assert.equal(images.length, 2);
    assert.ok(filtered.equals(images[0]));
    await tab("Эффекты");
    await page.uncheck("#rt-oidn");
    assert.deepEqual(await save(), raw);
    // Hold only the next weights request until the editor cancels it.
    await page.evaluate(() => {
      const fetch = window.fetch;
      window.fetch = (resource, init) => {
        if (!String(resource).endsWith(".tza")) return fetch(resource, init);
        window.fetch = fetch;
        window.loadingWeights = true;
        return new Promise((_, reject) => {
          init.signal.addEventListener("abort", () => {
            window.loadingWeights = false;
            reject(init.signal.reason);
          });
        });
      };
      document.querySelector("#rt-oidn").click();
      document.querySelector("#rt-oidn").blur();
    });
    await page.waitForFunction(() => window.loadingWeights === true);
    await page.keyboard.press("F2");
    await page.waitForSelector('body:not([data-mode="render"])');
    await page.waitForFunction(() => window.loadingWeights === false);
    await page.keyboard.press("F2");
    await ready();
    assert.deepEqual(await save(), filtered);
    await set({ samples: 1024 });
    await page.waitForFunction(
      () => Number(document.querySelector("#render-panel").dataset.samples) > 3,
    );
    await tab("Пауза");
    const paused = await panel.getAttribute("data-samples");
    await ready();
    assert.equal(await panel.getAttribute("data-samples"), paused);
    await tab("Продолжить");
    await page.waitForFunction(
      (n) => Number(document.querySelector("#render-panel").dataset.samples) > n,
      Number(paused),
    );
    assert.equal(await panel.getAttribute("data-oidn"), "pending");
    await set({ samples: 2, pass: "normal" });
    await page.waitForFunction(() => document.querySelector("#render-panel").dataset.oidn === "off");
    assert.equal(await page.isVisible("#rt-oidn"), false);
    await set({ pass: "clay", shape: "marching" });
    await ready();
    assert.equal(await page.isChecked("#rt-oidn"), true);
    assert.deepEqual(errors, []);
  },
);
