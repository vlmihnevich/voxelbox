import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { editor } from "./launch.js";
import { VoxelDocument, layer } from "../../src/model/document.ts";
import { VoxelVolume } from "../../src/model/volume.ts";
import { initialData } from "../../src/scene/graph.ts";
import { encodeWorkspace, decodeWorkspace } from "../../src/io/project.ts";
import { encodeSceneVox, decodeSceneVox } from "../../src/io/vox-scene.ts";

const ready = "#projects-dialog[open]:not([aria-busy])";
const options = "#pr-items [role=option]";
async function start(t, viewport) {
  const { page, errors } = await editor(t, viewport);
  t.after(() => assert.deepEqual(errors, []));
  return page;
}
async function show(page) {
  await page.click("#file-button");
  await page.click("#projects");
  await page.waitForSelector(ready);
}
async function click(page, id) {
  await page.click(id);
  await page.waitForSelector(ready);
}
async function name(page, text) {
  await page.getByLabel("Название проекта").fill(text);
  await click(page, ".vb-dialog button[value=ok]");
}
async function download(page, id) {
  const pending = page.waitForEvent("download");
  await click(page, id);
  const file = await pending;
  return { name: file.suggestedFilename(), bytes: await readFile(await file.path()) };
}
function fixture() {
  const model = new VoxelDocument(new VoxelVolume([7, 8, 9]));
  model.layers[0].volume.set(1, 2, 3, 231);
  const upper = layer("Запас", new VoxelVolume(model.size));
  upper.volume.set(4, 4, 4, 8);
  upper.visible = false;
  upper.locked = true;
  model.layers.push(upper);
  model.materials = { 231: { type: "metal", metalness: 0.8 } };
  const scene = initialData(model);
  const camera = {
    target: [0, 0, 4],
    yaw: -0.92,
    pitch: 0.5,
    roll: 0,
    extent: 12,
    zoom: 1.1,
    projection: "perspective",
    fov: 48,
  };
  const data = encodeWorkspace(scene, {
    frame: 14,
    color: 231,
    id: "n1",
    layer: 1,
    mode: "world",
    camera,
  });
  return { scene, bytes: Buffer.from(data) };
}

test("library snapshots preserve editor history, previous versions, soft delete, duplicate names and keyboard navigation", async (t) => {
  const page = await start(t);
  await page.click("#add-layer");
  const layers = await page.locator(".layer-row").count();
  await show(page);
  await page.waitForSelector("#pr-empty img");
  await page.click("#pr-save");
  await name(page, "Остров");
  await page.waitForSelector("#pr-items img");
  assert.equal(await page.textContent("#dirty"), "●");
  await page.click("#pr-new");
  await page.getByLabel("Размер X", { exact: true }).and(page.locator(".vb-dialog input")).fill("17");
  await name(page, "Корабль");
  assert.match(await page.textContent("#pr-info"), /17 × 32 × 32/);
  await page.click("#pr-update");
  await click(page, ".vb-dialog button[value=cancel]");
  assert.equal(await page.isVisible("#pr-previous"), false);
  await page.click("#pr-update");
  await click(page, ".vb-dialog button[value=replace]");
  await page.click("#pr-update");
  await click(page, ".vb-dialog button[value=replace]");
  assert.match(await page.textContent("#pr-message"), /Изменений нет/);
  await click(page, "#pr-previous");
  assert.match(await page.textContent("#pr-info"), /17 × 32 × 32/);
  await page.locator(options + '[aria-selected="true"]').focus();
  await page.keyboard.press("F2");
  await name(page, "Остров");
  assert.match(await page.textContent("#pr-message"), /уже занято/);
  await page.click("#pr-rename");
  await name(page, "Море");
  await click(page, "#pr-copy");
  assert.equal(await page.textContent("#pr-name"), "Море — копия");
  await page.fill("#pr-query", "МоРЕ");
  assert.equal(await page.locator(options).count(), 2);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("End");
  await page.keyboard.press("Delete");
  await page.waitForSelector(ready);
  assert.equal(await page.locator(options).count(), 1);
  await click(page, '[data-page="trash"]');
  assert.equal(await page.textContent("#pr-name"), "Море");
  await click(page, "#pr-restore");
  await page.reload();
  await show(page);
  assert.equal(await page.locator(options).count(), 4);
  await click(page, "#pr-trash");
  await click(page, '[data-page="trash"]');
  await page.click("#pr-purge");
  await click(page, ".vb-dialog button[value=cancel]");
  assert.equal(await page.locator(options).count(), 1);
  await page.click("#pr-purge");
  await click(page, ".vb-dialog button[value=delete]");
  assert.equal(await page.locator(options).count(), 0);
  await click(page, '[data-page="all"]');
  await page.locator(options).filter({ hasText: "Корабль" }).dblclick();
  await page.waitForSelector("#projects-dialog", { state: "hidden" });
  assert.equal(await page.textContent("#filename"), "Корабль.vbox");
  assert.equal(await page.locator(".layer-row").count(), layers);
  assert.equal(await page.isDisabled("#undo"), true);
  await show(page);
  await click(page, '[data-page="recent"]');
  assert.equal(await page.locator(options).count(), 1);
  assert.equal(await page.textContent("#pr-name"), "Корабль");
});

