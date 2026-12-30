import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { gallery } from "../../src/scene/examples.ts";
import { examples } from "../../src/model/examples/index.ts";
import { decodeWorkspace } from "../../src/io/project.ts";
import { editor } from "./launch.js";
import { openMenu } from "./menubar.js";

async function setup(t) {
  const { page, errors } = await editor(t, {
    width: 1280,
    height: 720,
    hardware: process.env.VOXELBOX_METAL === "1",
  });
  page.setDefaultTimeout(30000);
  t.after(() => assert.deepEqual(errors, []));
  await page.waitForSelector(".layer-row.active");
  return page;
}

async function browse(page) {
  await openMenu(page, "file");
  await page.getByRole("menuitem", { name: "Примеры…" }).click();
  await page.waitForSelector("#example-gallery[open] .examples-grid button");
}
const pick = (page, id) => page.locator('[data-example="' + id + '"]');
const title = (page, name) =>
  page.waitForFunction((n) => document.getElementById("filename").textContent === n, name + ".vbox");

test("the gallery is lazy, reflows with its keyboard grid and keeps every caption visible", async (t) => {
  const p = await setup(t);
  assert.ok(!p.workers().some((w) => w.url().endsWith("example-worker.ts")));
  assert.ok(
    await p.evaluate(
      () => !performance.getEntriesByType("resource").some((e) => e.name.includes("examples/")),
    ),
  );
  await browse(p);
  assert.equal(await p.locator("[data-example]").count(), gallery.length);
  assert.ok(p.workers().some((w) => w.url().endsWith("example-worker.ts")));
  await p.evaluate(() => document.fonts.ready);
  await p.locator(".example-cover").evaluateAll((els) =>
    Promise.all(
      els.map(async (el) => {
        const img = new Image();
        img.src = getComputedStyle(el).backgroundImage.slice(5, -2);
        await img.decode();
        if (img.naturalWidth !== 512 || img.naturalHeight !== 768) throw Error(img.src);
      }),
    ),
  );
  assert.equal(await p.evaluate(() => document.activeElement.dataset.example), "Highlands");
  for (const [width, height, secondRow] of [
    [1280, 720, "Caldera"],
    [800, 600, "Caldera"],
    [680, 568, "Falls"],
    [390, 844, "Falls"],
    [320, 568, "Falls"],
  ]) {
    await p.setViewportSize({ width, height });
    const fits = await p.locator("#example-gallery").evaluate((d) => {
      const grid = d.querySelector(".examples-grid");
      const rect = d.getBoundingClientRect();
      return (
        rect.x >= 0 &&
        rect.y >= 0 &&
        rect.right <= innerWidth + 1 &&
        rect.bottom <= innerHeight + 1 &&
        grid.scrollWidth <= grid.clientWidth + 1 &&
        [...grid.children].every((tile) => {
          const title = tile.querySelector(".example-caption").getBoundingClientRect();
          const img = tile.querySelector(".example-cover").getBoundingClientRect();
          return (
            (tile.classList.contains("example-world")
              ? title.left >= img.right - 1
              : title.top >= img.bottom - 1) &&
            title.bottom <= tile.getBoundingClientRect().bottom + 1 &&
            title.height > 13 &&
            tile.scrollWidth <= tile.clientWidth + 1
          );
        })
      );
    });
    assert.ok(fits, "gallery clips a title at " + width);
    await pick(p, "Guardian").press("ArrowDown");
    assert.equal(await p.evaluate(() => document.activeElement.dataset.example), secondRow);
    await p.keyboard.press("End");
    assert.equal(await p.evaluate(() => document.activeElement.dataset.example), "Harbor");
    await p.keyboard.press("Home");
  }
  await p.keyboard.press("Escape");
  await p.waitForSelector("#example-gallery", { state: "detached" });
  assert.ok(await p.evaluate(() => document.activeElement.id === "file-button"));
  assert.equal(await p.textContent("#dirty"), "");
  assert.ok(await p.isDisabled("#undo"));
  await p.goto(p.url() + "#examples");
  await pick(p, "Shipyard").waitFor();
  await p.keyboard.press("Escape");
  await p.waitForSelector("#example-gallery", { state: "detached" });
  await title(p, "Маяк");
});

