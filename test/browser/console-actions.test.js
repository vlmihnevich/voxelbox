import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { decodeWorkspace } from "../../src/io/project.ts";
import { editor } from "./launch.js";

async function open(t) {
  const { page, errors } = await editor(t);
  t.after(() => assert.deepEqual(errors, []));
  await page.evaluate(() =>
    Object.defineProperty(window, "showSaveFilePicker", { value: undefined, configurable: true }),
  );
  await page.focus("#viewport");
  await page.keyboard.press("F1");
  const panel = page.locator("#command-console"),
    input = panel.locator("input");
  async function run(line, fail = false) {
    await input.fill(line);
    await input.press("Enter");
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
  async function download(line) {
    const pending = page.waitForEvent("download", { timeout: 8000 });
    await run(line);
    const item = await pending;
    return {
      name: item.suggestedFilename(),
      buffer: await readFile(await item.path()),
      mimeType: "application/octet-stream",
    };
  }
  await run("new");
  await page.click("button[value=create]");
  await page.waitForFunction(() => document.querySelector("#count").textContent === "0");
  return { page, run, input, download };
}

test("F1 selects the intended exchange dialog, handles component subsets and refuses paths and mixed actions", async (t) => {
  const { page, run, input, download } = await open(t);
  const dialogs = [];
  page.on("filechooser", (chooser) => dialogs.push(chooser));
  const original = await page.textContent("#filename");
  for (const line of [
    "saveas ../x",
    "name /tmp/test",
    "open https://invalid.example",
    "cmd undo | open",
    "voxel 1 1 1 | i",
    "i ../sprites.png | opack loop",
    "o __proto__",
    "/ task play | undo",
  ])
    await run(line, true);
  assert.equal(dialogs.length, 0);
  assert.equal(await page.locator("dialog[open]").count(), 0);
  assert.equal(await page.textContent("#filename"), original);
  assert.equal(await page.textContent("#dirty"), "");
  await run('name "Мост 4"');
  assert.equal(await page.textContent("#filename"), "Мост 4.vbox");
  assert.equal(await page.isDisabled("#undo"), true);
  await run("voxel 1 1 1 7 | index 7 | set pt_mtl_t 1 | set pt_emit .4");
  const file = await download("saveas");
  assert.equal(file.name, "Мост 4.vbox");
  assert.equal(decodeWorkspace(file.buffer).data.materials[7].type, "emit");
  await run("mtl_reset");
  await run("i_comp mtl");
  await page.setInputFiles("#component-file", file);
  await page.locator("#components [type=submit]:enabled").waitFor();
  assert.deepEqual(
    await page
      .locator("#component-checks input:checked")
      .evaluateAll((els) => els.map((el) => el.value)),
    ["materials"],
  );
  await page.click("#components [type=submit]");
  assert.match(await run("set pt_mtl_t"), /1/);
  await run("cmd undo");
  assert.match(await run("set pt_mtl_t"), /0/);
  await run("cmd redo");
  await run("pal_sel copy_region");
  await run("index 30");
  await run("pal paste_region");
  assert.match(await run("set pt_mtl_t"), /1/);
  await run("o_comp camera");
  assert.equal(await page.inputValue("#component-profile"), "cameras");
  await page.click("#components [data-cancel]");
  for (const [line, expected] of [
    ["i_model", "model"],
    ['i "<drop>"', "scene"],
  ]) {
    await run(line);
    await page.setInputFiles("#scene-file", file);
    await page.locator("#scene-options").waitFor();
    assert.equal(await page.inputValue("#scene-scope"), expected);
    await page.click("#import-scene-dialog [data-cancel]");
  }
  await run("recover");
  await page.click("#recover-models-dialog [data-cancel]");
  await run("o vox");
  await page.click("#vox-profile-dialog [data-cancel]");
  for (const [kind, expected] of [
    ["2d", "planar"],
    ["pcl", "xyz"],
    ["cube", "cubes"],
    ["slice", "slices"],
    ["jpeg", "jpeg"],
  ]) {
    await run("o " + kind);
    assert.equal(await page.inputValue("#export-format"), expected);
    await page.click("#export-cancel");
  }
  await run("xs_load");
  await page.click("#fx-close");
  await run("i_pal sel");
  await run("open");
  await run("i_patt");
  await page.click("#library-close");
  assert.equal(dialogs.length, 3);
  await input.fill("task sp");
  await input.press("Tab");
  assert.equal(await input.inputValue(), "task spin ");
});

test("F1 shares the current stamp, world outline, object clipboard, level and timeline dialogs", async (t) => {
  const { page, run } = await open(t);
  await run("voxel 2 2 2 12 | box 2 2 2 2 2 2");
  await run("s_patt");
  await run("onewpatt");
  assert.equal(await page.getAttribute("body", "data-mode"), "world");
  const rows = page.locator("#objects .object-row");
  assert.equal(await rows.count(), 2);
  await run("s_patt 1");
  await run("ocopy ref");
  await page.evaluate(() => document.getElementById("world-paste").click());
  assert.equal(await rows.count(), 3);
  await run("cmd undo");
  await run("ooper");
  assert.match(await page.textContent("#object-operands"), /Закреплено/);
  await run("object select n1 | osub");
  assert.equal(await rows.count(), 1);
  await run("cmd undo");
  await run("osel_all 0 | ogroup");
  await run("oexpand -1");
  assert.equal(await rows.count(), 1);
  await run("oexpand 2");
  assert.equal(await rows.count(), 3);
  await run("olevel +1");
  await run("olevel -1");
  await run("oungroup");
  await run("opack xform");
  await page.click('dialog[open] [value="create"]');
  assert.equal(await rows.count(), 1);
  await run("ounpack");
  await page.click('dialog[open] [value="create"]');
  assert.equal(await rows.count(), 2);
  await run("olevel -2");
  assert.equal(await page.getAttribute("body", "data-mode"), "model");
  await run("ui inc +0.125");
  assert.equal(await page.evaluate(() => document.body.style.getPropertyValue("--vb-scale")), "1.125");
  await run("reset");
  assert.equal(await page.evaluate(() => document.body.style.getPropertyValue("--vb-scale")), "1");
  await run("cmd console");
  assert.equal(await page.isVisible("#command-console"), false);
});

test("F1 project copy and deletion go through the local library without replacing editor content", async (t) => {
  const { page, run, download } = await open(t);
  await run("voxel 1 2 3 4");
  await run("dup");
  assert.match(await run("del"), /библиотеке/);
  await page.locator("#projects-dialog[open]:not([aria-busy])").waitFor();
  assert.equal(await page.locator("#pr-items [role=option]").count(), 1);
  await page.click("#pr-close");
  assert.equal(await run("info colors"), "4 × 1");
  assert.equal(await page.textContent("#dirty"), "●");
  await run("new");
  await page.click("button[value=create]");
  await page.click('dialog[open] button[value="cancel"]');
  assert.equal(await run("info colors"), "4 × 1");
  const file = await download("save");
  assert.equal(decodeWorkspace(file.buffer).data.models.get("m1").visibleVolume.get(1, 2, 3), 4);
  const png = await download("snap scene");
  assert.equal(png.buffer.readUInt32BE(0), 0x89504e47);
});

test("F1 manipulates the timeline selection and preserves the current frame on rejected commands", async (t) => {
  const { page, run } = await open(t);
  const marks = page.locator("#frame-marks .frame-mark");
  await run("voxel 0 0 0 4");
  await run("aadd");
  await run("astep time +1");
  await run("aadd");
  await run("voxel 0 0 0 9");
  assert.equal(await marks.count(), 2);
  await run("astep key -2");
  assert.equal(await run("info colors"), "4 × 1");
  await run("astep key +2");
  assert.equal(await run("info colors"), "9 × 1");
  await run("asel none");
  await run("arev", true);
  assert.equal(await page.inputValue("#frame-current"), "1");
  await run("asel inv");
  assert.equal(await page.locator("#frame-marks .chosen").count(), 2);
  await run("arev");
  assert.equal(await page.inputValue("#frame-current"), "0");
  assert.equal(await run("info colors"), "9 × 1");
  await run("asel all");
  await run("adel");
  assert.equal(await marks.count(), 1);
  await run("cmd undo");
  assert.equal(await marks.count(), 2);
  const loop = await page.isChecked("#frame-loop-option");
  await run("aset loop");
  assert.equal(await page.isChecked("#frame-loop-option"), !loop);
  await run("aset global");
  assert.equal(await page.isChecked("#frame-local"), true);
  await run("task play");
  await page.waitForFunction(() => +document.getElementById("frame-current").value > 0);
  await run("task stop");
  assert.equal(await page.getAttribute("#frame-play", "aria-pressed"), "false");
  for (const [action, source] of [
    ["spin", "orbit"],
    ["anim", "frames"],
  ]) {
    await run("task " + action);
    assert.equal(await page.inputValue("#seq-source"), source);
    assert.equal(await page.inputValue("#seq-engine"), "trace");
    await page.click('dialog[open] [value="cancel"]');
  }
});

test("F1 shares material clipboard with the render inspector and saves a real photo", async (t) => {
  const { page, run, download } = await open(t);
  await run("index 4 | voxel 1 1 1 | set pt_mtl_t 1 | set pt_emit .4 | mtl_copy");
  await run("set pt_image 64 32 | set pt_spp 1 | index 9");
  await run("set pt_mode 1");
  const inspector = (title) => page.locator('.rt-tools button[title="' + title + '"]');
  await inspector("Вставить материал").evaluate((b) => b.click());
  assert.match(await run("set pt_mtl_t"), /1/);
  await run("index 3");
  await inspector("Скопировать материал").evaluate((b) => b.click());
  await run("index 9 | mtl_paste");
  assert.match(await run("set pt_mtl_t"), /0/);
  await run("denoise close");
  assert.match(await run("render denoise"), /denoise 0$/);
  await page.evaluate(() =>
    Object.defineProperty(navigator, "gpu", { value: undefined, configurable: true }),
  );
  assert.match(await run("denoise exec intel_oidn", true), /WebGPU/);
  assert.ok(!(await page.isChecked("#rt-oidn")));
  await run("denoise exec other", true);
  await run("denoise save intel_oidn", true);
  assert.match(await run("render denoise"), /denoise 0$/);
  await run("denoise exec");
  assert.match(await run("render denoise"), /denoise 0.45$/);
  const photo = await download("task photo");
  assert.deepEqual([photo.buffer.readUInt32BE(16), photo.buffer.readUInt32BE(20)], [64, 32]);
  await page.locator(".rt-photo-status").waitFor({ state: "detached" });
  const snapshot = await download("denoise save");
  assert.equal(snapshot.buffer.readUInt32BE(0), 0x89504e47);
  const chooser = page.waitForEvent("filechooser", { timeout: 5000 });
  await run("ibl [[<null>]]");
  assert.equal(await (await chooser).element().getAttribute("id"), "rt-hdr");
});

test("F1 and the panels share raster options, pan steps and the all-materials switch", async (t) => {
  const { page, run, download } = await open(t);
  await run(
    "set rm_b_const 1 | set rm_b_fade 0 | set rm_space 1000 | set rm_bg_col #121f39 | set rm_edge_col 0 123 45 | set rm_sel_col #332211 | set rm_grid_col #010203 | cam dx 2 | set cam_dy 3",
  );
  assert.equal(await page.isChecked("#flat"), true);
  assert.equal(await page.isChecked("#fade-objects"), false);
  assert.equal(await page.isDisabled("#background-opacity"), true);
  for (const [id, value] of Object.entries({
    "stage-tint": "#121f39",
    "grid-tint": "#010203",
    "edge-tint": "#007b2d",
    "selection-tint": "#332211",
    spacing: "1000",
    "camera-dx": "2",
    "camera-dy": "3",
  }))
    assert.equal(await page.inputValue("#" + id), value, id);
  assert.equal(
    await page.locator("#viewport").evaluate((c) => c.parentElement.style.backgroundColor),
    "rgb(18, 31, 57)",
  );
  await run("set b_modify_sel 0 | set b_gizmo 1");
  assert.equal(await page.inputValue("#mask"), "off");
  assert.ok(await page.isChecked("#gizmo"));
  await run("set pt_mod 1");
  assert.equal(await page.textContent("#dirty"), "");
  await run("index 23 | voxel 1 1 1 | set pt_spp 1");
  await run("set pt_mode 1");
  await page.click("#material-tab");
  const scope = page.locator("#rt-all-materials");
  assert.equal(await scope.getAttribute("aria-pressed"), "true");
  assert.match(await page.textContent(".rt-material .hint"), /255/);
  await page.selectOption("#rt-type", "metal");
  await scope.click();
  assert.equal(await run("set pt_mod | index"), "pt_mod 0\nИндекс 23");
  await page.selectOption("#rt-type", "glass");
  const saved = decodeWorkspace((await download("saveas")).buffer).data;
  assert.equal(Object.keys(saved.materials).length, 255);
  assert.equal(saved.materials[23].type, "glass");
  assert.equal(saved.materials[255].type, "metal");
  await run("undo");
  assert.equal(await run("set pt_mtl_t"), "pt_mtl_t 3");
  await page.waitForFunction(() => document.querySelector("#rt-type").value === "metal");
  assert.equal(await page.inputValue("#rt-type"), "metal");
  await run("set pt_mod 1");
  await page.locator('#rt-all-materials[aria-pressed="true"]').waitFor();
  assert.equal(await scope.getAttribute("aria-pressed"), "true");
  await run("set pt_mode 0");
  await run("new");
  await page.click("button[value=create]");
  await page.click("button[value=discard]");
  await page.waitForFunction(() => document.querySelector("#count").textContent === "0");
  assert.equal(await run("set pt_mod"), "pt_mod 0");
});
