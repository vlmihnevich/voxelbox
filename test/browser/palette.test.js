import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { editor } from "./launch.js";
import { openPanel } from "./panels.js";

async function setup(t) {
  const { page, errors } = await editor(t);
  await openPanel(page, "palette");
  await page.waitForSelector("#swatches .chip:nth-child(255)");
  t.after(() => assert.deepEqual(errors, []));
  return page;
}

const colors = (page) =>
  page.locator("#swatches .chip").evaluateAll((chips) => chips.map((c) => c.style.backgroundColor));
const chip = (page, i) => page.locator("#swatches .chip").nth(i - 1);
const selected = (page) =>
  page.locator('#swatches [aria-pressed="true"]').evaluateAll((chips) => chips.map((c) => +c.value));

test("rectangular palette selection, swap, gradient and group adjustment", async (t) => {
  const page = await setup(t);
  const before = await colors(page);
  await chip(page, 1).dragTo(chip(page, 18));
  assert.deepEqual(await selected(page), [1, 2, 17, 18]);
  await page.keyboard.down("Control");
  await chip(page, 1).dragTo(chip(page, 5));
  await page.keyboard.up("Control");
  assert.deepEqual(await selected(page), [5, 6, 21, 22]);
  const moved = await colors(page);
  for (const i of [0, 1, 16, 17]) {
    assert.equal(moved[i], before[i + 4]);
    assert.equal(moved[i + 4], before[i]);
  }
  await page.click("#undo");
  assert.deepEqual(await colors(page), before);
  await chip(page, 30).click();
  await chip(page, 38).click({ modifiers: ["Shift"] });
  assert.equal((await selected(page)).length, 9);
  await chip(page, 33).click({ modifiers: ["Control"] });
  assert.equal((await selected(page)).length, 8);
  await page.click("#pal-ramp");
  const ramp = await colors(page);
  assert.equal(ramp[29], before[29]);
  assert.equal(ramp[37], before[37]);
  assert.equal(ramp[32], before[32]);
  assert.notEqual(ramp[33], before[33]);
  await page.click("#pal-tune");
  await page.click('[data-space="rgb"]');
  await page.fill("#pal-channel-0", "-100");
  await page.click("#pal-apply");
  const changed = await colors(page);
  assert.notEqual(changed[29], ramp[29]);
  assert.equal(changed[32], ramp[32]);
  await page.click("#undo");
  assert.deepEqual(await colors(page), ramp);
});

test("palette row notes, usage mask and files survive an import or its cancellation", async (t) => {
  const page = await setup(t);
  const before = await colors(page);
  await page.click("#pal-filter");
  const hidden = await page.locator("#swatches .chip:disabled").count();
  assert.ok(hidden > 0 && hidden < 255);
  await page.click("#pal-filter");
  await chip(page, 255).click({ button: "right" });
  await page.click("#pal-notes-button");
  await page.fill("#pal-note", "Окна");
  await page.press("#pal-note", "Enter");
  assert.equal(await page.textContent("#pal-annotation"), "Окна");
  for (const format of ["json", "png", "rgb"]) {
    await page.click("#pal-more");
    await page.click("#pal-files-button");
    await page.selectOption("#pal-format", format);
    const [download] = await Promise.all([page.waitForEvent("download"), page.click("#pal-export")]);
    const data = await readFile(await download.path());
    if (format === "json") assert.equal(JSON.parse(data).notes[15], "Окна");
    await page.setInputFiles("#pal-file", {
      name: "rgb.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("#0000ef"),
    });
    await page.waitForFunction(
      () => document.querySelector(".chip").style.backgroundColor === "rgb(0, 0, 239)",
    );
    assert.notDeepEqual(await colors(page), before);
    await page.setInputFiles("#pal-file", {
      name: download.suggestedFilename(),
      mimeType: "application/octet-stream",
      buffer: data,
    });
    await page.waitForFunction(
      () => document.querySelector(".chip").style.backgroundColor !== "rgb(0, 0, 239)",
    );
    assert.deepEqual(await colors(page), before);
  }
  await page.setInputFiles("#pal-file", {
    name: "bad.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("999 256 0"),
  });
  await page.waitForFunction(() =>
    document.querySelector("#message").textContent.includes("Ошибка импорта"),
  );
  assert.deepEqual(await colors(page), before);
});

test("the renderer edits materials for a palette group as a single history entry", async (t) => {
  const page = await setup(t);
  await chip(page, 23).click();
  await chip(page, 25).click({ modifiers: ["Shift"] });
  await page.click('#modes [data-mode="render"]');
  await openPanel(page, "palette");
  await page.waitForSelector("#rt-type");
  await page.selectOption("#rt-type", "glass");
  await page.click('#modes [data-mode="model"]');
  await openPanel(page, "palette");
  async function readMaterials() {
    await page.click("#pal-more");
    await page.click("#pal-files-button");
    const [download] = await Promise.all([page.waitForEvent("download"), page.click("#pal-export")]);
    return JSON.parse(await readFile(await download.path(), "utf8")).materials;
  }
  const changed = await readMaterials();
  for (const index of [23, 24, 25]) assert.equal(changed[index]?.type, "glass");
  await page.click("#undo");
  const restored = await readMaterials();
  for (const index of [23, 24, 25]) assert.equal(restored[index], undefined);
});

