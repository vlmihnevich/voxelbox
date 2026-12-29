// Supply local shader paths to test the runtime without distributing shaders.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { basename } from "node:path";
import { editor } from "./browser/launch.js";

const paths = process.argv.slice(2);
if (!paths.length) throw new Error("Укажите пути к шейдерам .txt.");
test("external voxel shaders in isolated WebGL 2 workers", async (t) => {
  const { page } = await editor(t);
  const failures = [];
  for (const file of paths) {
    const code = readFileSync(file, "utf-8");
    const result = await page.evaluate(async (code) => {
      const { shaderArguments } = await import("/src/editor/filters-shader.ts");
      const worker = new Worker("/src/editor/filters-worker.ts", { type: "module" });
      try {
        return await new Promise((resolve) => {
          const timer = setTimeout(() => resolve("Истекло время"), 15000);
          worker.onerror = (error) => resolve(error.message);
          worker.onmessage = ({ data }) => {
            clearTimeout(timer);
            resolve(data.error ?? data.after.reduce((n, c) => n + Number(c > 0), 0));
          };
          worker.postMessage({
            data: { size: [32, 32, 32], source: new Uint8Array(32 ** 3) },
            options: {
              action: "shader",
              color: 8,
              indices: [8, 10, 20],
              code,
              args: shaderArguments(code).map((arg) => arg.value),
            },
          });
        });
      } finally {
        worker.terminate();
      }
    }, code);
    console.log(basename(file), result);
    if (!Number.isInteger(result) || !result) failures.push(basename(file));
  }
  assert.deepEqual(failures, []);
});
