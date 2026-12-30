import { test } from "node:test";
import assert from "node:assert/strict";
import { editor } from "./launch.js";
import { OrbitCamera } from "../../src/view/camera.ts";
import { beaconView } from "../../src/model/beacon.ts";

async function lighthouse(t) {
  const { page, errors } = await editor(t, { width: 1280, height: 720 });
  t.after(() => assert.deepEqual(errors, []));
  await page.waitForSelector(".layer-row.active");
  await page.keyboard.press("g");
  return page;
}

// Red stripe on the tower, with "Огонь и галерея" active in the initial demo.
const stripe = [498, 289];
const reason = "#guide-info[data-refusal]";
const count = async (page) => Number((await page.textContent("#count")).replace(/\s/g, ""));

test("a rejected face drag retains its reason over empty space and an explicit layer pick clears it", async (t) => {
  const page = await lighthouse(t);
  await page.mouse.move(...stripe);
  await page.waitForSelector("#blocked-face");
  assert.ok(await page.isHidden("#guide-info"));
  await page.mouse.down();
  await page.mouse.move(548, 315, { steps: 3 });
  await page.mouse.up();
  await page.waitForSelector(reason);
  assert.match(await page.innerText(reason), /Башня маяка.*Shift.*(?:Alt|Option ⌥)/);
  assert.ok(await page.isHidden("#tool-hint"));
  assert.ok(await page.isHidden("#guide-info [data-axis]"));
  assert.equal(await page.textContent(".layer-row.active .name"), "Огонь и галерея");
  assert.ok(await page.isDisabled("#undo"));
  assert.equal(await count(page), 40129);
  await page.keyboard.down("Shift");
  await page.keyboard.down("Alt");
  await page.mouse.click(...stripe);
  await page.keyboard.up("Alt");
  await page.keyboard.up("Shift");
  await page.waitForSelector(".layer-row.active .name:text('Башня маяка')");
  await page.waitForSelector(reason, { state: "detached" });
  assert.ok(await page.isDisabled("#undo"));
  await page.mouse.down();
  await page.mouse.move(550, 315);
  await page.waitForSelector("#guide-info[data-extrusion]");
  assert.equal(await page.innerText("#guide-volume"), "+99 вокс.");
  await page.keyboard.press("Escape");
  await page.mouse.up();
  await page.waitForSelector("#guide-info", { state: "hidden" });
  assert.ok(await page.isDisabled("#undo"));
  assert.equal(await count(page), 40129);
});

test("a protected layer shows its own name, Escape and expiry both restore the regular guide", async (t) => {
  const page = await lighthouse(t);
  await page.locator(".layer-select").nth(1).click();
  await page.click(".layer-row.active .lock");
  await page.mouse.move(...stripe);
  await page.mouse.down();
  await page.waitForSelector(reason);
  assert.match(await page.innerText(reason), /Башня маяка.*заблокирован/);
  await page.keyboard.press("Escape");
  await page.mouse.up();
  await page.waitForSelector(reason, { state: "detached" });
  await page.mouse.click(...stripe);
  await page.waitForSelector(reason);
  await page.waitForSelector(reason, { state: "detached", timeout: 5000 });
  assert.equal(await count(page), 40129);
  await page.keyboard.press("Control+z");
  await page.waitForSelector("#face-guide");
  assert.ok(await page.isDisabled("#undo"));
  assert.equal(await page.textContent("#dirty"), "");
});

test("a new drag on the active flag immediately replaces a tower refusal with live measurements", async (t) => {
  const page = await lighthouse(t);
  const { x, y, width, height } = await page.locator("#viewport").boundingBox();
  const camera = Object.assign(new OrbitCamera([72, 72, 66]), beaconView());
  const flag = (n) => {
    const [u, v] = camera.screen([31 + n, 40.5, 64.5], width, height);
    return [x + u, y + v];
  };
  await page.mouse.click(...stripe);
  await page.waitForSelector(reason);
  await page.mouse.move(...flag(0));
  await page.mouse.down();
  await page.mouse.move(...flag(4));
  await page.waitForSelector("#guide-info[data-extrusion]");
  assert.ok(await page.isVisible("#guide-info [data-axis]"));
  assert.ok(await page.isHidden(reason));
  assert.match(await page.innerText("#pointer-context"), /Отпустите/);
  await page.mouse.up();
  assert.equal(await count(page), 40137);
  await page.keyboard.press("Control+z");
  assert.equal(await count(page), 40129);
  assert.ok(await page.isDisabled("#undo"));
});

test("a touch refusal names the layer list and fits under the camera controls", async (t) => {
  const setup = await editor(t);
  const page = await setup.page
    .context()
    .browser()
    .newPage({
      viewport: { width: 320, height: 640 },
      isMobile: true,
      hasTouch: true,
    });
  await page.goto(setup.page.url());
  await page.locator("#touch-draw").waitFor();
  await page.keyboard.press("g");
  await page.locator("#views").tap();
  await page.locator('#view-menu [data-view="top"]').tap();
  const { x, y, width, height } = await page.locator("#viewport").boundingBox();
  const scale = (Math.min(width * 0.68, height * 0.76) * 0.9) / 72;
  await page.touchscreen.tap(x + width / 2 + 18.5 * scale, y + height / 2 + 23.5 * scale);
  await page.waitForSelector(reason);
  assert.match(await page.innerText(reason), /Water.*layer list/);
  const notice = await page.locator(reason).boundingBox();
  const controls = await page.locator("#views").boundingBox();
  assert.ok(notice.y >= controls.y + controls.height);
  assert.ok(notice.x >= x && notice.x + notice.width <= x + width);
  await page.locator(reason).getByRole("button", { name: "Select layer" }).tap();
  await page.waitForSelector(reason, { state: "detached" });
  assert.equal(await page.textContent(".layer-row.active .name"), "Water");
  assert.ok(await page.isDisabled("#undo"));
});

test("Mac shows Option and offers a direct layer switch without editing the model", async (t) => {
  const page = await lighthouse(t);
  await page.addInitScript(() => Object.defineProperty(navigator, "platform", { value: "MacIntel" }));
  await page.reload();
  await page.waitForSelector(".layer-row.active");
  await page.keyboard.press("g");
  await page.mouse.move(...stripe);
  await page.waitForSelector("#blocked-face");
  assert.match(await page.textContent("#pointer-context"), /Shift \+ Option ⌥/);
  await page.mouse.click(...stripe);
  await page.waitForSelector(reason);
  assert.match(await page.innerText(reason), /Башня маяка.*Shift \+ Option ⌥/);
  await page.click("#pick-target-layer");
  await page.waitForSelector(".layer-row.active .name:text('Башня маяка')");
  await page.waitForSelector(reason, { state: "detached" });
  assert.equal(await count(page), 40129);
  assert.ok(await page.isDisabled("#undo"));
});
