import { openMenu } from "./browser/menubar.js";
// Browser-only smoke test. Run independently via node --test test/editor-browser.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import { editor } from "./browser/launch.js";

test("modifier panel, off-thread voxel shaders, compile error and cancellation", async (t) => {
  const { page, errors } = await editor(t);
  // Isolate the controls from other panels, retaining the editor's origin and styles.
  await page.goto(new URL("/style.css", page.url()).href);
  errors.length = 0;
  await page.setContent(`<link rel="stylesheet" href="/style.css">
    <body data-mode="model"><header></header><main><aside id="inspector" class="left">
    <section id="edit-actions"></section></aside></main></body>`);
  await page.evaluate(async () => {
    const { modifiers } = await import("/src/ui/modifiers.ts");
    const { VoxelDocument } = await import("/src/model/document.ts");
    const { EditorSession } = await import("/src/editor/session.ts");
    const s = new EditorSession(new VoxelDocument());
    window.session = s;
    const panel = modifiers({
      root: document.getElementById("edit-actions"),
      getSession: () => s,
      getColor: () => 255,
      brush: { mask: "inside", mirror: [false, false, false] },
      status() {},
      refresh: () => panel.render(),
    });
  });
  const root = page.locator("#edit-actions");
  for (const id of ["filters", "generators", "shaders"])
    await root.locator("#fx-" + id + " summary").click();
  await root.locator("#fx-generator").selectOption("checker");
  await root.locator("#fx-scale").fill("1");
  await root.locator("[data-fx=generate]").click();
  await page.waitForFunction(() => window.session.active.volume.count === 32 ** 3 / 2);
  await page.evaluate(() => window.session.undo());
  await root.locator("#fx-open").click();
  const dialog = page.locator("#fx-dialog");
  const apply = dialog.locator("[data-fx=shader]");
  await apply.click();
  await page.waitForFunction(() => !document.querySelector("#fx-dialog").open);
  assert.ok(await page.evaluate(() => window.session.active.volume.count > 0));
  await page.evaluate(() => {
    const s = window.session;
    s.undo();
    s.resize([3, 2, 5]);
    s.write([[1, 1, 0, 2]]);
  });
  await root.locator("#fx-open").click();
  await dialog.locator("#fx-example").selectOption("shift");
  await dialog.locator("#fx-passes").fill("2");
  await apply.click();
  await page.waitForFunction(() => window.session.active.volume.get(1, 1, 2) === 2);
  assert.equal(await page.evaluate(() => window.session.active.volume.count), 1);
  await root.locator("#fx-open").click();
  await dialog.locator("#fx-passes").fill("1");
  await dialog.locator("#fx-code").fill(`float map(vec3 v) {
    if (i_num_color_sels == 1 && palette(i_color_index).a > 0.0)
      return v.x < 1.0 ? color_sel(0.0) : i_args[15];
    return 0.0;
  }`);
  await dialog.locator("#fx-args input").last().fill("99");
  await apply.click();
  await page.waitForFunction(() => window.session.active.volume.get(2, 0, 0) === 99);
  assert.equal(await page.evaluate(() => window.session.active.volume.get(0, 0, 0)), 255);
  await page.evaluate(() => window.session.undo());
  await root.locator("#fx-open").click();
  await dialog.locator("#fx-code").fill("float map(vec3 v) { return ; }");
  await apply.click();
  await page.waitForFunction(() => document.getElementById("fx-log").textContent.includes("GLSL"));
  assert.equal(await page.evaluate(() => window.session.active.volume.get(1, 1, 2)), 2);
  await dialog.locator("#fx-code").fill("float map(vec3 v) { return iColorIndex; }");
  await page.evaluate(() => {
    document.querySelector("[data-fx=shader]").click();
    document.querySelector("#fx-cancel").click();
  });
  assert.equal(await page.evaluate(() => window.session.active.volume.count), 1);
  if (process.env.MODIFIER_SCREENSHOT) await page.screenshot({ path: process.env.MODIFIER_SCREENSHOT });
  for (const width of [1366, 390]) {
    await page.setViewportSize({ width, height: 760 });
    assert.ok(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth));
  }
  assert.deepEqual(errors, []);
});

test("F1 console runs grouped edits, history, layer controls, world commands and shaders", async (t) => {
  const { page, errors } = await editor(t);
  await page.waitForSelector("#command-console", { state: "attached" });
  const panel = page.locator("#command-console");
  const field = panel.locator("input");
  async function enter(line) {
    await field.fill(line);
    await field.press("Enter");
    await page.waitForFunction(() => !document.querySelector("#command-console form button").disabled);
    return panel.locator("[role=log] p").last().textContent();
  }
  await page.click("#file-button");
  await page.click("#new");
  await page.click(".vb-dialog button[value=create]");
  await page
    .waitForFunction(() => document.querySelector("#count").textContent === "0", null, {
      timeout: 2500,
    })
    .catch(async () =>
      assert.fail((await page.textContent("#message")) + " " + JSON.stringify(errors)),
    );
  await page.locator("#viewport").focus();
  await page.keyboard.press("F1");
  assert.ok(await field.isVisible());
  await field.fill("shea");
  await field.press("Tab");
  assert.equal(await field.inputValue(), "shear ");
  await enter('layer new "Проверка"; box 1 1 1 3 3 3; fill 5; move 2 0 0');
  assert.equal(await page.textContent("#count"), "27");
  await field.press("ArrowUp");
  assert.match(await field.inputValue(), /^layer new/);
  await field.press("ArrowDown");
  assert.equal(await field.inputValue(), "");
  await enter("undo");
  assert.equal(await page.textContent("#count"), "0");
  assert.equal(await page.textContent("#dirty"), "");
  await enter("voxel 0 0 0 4; move -2 0 0");
  assert.equal(await page.textContent("#count"), "0");
  await enter("redo");
  assert.equal(await page.textContent("#count"), "27");
  await enter("layer lock");
  await enter("voxel 8 8 8 2");
  assert.equal(await page.textContent("#count"), "27");
  await enter("layer lock");
  await enter("sel none");
  assert.match(await enter("xs -n 2 shift"), /Применено/);
  assert.equal(await page.textContent("#count"), "27");
  await enter("object link; object move 5 0 0");
  assert.match(await enter("object list"), /ссылка/);
  assert.match(await enter("window.alert(0)"), /Неизвестная/);
  await field.press("Escape");
  assert.equal(await panel.isVisible(), false);
  await openMenu(page, "view");
  await page.click("#console-toggle");
  await field.focus();
  assert.ok(await panel.isVisible());
  await enter("help shear");
  for (const width of [1366, 390]) {
    await page.setViewportSize({ width, height: 760 });
    assert.ok(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth));
    if (process.env.MODIFIER_SCREENSHOT)
      await page.screenshot({
        path: process.env.MODIFIER_SCREENSHOT.replace(".png", "-" + width + ".png"),
      });
  }
  assert.deepEqual(errors, []);
});
