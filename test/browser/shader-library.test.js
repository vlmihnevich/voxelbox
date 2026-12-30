import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { editor } from "./launch.js";

const shader = `// arg : { name='Тон' var='tone' range='1 200' value='4' }
float map(vec3 v) {
  if (v.x < 1. && v.y < 1. && v.z < 1.) return tone + iIter;
  return voxel(v);
}`;
const file = (name, source) => ({ name, mimeType: "text/plain", buffer: Buffer.from(source) });
const names = (page) =>
  page.locator("#fx-local option").evaluateAll((list) => list.map((o) => o.value));
async function emptyScene(page) {
  await page.click("#file-button");
  await page.click("#new");
  await page.click("button[value=create]");
  await page.focus("#viewport");
}
async function open(t) {
  const { page, errors } = await editor(t);
  t.after(() => assert.deepEqual(errors, []));
  await emptyScene(page);
  await page.keyboard.press("c");
  await page.waitForSelector("#fx-dialog[open]");
  return page;
}
async function store(page, name, button = "#fx-store") {
  await page.click(button);
  await page.locator(".vb-dialog input").fill(name);
  await page.click(".vb-dialog [value=save]");
}
async function command(page, text) {
  const panel = page.locator("#command-console");
  const input = panel.locator("input");
  await input.fill(text);
  await input.press("Enter");
  await page.waitForFunction(() => !document.querySelector("#command-console form button").disabled);
  return panel.locator("[role=log] p").last().textContent();
}
async function download(page, selector) {
  const wait = page.waitForEvent("download");
  await page.click(selector);
  const dl = await wait;
  return readFile(await dl.path(), "utf8");
}

test("local imports and switching preserve drafts, reject a bad batch and require explicit replacement", async (t) => {
  const page = await open(t);
  const workers = [];
  page.on("worker", (worker) => workers.push(worker.url()));
  const draft = "float map(vec3 v){ return 23.; }";
  await page.fill("#fx-code", draft);
  await page.fill("#fx-passes", "5");
  const inert = "window.shaderExecuted = true; <img src=x onerror=alert(1)>";
  await page.setInputFiles("#fx-file", [file("Cloud.txt", shader), file("Cloud.glsl", inert)]);
  await page.waitForFunction(() => document.getElementById("fx-example").value === "Cloud");
  assert.deepEqual(await names(page), ["Cloud", "Cloud-2"]);
  assert.match(await page.textContent("#fx-library-log"), /Совпадений/);
  assert.equal(await page.inputValue("#fx-code"), shader);
  await page.fill("#fx-args input", "9");
  await page.selectOption("#fx-example", "Cloud-2");
  assert.equal(await page.inputValue("#fx-code"), inert);
  assert.equal(await page.evaluate(() => window.shaderExecuted), undefined);
  await page.selectOption("#fx-example", "wave");
  assert.equal(await page.inputValue("#fx-code"), draft);
  assert.equal(await page.inputValue("#fx-passes"), "5");
  await page.setInputFiles("#fx-file", [file("good.txt", shader), file("bad.txt", "x".repeat(65537))]);
  await page.waitForFunction(() =>
    document.querySelector("#fx-library-log").textContent.includes("64 КиБ"),
  );
  assert.deepEqual(await names(page), ["Cloud", "Cloud-2"]);
  assert.equal(await page.inputValue("#fx-code"), draft);
  await page.selectOption("#fx-example", "Cloud");
  assert.equal(await page.inputValue("#fx-args input"), "9");
  assert.ok(await page.isDisabled("#fx-delete"));
  await store(page, "Cloud-2");
  assert.match(await page.textContent("#fx-library-log"), /занято/);
  await store(page, "Cloud");
  await page.click(".vb-dialog [value=cancel]");
  assert.equal(await page.inputValue("#fx-args input"), "9");
  await page.click("#fx-reset");
  await page.click(".vb-dialog [value=reset]");
  assert.equal(await page.inputValue("#fx-args input"), "4");
  await page.fill("#fx-args input", "7");
  await store(page, "Cloud");
  await page.click(".vb-dialog [value=replace]");
  await store(page, "Окружение/Облако", "#fx-rename");
  assert.equal(await page.inputValue("#fx-example"), "Окружение/Облако");
  assert.equal(await page.inputValue("#fx-args input"), "7");
  assert.equal(await download(page, "#fx-save"), shader);
  await page.click("#fx-delete");
  await page.click(".vb-dialog [value=cancel]");
  assert.equal((await names(page)).length, 2);
  await page.click("#fx-delete");
  await page.click(".vb-dialog [value=delete]");
  assert.deepEqual(await names(page), ["Cloud-2"]);
  assert.equal(await page.inputValue("#fx-code"), draft);
  assert.equal(await page.textContent("#dirty"), "");
  assert.ok(await page.isDisabled("#undo"));
  assert.deepEqual(
    workers.filter((url) => url.includes("filters-worker")),
    [],
  );
});

test("a delayed directory import keeps a newer edit and separates files with matching leaf names", async (t) => {
  const page = await open(t);
  await page.evaluate((code) => {
    const input = document.getElementById("fx-directory");
    const data = new DataTransfer();
    for (let i = 0; i < 2; i++) data.items.add(new File([code], "ring.glsl"));
    input.files = data.files;
    [...input.files].forEach((file, i) => {
      Object.defineProperty(file, "webkitRelativePath", { value: "Set/" + i + "/ring.glsl" });
    });
    const first = input.files[0];
    const read = first.arrayBuffer.bind(first);
    first.arrayBuffer = () =>
      new Promise((resolve) => {
        window.resumeRead = () => resolve(read());
      });
    input.dispatchEvent(new Event("change"));
  }, shader);
  await page.fill("#fx-code", "// current work");
  await page.evaluate(() => window.resumeRead());
  await page.waitForFunction(() => !document.querySelector("#fx-folder").disabled);
  assert.equal(await page.inputValue("#fx-code"), "// current work");
  assert.deepEqual(await names(page), ["Set/0/ring", "Set/1/ring"]);
  await page.selectOption("#fx-example", "Set/1/ring");
  assert.equal(await page.inputValue("#fx-code"), shader);
  assert.equal(await page.textContent("#dirty"), "");
});

