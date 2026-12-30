import { openMenu } from "./menubar.js";
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { editor } from "./launch.js";
import { VoxelDocument } from "../../src/model/document.ts";
import { VoxelVolume } from "../../src/model/volume.ts";
import { initialData } from "../../src/scene/graph.ts";
import { encodeWorkspace, decodeWorkspace } from "../../src/io/project.ts";

async function start(t) {
  const { page, errors } = await editor(t);
  t.after(() => assert.deepEqual(errors, []));
  const volume = new VoxelVolume([64, 64, 64]);
  for (let z = 0; z < 64; z++)
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) volume.set(x, y, z, 3);
  await page.setInputFiles("#input", {
    name: "Большой.vbox",
    mimeType: "application/octet-stream",
    buffer: Buffer.from(
      encodeWorkspace(initialData(new VoxelDocument(volume)), { layer: 0, color: 3 }),
    ),
  });
  await page.waitForFunction(() => document.querySelector("#filename").textContent === "Большой.vbox");
  await page.evaluate(() => {
    const jobs = (window.jobs = { started: 0, stopped: 0 });
    // Delay a real module worker's reply without changing its input or output.
    window.Worker = class extends Worker {
      constructor(url, options) {
        super(url, options);
        if (!url.pathname.endsWith("/save-worker.ts")) return;
        jobs.started++;
        jobs.type = options.type;
        this.saving = true;
        const hold = jobs.hold;
        jobs.hold = false;
        if (hold)
          this.addEventListener(
            "message",
            (event) => {
              event.stopImmediatePropagation();
              jobs.release = () => {
                delete jobs.release;
                this.dispatchEvent(new MessageEvent("message", { data: event.data }));
              };
            },
            { once: true },
          );
      }
      terminate() {
        if (this.saving) jobs.stopped++;
        super.terminate();
      }
    };
  });
  return page;
}
const hold = (page) =>
  page.evaluate(() => {
    window.jobs.hold = true;
  });
const held = (page) => page.waitForFunction(() => !!window.jobs.release);
const release = (page) => page.evaluate(() => window.jobs.release());
const idle = (page) => page.waitForFunction(() => !document.querySelector("#save").disabled);

test("picker runs in the click, save uses the captured edit and cancelled Save As retains the handle", async (t) => {
  const page = await start(t);
  await page.evaluate(() => {
    const button = document.querySelector("#save");
    const click = button.onclick;
    button.onclick = () => {
      window.inClick = true;
      const result = click();
      window.inClick = false;
      return result;
    };
    window.calls = 0;
    window.writes = [];
    window.showSaveFilePicker = ({ suggestedName }) => {
      window.calls++;
      if (window.calls === 2) throw new DOMException("Отмена", "AbortError");
      if (window.calls > 2) throw new DOMException("Нет активного жеста.", "SecurityError");
      window.picker = [window.inClick, navigator.userActivation.isActive, suggestedName];
      return new Promise(
        (resolve) =>
          (window.choose = () =>
            resolve({
              name: "Выбранный.vbox",
              createWritable: async () => ({
                write(bytes) {
                  const data = JSON.parse(new TextDecoder().decode(bytes));
                  window.writes.push([data.models[0].layers.length, data.view.layer]);
                },
                close() {},
              }),
            })),
      );
    };
  });
  await hold(page);
  await page.click("#save");
  assert.deepEqual(await page.evaluate(() => window.picker), [true, true, "Большой.vbox"]);
  await openMenu(page, "file");
  assert.equal(await page.isDisabled("#save-as"), true);
  await page.keyboard.press("Escape");
  await page.click("#add-layer");
  await page.evaluate(() => window.choose());
  await held(page);
  await page.click("#add-layer");
  assert.equal(await page.isDisabled("#save"), true);
  await release(page);
  await idle(page);
  assert.deepEqual(await page.evaluate(() => window.writes), [[1, 0]]);
  assert.equal(await page.textContent("#dirty"), "●");
  await page.click("#undo");
  await page.click("#undo");
  assert.equal(await page.textContent("#dirty"), "");
  await page.click("#redo");
  await page.click("#file-button");
  await page.click("#save-as");
  await idle(page);
  assert.equal(await page.textContent("#dirty"), "●");
  assert.equal(await page.textContent("#filename"), "Выбранный.vbox");
  await page.click("#file-button");
  await page.click("#save-as");
  await idle(page);
  assert.match(await page.textContent("#message"), /Нет активного жеста/);
  assert.equal(await page.textContent("#dirty"), "●");
  await page.click("#save");
  await idle(page);
  assert.equal(await page.evaluate(() => window.calls), 3);
  assert.deepEqual(await page.evaluate(() => window.writes), [
    [1, 0],
    [2, 1],
  ]);
  assert.equal(await page.textContent("#dirty"), "");
  assert.equal(await page.evaluate(() => window.jobs.type), "module");
});

