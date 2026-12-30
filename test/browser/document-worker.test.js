import test from "node:test";
import assert from "node:assert/strict";
import { editor } from "./launch.js";
import { VoxelDocument, layer } from "../../src/model/document.ts";
import { VoxelVolume } from "../../src/model/volume.ts";
import { initialData } from "../../src/scene/graph.ts";
import { encodeWorkspace } from "../../src/io/project.ts";
import { encodeSceneVox } from "../../src/io/vox-scene.ts";

const file = (name, bytes) => ({
  name,
  buffer: Buffer.from(bytes),
  mimeType: "application/octet-stream",
});
const title = (page, name) =>
  page.waitForFunction((name) => document.querySelector("#filename").textContent === name, name);
const idle = (page) => page.waitForSelector("#document-progress", { state: "detached" });
const catalog = "#projects-dialog[open]:not([aria-busy])";

function fixture() {
  const volume = new VoxelVolume([80, 80, 80]);
  for (let z = 0; z < 80; z++)
    for (let y = 0; y < 80; y++) for (let x = 0; x < 80; x++) volume.set(x, y, z, 3);
  const doc = new VoxelDocument(volume);
  doc.layers.push({ ...layer("Запас", new VoxelVolume(doc.size)), visible: false, locked: true });
  const data = initialData(doc);
  data.render = { samples: 40 };
  return data;
}

async function start(t) {
  const { page, errors } = await editor(t);
  t.after(() => assert.deepEqual(errors, []));
  // Delay delivery of a real worker reply, independent of the speed of the
  // machine. The actual module still parses and transfers the entire input.
  await page.evaluate(() => {
    const jobs = (window.jobs = { started: 0, terminated: 0 });
    window.Worker = class extends Worker {
      constructor(url, options) {
        if (jobs.denied && url.pathname?.endsWith("/document-worker.ts"))
          throw new DOMException("Запуск рабочего потока запрещён.", "SecurityError");
        super(url, options);
        this.opening = url.pathname?.endsWith("/document-worker.ts");
        if (!this.opening) return;
        jobs.started++;
        jobs.type = options.type;
        this.addEventListener("message", (event) => {
          if (!jobs.hold || !event.data.result) return;
          event.stopImmediatePropagation();
          jobs.release = () => {
            jobs.hold = false;
            jobs.release = null;
            this.dispatchEvent(new MessageEvent("message", { data: event.data }));
          };
        });
      }
      terminate() {
        if (this.opening) jobs.terminated++;
        super.terminate();
      }
    };
  });
  return page;
}

async function hold(page, open) {
  await page.evaluate(() => {
    window.jobs.hold = true;
  });
  await open();
  await page.waitForFunction(() => !!window.jobs.release);
  assert.match(await page.textContent("#document-progress h2"), /Проверка данных/);
}
const release = (page) => page.evaluate(() => window.jobs.release());

test("large VOX and VBOX use a module worker, retain warnings, allow cancellation and protect edits", async (t) => {
  const page = await start(t);
  const data = fixture();
  const large = file("большой.vbox", encodeWorkspace(data, { layer: 0, color: 3 }));
  const vox = file("куб.VOX", encodeSceneVox(data));
  const input = (f) => page.setInputFiles("#input", f);
  await input(file("малый.vbox", encodeWorkspace(initialData(new VoxelDocument()))));
  await title(page, "малый.vbox");
  assert.equal(await page.evaluate(() => window.jobs.started), 0);
  await page.click("#add-layer");
  await page.evaluate(() => {
    window.jobs.denied = true;
  });
  await input(large);
  await page.waitForFunction(() => document.querySelector("#message").textContent.includes("запрещён"));
  await idle(page);
  assert.equal(await page.textContent("#filename"), "малый.vbox");
  assert.equal(await page.textContent("#dirty"), "●");
  await page.evaluate(() => {
    window.jobs.denied = false;
  });
  await hold(page, () => input(large));
  await page.keyboard.press("Escape");
  await idle(page);
  await release(page);
  assert.equal(await page.evaluate(() => window.jobs.terminated), 1);
  assert.equal(await page.textContent("#dirty"), "●");
  assert.equal(await page.locator(".layer-row").count(), 2);
  const corrupt = Buffer.alloc(600000);
  corrupt.write("VOX ");
  await input(file("broken.vox", corrupt));
  await page.waitForFunction(() => document.querySelector("#message").textContent.includes("VOX."));
  assert.equal(await page.textContent("#filename"), "малый.vbox");
  assert.equal(await page.locator("dialog[open]").count(), 0);
  await page.click("#undo");
  assert.equal(await page.textContent("#dirty"), "");
  await hold(page, () => input(large));
  await page.click("#add-layer");
  await page.click("#undo");
  await release(page);
  await idle(page);
  assert.match(await page.textContent("#message"), /Проект изменился/);
  assert.equal(await page.isEnabled("#redo"), true);
  await hold(page, () => input(large));
  await page.click("#file-button");
  await page.click("#demo");
  await page.click('[data-example="Beacon"]');
  await title(page, "Маяк.vbox");
  await release(page);
  await idle(page);
  assert.equal(await page.textContent("#filename"), "Маяк.vbox");
  await input(large);
  await title(page, "большой.vbox");
  assert.equal(await page.locator(".layer-row").count(), 2);
  assert.equal((await page.textContent("#count")).replace(/\s/g, ""), "512000");
  await page.click("#add-layer");
  await input(vox);
  await page.click("button[value=open]");
  await page.click("button[value=cancel]");
  assert.equal(await page.textContent("#filename"), "большой.vbox");
  assert.equal(await page.textContent("#dirty"), "●");
  await page.click("#undo");
  await input(vox);
  await page.click("button[value=open]");
  await title(page, "куб.vbox");
  assert.equal(await page.locator(".layer-row").count(), 1);
  assert.equal((await page.textContent("#count")).replace(/\s/g, ""), "512000");
  const jobs = await page.evaluate(() => window.jobs);
  assert.equal(jobs.type, "module");
  assert.equal(jobs.terminated, jobs.started);
});

