import { test } from "node:test";
import assert from "node:assert/strict";
import { editor } from "./launch.js";
import { openMenu } from "./menubar.js";
import { workshops } from "../../src/ui/manual/workshops.ts";
const hardware = process.env.VOXELBOX_METAL === "1";
async function app(t, width = 1330) {
  const { page, errors } = await editor(t, { width, height: 798, hardware });
  t.after(() => assert.deepEqual(errors, []));
  page.setDefaultTimeout(14000);
  await page.waitForSelector(".layer-row.active", { state: "attached" });
  return page;
}
const chapter = async (p, path) => {
  await p.goto(new URL("/docs/" + path, p.url()).href);
  await p.waitForSelector(".manual-article");
};
const source = (p, id) => p.locator('[data-doc-command="' + id + '"]').first();
const target = (p, id) => p.locator('[data-guide-target="' + id + '"]');
const back = async (p) => {
  await p.click('#coach-indicator [data-action="return"]');
  await p.waitForSelector(".manual-article");
  assert.equal(await p.locator("#coach-indicator,[data-guide-target]").count(), 0);
};

test("command links and What is this? never save, undo or replace the user's project", async (t) => {
  const p = await app(t);
  const downloads = [];
  p.on("download", (d) => downloads.push(d.suggestedFilename()));
  await p.click("#add-layer");
  await openMenu(p, "view");
  await p.click("#inspect-control");
  await p.click("#undo");
  await p.waitForSelector("[data-doc-command=undo].manual-current");
  assert.equal(await p.locator(".layer-row").count(), 8);
  await p.click(".manual-exit");
  await p.hover("#save");
  await p.keyboard.press("Shift+F1");
  await p.waitForSelector("[data-doc-command=file-save].manual-current");
  assert.match(p.url(), /control=file-save/);
  await source(p, "file-save").click();
  await target(p, "file-save").waitFor();
  assert.equal(await target(p, "file-save").getAttribute("role"), "menuitem");
  assert.equal(await p.textContent("#dirty"), "●");
  await back(p);
  await p.click(".manual-exit");
  await p.click("#undo");
  assert.equal(await p.textContent("#dirty"), "");
  assert.deepEqual(downloads, []);
});

test("a rebound physical key links the real binding editor, the command search and the correct brush", async (t) => {
  const p = await app(t);
  const brush = p.locator('[data-brush="face"]');
  await brush.hover();
  await p.keyboard.press("Shift+F1");
  await p.waitForSelector(".manual-current[data-doc-command=face]");
  assert.match(p.url(), /docs\/extrude\?.*control=face/);
  const cap = p.locator("[data-shortcut=face]").first();
  assert.equal(await cap.innerText(), "G");
  await cap.click();
  await p.selectOption("#key-profile", "magic");
  const field = p.locator("[data-binding=face]");
  assert.equal(await field.innerText(), "F");
  await field.click();
  await p.keyboard.press("y");
  await p.click("#keys-guide");
  await p.waitForSelector(".manual-article");
  assert.equal(await cap.innerText(), "Y");
  await p.keyboard.press("Control+k");
  await p.locator(".manual-query input").fill("Y");
  const first = p.locator(".manual-results a").first();
  assert.match(await first.textContent(), /Грань/);
  assert.equal(await first.locator("kbd").innerText(), "Y");
  await p.keyboard.press("Enter");
  await p.waitForSelector(".manual-query", { state: "detached" });
  await source(p, "face").click();
  await target(p, "face").waitFor();
  assert.equal(await brush.getAttribute("aria-keyshortcuts"), "Y");
  assert.equal(await p.textContent(".coach-heading kbd"), "Y");
  await p.keyboard.press("Escape");
  assert.equal(await p.locator("#coach-indicator").count(), 0);
  await p.focus("#viewport");
  await p.keyboard.press("y");
  assert.equal(await brush.getAttribute("aria-pressed"), "true");
  await p.click("#help");
  await p.click("#keys-edit");
  await p.click("#binding-list button[data-guide=face]");
  await p.waitForSelector(".manual-current[data-doc-command=face]");
});

