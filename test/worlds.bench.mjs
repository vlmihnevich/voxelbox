// npm run bench:worlds [-- --software]  •  milliseconds, including readback.
import assert from "node:assert/strict";
import { editor } from "./browser/launch.js";
import { largeWorlds } from "../src/scene/examples.ts";

const cleanup = [];
const hardware = !process.argv.includes("--software");
const width = 1024,
  height = 768,
  runs = hardware ? 40 : 3;
try {
  const { page, errors } = await editor(
    { after: (f) => cleanup.unshift(f) },
    { width: 1330, height: 850, hardware },
  );
  await page.waitForSelector(".layer-row.active");
  for (const { id, scale } of largeWorlds) {
    const r = await page.evaluate(
      async ({ id, runs, width, height }) => {
        const { Viewport } = await import("/src/view/viewport.ts");
        const { OrbitCamera } = await import("/src/view/camera.ts");
        const { Project } = await import("/src/scene/project.ts");
        const { largeWorlds } = await import("/src/scene/examples.ts");
        const { summary, round, buffers } = await import("/test/graphics.fixtures.mjs");
        const { packScene, materialTable } = await import("/src/render/scene.ts");
        const el = document.createElement("canvas");
        el.style.cssText = "position:fixed;left:0;top:0;width:" + width + "px;height:" + height + "px";
        document.body.append(el);
        const v = new Viewport(el),
          gl = v.renderer.getContext();
        const ext = gl.getExtension("WEBGL_debug_renderer_info");
        const result = {
          id,
          width,
          height,
          runs,
          driver: ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
          max3D: gl.getParameter(gl.MAX_3D_TEXTURE_SIZE),
        };
        const example = largeWorlds.find((w) => w.id === id);
        let t = performance.now();
        const { data, view } = example.create();
        const p = new Project(data);
        const clock = new OrbitCamera(p.doc.size);
        clock.load(view.camera);
        result.construct = round(performance.now() - t);
        const pixel = new Uint8Array(4);
        function sync() {
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
          if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR) throw Error("WebGL failure " + id);
        }
        t = performance.now();
        v.drawWorld(clock, p);
        sync();
        result.first = round(performance.now() - t);
        result.drawingBuffer = [gl.drawingBufferWidth, gl.drawingBufferHeight];
        result.render = {
          calls: v.renderer.info.render.calls,
          triangles: v.renderer.info.render.triangles,
        };
        result.mesh = buffers(v.world.sources.values());
        for (const kind of ["orbit", ...(data.timeline.end === 239 ? ["train"] : [])]) {
          clock.load(view.camera);
          const motion = [],
            submission = [];
          for (let i = 0; i < runs + 4; i++) {
            const start = performance.now();
            if (kind === "orbit") clock.orbit(4, 0);
            else p.setFrame(i + 1);
            v.drawWorld(clock, p);
            const submitted = performance.now() - start;
            sync();
            if (i >= 4) {
              motion.push(performance.now() - start);
              submission.push(submitted);
            }
          }
          result[kind] = { ...summary(motion), submit: summary(submission).median };
        }
        p.setFrame(0);
        result.objects = p.graph.visible.length;
        result.voxels = p.graph.visible.reduce((c, o) => c + o.doc.visibleVolume.count, 0);
        result.sourceCells = [...data.models.values()].reduce((c, o) => c + o.visibleVolume.count, 0);
        t = performance.now();
        const vol = p.doc.visibleVolume;
        result.flatten = round(performance.now() - t);
        result.occupied = vol.count;
        t = performance.now();
        const gpu = packScene(
          vol,
          materialTable(p.doc),
          { shape: "cube", sparseVolume: true },
          result.max3D,
        );
        result.pack = round(performance.now() - t);
        result.atlas = gpu.atlasSize;
        result.pages = gpu.blocks.reduce((a, b) => a + Number(b !== 0), 0);
        result.mib = (gpu.cells.byteLength + gpu.blocks.byteLength) / 1048576;
        v.world.dispose();
        v.renderer.dispose();
        v.renderer.forceContextLoss();
        el.remove();
        return result;
      },
      { id, runs, width, height },
    );
    assert.deepEqual(errors, []);
    assert.deepEqual([r.objects, r.occupied], [scale.objects, scale.occupied]);
    if (hardware) assert.ok(r.driver && !/software|swiftshader|llvmpipe/i.test(r.driver));
    console.log(JSON.stringify({ ...r, browser: page.context().browser().version() }));
  }
} finally {
  for (const fn of cleanup) await fn();
}
