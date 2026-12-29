// node test/graphics.browser.mjs [--hardware] [demo sparse128 dense256 world ...]
import assert from "node:assert/strict";
import { editor } from "./browser/launch.js";
import { names, width, height } from "./graphics.fixtures.mjs";

const close = [],
  hardware = process.argv.includes("--hardware");
const cases = process.argv.slice(2).filter((arg) => !arg.startsWith("--"));
const smoke = process.argv.includes("--smoke");
const kinds = process.argv.includes("--shape") ? ["shape"] : ["hover", "rotate", "edit", "shape"];
const runs = smoke ? 1 : 20,
  warmup = smoke ? 0 : 3;
try {
  const { page, errors } = await editor({ after: (fn) => close.unshift(fn) }, { hardware });
  const backend = await page.evaluate(
    async ({ width, height }) => {
      const { Viewport } = await import("/src/view/viewport.ts");
      const canvas = document.createElement("canvas");
      canvas.style.cssText =
        "position:fixed;left:0;top:0;width:" + width + "px;height:" + height + "px";
      document.body.append(canvas);
      const view = (window.bench = new Viewport(canvas));
      const gl = view.renderer.getContext(),
        ext = gl.getExtension("WEBGL_debug_renderer_info");
      return {
        renderer: ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
        version: gl.getParameter(gl.VERSION),
        antialias: gl.getContextAttributes().antialias,
      };
    },
    { width, height },
  );
  if (hardware)
    assert.ok(
      backend.renderer && !/software|swiftshader|llvmpipe/i.test(backend.renderer),
      "A hardware context could not be verified",
    );
  console.log(
    JSON.stringify({
      ...backend,
      browser: page.context().browser().version(),
      width,
      height,
      runs,
      warmup,
      unit: "ms",
    }),
  );
  for (const name of cases.length ? cases : names) {
    const result = await page.evaluate(
      async ({ name, runs, warmup, kinds }) => {
        const { fixture, buffers, round, summary } = await import("/test/graphics.fixtures.mjs");
        const { project, session, scene, camera, action } = fixture(name);
        const view = window.bench,
          gl = view.renderer.getContext();
        const pixel = new Uint8Array(4);
        // Reading one pixel forces completion. WebGL submission alone underestimates
        // software rendering time and can hide the cost of shadow passes.
        function sync() {
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
          if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR)
            throw Error("WebGL failure: " + name);
        }
        function draw(hover) {
          if (scene) view.drawWorld(camera, project);
          else view.draw(camera, session, hover, "paint", 24, {}, project);
        }
        const start = performance.now();
        draw(null);
        sync();
        const result = {
          name,
          first: round(performance.now() - start),
          ...buffers(scene ? view.world.sources.values() : [view.model, view.guides.highlight]),
          calls: view.renderer.info.render.calls,
        };
        for (const kind of kinds) {
          const submitted = [],
            elapsed = [];
          for (let i = 0; i < runs + warmup; i++) {
            const t = performance.now();
            draw(action(kind, i));
            const submit = performance.now() - t;
            sync();
            if (i >= warmup) {
              submitted.push(submit);
              elapsed.push(performance.now() - t);
            }
          }
          result[kind] = { ...summary(elapsed), submit: summary(submitted).median };
        }
        return result;
      },
      { name, runs, warmup, kinds },
    );
    assert.deepEqual(errors, []);
    console.log(JSON.stringify(result));
  }
} finally {
  for (const release of close) await release();
}