test("import, drop, VBOX and VOX download preserve source data, cancel and failed Save As keep unsaved work", async (t) => {
  const page = await start(t);
  const { scene, bytes } = fixture();
  const file = (name, buffer) => ({ name, mimeType: "application/octet-stream", buffer });
  await page.click("#add-layer");
  const layers = await page.locator(".layer-row").count();
  await show(page);
  await page.evaluate(() => {
    const original = File.prototype.arrayBuffer;
    File.prototype.arrayBuffer = async function () {
      File.prototype.arrayBuffer = original;
      await new Promise((resolve) => {
        window.finishImport = resolve;
      });
      return original.call(this);
    };
  });
  await page.setInputFiles("#pr-input", [file("Старт.vbox", bytes), file("Пропуск.vbox", bytes)]);
  await page.click("#pr-stop");
  await page.evaluate(() => window.finishImport());
  await page.waitForSelector(ready);
  assert.equal(await page.locator(options).count(), 1);
  assert.match(await page.textContent("#pr-message"), /остановлен.*1 из 2/);
  await page.setInputFiles("#pr-input", [
    file("Арка.vbox", bytes),
    file("сломанный.vbox", Buffer.from("invalid")),
    file("Арка.VOX", Buffer.from(encodeSceneVox(scene))),
  ]);
  await page.waitForSelector(ready);
  assert.match(await page.textContent("#pr-message"), /2 из 3.*сломанный/);
  assert.equal(await page.textContent("#pr-name"), "Арка (2)");
  const vox = await download(page, "#pr-vox");
  assert.equal(vox.name, "Арка (2).vox");
  assert.equal(decodeSceneVox(vox.bytes).data.models.get("m1").visibleVolume.get(1, 2, 3), 231);
  await page.evaluate(
    (buffer) => {
      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(new File([Uint8Array.from(buffer)], "Мост.vbox"));
      document
        .querySelector("#pr-content")
        .dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer }));
    },
    [...bytes],
  );
  await page.waitForSelector(ready);
  assert.equal(await page.textContent("#pr-name"), "Мост");
  assert.equal(await page.textContent("#filename"), "Маяк.vbox");
  const exported = await download(page, "#pr-vbox");
  assert.equal(exported.name, "Мост.vbox");
  assert.deepEqual(exported.bytes, bytes);
  await page.click("#pr-open");
  await click(page, ".vb-dialog button[value=cancel]");
  assert.equal(await page.textContent("#dirty"), "●");
  await page.evaluate(() =>
    Object.defineProperty(window, "showSaveFilePicker", {
      value: async () => {
        throw new DOMException("Отменено", "AbortError");
      },
    }),
  );
  await page.click("#pr-open");
  await click(page, ".vb-dialog button[value=save]");
  assert.equal(await page.locator(".layer-row").count(), layers);
  assert.equal(await page.textContent("#dirty"), "●");
  await click(page, '[data-page="recent"]');
  assert.equal(await page.locator(options).count(), 0);
  await click(page, '[data-page="all"]');
  await page.locator(options).filter({ hasText: "Мост" }).click();
  await page.click("#pr-open");
  await page.click(".vb-dialog button[value=discard]");
  await page.waitForSelector("#projects-dialog", { state: "hidden" });
  assert.equal(await page.textContent("#filename"), "Мост.vbox");
  assert.equal(await page.getAttribute("body", "data-mode"), "world");
  assert.equal(await page.textContent("#dirty"), "");
  assert.equal(await page.inputValue("#fov"), "48");
  assert.equal(await page.inputValue("#zoom-value"), "1.1");
  await page.click("#timeline-toggle");
  assert.equal(await page.inputValue("#frame-current"), "14");
});

