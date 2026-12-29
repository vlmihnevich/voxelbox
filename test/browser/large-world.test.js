import test from "node:test";
import assert from "node:assert/strict";
import { editor } from "./launch.js";

const hardware = process.env.VOXELBOX_METAL === "1";

test("long rays reach both ends on every axis, including the last partial region", async (t) => {
  const { page, errors } = await editor(t, { hardware });
  const results = await page.evaluate(async () => {
    const { WorldVolume } = await import("/src/scene/volume.ts");
    const { VoxelDocument } = await import("/src/model/document.ts");
    const { defaultSettings } = await import("/src/model/materials.ts");
    const { materialTable, packScene } = await import("/src/render/scene.ts");
    const { PathGPU } = await import("/src/render/gpu.ts");
    const { raycast } = await import("/src/model/raycast.ts");
    const gpu = new PathGPU(document.createElement("canvas"));
    const materials = materialTable(new VoxelDocument());
    const results = [];
    const size = [8192, 4097, 2049];
    const world = new WorldVolume(size);
    const low = [0, 0, 0],
      high = size.map((n) => n - 1);
    world.set(...low, 9);
    world.set(...high, 18);
    for (const shape of ["cube", "sphere", "cylinder", "brick", "marching", "clay"]) {
      const s = { ...defaultSettings, shape, ground: false };
      const packed = packScene(world, materials, s, 256);
      gpu.upload(packed, materials);
      for (const [target, id, sign] of [
        [high, 18, 1],
        [low, 9, -1],
      ]) {
        const center = target.map((n) => n + 0.5);
        for (let axis = 0; axis <= 3; axis++) {
          const origin = center.slice(),
            direction = [0, 0, 0];
          if (axis < 3) {
            origin[axis] = sign === 1 ? -1 : size[axis] + 1;
            direction[axis] = sign;
          } else {
            const from = [21.25, 17.5, 11.125].map((n, i) => (sign === 1 ? n : size[i] - n));
            const delta = center.map((n, i) => n - from[i]);
            const length = Math.hypot(...delta);
            for (let i = 0; i < 3; i++) {
              direction[i] = delta[i] / length;
              origin[i] = from[i];
            }
          }
          const hit = gpu.pick({ origin, direction }, s);
          const exact = raycast(world, origin, direction);
          results.push({ shape, axis, id, hit, exact });
        }
      }
    }
    // Every traversed 8³ brick is populated off the ray, so skipping
    // empty regions cannot hide drift from thousands of consecutive steps.
    const corridor = new WorldVolume([8000, 128, 64]);
    const origin = [-1, 20.25, 43.5];
    const dy = (50.5 - origin[1]) / (7999.5 - origin[0]);
    const direction = [1, dy, 0].map((n) => n / Math.hypot(1, dy));
    for (let x = 0; x < 8000; x += 8) {
      const y = Math.floor(origin[1] + (x - origin[0]) * dy);
      corridor.set(x, y, 40, 4);
      corridor.set(x, y + 1, 40, 4);
    }
    corridor.set(7999, 50, 43, 18);
    const s = { ...defaultSettings, shape: "cube", ground: false };
    gpu.upload(packScene(corridor, materials, s, 256), materials);
    results.push({
      shape: "cube",
      axis: 3,
      id: 18,
      hit: gpu.pick({ origin, direction }, s),
      exact: raycast(corridor, origin, direction),
    });
    const error = gpu.gl.getError();
    gpu.dispose();
    return { results, error, max3D: gpu.max3D };
  });
  const wrong = results.results.filter(({ hit, id }) => hit?.index !== id);
  assert.deepEqual(wrong, []);
  let maxError = 0;
  for (const { shape, hit, exact } of results.results) {
    if (shape !== "cube") continue;
    assert.deepEqual(hit.cell, exact.cell);
    maxError = Math.max(maxError, Math.abs(hit.t - exact.t));
  }
  t.diagnostic(JSON.stringify({ maxError, max3D: results.max3D, rays: results.results.length }));
  assert.ok(maxError < 0.005);
  assert.equal(results.error, 0);
  assert.deepEqual(errors, []);
});