test("catalog rechecks revision before replacement and a cancelled recovery can reuse its bytes", async (t) => {
  const page = await start(t);
  await page.evaluate(async () => {
    const { saveProject } = await import("/src/io/catalog.ts");
    const { saveBackup } = await import("/src/io/recovery.ts");
    const { encodeProject } = await import("/src/io/project.ts");
    const { VoxelDocument } = await import("/src/model/document.ts");
    const bytes = new Uint8Array(512 * 1024).fill(32);
    bytes.set(encodeProject(new VoxelDocument()));
    window.item = await saveProject("Версия", { bytes, preview: "", size: [32, 32, 32], models: 1 });
    await saveBackup({ id: "backup", name: "Авто.vbox", date: 7, bytes });
  });
  await page.click("#file-button");
  await page.click("#projects");
  await page.waitForSelector(catalog);
  const open = () => page.click("#pr-open");
  await hold(page, open);
  await page.evaluate(async () => {
    const { changeProject } = await import("/src/io/catalog.ts");
    await changeProject(window.item, "rename", "Новое имя");
  });
  await release(page);
  await page.waitForSelector(catalog);
  assert.match(await page.textContent("#pr-message"), /другом окне/);
  assert.equal(await page.textContent("#filename"), "Маяк.vbox");
  await page.click('[data-page="backup"]');
  await page.waitForSelector(catalog);
  await hold(page, open);
  await page.click("#document-progress button");
  await page.waitForSelector(catalog);
  await release(page);
  assert.match(await page.textContent("#pr-message"), /отменено/);
  await open();
  await title(page, "Авто — копия.vbox");
  assert.equal(await page.textContent("#dirty"), "●");
  assert.equal(await page.isDisabled("#undo"), true);
});

if (process.env.VOXELBOX_FILE_BENCH)
  test("dense file benchmark", async (t) => {
    const { page, errors } = await editor(t);
    await page.waitForSelector("#layer-list .active");
    console.log(page.context().browser().version());
    for (const n of [128, 256]) {
      const results = await page.evaluate(async (n) => {
        const { VoxelVolume } = await import("/src/model/volume.ts");
        const { VoxelDocument } = await import("/src/model/document.ts");
        const { Project } = await import("/src/scene/project.ts");
        const { encodeSceneVox } = await import("/src/io/vox-scene.ts");
        const { encodeWorkspace } = await import("/src/io/project.ts");
        const { decodeDocument } = await import("/src/io/document-transfer.ts");
        const { readDocument } = await import("/src/ui/document-open.ts");
        const volume = new VoxelVolume([n, n, n]);
        for (let z = 0; z < n; z++)
          for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) volume.set(x, y, z, 1);
        const scene = new Project(new VoxelDocument(volume)).doc.snapshot();
        const rows = [];
        for (const [format, encode] of [
          ["vox", encodeSceneVox],
          ["vbox", encodeWorkspace],
        ]) {
          const input = new File([encode(scene)], "Куб." + format);
          const samples = { main: [], worker: [] };
          for (let i = 0; i < 4; i++) {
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
              const result =
                method === "worker"
                  ? await readDocument(input, format)
                  : decodeDocument(new Uint8Array(await input.arrayBuffer()), format);
              const project = new Project(result.data);
              if (project.active.doc.visibleVolume.count !== n ** 3)
                throw Error("Неверное число вокселей.");
              tick();
              clearInterval(timer);
              if (i) samples[method].push({ total: last - start, gap });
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
              format,
              method,
              bytes: input.size,
              total: median("total"),
              gap: median("gap"),
            });
          }
        }
        return rows;
      }, n);
      console.table(results);
    }
    assert.deepEqual(errors, []);
  });
