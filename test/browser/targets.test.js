import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { editor } from "./launch.js";
import { OrbitCamera } from "../../src/view/camera.ts";
import { beaconView } from "../../src/model/beacon.ts";
import { decodeWorkspace } from "../../src/io/project.ts";
import { openPanel } from "./panels.js";

async function start(t, width = 1280, height = 720) {
  const { page, errors } = await editor(t, { width, height });
  t.after(() => assert.deepEqual(errors, []));
  await page.waitForSelector(".layer-row.active");
  await page.evaluate(() => Object.defineProperty(window, "showSaveFilePicker", { value: undefined }));
  return page;
}
async function snapshot(page) {
  const file = page.waitForEvent("download");
  await page.click("#save");
  const { data } = decodeWorkspace(await readFile(await (await file).path()));
  return [...data.models.values()][0];
}
const number = async (page, id) => Number((await page.innerText(id)).replace(/\D/g, ""));
const twoFrames = (page) =>
  page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );

test("two selected layers, the active layer mask and a full recolour have distinct scopes after undo", async (t) => {
  const page = await start(t);
  const rows = page.locator(".layer-row .layer-select");
  await rows.nth(1).click({ modifiers: ["Shift"] });
  assert.equal(await page.innerText("#paint-layer"), "2 слоя");
  assert.match(await page.getAttribute("#select-layer", "aria-label"), /Башня маяка/);
  await page.click("#select-layer");
  assert.equal(await number(page, "#strip-info"), 4864);
  assert.match(await page.getAttribute("#paint-layer", "aria-label"), /вне выделения/);
  const colors = () =>
    page
      .locator(".layer-row.selected .sample")
      .evaluateAll((els) => els.map((el) => el.style.backgroundColor));
  await openPanel(page, "palette");
  await page.locator("#swatches .chip").nth(126).click();
  const before = await colors();
  await page.click('[data-quick="paint"]');
  const region = await colors();
  assert.equal(region[0], before[0]);
  assert.notEqual(region[1], before[1]);
  await page.click("#undo");
  assert.deepEqual(await colors(), before);
  assert.equal(await number(page, "#strip-info"), 4864);
  await page.click("#paint-layer");
  assert.deepEqual(await colors(), [region[1], region[1]]);
  await page.click("#undo");
  assert.deepEqual(await colors(), before);
  assert.equal(await number(page, "#strip-info"), 4864);
  assert.equal(await page.textContent("#dirty"), "");
  await page.click("#redo");
  assert.equal(await number(page, "#strip-info"), 4864);
  const doc = await snapshot(page);
  for (const layer of doc.layers.slice(-2)) layer.volume.forEach((x, y, z, i) => assert.equal(i, 127));
});

test("the pointer identifies a foreign or locked layer without writing and repeated P opens its brush", async (t) => {
  const page = await start(t);
  await page.keyboard.press("p");
  await openPanel(page, "palette");
  await page.keyboard.press("p");
  assert.equal(await page.getAttribute("main", "data-panel"), "tools");
  await page.click("#views");
  await page.click('[data-view="top"]');
  const { x, y, width: w, height: h } = await page.locator("#viewport").boundingBox();
  const scale = (Math.min(w * 0.68, h * 0.76) * 0.9) / 72;
  const point = [x + w / 2 + (54.5 - 36) * scale, y + h / 2 - (12.5 - 36) * scale];
  await page.mouse.move(...point);
  await page.waitForSelector("#blocked-face");
  assert.match(await page.textContent("#pointer-context"), /Вода.*Shift.*(?:Alt|Option ⌥)/);
  assert.match(await page.textContent("#position"), /X 54.*Y 12.*Z 4/);
  await page.mouse.click(...point);
  assert.ok(await page.isDisabled("#undo"));
  await page.keyboard.down("Shift");
  await page.keyboard.down("Alt");
  await page.mouse.click(...point);
  await page.keyboard.up("Alt");
  await page.keyboard.up("Shift");
  await page.waitForSelector("#blocked-face", { state: "hidden" });
  assert.equal(await page.textContent(".layer-row.active .name"), "Вода");
  await page.click(".layer-row.active .lock");
  await page.mouse.move(...point);
  await page.waitForSelector("#blocked-face");
  assert.match(await page.textContent("#pointer-context"), /заблокирован/);
  await page.mouse.click(...point);
  await page.keyboard.press("Control+z");
  assert.ok(await page.isDisabled("#undo"));
  await page.mouse.move(x - 4, y - 2);
  await twoFrames(page);
  assert.ok(await page.isHidden("#pointer-context"));
});

test("relative displacement by four and an absolute corner of 22 give the same saved cells", async (t) => {
  const page = await start(t);
  await page.click("#select-layer");
  await page.click("[data-quick=move]");
  const x = page.locator("#transform-values input").first();
  assert.equal(await x.inputValue(), "0");
  assert.match(await x.getAttribute("aria-label"), /Сдвиг по X/);
  await x.fill("4");
  await x.press("Enter");
  await page.waitForSelector("#manipulator", { state: "hidden" });
  const relative = (await snapshot(page)).layers.at(-1).volume;
  assert.equal(relative.get(34, 40, 64), 25);
  await page.click("#undo");
  await page.click("#select-layer");
  await page.click("[data-action=move]");
  const pos = page.locator("#placement input").first();
  assert.equal(await pos.inputValue(), "18");
  await pos.fill("22");
  await pos.press("Enter");
  const absolute = (await snapshot(page)).layers.at(-1).volume;
  assert.ok(absolute.sameCells(relative));
});

test("extrusion shows direction before pressing, then release guidance and three live axes", async (t) => {
  const page = await start(t, 1440, 900);
  const { x, y, width: w, height: h } = await page.locator("#viewport").boundingBox();
  const camera = Object.assign(new OrbitCamera([72, 72, 66]), beaconView());
  const at = (n) => {
    const [u, v] = camera.screen([31 + n, 40.5, 64.5], w, h);
    return [x + u, y + v];
  };
  await page.keyboard.press("g");
  await page.mouse.move(...at(0));
  await page.waitForSelector("#face-guide");
  assert.ok(await page.isHidden("#guide-info"));
  await page.mouse.down();
  await page.mouse.move(...at(4));
  await page.waitForSelector("#guide-info[data-extrusion]");
  assert.match(await page.innerText("#pointer-context"), /Отпустите.+Esc/);
  assert.deepEqual(await page.locator("#guide-info b").allTextContents(), ["+4", "0", "0"]);
  await page.mouse.up();
  await page.keyboard.press("p");
  await page.waitForSelector("#face-guide", { state: "hidden" });
  assert.equal(await number(page, "#count"), 40137);
  await page.click("#modes [data-mode=world]");
  await twoFrames(page);
  assert.match(await page.textContent("#position"), /Маяк/);
  await page.keyboard.press("F2");
  await page.waitForSelector("body[data-mode=render]");
  assert.ok(await page.isHidden("#position"));
});
