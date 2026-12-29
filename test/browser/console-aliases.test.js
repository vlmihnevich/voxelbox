import { openMenu } from "./menubar.js";
import test from "node:test";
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
  const input = page.locator("#command-console input");
  async function run(line, fail = false) {
    await input.fill(line);
    await input.press("Enter");
    await page.waitForSelector("#command-console form button:enabled");
    const entry = page.locator("#command-console [role=log] p").last();
    const text = await entry.textContent();
    assert.equal(
      await entry.getAttribute("class"),
      fail ? "command-error" : "command-out",
      line + " → " + text,
    );
    return text;
  }
  return { page, run };
}

test("native view and import switches reuse the editor controls and leave history alone", async (t) => {
  const { page, run } = await open(t);
  for (const [cmd, field] of [
    ["ui dpi", "#high-dpi"],
    ["set option_import patt_match", "#lib-match"],
    ["set ui/scene.ruler", "#ruler"],
  ]) {
    const old = await page.isChecked(field);
    await run(cmd + " 1", true);
    await run(cmd + " | index 4", true);
    assert.equal(await page.isChecked(field), old);
    await run(cmd);
    assert.equal(await page.isChecked(field), !old);
    if (field === "#ruler") assert.ok(await page.isVisible("#camera-ruler"));
    await run(cmd);
    assert.equal(await page.isChecked(field), old);
  }
  await run("set ui/scene.cube");
  assert.equal(await page.inputValue("#view-widget"), "off");
  assert.ok(await page.isHidden("#view-cube"));
  await run("set ui/scene.cube");
  assert.equal(await page.inputValue("#view-widget"), "cube");
  assert.ok(await page.isVisible("#view-cube"));
  assert.ok(await page.isDisabled("#undo"));
  assert.equal(await page.textContent("#dirty"), "");
  await run("set pt_mtl_t glass | set pt_mtl _trans 0.4");
  assert.equal(await run("set pt_trans"), "pt_trans 0.4");
  await run("cmd undo");
  assert.equal(await page.textContent("#dirty"), "");
});

test("five menu prefixes use the matching controller and apply their actions only once", async (t) => {
  const { page, run } = await open(t);
  // Entering F1 normally dismisses a popup on focus. Exercise the adapter
  // while each actual popup is still open, before moving keyboard focus.
  const result = await page.evaluate(async () => {
    const { executeCommands } = await import("/src/ui/console-commands.ts");
    const ctx = { getSession: () => ({ journal: {} }) };
    return [
      ["anim", "frame-edit"],
      ["anim", "frame-config"],
      ["pal", "pal-more"],
      ["outline", "object-menu"],
      ["layer", "scene-layer-menu"],
    ].map(([menu, id]) => {
      const button = document.getElementById(id);
      const popup = document.getElementById(button.getAttribute("aria-controls"));
      const state = () => [button.getAttribute("aria-expanded"), popup.hidden];
      button.click();
      const before = state();
      executeCommands(ctx, "set ui/popup_" + (menu === "pal" ? "outline" : "pal") + ".hidden 1");
      const other = state();
      executeCommands(ctx, "set ui/popup_" + menu + ".hidden 1");
      return [before, other, state()];
    });
  });
  for (const states of result)
    assert.deepEqual(states, [
      ["true", false],
      ["true", false],
      ["false", true],
    ]);
  // The menubar mounts a portal only during interaction.
  await openMenu(page, "import");
  const closeMenu = (menu) =>
    page.evaluate(async (menu) => {
      const { executeCommands } = await import("/src/ui/console-commands.ts");
      executeCommands({ getSession: () => ({ journal: {} }) }, "set ui/popup_" + menu + ".hidden 1");
    }, menu);
  assert.equal(await page.getAttribute("#import-button", "aria-expanded"), "true");
  await closeMenu("pal");
  assert.ok(await page.isVisible("#import-menu"));
  await closeMenu("import");
  await page.waitForSelector("#import-menu", { state: "hidden" });
  assert.equal(await page.getAttribute("#import-button", "aria-expanded"), "false");
  await run("set ui/popup_anim.hidden 1 | asel all", true);
  await run("aadd");
  await run("set ui/popup_anim.hidden 1 | asel all");
  assert.equal(await page.locator("#frame-marks .chosen").count(), 1);
  assert.ok(await page.isVisible("#timeline"));
  await run("undo");
  await run("set ui/popup_pal.hidden 1 | pal_sel all");
  assert.equal(await page.textContent("#pal-count"), "255");
  await run("set ui/popup_pal.hidden 1 | pal_sel none");
  await run("set ui/popup_layer.hidden 1 | lay_vis -1 -2");
  await run("set ui/popup_outline.hidden 1 | ohide 1");
  await run("undo");
  assert.equal(await page.textContent("#dirty"), "");
});

test("both drop literals open only the animation chooser, preserve cancelled work and import looping sprites", async (t) => {
  const { page, run } = await open(t);
  const dialogs = [];
  page.on("filechooser", (f) => dialogs.push(f));
  for (const cmd of [
    "i /tmp/sprites.png | opack loop",
    "i <drop> | opack xform",
    "i <drop> | opack loop | undo",
    "set ui/popup_import.hidden 1 | i <drop> | opack loop 1",
    "set ui/popup_import.hidden 0 | open",
    "set ui/popup_pal.hidden 1 | i <drop> | opack loop",
    "opack loop",
  ])
    await run(cmd, true);
  assert.equal(dialogs.length, 0);
  const png = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 4;
    c.height = 2;
    const g = c.getContext("2d");
    g.fillRect(0, 0, 1, 1);
    g.fillRect(2, 0, 2, 2);
    return c.toDataURL().split(",")[1];
  });
  const file = { name: "motion.png", mimeType: "image/png", buffer: Buffer.from(png, "base64") };
  await run("voxel 2 2 2 5");
  for (const line of [
    "i <drop> | opack loop",
    'set ui/popup_import.hidden 1 | i "<drop>" | opack loop',
  ]) {
    const waiting = page.waitForEvent("filechooser");
    assert.match(await run(line), /нового проекта/);
    const picker = await waiting;
    assert.equal(await picker.element().getAttribute("id"), "frame-files");
    await picker.setFiles(file);
    await page.fill('dialog input[name="columns"]', "2");
    if (dialogs.length === 1) {
      await page.click("dialog button[value=cancel]");
      assert.equal(await run("info colors"), "5 × 1");
      await run("undo");
    } else {
      await page.click("dialog button[value=open]");
    }
  }
  await page.waitForFunction(() => document.getElementById("filename").textContent.includes("motion"));
  assert.equal(dialogs.length, 2);
  assert.equal(await page.textContent("#count"), "1");
  assert.equal(await page.getAttribute("#frame-loop", "aria-pressed"), "true");
  await page.click("#frame-next");
  assert.equal(await page.textContent("#count"), "4");
});
