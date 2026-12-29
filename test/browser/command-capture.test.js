import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { unzipSync } from "../../node_modules/three/examples/jsm/libs/fflate.module.js";
import { editor } from "./launch.js";
import { openPanel } from "./panels.js";

const hardware = process.env.VOXELBOX_METAL === "1";
async function open(t) {
  const { page, errors } = await editor(t, { hardware, width: 1280, height: 780 });
  t.after(() => assert.deepEqual(errors, []));
  page.setDefaultTimeout(30000);
  await page.focus("#viewport");
  await page.keyboard.press("F1");
  const consolePanel = page.locator("#command-console");
  const input = consolePanel.locator("input");
  const run = async (line, fail = false) => {
    await input.fill(line);
    await input.press("Enter");
    await page.waitForFunction(() => !document.querySelector("#command-console form button").disabled);
    const result = consolePanel.locator("[role=log] p").last();
    assert.equal(
      await result.getAttribute("class"),
      fail ? "command-error" : "command-out",
      line + " → " + (await result.textContent()),
    );
    return result.textContent();
  };
  const download = async (command) => {
    const wait = page.waitForEvent("download");
    if (typeof command === "function") await command();
    else if (command) await run(command);
    else await page.click('dialog[open] button[value="start"]');
    const png = await readFile(await (await wait).path());
    await page.locator("dialog[open]").waitFor({ state: "detached" });
    return png;
  };
  const settled = (n) => page.waitForSelector('#render-panel[data-samples="' + n + '"]');
  const panel = page.locator("#render-panel");
  const button = (name) => panel.getByRole("button", { name, exact: true }).click();
  return { page, input, run, download, settled, panel, button };
}

test("F1 capture tasks follow session settings and restore pause, timeline and navigation", async (t) => {
  const { page, input, run, download, settled, button } = await open(t);
  await input.fill("set pt_spin_f");
  await input.press("Tab");
  assert.equal(await input.inputValue(), "set pt_spin_frames ");
  await run(
    "set pt_auto 0 | set pt_spin_frames 2 | set pt_spin_angle 180 | set pt_spin_blur .25 | set pt_anim_f0 3 | set pt_anim_f1 4",
  );
  assert.equal(await page.textContent("#dirty"), "");
  await run("task anim");
  assert.equal(await page.inputValue("#seq-start"), "3");
  assert.equal(await page.inputValue("#seq-end"), "4");
  await page.fill("#seq-end", "20");
  await page.click("dialog[open] button[value=cancel]");
  assert.equal(await run("set pt_anim_f1"), "pt_anim_f1 4");
  await run("set pt_image 128 96 | set pt_spp 4");
  await run("set pt_mode 1");
  await settled(1);
  await run("set pt_auto 1 | set pt_spin_blur 2", true);
  assert.equal(await run("set pt_auto"), "pt_auto 0");
  await button("Продолжить");
  await settled(4);
  assert.equal(await run("set pt_auto"), "pt_auto 1");
  await run("task stop");
  assert.equal(await run("set pt_auto"), "pt_auto 0");
  await run("set pt_sun_p 42");
  await settled(1);
  await run("set pt_auto ^");
  await settled(4);
  await run("set pt_auto 0");
  const frame = await page.inputValue("#frame-current");
  const camera = await run("cam");
  await run("task spin");
  assert.equal(await page.inputValue("#seq-count"), "2");
  assert.equal(await page.inputValue("#seq-angle"), "180");
  assert.equal(await page.inputValue("#seq-shutter"), "90");
  assert.match(await page.textContent("#seq-info"), /25%/);
  const blurred = Object.values(unzipSync(await download()));
  assert.equal(blurred.length, 2);
  assert.notDeepEqual(blurred[0], blurred[1]);
  await run("task spin");
  await page.fill("#seq-shutter", "0");
  const sharp = Object.values(unzipSync(await download()));
  assert.notDeepEqual(blurred[0], sharp[0]);
  assert.equal(await run("set pt_spin_blur"), "pt_spin_blur 0");
  assert.equal(await run("cam"), camera);
  assert.equal(await page.inputValue("#frame-current"), frame);
  assert.equal(await run("set pt_auto"), "pt_auto 0");
  await button("Перезапустить расчёт");
  await settled(4);
  assert.equal(await run("set pt_auto"), "pt_auto 1");
});