test("shortcut and recovery copies stay separate, backup opens unsaved, dense lists fit multiple screens", async (t) => {
  const page = await start(t);
  await page.keyboard.press("Control+Shift+p");
  await page.waitForFunction(() =>
    document.getElementById("message").textContent.includes("Копия в библиотеке"),
  );
  const { bytes } = fixture();
  await page.evaluate(
    async (array) => {
      const { saveBackup } = await import("/src/io/recovery.ts");
      const { saveProject } = await import("/src/io/catalog.ts");
      const bytes = Uint8Array.from(array);
      for (let i = 1; i <= 7; i++)
        await saveBackup({ id: "session" + i, name: "Дубль " + i + ".vbox", date: i, bytes });
      for (let i = 0; i < 108; i++)
        await saveProject("Вариант " + i, { bytes, preview: "", size: [7, 8, 9], models: 1 });
    },
    [...bytes],
  );
  await show(page);
  assert.equal(await page.locator(options).count(), 49);
  assert.equal(await page.textContent("#pr-count"), "61–109 / 109");
  await page.waitForSelector("#pr-items img");
  assert.ok((await page.locator("#pr-items span:empty").count()) > 0);
  await click(page, "#pr-back");
  assert.equal(await page.locator(options).count(), 60);
  await page.keyboard.press("End");
  assert.equal(await page.textContent("#pr-name"), "Маяк — копия");
  await page.keyboard.press("Home");
  assert.equal(await page.textContent("#pr-count"), "1–60 / 109");
  for (const [width, height] of [
    [320, 640],
    [390, 844],
    [680, 360],
    [620, 550],
    [864, 590],
    [1280, 800],
  ]) {
    await page.setViewportSize({ width, height });
    const bounds = await page
      .locator(ready)
      .evaluate((el) => [el.scrollWidth - el.clientWidth, el.scrollHeight - el.clientHeight]);
    assert.deepEqual(bounds, [0, 0], width + "×" + height);
  }
  await page.fill("#pr-query", "Вариант 0");
  assert.equal(await page.locator(options).count(), 1);
  assert.equal(await page.isVisible("#pr-next"), false);
  await click(page, '[data-page="backup"]');
  assert.equal(await page.locator(options).count(), 6);
  assert.equal(await page.textContent("#pr-name"), "Дубль 7");
  await click(page, "#pr-keep");
  assert.equal(await page.textContent("#pr-count"), "1–60 / 110");
  const saved = decodeWorkspace((await download(page, "#pr-vbox")).bytes);
  assert.equal(saved.view.frame, 14);
  assert.equal(saved.data.models.get("m1").layers[1].locked, true);
  await click(page, '[data-page="backup"]');
  await page.click("#pr-open");
  await page.waitForSelector("#projects-dialog", { state: "hidden" });
  assert.equal(await page.textContent("#dirty"), "●");
  assert.equal(await page.textContent("#filename"), "Дубль 7 — копия.vbox");
});

test("a blocked library reports the failure and still allows saving an external VBOX file", async (t) => {
  const page = await start(t);
  await page.evaluate(() => {
    Object.defineProperty(window, "indexedDB", {
      configurable: true,
      get() {
        throw new DOMException("Access denied", "SecurityError");
      },
    });
    Object.defineProperty(window, "showSaveFilePicker", { value: undefined, configurable: true });
  });
  await show(page);
  assert.match(await page.textContent("#pr-message"), /запретил локальное хранилище/);
  await page.keyboard.press("Escape");
  await page.waitForSelector("#projects-dialog", { state: "hidden" });
  const pending = page.waitForEvent("download");
  await page.click("#save");
  const saved = decodeWorkspace(await readFile(await (await pending).path()));
  assert.ok(saved.data.models.get("m1").visibleVolume.count > 0);
});

test("IndexedDB rolls back failed snapshots, resolves concurrent names and rejects stale changes in another tab", async (t) => {
  const page = await start(t);
  const popup = page.waitForEvent("popup");
  await page.evaluate(() => {
    window.open(location.href);
  });
  const other = await popup;
  await other.waitForLoadState();
  const insert = (p) =>
    p.evaluate(async () => {
      const { saveProject } = await import("/src/io/catalog.ts");
      return saveProject("Вид", { bytes: new Uint8Array([3]), preview: "thumbnail" });
    });
  const items = await Promise.all([insert(page), insert(other)]);
  assert.deepEqual(items.map((it) => it.name).sort(), ["Вид", "Вид (2)"]);
  const first = items.find((it) => it.name === "Вид");
  await page.evaluate(async (item) => {
    const { saveProject } = await import("/src/io/catalog.ts");
    await saveProject(item.name, { bytes: new Uint8Array([4]), preview: "fresh" }, item);
  }, first);
  const result = await other.evaluate(async (stale) => {
    const { listProjects, saveProject, changeProject, readPreview, readProject } =
      await import("/src/io/catalog.ts");
    const failures = [];
    try {
      await changeProject(stale, "trash");
    } catch (e) {
      failures.push(e.message);
    }
    const item = (await listProjects()).find((it) => it.id === stale.id);
    try {
      await saveProject(item.name, { bytes: new Uint8Array([5]), preview: () => {} }, item);
    } catch (e) {
      failures.push(e.name);
    }
    const before = [
      ...(await readProject(item)),
      ...(await readProject(item, true)),
      await readPreview(item.id),
    ];
    const trash = await changeProject(item, "trash");
    await saveProject(item.name, { bytes: new Uint8Array([6]), preview: "" });
    const restored = await changeProject(trash, "restore");
    try {
      await changeProject(trash, "purge");
    } catch (e) {
      failures.push(e.message);
    }
    return { failures, before, name: restored.name, after: [...(await readProject(restored))] };
  }, first);
  assert.deepEqual(result.before, [4, 3, "fresh"]);
  assert.deepEqual(result.after, [4]);
  assert.equal(result.name, "Вид (3)");
  assert.equal(result.failures.length, 3);
  assert.match(result.failures[0], /другом окне/);
  assert.equal(result.failures[1], "DataCloneError");
  assert.match(result.failures[2], /другом окне/);
});