test(
  "large worlds match a local crop, two tile boundaries, interactive picks and recovery on minimum WebGL2 limits",
  { timeout: 120000 },
  async (t) => {
    const { page, errors } = await editor(t, { hardware });
    const result = await page.evaluate(async () => {
      const { VoxelVolume } = await import("/src/model/volume.ts");
      const { VoxelDocument } = await import("/src/model/document.ts");
      const { initialData } = await import("/src/scene/graph.ts");
      const { Project } = await import("/src/scene/project.ts");
      const { OrbitCamera } = await import("/src/view/camera.ts");
      const { Progressive } = await import("/src/render/progressive.ts");
      const { photo } = await import("/src/render/photo.ts");
      const { locate } = await import("/src/ui/render-picking.ts");
      const api = WebGL2RenderingContext.prototype;
      const parameter = api.getParameter;
      api.getParameter = function (p) {
        return p === this.MAX_3D_TEXTURE_SIZE ? 256 : parameter.call(this, p);
      };
      const canvas = document.createElement("canvas");
      const width = 1537,
        height = 55;
      canvas.style.cssText = "position:fixed;width:" + width + "px;height:" + height + "px";
      document.body.append(canvas);
      const failures = [];
      let progress;
      const engine = new Progressive(
        canvas,
        (p) => {
          progress = p;
        },
        (e) => failures.push(e.message),
      );
      const camera = new OrbitCamera([5, 5, 5]);
      camera.setView("top");
      const signal = new AbortController().signal;
      const frame = async (edge, shape) => {
        // Two instances of the same model, straddling the world origin.
        const volume = new VoxelVolume([3, 3, 3]);
        for (let x = 0; x < 3; x++)
          for (let y = 0; y < 3; y++) for (let z = 0; z < 3; z++) volume.set(x, y, z, x === 2 ? 2 : 3);
        const model = new VoxelDocument(volume);
        model.palette[2] = 0xff0000;
        model.palette[3] = 0x0000ff;
        const data = initialData(model);
        const first = data.nodes[0];
        first.t = [-5, -5, -5];
        data.nodes.push({ ...first, id: "other", t: first.t.map((n) => n + edge - 3) });
        const { doc } = new Project(data);
        if (!doc.size.every((n) => n === edge)) throw Error("incorrect world extent");
        const render = {
          shape,
          pass: "albedo",
          ground: false,
          transparent: true,
          antiAlias: false,
          denoise: 0,
          samples: 2,
          sizeMode: "custom",
          width,
          height,
        };
        camera.focusCell([edge - 2, edge - 2, edge - 2]);
        engine.draw(doc, camera, render);
        const blob = await engine.capture();
        if (progress.samples !== 2) throw Error("incomplete frame");
        return blob;
      };
      const rgba = async (blob) => {
        const img = await createImageBitmap(blob);
        const ctx = new OffscreenCanvas(width, height).getContext("2d");
        ctx.drawImage(img, 0, 0);
        img.close();
        return ctx.getImageData(0, 0, width, height).data;
      };
      const diff = (a, b) => a.reduce((sum, n, i) => sum + Number(n !== b[i]), 0);
      const checks = [];
      for (const [edge, shape] of [
        [257, "marching"],
        [2049, "cube"],
        [2049, "marching"],
        [2049, "clay"],
      ]) {
        const local = await rgba(await frame(17, shape));
        const localHit = locate(engine, width / 2, height / 2, (e) => failures.push(e.message));
        const large = await rgba(await frame(edge, shape));
        const hit = locate(engine, width / 2, height / 2, (e) => failures.push(e.message));
        const tiled = await rgba(await photo(engine, camera, signal, () => {}));
        const center = (Math.floor(height / 2) * width + Math.floor(width / 2)) * 4;
        checks.push({
          shape,
          edge,
          hit,
          localHit,
          material: large[center] > 0 ? 2 : 3,
          center: large[center + 3],
          crop: diff(large, local),
          tiled: diff(large, tiled),
        });
      }
      const failed = await frame(8193, "cube").then(
        () => null,
        (e) => e.message,
      );
      const recovered = await rgba(await frame(2049, "cube"));
      const error = engine.gpu.gl.getError(),
        max3D = engine.gpu.max3D;
      engine.dispose();
      return { checks, failed, failures, error, max3D, recovered: recovered.some((n) => n) };
    });
    t.diagnostic(JSON.stringify(result));
    for (const check of result.checks) {
      assert.equal(check.center, 255);
      assert.equal(check.crop, 0);
      assert.equal(check.tiled, 0);
      // An isosurface triangle can inherit the adjacent corner's material.
      // Picking must agree with the displayed color and the translated crop.
      assert.equal(check.hit.index, check.material);
      assert.equal(check.hit.index, check.localHit.index);
      assert.deepEqual(
        check.hit.cell,
        check.localHit.cell.map((n) => n + check.edge - 17),
      );
      assert.equal(check.hit.cell[2], check.edge - 1);
    }
    assert.match(result.failed, /8192/);
    assert.deepEqual(result.failures, [result.failed]);
    assert.equal(result.recovered, true);
    assert.equal(result.max3D, 256);
    assert.equal(result.error, 0);
    assert.deepEqual(errors, []);
  },
);
