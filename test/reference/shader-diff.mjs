// Comparison only. Reference shader code and work products stay external.
// Zero is empty in both programs. Compare complete grids, not just occupancy.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import assert from "node:assert/strict";
import { editor } from "../browser/launch.js";
import { decodeSceneVox } from "../../src/io/vox-scene.ts";
import { shaderArguments } from "../../src/editor/filters-shader.ts";
const [shaderFolder, models, slot, ...options] = process.argv.slice(2),
  color = Number(slot);
assert.ok(
  shaderFolder && models && Number.isInteger(color) && color > 0 && color < 256,
  "Pass the shader directory, native copies directory and selected 1-based color index.",
);
const clean = [];
try {
  const { page, errors } = await editor(
    { after: (f) => clean.unshift(f) },
    { hardware: options.includes("--hardware") },
  );
  let total = 0,
    differences = 0;
  for (const name of ["gear", "mandelbulb", "poly", "round", "sphere", "stair", "torus"]) {
    const code = await readFile(join(shaderFolder, name + ".txt"), "utf8");
    const file = join(models, "Sh" + name[0].toUpperCase() + name.slice(1) + ".vox");
    const d = decodeSceneVox(await readFile(file)).data;
    assert.equal(d.models.size, 1);
    const v = [...d.models.values()][0].visibleVolume;
    assert.deepEqual(v.size, [32, 32, 32]);
    const actual = await page.evaluate(
      ({ code, color, args }) =>
        new Promise((resolve, reject) => {
          const worker = new Worker("/src/editor/filters-worker.ts", { type: "module" });
          const end = () => {
            worker.terminate();
            clearTimeout(timer);
          };
          const timer = setTimeout(() => {
            end();
            reject(new Error("Worker timeout"));
          }, 15000);
          worker.onerror = (e) => {
            end();
            reject(Error(e.message));
          };
          worker.onmessage = ({ data }) => {
            end();
            if (data.error) reject(Error(data.error));
            else resolve(Array.from(data.after));
          };
          worker.postMessage({
            data: { size: [32, 32, 32], source: new Uint8Array(32768) },
            options: { action: "shader", color, indices: [color], code, args },
          });
        }),
      { code, args: shaderArguments(code).map((a) => a.value), color },
    );
    const diff = [];
    assert.equal(actual.length, 32768);
    for (const [n, value] of actual.entries()) {
      const x = n % 32,
        y = (n >> 5) % 32,
        z = n >> 10;
      const wanted = v.get(x, y, z);
      if (wanted !== value) diff.push([x, y, z, wanted, value]);
    }
    total += actual.length;
    differences += diff.length;
    console.log(
      JSON.stringify({
        name,
        native: v.count,
        web: actual.filter(Boolean).length,
        changed: diff.length,
        examples: diff.slice(0, 6),
      }),
    );
  }
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ total, differences, hardware: options.includes("--hardware") }));
  if (options.includes("--exact")) assert.equal(differences, 0);
} finally {
  for (const f of clean) await f();
}