test("each scene opens on the chosen camera and has an editable part with reversible visibility", async (t) => {
  const p = await setup(t);
  for (const ex of examples) {
    await browse(p);
    await p.getByRole("button", { name: "Крупный план" }).click();
    await pick(p, ex.id).click();
    await title(p, ex.name);
    assert.equal(await p.textContent("#dirty"), "");
    assert.ok(await p.isDisabled("#undo"));
    assert.equal(await p.textContent(".layer-row.active .name"), ex.layer);
    assert.equal(Number(await p.inputValue("#index")), ex.color);
    assert.equal(await p.inputValue("#zoom-value"), String(ex.detail.zoom));
    await p.focus("#viewport");
    await p.keyboard.press("8");
    await p.waitForFunction(
      (zoom) => Number(document.getElementById("zoom-value").value) === zoom,
      ex.view.zoom,
    );
    const count = await p.textContent("#count");
    await p.click(".layer-row.active .eye");
    assert.equal(await p.textContent("#dirty"), "●");
    assert.notEqual(await p.textContent("#count"), count);
    await p.click("#undo");
    assert.equal(await p.textContent("#count"), count);
    assert.equal(await p.textContent("#dirty"), "");
  }
  await browse(p);
  await pick(p, "Harbor").click();
  await title(p, "Бухта");
  assert.equal(await p.getAttribute("body", "data-mode"), "world");
  await p.click('#modes [data-mode="render"]');
  await p.waitForFunction(() => Number(document.querySelector("#render-panel").dataset.samples) > 0);
  await browse(p);
  await pick(p, "Beacon").click();
  await title(p, "Маяк");
  assert.equal(await p.getAttribute("body", "data-mode"), "model");
  assert.equal(await p.locator(".layer-row").count(), 7);
});

test("Escape cancels an in-flight example and opening a fresh copy respects unsaved changes", async (t) => {
  const p = await setup(t);
  await p.click("#add-layer");
  await p.evaluate(() => {
    const job = (window.exampleJob = { terminated: 0, hold: true });
    window.Worker = class extends Worker {
      constructor(url, options) {
        super(url, options);
        this.example = url.pathname.endsWith("/example-worker.ts");
        if (!this.example) return;
        this.addEventListener("message", (e) => {
          if (!job.hold || !e.data.result) return;
          e.stopImmediatePropagation();
          job.release = () => {
            job.hold = false;
            this.dispatchEvent(new MessageEvent("message", { data: e.data }));
          };
        });
      }
      terminate() {
        if (this.example) job.terminated++;
        super.terminate();
      }
    };
  });
  await browse(p);
  await pick(p, "Obelisk").click();
  await p.waitForFunction(() => !!window.exampleJob.release);
  await p.keyboard.press("Escape");
  await p.waitForSelector("#example-gallery", { state: "detached" });
  await p.evaluate(() => window.exampleJob.release());
  assert.equal(await p.evaluate(() => window.exampleJob.terminated), 1);
  assert.equal(await p.locator("dialog[open]").count(), 0);
  assert.equal(await p.textContent("#dirty"), "●");
  await browse(p);
  await pick(p, "Obelisk").click();
  await p.click('dialog.vb-dialog button[value="cancel"]');
  await title(p, "Маяк");
  assert.equal(await p.locator(".layer-row").count(), 8);
  await browse(p);
  await pick(p, "Shipyard").click();
  await p.click('dialog.vb-dialog button[value="discard"]');
  await title(p, "Орбитальная верфь");
  await p.click("#add-layer");
  await p.evaluate(() =>
    Object.defineProperty(window, "showSaveFilePicker", { value: undefined, configurable: true }),
  );
  const download = p.waitForEvent("download");
  await p.click("#save");
  const saved = await download;
  assert.equal(saved.suggestedFilename(), "Орбитальная верфь.vbox");
  const { data } = decodeWorkspace(await readFile(await saved.path()));
  assert.equal(data.models.get("m1").layers.length, 11);
  await browse(p);
  await pick(p, "Shipyard").click();
  await p.waitForSelector("#example-gallery", { state: "detached" });
  await p.waitForFunction(() => document.querySelectorAll(".layer-row").length === 10);
  assert.equal(await p.textContent("#dirty"), "");
});