test("automatic filtering controls photo and ZIP, explicit denoise remains available and local", async (t) => {
  const { page, run, download, settled, button, panel } = await open(t);
  const requests = [];
  page.on("request", (req) => {
    if (/oidn|\.tza/.test(req.url())) requests.push(req.url());
  });
  await run("set pt_image 128 96 | set pt_spp 3 | set pt_anim_f1 0 | set filter_auto off");
  await run("set pt_mode 1");
  await settled(3);
  assert.equal(await panel.getByRole("button", { name: "Скачать PNG" }).isEnabled(), true);
  await openPanel(page, "palette");
  assert.ok(await page.isVisible("#rt-type"));
  await openPanel(page, "tools");
  await button("Эффекты");
  assert.equal(await page.isChecked("#rt-filter-auto"), false);
  const selected = (name) => panel.getByRole("button", { name, exact: true, pressed: true }).waitFor();
  await selected("До");
  const raw = await download(() => button("Скачать PNG"));
  const rawPhoto = await download("task photo");
  await run("task anim");
  const [first] = Object.values(unzipSync(await download()));
  assert.ok(raw.equals(first));
  await page.check("#rt-filter-auto");
  await selected("После");
  assert.equal(await run("set filter_auto"), "filter_auto 1");
  const filtered = await download("snap scene");
  assert.ok(!raw.equals(filtered));
  assert.ok(!rawPhoto.equals(await download("task photo")));
  await run("task anim");
  const [second] = Object.values(unzipSync(await download()));
  assert.ok(filtered.equals(second));
  await run("set filter_auto ^");
  await page.waitForSelector("#rt-filter-auto:not(:checked)");
  await selected("До");
  assert.equal(await page.isChecked("#rt-filter-auto"), false);
  assert.ok(raw.equals(await download("snap scene")));
  assert.ok(filtered.equals(await download("denoise save")));
  await run("denoise exec");
  await selected("После");
  assert.ok(filtered.equals(await download("snap scene")));
  assert.equal(await panel.getAttribute("data-samples"), "3");
  await run("cam top");
  await selected("До");
  assert.deepEqual(requests, []);
  await run("undo");
  assert.equal(await page.textContent("#dirty"), "");
});

if (hardware)
  test("explicit OIDN in manual mode and automatic processing at pause and completion", async (t) => {
    const { page, run, download, settled, panel } = await open(t);
    const requests = [];
    page.on("request", (req) => {
      if (/oidn|\.tza/.test(req.url())) requests.push(req.url());
    });
    await run("set pt_image 128 96 | set pt_spp 3 | set pt_anim_f1 0 | set filter_auto off");
    await run("set pt_mode 1");
    await settled(3);
    const raw = await download("snap scene");
    const rawPhoto = await download("task photo");
    assert.deepEqual(requests, []);
    await run("denoise exec intel_oidn");
    await page.waitForSelector('#render-panel[data-oidn="ready"]');
    const oidn = await download("snap scene");
    assert.ok(!oidn.equals(raw));
    assert.ok(rawPhoto.equals(await download("task photo")));
    await run("task anim");
    const [first] = Object.values(unzipSync(await download()));
    assert.ok(raw.equals(first));
    await run("set pt_auto 0 | set pt_sun_p 42");
    await settled(1);
    assert.equal(await panel.getAttribute("data-oidn"), "pending");
    await run("set filter_auto 1");
    await page.waitForSelector('#render-panel[data-oidn="ready"]');
    assert.equal(await panel.getAttribute("data-samples"), "1");
    await run("set filter_auto 0 | set pt_auto 1");
    await settled(3);
    assert.equal(await panel.getAttribute("data-oidn"), "pending");
    await run("set filter_auto 1");
    await page.waitForSelector('#render-panel[data-oidn="ready"]');
    assert.equal(requests.filter((name) => name.endsWith(".tza")).length, 1);
    await run("undo");
    await run("undo");
    assert.equal(await page.textContent("#dirty"), "");
  });
