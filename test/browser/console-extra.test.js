import { test } from "node:test";
import assert from "node:assert/strict";
import { editor } from "./launch.js";

async function open(t) {
  const { page, errors } = await editor(t);
  t.after(() => assert.deepEqual(errors, []));
  await page.click("#file-button");
  await page.click("#new");
  await page.click("button[value=create]");
  await page.focus("#viewport");
  await page.keyboard.press("F1");
  const panel = page.locator("#command-console");
  const field = panel.locator("input");
  async function run(line, fail = false) {
    await field.fill(line);
    await field.press("Enter");
    await page.waitForFunction(() => !document.querySelector("#command-console form button").disabled);
    const last = panel.locator("[role=log] p").last();
    const text = await last.textContent();
    assert.equal(
      await last.getAttribute("class"),
      fail ? "command-error" : "command-out",
      line + " → " + text,
    );
    return text;
  }
  return { page, panel, field, run };
}

test("F1 completes parameter names and synchronizes slots, palette selection and project settings", async (t) => {
  const { page, field, run, panel } = await open(t);
  await field.fill("cam top | set pt_sp");
  await field.press("Tab");
  assert.equal(await field.inputValue(), "cam top | set pt_spp ");
  await run("cam top | set cam_slot 8 | cam zoom 2 | cam save | set pt_spp 12 | set pt_b_grid ^");
  assert.equal(await page.inputValue("#slot"), "8");
  await run("cam zoom 3 | cam load");
  assert.equal(await page.inputValue("#zoom-value"), "2");
  assert.match(await run("set pt_spp"), /12/);
  await run("undo");
  assert.equal(await page.textContent("#dirty"), "");
  assert.match(await run("set pt_spp"), /64/);
  await run("cam load", true);
  await run("index 12 | voxel 1 1 0 | pal swap 12 25 | pal_sel sel 25 26 27");
  assert.equal(await page.inputValue("#index"), "25");
  assert.equal(await page.textContent("#pal-count"), "3");
  await run("pal mask");
  assert.equal(await page.getAttribute("#pal-filter", "aria-pressed"), "true");
  await run("pal mask");
  await run("index 4 | pal swap 25 1 | set cam_slot 3 | cam zoom 7 | set pt_spp -2", true);
  assert.equal(await page.inputValue("#slot"), "8");
  assert.equal(await page.inputValue("#zoom-value"), "2");
  assert.equal(await page.inputValue("#index"), "25");
  assert.equal(await page.textContent("#pal-count"), "3");
  assert.equal(await run("log colors"), "25 × 1");
  await run("object link | set opos_x 24 | set pt_expo 4");
  assert.equal(await run("log colors"), "25 × 2");
  assert.match(await run("render exposure"), /exposure 1\.2630344/);
  assert.match(await run("set pt_expo"), /pt_expo 4/);
  await run("undo");
  assert.equal(await run("log colors"), "25 × 1");
  await run("undo");
  assert.equal(await page.textContent("#dirty"), "");
  await run("help set");
  await field.fill("set pt_");
  await page.setViewportSize({ width: 390, height: 780 });
  assert.ok(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth));
});

test("F1 xs -prev reads a prior shape but keeps the current mask, outside cells and history", async (t) => {
  const { run, page } = await open(t);
  await run("voxel 1 1 0 7 | voxel 5 5 0 8");
  await run("key shape");
  await run("frame 1");
  await run("voxel 1 1 0 4 | voxel 5 5 0 11 | box 1 1 0 1 1 1");
  assert.match(await run("xs -prev -n 1 shift"), /Применено/);
  assert.equal(await run("info colors"), "7 × 1, 11 × 1");
  await run("undo");
  assert.equal(await run("info colors"), "4 × 1, 11 × 1");
  await run("redo");
  await run("frame 0");
  assert.equal(await run("info colors"), "7 × 1, 8 × 1");
  await run("xs -prev shift", true);
  await run("xs 2 shift");
  await run("box 1 1 2 1 1 2 | erase");
  assert.equal(await run("info colors"), "8 × 1");
  assert.equal(await page.textContent("#count"), "1");
});

test("F1 toggles the editor and renderer independently, and rejects URLs and JS", async (t) => {
  const { run, page } = await open(t);
  const requests = [];
  page.on("request", (r) => requests.push(r.url()));
  await run("set rm_b_grid 0 | set b_axis_x 1 | set b_mirror_z 1");
  assert.equal(await page.getAttribute("#grid", "aria-pressed"), "false");
  await run("set pt_spp 2 | set pt_b_grid 1 | set pt_image 64 64");
  await run("set pt_mode ^");
  assert.equal(await page.getAttribute("body", "data-mode"), "render");
  assert.equal(await page.getAttribute("#grid", "aria-pressed"), "true");
  await run("set pt_mode 0");
  assert.equal(await page.getAttribute("body", "data-mode"), "model");
  assert.equal(await page.getAttribute("#grid", "aria-pressed"), "false");
  await run("xs https://invalid.example/evil", true);
  await run("set ui/scene.proj 1", true);
  await run("fetch('https://invalid.example')", true);
  assert.equal(
    requests.some((url) => url.startsWith("https://invalid.example")),
    false,
  );
});

test("F1 opens the GLSL editor and exposes axis values both on the whole layer and in a local preview", async (t) => {
  const { run, page, field } = await open(t);
  await run("set b_axis_x 1 | index 25");
  await run("set b_mode code");
  await page.fill(
    "#fx-code",
    `float map(vec3 v){
    if (i_axis.x != 1.0 || i_axis.y != 0.0 || v.x > 1.0 || v.y > 1.0 || v.z > 1.0) return 0.0;
    return i_origin.x == 0.0 ? i_color_index : 11.0;
  }`,
  );
  await page.click("#fx-close");
  await field.focus();
  assert.match(await run("xs custom"), /Применено/);
  assert.equal(await run("info colors"), "25 × 1");
  await run("undo");
  await run("box 5 6 7 8 9 10");
  await run("set b_mode code");
  await page.click("#fx-live");
  await page.waitForFunction(() => !document.getElementById("shader-apply").disabled);
  assert.equal(await field.isVisible(), false);
  await page.click("#shader-apply");
  await page.focus("#viewport");
  await page.keyboard.press("F1");
  assert.equal(await run("info colors"), "11 × 1");
  await run("undo");
  assert.equal(await page.textContent("#dirty"), "");
});