test("an older autosave cannot overwrite a newer edit or a different session", async (t) => {
  const page = await start(t);
  await page.evaluate(async () => {
    const { backups } = await import("/src/io/recovery.ts");
    window.savedLayers = async () =>
      (await backups()).map(
        ({ bytes }) => JSON.parse(new TextDecoder().decode(bytes)).models[0].layers.length,
      );
  });
  await hold(page);
  await page.click("#add-layer");
  await held(page);
  await page.click("#add-layer");
  await page.evaluate(async () => {
    const until = performance.now() + 7000;
    while (performance.now() < until) {
      if ((await window.savedLayers())[0] === 3) return;
      await new Promise((resolve) => setTimeout(resolve, 75));
    }
    throw Error("Новая копия не записана в IndexedDB.");
  });
  await release(page);
  assert.deepEqual(await page.evaluate(() => window.savedLayers()), [3]);
  await hold(page);
  await page.click("#add-layer");
  await held(page);
  await page.click("#file-button");
  await page.click("#demo");
  await page.click('[data-example="Beacon"]');
  await page.click("button[value=discard]");
  await page.waitForFunction(() => document.querySelector("#filename").textContent === "Маяк.vbox");
  await release(page);
  assert.deepEqual(await page.evaluate(() => window.savedLayers()), [3]);
  assert.ok(await page.evaluate(() => window.jobs.started === window.jobs.stopped));
  assert.equal(await page.textContent("#dirty"), "");
});

test("library and download produce identical VBOX, autosave leaves a purged catalog entry deleted", async (t) => {
  const page = await start(t);
  await page.evaluate(() =>
    Object.defineProperty(window, "showSaveFilePicker", { value: undefined, configurable: true }),
  );
  const pending = page.waitForEvent("download");
  await page.click("#save");
  const bytes = await readFile(await (await pending).path());
  const { data, view } = decodeWorkspace(bytes);
  assert.equal(data.models.get("m1").visibleVolume.count, 64 ** 3);
  assert.deepEqual(Buffer.from(encodeWorkspace(data, view)), bytes);
  await page.click("#file-button");
  await page.click("#projects");
  await page.waitForSelector("#projects-dialog[open]:not([aria-busy])");
  await page.click("#pr-save");
  await page.click(".vb-dialog button[value=ok]");
  await page.waitForSelector("#pr-items img");
  const download = page.waitForEvent("download");
  await page.click("#pr-vbox");
  assert.deepEqual(await readFile(await (await download).path()), bytes);
  await page.click("#pr-close");
  assert.equal(await page.evaluate(() => window.jobs.started), 2);
  assert.equal(await page.evaluate(() => window.jobs.stopped), 2);
  await hold(page);
  await page.click("#add-layer");
  assert.equal(await page.textContent("#dirty"), "●");
  await held(page);
  await page.evaluate(async () => {
    const { listProjects, changeProject } = await import("/src/io/catalog.ts");
    const [item] = await listProjects();
    await changeProject(await changeProject(item, "trash"), "purge");
  });
  await release(page);
  const state = await page.evaluate(async () => {
    const { listProjects } = await import("/src/io/catalog.ts");
    const { backups } = await import("/src/io/recovery.ts");
    const until = performance.now() + 7000;
    while (performance.now() < until) {
      const [copy] = await backups();
      if (copy)
        return [
          (await listProjects()).length,
          JSON.parse(new TextDecoder().decode(copy.bytes)).models[0].layers.length,
        ];
      await new Promise((resolve) => setTimeout(resolve, 75));
    }
    throw Error("Автокопия не записана.");
  });
  assert.deepEqual(state, [0, 2]);
  await page.click("#undo");
  assert.equal(await page.textContent("#dirty"), "");
});

test("a damaged recovery record is skipped, and only a fully damaged store reports an error", async (t) => {
  const page = await start(t);
  const result = await page.evaluate(async () => {
    const { backups, saveBackup } = await import("/src/io/recovery.ts");
    const put = (record) =>
      new Promise((resolve, reject) => {
        const request = indexedDB.open("voxelbox.recovery", 1);
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result,
            tx = db.transaction("projects", "readwrite");
          tx.objectStore("projects").put(record);
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
          tx.onabort = () => reject(tx.error);
        };
      });
    const empty = await backups();
    await put({ id: "1-bad", name: "bad.vbox", date: 1 });
    const error = await backups().catch((e) => e.message);
    const bytes = new Uint8Array([1]);
    await saveBackup({ id: "2-old", name: "old.vbox", date: 2, bytes });
    await saveBackup({ id: "3-new", name: "new.vbox", date: 3, bytes });
    return { empty, error, names: (await backups()).map(({ name }) => name) };
  });
  assert.deepEqual(result, {
    empty: [],
    error: "Повреждены данные резервной копии.",
    names: ["new.vbox", "old.vbox"],
  });
});
