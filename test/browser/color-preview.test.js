import test from "node:test";
import assert from "node:assert/strict";
import { editor } from "./launch.js";
import { openPanel } from "./panels.js";

async function fixture(t) {
  const { page, errors } = await editor(t);
  await page.waitForSelector("#layer-list .layer-row");
  t.after(() => assert.deepEqual(errors, []));
  const shot = async () => {
    await page.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
    );
    const box = await page.locator("#viewport").boundingBox();
    return page.screenshot({
      clip: {
        x: box.x + 0.27 * box.width,
        y: box.y + 0.14 * box.height,
        width: box.width * 0.44,
        height: 0.6 * box.height,
      },
    });
  };
  return { page, shot };
}

test("hue drag recolors the raster while held, Escape cancels, pointerup creates one undo", async (t) => {
  const { page, shot } = await fixture(t);
  await openPanel(page, "palette");
  const h = await page.locator("#channel-h").boundingBox();
  const original = await shot();
  const preview = async () => {
    await page.mouse.move(h.x + h.width * 0.18, h.y + h.height / 2);
    await page.mouse.down();
    await page.mouse.move(h.x + h.width * 0.52, h.y + h.height / 2, { steps: 5 });
    assert.equal(await page.textContent("#dirty"), "");
    assert.ok(await page.isDisabled("#undo"));
    const current = await shot();
    assert.ok(!original.equals(current));
    return current;
  };
  await preview();
  await page.keyboard.press("Escape");
  await page.mouse.up();
  assert.ok(original.equals(await shot()));
  const chosen = await preview();
  await page.mouse.up();
  assert.equal(await page.textContent("#dirty"), "●");
  assert.ok(chosen.equals(await shot()));
  await page.click("#undo");
  assert.equal(await page.textContent("#dirty"), "");
  assert.ok(original.equals(await shot()));
});

test("HEX and group adjustment preview in world and closing the popup restores the original colors", async (t) => {
  const { page, shot } = await fixture(t);
  await page.click("#modes [data-mode=world]");
  await openPanel(page, "palette");
  const original = await shot();
  await page.click("#color-code");
  await page.fill("#hex-field", "#0088EE");
  assert.ok(!original.equals(await shot()));
  await page.keyboard.press("Escape");
  assert.ok(original.equals(await shot()));
  await page
    .locator("#swatches .chip")
    .nth(26)
    .click({ modifiers: ["Shift"] });
  await page.click("#pal-tune");
  await page.fill("#pal-channel-0", "120");
  assert.ok(!original.equals(await shot()));
  await page.keyboard.press("Escape");
  assert.ok(original.equals(await shot()));
  assert.equal(await page.textContent("#dirty"), "");
  assert.ok(await page.isDisabled("#undo"));
});

test("render preview updates the albedo pass and cancels without a hidden command", async (t) => {
  const { page, shot } = await fixture(t);
  await page.keyboard.press("F2");
  await openPanel(page, "palette");
  await page.waitForSelector("#rt-type");
  const initialSamples = "64";
  await page.waitForFunction(
    (value) => document.querySelector("#rt-samples").value === value,
    initialSamples,
  );
  await page.evaluate(() => {
    for (const [key, value] of Object.entries({
      sizeMode: "custom",
      width: 320,
      height: 320,
      pass: "albedo",
      antiAlias: false,
      samples: 1,
    })) {
      const input = document.getElementById("rt-" + key);
      if (typeof value === "boolean") input.checked = value;
      else input.value = value;
      input.dispatchEvent(new Event("change", { bubbles: true }));
    }
  });
  async function frame() {
    await page.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
    );
    await page.waitForFunction(() => document.getElementById("render-panel").dataset.samples === "1");
    return shot();
  }
  const original = await frame();
  await page.click("#color-code");
  await page.fill("#hex-field", "#45EE91");
  assert.ok(!original.equals(await frame()));
  await page.keyboard.press("Escape");
  assert.ok(original.equals(await frame()));
  await page.click("#undo");
  await page.waitForFunction(
    (value) => document.querySelector("#rt-samples").value === value,
    initialSamples,
  );
});
