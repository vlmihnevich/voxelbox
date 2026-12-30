import { test } from "node:test";
import assert from "node:assert/strict";
import { editor } from "./launch.js";
import { openPanel } from "./panels.js";

const hardware = process.env.VOXELBOX_METAL === "1";
const mode = (p, m) => p.click("#modes [data-mode=" + m + "]");
const number = async (p, sel) => Number((await p.textContent(sel)).replace(/\D/g, ""));
async function scene(p, name) {
  await p.waitForFunction((n) => document.getElementById("filename").textContent === n + ".vbox", name);
  assert.equal(await p.getAttribute("body", "data-mode"), "world");
  assert.equal(await p.textContent("#size"), "1024 × 1024 × 1024");
  assert.ok(await p.isDisabled("#undo"));
}

test(
  "large examples load from both entry points, preserve reversible layers, play and enter the tracer",
  { skip: !hardware && "Set VOXELBOX_METAL=1 for the full 1024³ GPU run", timeout: 150000 },
  async (t) => {
    const { page: p, errors } = await editor(t, { hardware, width: 1280, height: 768 });
    t.after(() => assert.deepEqual(errors, []));
    p.setDefaultTimeout(35000);
    await p.click("#file-button");
    await p.click("#demo");
    await p.click("[data-example=Highlands]");
    await scene(p, "Цитадель облаков");
    assert.equal(await number(p, "#count"), 36427383);
    await openPanel(p, "layers");
    await p.getByRole("button", { name: "Скрыть Облака", exact: true }).click();
    assert.ok((await number(p, "#count")) < 36427383);
    await p.click("#undo");
    assert.equal(await number(p, "#count"), 36427383);
    await mode(p, "render");
    await p.waitForFunction(() => +document.querySelector("#render-panel").dataset.samples > 0);
    assert.equal(await p.textContent("#rt-render-error"), "");
    await mode(p, "world");
    await p.click("#read-guide");
    await p.click('#manual-chapters [href="/docs/worlds"]');
    await p.locator(".manual-places button").last().click();
    await p.locator(".manual-angles button").nth(1).click();
    await p.locator(".manual-world .manual-primary").click();
    await scene(p, "Неоновый меридиан");
    assert.equal(await number(p, "#count"), 44866117);
    assert.equal(await p.inputValue("#zoom-value"), "2.21");
    assert.equal(await p.inputValue("#object-name"), "Восточный экспресс");
    await p.focus("#viewport");
    await p.keyboard.press("Shift+Space");
    await p.waitForFunction(() => Number(document.getElementById("frame-current").value) > 0);
    await p.keyboard.press("Shift+Space");
    await mode(p, "model");
    await p.waitForSelector("body[data-mode=model]");
    assert.equal(await p.textContent("#size"), "176 × 20 × 20");
    await p.click("#add-layer");
    assert.equal(await p.textContent("#dirty"), "●");
    await p.click("#undo");
    await mode(p, "world");
    await mode(p, "render");
    await p.waitForFunction(
      () =>
        +document.querySelector("#render-panel").dataset.samples > 0 &&
        document.getElementById("rt-render-error").textContent === "",
    );
    assert.equal(await p.textContent("#dirty"), "");
  },
);