test("saved programs remain local across reload and execute through xs or live preview with one undo", async (t) => {
  const page = await open(t);
  const workers = [];
  page.on("worker", (worker) => workers.push(worker.url()));
  const selected = "Kit/Точки";
  await page.fill("#fx-code", shader);
  await page.fill("#fx-args input", "7");
  await page.fill("#fx-passes", "3");
  await store(page, selected);
  await page.fill("#fx-args input", "11");
  await store(page, "Второй набор/Точки");
  await page.click("#fx-close");
  await page.evaluate(() =>
    Object.defineProperty(window, "showSaveFilePicker", { value: undefined, configurable: true }),
  );
  const scene = await download(page, "#save");
  assert.ok(!scene.includes("float map") && !scene.includes(selected));
  const untrusted = JSON.parse(scene);
  untrusted.view.shaderLibrary = [
    { name: selected, code: "float map(vec3 v){return 25.;}", run: true },
  ];
  await page.reload();
  await page.setInputFiles("#input", file("blank.vbox", JSON.stringify(untrusted)));
  await page.waitForFunction(() => document.querySelector("#filename").textContent === "blank.vbox");
  await page.focus("#viewport");
  await page.keyboard.press("c");
  assert.equal(await page.inputValue("#fx-example"), "wave");
  await page.selectOption("#fx-example", selected);
  assert.equal(await page.inputValue("#fx-passes"), "3");
  assert.equal(await page.inputValue("#fx-args input"), "7");
  assert.equal(await page.inputValue("#fx-code"), shader);
  await page.fill("#fx-args input", "21");
  await page.click("#fx-close");
  assert.equal(await page.textContent("#count"), "0");
  assert.deepEqual(
    workers.filter((url) => url.includes("filters-worker")),
    [],
  );
  await page.focus("#viewport");
  await page.keyboard.press("F1");
  const field = page.locator("#command-console input");
  await field.fill("xs ki");
  await field.press("Tab");
  assert.equal(await field.inputValue(), "xs Kit/Точки ");
  for (const [line, index] of [
    ["xs kit/Точки", 9],
    ['xs "Второй набор/Точки"', 13],
    ["xs -n 2 Kit/Точки 35", 36],
    ["xs -n 1 custom", 21],
  ]) {
    assert.match(await command(page, line), /Применено/);
    assert.equal(await command(page, "info colors"), index + " × 1");
    await command(page, "undo");
    assert.equal(await page.textContent("#dirty"), "");
  }
  assert.match(await command(page, "xs Точки"), /не найден/);
  assert.match(await command(page, "xs ../Kit/Точки"), /не найден/);
  await field.press("Escape");
  await page.keyboard.press("c");
  await page.selectOption("#fx-example", "Второй набор/Точки");
  await page.click("#fx-live");
  await page.waitForFunction(() => !document.getElementById("shader-apply").disabled);
  assert.equal(await page.textContent("#count"), "0");
  await page.click("#shader-code");
  assert.equal(await page.inputValue("#fx-example"), "Второй набор/Точки");
  await page.click("#fx-live");
  await page.click("#shader-apply");
  assert.equal(await page.textContent("#count"), "1");
  await page.click("#undo");
  assert.equal(await page.textContent("#count"), "0");
  assert.ok(await page.isDisabled("#undo"));
});

test("unavailable browser storage keeps a labelled session library on small screens", async (t) => {
  const page = await open(t);
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("blocked", "SecurityError");
      },
    });
  });
  await page.reload();
  // With storage blocked the app starts in English. Select the language
  // used by this scenario through the same control as a visitor.
  assert.equal(await page.getAttribute("html","lang"),"en");
  await page.click("#language-toggle");
  await page.click('#language-menu button[lang="ru"]');
  await emptyScene(page);
  await page.keyboard.press("c");
  await page.fill("#fx-code", shader);
  const label = "Набор/" + "ДлинноеИмя".repeat(10);
  await store(page, label);
  // Without storage the saved language is unreadable, so the UI is in English.
  assert.equal(
    await page.textContent("#fx-storage"),
    await page.evaluate(() =>
      document.voxelboxTranslate("Хранилище недоступно. Библиотека работает до перезагрузки страницы."),
    ),
  );
  await page.selectOption("#fx-example", "shift");
  await page.selectOption("#fx-example", label);
  assert.equal(await page.inputValue("#fx-code"), shader);
  await page.fill("#fx-passes", "4");
  for (const width of [1280, 390, 320]) {
    await page.setViewportSize({ width, height: 720 });
    const modal = page.locator("#fx-dialog");
    assert.ok(await modal.evaluate((d) => d.scrollWidth <= d.clientWidth));
    if (process.env.SHADER_SCREENSHOT)
      await modal.screenshot({ path: process.env.SHADER_SCREENSHOT + "-" + width + ".png" });
  }
  await page.reload();
  await page.focus("#viewport");
  await page.keyboard.press("c");
  assert.deepEqual(await names(page), []);
});
