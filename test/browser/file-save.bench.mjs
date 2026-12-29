import test from "node:test";
import assert from "node:assert/strict";
import { editor } from "./launch.js";

test("VBOX encode and full recovery transaction, dense scenes", async (t) => {
  const { page, errors } = await editor(t);
  await page.waitForSelector("#layer-list .active");
  console.log("Chromium", page.context().browser().version());
  for (const n of [128, 256]) {
    const rows = await page.evaluate(async (n) => {
      const { VoxelVolume } = await import("/src/model/volume.ts");
      const { VoxelDocument } = await import("/src/model/document.ts");
      const { Project } = await import("/src/scene/project.ts");
      const { encodeWorkspace } = await import("/src/io/project.ts");
      const { saveBackup } = await import("/src/io/recovery.ts");
      const { captureWorkspace } = await import("/src/ui/document-save.ts");
      const volume = new VoxelVolume([n, n, n]);
      for (let z = 0; z < n; z++)
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) volume.set(x, y, z, 1);
      const scene = new Project(new VoxelDocument(volume)).doc.snapshot();
      const rows = [];
      for (const autosave of [false, true]) {
        const measure = async (method) => {
          const bytes = method === "before" ? encodeWorkspace(scene) : await captureWorkspace(scene)();
          if (autosave) await saveBackup({ id: "bench", name: "cube.vbox", date: Date.now(), bytes });
          return bytes;
        };
        const samples = { before: [], after: [] };
        let length;
        for (let i = 0; i < 4; i++) {
          let expected;
          for (const method in samples) {
            await new Promise((resolve) => setTimeout(resolve, 60));
            const start = performance.now();
            let last = start,
              gap = 0;
            const tick = () => {
              const time = performance.now();
              gap = Math.max(gap, time - last);
              last = time;
            };
            const timer = setInterval(tick, 4);
            const pending = measure(method);
            const sync = performance.now() - start;
            const bytes = await pending;
            tick();
            clearInterval(timer);
            if (i) samples[method].push({ total: last - start, gap, sync });
            if (method === "before") {
              expected = bytes;
              length = bytes.length;
            } else {
              if (bytes.length !== length) throw Error("Изменилась длина VBOX.");
              for (let j = 0; j < length; j++)
                if (bytes[j] !== expected[j]) throw Error("Изменился байт " + j);
            }
          }
        }
        for (const [method, values] of Object.entries(samples)) {
          const median = (key) =>
            Number(
              values
                .map((v) => v[key])
                .sort((a, b) => a - b)[1]
                .toFixed(1),
            );
          rows.push({
            n,
            autosave,
            method,
            length,
            sync: median("sync"),
            total: median("total"),
            gap: median("gap"),
          });
        }
      }
      return rows;
    }, n);
    console.table(rows);
  }
  assert.deepEqual(errors, []);
});