test("phone and desktop reveal the real menu, camera, render tabs and export fields with return to text", async (t) => {
  const p = await app(t);
  await chapter(p, "recipes/shorts-mono");
  for (const width of [1330, 390]) {
    await p.setViewportSize({ width, height: 768 });
    for (const id of ["demo", "azimuth", "rt-saturation", "rt-presets", "seq-fps", "export-video"]) {
      await source(p, id).click();
      await target(p, id).waitFor({ timeout: 18000 });
      const verdict = await target(p, id).evaluate((el) => {
        const r = el.getBoundingClientRect(),
          tip = document.querySelector(".coach-tip").getBoundingClientRect();
        const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        return {
          id: el.id || el.getAttribute("aria-label"),
          usable: !!hit && el.contains(hit),
          inside:
            tip.left >= -1 &&
            tip.right <= innerWidth + 1 &&
            tip.top >= -1 &&
            tip.bottom <= innerHeight + 1,
        };
      });
      assert.deepEqual(
        verdict,
        { id: id === "rt-presets" ? "Обработка кадра" : id, usable: true, inside: true },
        id + " at " + width,
      );
      await back(p);
      assert.match(p.url(), /shorts-mono/);
      assert.equal(await p.textContent("#dirty"), "");
    }
  }
});

for (const slug of ["shorts-mono", "shorts-color"])
  test("follow every prepared " + slug + " step without starting an export", async (t) => {
    const p = await app(t);
    await chapter(p, "recipes/" + slug);
    await p.click(".manual-walk");
    const steps = workshops[slug];
    for (const [i, id] of steps.entries()) {
      await target(p, id).waitFor();
      const actual = await target(p, id).getAttribute("id");
      if (id !== "rt-presets") assert.equal(actual, id === "seq-submit" ? null : id, id);
      assert.equal(await p.textContent(".coach-count"), i + 1 + " из " + steps.length);
      if (id === "rt-video") await p.click("#rt-video");
      else if (i < steps.length - 1) await p.click('#coach-indicator [data-action="next"]');
    }
    assert.equal(await p.inputValue("#seq-count"), "120");
    assert.equal(await p.inputValue("#seq-angle"), slug === "shorts-mono" ? "48" : "28");
    await p.keyboard.press("Control+Shift+Enter");
    await target(p, "seq-shutter").waitFor();
    await back(p);
    await p.waitForSelector(".manual-current[data-doc-command=seq-shutter]");
    assert.equal(await p.locator("#sequence-progress").count(), 0);
  });

test("a hidden dimension points to its prerequisite first and follows the user's own choice", async (t) => {
  const p = await app(t);
  await chapter(p, "render");
  await source(p, "rt-width").click();
  await p.waitForSelector("#rt-sizeMode[data-guide-target=rt-width]");
  assert.equal(await p.textContent("#dirty"), "");
  assert.match(await p.textContent("#coach-description"), /Свой размер/);
  await p.selectOption("#rt-sizeMode", "shorts");
  await p.waitForSelector("#rt-width[data-guide-target=rt-width]");
  assert.equal(await p.inputValue("#rt-width"), "1080");
  assert.equal(await p.textContent("#dirty"), "●");
  await back(p);
  await p.click(".manual-exit");
  await p.click("#undo");
  assert.equal(await p.textContent("#dirty"), "");
});

test("Shift F1 while editing a video opens field-specific help and keeps the form on return", async (t) => {
  const p = await app(t);
  await openMenu(p, "export");
  await p.click("#export-video");
  await p.fill("#seq-count", "37");
  await p.hover("#seq-count");
  await p.keyboard.press("Shift+F1");
  await p.waitForSelector(".manual-current[data-doc-command=seq-count]");
  await p.click(".manual-exit");
  assert.equal(await p.inputValue("#seq-count"), "37");
  await p.keyboard.press("Escape");
  await p.waitForSelector("#sequence-dialog", { state: "detached" });
  assert.equal(await p.textContent("#dirty"), "");
});
