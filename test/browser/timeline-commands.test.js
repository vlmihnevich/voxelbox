import test from "node:test";
import assert from "node:assert/strict";
import { editor } from "./launch.js";
import { openPanel } from "./panels.js";

async function open(t) {
  const { page, errors } = await editor(t, { width: 1280, height: 800 });
  t.after(() => assert.deepEqual(errors, []));
  await page.click('#modes [data-mode="world"]');
  await page.focus("#viewport");
  await page.keyboard.press("F1");
  const panel = page.locator("#command-console");
  const input = panel.locator("input");
  async function run(line, fails = false) {
    await input.fill(line);
    await input.press("Enter");
    await panel.locator("form button:enabled").waitFor();
    const result = panel.locator("[role=log] p").last();
    const text = await result.textContent();
    assert.equal(
      await result.getAttribute("class"),
      fails ? "command-error" : "command-out",
      line + " → " + text,
    );
    return text;
  }
  async function edit(selector, value) {
    await page.fill(selector, String(value));
    await page.press(selector, "Enter");
  }
  return { page, run, edit, input };
}

test("F1 and both world name fields share the tree, timeline and one undo entry", async (t) => {
  const { page, run, input, edit } = await open(t);
  const object = "#objects .chosen .object-title span";
  const layer = "#scene-layer-list .chosen .object-title span";
  const previousObject = await page.textContent(object);
  const previousLayer = await page.textContent(layer);
  for (const name of ["oname", "lay_name", "a_min", "a_max", "a_time", "a_speed"]) {
    await input.fill("set " + name.slice(0, -1));
    await input.press("Tab");
    assert.equal(await input.inputValue(), "set " + name + " ");
  }
  await run("set a_time 5");
  assert.equal(await page.isVisible("#frame-current"), true);
  assert.equal(await page.inputValue("#frame-current"), "5");
  assert.equal(await page.isDisabled("#undo"), true);
  await run(
    'set oname "Маяк | Запад" | set lay_name "Порт 3" | set a_min 72 | set a_max 84 | set a_speed 24',
  );
  assert.equal(await page.textContent(object), "Маяк | Запад");
  assert.equal(await page.inputValue("#object-name"), "Маяк | Запад");
  assert.equal(await page.textContent(layer), "Порт 3");
  assert.equal(await page.inputValue("#scene-layer-name"), "Порт 3");
  assert.equal(await page.inputValue("#object-layer"), "0");
  assert.equal(await page.textContent("#object-layer option:checked"), "Порт 3");
  assert.equal(await page.inputValue("#frame-current"), "72");
  assert.equal(await page.textContent("#frame-range"), "72–84 · 7.5 к/с");
  await page.click("#undo");
  assert.equal(await page.textContent(object), previousObject);
  assert.equal(await page.textContent(layer), previousLayer);
  assert.equal(await page.textContent("#frame-range"), "0–60 · 12 к/с");
  assert.equal(await page.isDisabled("#undo"), true);
  await run("set oname Другой | set lay_name Другой | set a_min 80", true);
  assert.equal(await page.textContent(object), previousObject);
  assert.equal(await page.textContent(layer), previousLayer);
  assert.equal(await page.inputValue("#frame-current"), "72");
  assert.equal(await page.textContent("#dirty"), "");
  await page.click("#redo");
  await edit("#object-name", "Север");
  await openPanel(page, "layers");
  await page.click("#add-scene-layer");
  await edit("#scene-layer-name", "Новый слой");
  assert.equal(await run("set oname | set lay_name"), "oname Север\nlay_name Новый слой");
  await run("set lay_name Небо");
  assert.equal(await page.textContent(layer), "Небо");
  assert.equal(await page.textContent("#object-layer option:checked"), "Порт 3");
});

test("F1 reads panel fps and bounds, seeks real keys and does not create a history entry for navigation", async (t) => {
  const { page, run, edit } = await open(t);
  await run("set a_time 361", true);
  assert.equal(await page.isHidden("#timeline"), true);
  await page.click("#timeline-toggle");
  await page.click("#frame-config");
  await edit("#frame-start", 2);
  await edit("#frame-end", 32);
  await edit("#frame-fps", 48);
  await page.keyboard.press("Escape");
  await edit("#frame-current", 7);
  assert.equal(
    await run("set a_min | set a_max | set a_speed | set a_time"),
    "a_min 2\na_max 32\na_speed 31 · 48 к/с\na_time 7",
  );
  await run("aadd");
  await run("set a_time 360");
  assert.equal(await page.inputValue("#frame-current"), "360");
  assert.equal(await page.locator("#frame-marks .chosen").count(), 0);
  await run("set a_time 7");
  assert.equal(await page.getAttribute("#frame-marks .chosen", "data-frame"), "7");
  await run("set a_time 12 | set a_speed 0", true);
  await run("set a_min 9 | set a_max 12 | set a_speed 32", true);
  assert.equal(await page.inputValue("#frame-current"), "7");
  assert.equal(await page.textContent("#frame-range"), "2–32 · 48 к/с");
  await page.click("#undo");
  assert.equal(await page.locator("#frame-marks .frame-mark").count(), 0);
  await run("set a_min 3 | set a_max 3 | set a_speed 31");
  assert.equal(await page.isDisabled("#frame-play"), true);
  assert.equal(await page.inputValue("#frame-start"), "3");
  assert.equal(await page.inputValue("#frame-end"), "3");
  assert.equal(await page.inputValue("#frame-fps"), "60");
  assert.equal(await page.inputValue("#frame-current"), "3");
});

test("the preview uses the fractional F1 rate until the fps field replaces it", async (t) => {
  const { page, run, edit } = await open(t);
  await run("set a_time 0");
  await run("set a_speed 0");
  assert.equal(await page.inputValue("#frame-fps"), "2");
  assert.equal(await page.textContent("#frame-range"), "0–60 · 1.875 к/с");
  await page.click("#frame-config");
  await edit("#frame-end", 20);
  await page.keyboard.press("Escape");
  assert.equal(await run("set a_speed"), "a_speed 0 · 1.875 к/с");
  const now = Date.now();
  await page.clock.install({ time: new Date(now) });
  await page.clock.pauseAt(new Date(now + 5000));
  await page.press("#frame-play", "Enter");
  await page.clock.fastForward(4100);
  assert.equal(await page.inputValue("#frame-current"), "7");
  await page.press("#frame-play", "Enter");
  await page.clock.resume();
  await page.click("#frame-config");
  await edit("#frame-fps", 30);
  await page.keyboard.press("Escape");
  assert.equal(await run("set a_speed"), "a_speed 30 · 30 к/с");
  await page.click("#undo");
  assert.equal(await page.textContent("#frame-range"), "0–20 · 1.875 к/с");
});