test("HSV block, drag gradient and masked random colour can all be undone", async (t) => {
  const page = await setup(t);
  const original = await colors(page);
  await page.click("#color-code");
  await page.click("#color-plane", { position: { x: 170, y: 20 } });
  await page.click("#color-menu .primary");
  assert.notDeepEqual(await colors(page), original);
  await page.click("#undo");
  assert.deepEqual(await colors(page), original);
  await page.keyboard.down("Control");
  await page.keyboard.down("Alt");
  await chip(page, 17).dragTo(chip(page, 30));
  await page.keyboard.up("Alt");
  await page.keyboard.up("Control");
  assert.equal((await selected(page)).length, 14);
  assert.notDeepEqual(await colors(page), original);
  await page.click("#undo");
  await page.click("#select-layer");
  assert.equal(await page.getAttribute("main", "data-panel"), "tools");
  await openPanel(page, "palette");
  await page.click("#pal-more");
  await page.click("#pal-flag");
  const initialIndices = await selected(page);
  assert.ok(initialIndices.length > 1);
  await chip(page, 73).click();
  await chip(page, 76).click({ modifiers: ["Shift"] });
  await page.click("#pal-more");
  await page.click("#pal-random");
  await page.click("#pal-more");
  await page.click("#pal-flag");
  assert.deepEqual(await selected(page), [73, 74, 75, 76]);
  await page.click("#undo");
  await page.click("#select-layer");
  assert.equal(await page.getAttribute("main", "data-panel"), "tools");
  await openPanel(page, "palette");
  await page.click("#pal-more");
  await page.click("#pal-flag");
  assert.deepEqual(await selected(page), initialIndices);
});

test("four palette shortcuts share the preset menu, keep a full manual import and never open arbitrary paths", async (t) => {
  const page = await setup(t);
  const previous = await colors(page);
  const seen = [];
  page.on("filechooser", () => seen.push("picker"));
  page.on("request", (r) => {
    if (r.url().includes("/palette/pal")) seen.push(r.url());
  });
  await page.focus("#viewport");
  await page.keyboard.press("F1");
  const command = async (line, expected = "command-out") => {
    const field = page.locator("#command-console input");
    await field.fill(line);
    await field.press("Enter");
    await page.waitForFunction(() => !document.querySelector("#command-console form button").disabled);
    const last = page.locator("#command-console [role=log] p").last();
    assert.equal(await last.getAttribute("class"), expected, line + " → " + (await last.textContent()));
  };
  for (const [i, id] of ["basic", "artist", "gray", "clay"].entries()) {
    await command("i_pal open [[$/palette/pal" + i + ".png]]");
    assert.equal(await page.inputValue("#pal-preset"), id);
  }
  assert.deepEqual(new Set(await colors(page)), new Set(["rgb(75, 75, 75)"]));
  await command("undo");
  const gray = await colors(page);
  assert.equal(gray[0], "rgb(255, 255, 255)");
  assert.equal(gray[254], "rgb(1, 1, 1)");
  for (const attempt of [
    "i_pal open 4",
    "i_pal open https://example.org/a.png",
    "i_pal open [[$/palette/../pal0.png]]",
    "i_pal open /private/tmp/pal2.png",
  ])
    await command(attempt, "command-error");
  assert.deepEqual(await colors(page), gray);
  const png = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 1;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#cc9955";
    ctx.fillRect(0, 0, 255, 1);
    ctx.fillStyle = "#ffaa11";
    ctx.fillRect(23, 0, 1, 1);
    return canvas.toDataURL().split(",")[1];
  });
  await page.setInputFiles("#pal-file", {
    name: "pal1.png",
    mimeType: "image/png",
    buffer: Buffer.from(png, "base64"),
  });
  await page.waitForFunction(() => document.getElementById("pal-preset").value === "pal1");
  const manual = await colors(page);
  assert.equal(manual[23], "rgb(255, 170, 17)");
  await command("i_pal open 3");
  await command("i_pal open 1");
  assert.deepEqual(await colors(page), manual);
  assert.equal(await page.inputValue("#pal-preset"), "pal1");
  await page.keyboard.press("Escape");
  await page.click("#pal-more");
  await page.click("#pal-presets-button");
  await page.selectOption("#pal-preset", "artist");
  await page.click("#pal-default");
  assert.deepEqual(await colors(page), previous);
  assert.deepEqual(seen, []);
});
