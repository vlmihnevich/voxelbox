import test from "node:test";
import assert from "node:assert/strict";
import { editor } from "./launch.js";

const source = `// arg : { name='Тон' var='tone' range='1 128' step='0.25' value='4' }
float map(vec3 v) {
  return v.x < 1. && v.y < 1. && v.z < 1. ? tone + iIter + i_args[15] : voxel(v);
}`;

async function start(t) {
  const { page, errors } = await editor(t);
  t.after(() => assert.deepEqual(errors, []));
  await page.click("#file-button");
  await page.click("#new");
  await page.click("button[value=create]");
  await page.focus("#viewport");
  await page.keyboard.press("F1");
  const input = page.locator("#command-console input");
  let workers = 0;
  page.on("worker", (worker) => {
    if (worker.url().includes("filters-worker")) workers++;
  });
  async function run(text, fail = false) {
    await input.fill(text);
    await input.press("Enter");
    await page.waitForFunction(() => !document.querySelector("#command-console form button").disabled);
    const entry = page.locator("#command-console [role=log] p").last();
    const msg = await entry.textContent();
    assert.equal(
      await entry.getAttribute("class"),
      fail ? "command-error" : "command-out",
      text + " → " + msg,
    );
    return msg;
  }
  return { page, run, input, workers: () => workers };
}

test("F1 edits a single draft, respects range and step, and separates xs from saved and explicit runs", async (t) => {
  const { page, run, input, workers } = await start(t);
  await input.fill("set xs_it");
  await input.press("Tab");
  assert.equal(await input.inputValue(), "set xs_iter ");
  assert.equal(await run("set xs_arg_0"), "xs_arg_0 3");
  assert.match(await run("set xs_arg_1 7", true), /нет поля/);
  await run("xs_load");
  await page.setInputFiles("#fx-file", {
    name: "Paint.glsl",
    mimeType: "text/plain",
    buffer: Buffer.from(source),
  });
  await page.waitForFunction(() => document.querySelector("#fx-example").value === "Paint");
  const args = page.locator("#fx-args input");
  assert.equal(await args.count(), 16);
  assert.match(await args.first().getAttribute("title"), /xs_arg_0.+0.25/);
  await page.click("#fx-close");
  const saved = () => page.evaluate(() => localStorage.getItem("voxelbox.shaders.v1"));
  const original = await saved();
  await run("set xs_iter 3 | set xs_arg_0 7.25 | set xs_arg_15 3.75");
  for (const bad of ["0", "7.2", "129"])
    assert.match(await run("set xs_iter 5 | voxel 0 1 1 8 | set xs_arg_0 " + bad, true), /шаг 0.25/);
  assert.equal(
    await run("set xs_iter | set xs_arg_0 | set xs_arg_15"),
    "xs_iter 3\nxs_arg_0 7.25\nxs_arg_15 3.75",
  );
  await run("xs_load");
  assert.equal(await page.textContent("#fx-command"), "Черновик · xs");
  assert.ok(await page.isDisabled("#fx-delete"));
  await page.selectOption("#fx-example", "wave");
  assert.equal(await args.first().inputValue(), "3");
  await page.selectOption("#fx-example", "Paint");
  assert.equal(await args.first().inputValue(), "7.25");
  assert.equal(await args.last().inputValue(), "3.75");
  assert.equal(await page.inputValue("#fx-passes"), "3");
  await args.first().fill("");
  await page.click("#fx-close");
  await run("set xs_iter 4");
  await run("xs", true);
  assert.equal(await args.first().inputValue(), "");
  await run("set xs_arg_0 7.25 | set xs_iter 3");
  assert.equal(await page.textContent("#count"), "0");
  assert.equal(await page.textContent("#dirty"), "");
  assert.ok(await page.isDisabled("#undo"));
  assert.equal(workers(), 0);
  for (const [cmd, color] of [
    ["xs Paint", 4],
    ["xs custom", 11],
    ["xs -n 2 custom", 12],
    ["xs", 13],
  ]) {
    assert.match(await run(cmd), /Применено/);
    assert.equal(await run("info colors"), color + " × 1");
    await run("undo");
    assert.ok(await page.isDisabled("#undo"));
  }
  assert.equal(workers(), 4);
  assert.equal(await saved(), original);
  await run("xs_load");
  await page.click("#fx-reset");
  await page.click(".vb-dialog [value=reset]");
  await page.click("#fx-close");
  assert.equal(
    await run("set xs_iter | set xs_arg_0 | set xs_arg_15"),
    "xs_iter 1\nxs_arg_0 4\nxs_arg_15 0",
  );
});

test("editor, preview and F1 share arguments and passes with no history before explicit Apply", async (t) => {
  const { page, run, workers } = await start(t);
  await run("xs_load");
  await page.fill("#fx-code", source);
  await page.click("#fx-close");
  await run("set xs_arg_0 12 | set xs_arg_15 1 | set xs_iter 2");
  await run("xs_load");
  assert.equal(workers(), 0);
  await page.click('[data-fx="shader"]');
  await page.waitForSelector("#fx-dialog", { state: "hidden" });
  assert.equal(await run("info colors"), "14 × 1");
  await run("undo");
  await run("xs_load");
  await page.click("#fx-live");
  await page.click("#live-params summary");
  assert.equal(await page.inputValue("#live-passes"), "2");
  const tone = page.locator("#live-args input").first();
  assert.equal(await tone.inputValue(), "12");
  await tone.fill("7.1");
  assert.ok(await page.isDisabled("#shader-apply"));
  await tone.fill("30");
  await page.fill("#live-passes", "4");
  await page.waitForSelector("#shader-apply:enabled");
  assert.equal(await page.textContent("#dirty"), "");
  assert.equal(await page.textContent("#count"), "0");
  await page.click("#shader-apply");
  await page.focus("#viewport");
  await page.keyboard.press("F1");
  assert.equal(await run("info colors"), "34 × 1");
  await run("undo");
  assert.equal(await run("set xs_arg_0 | set xs_iter"), "xs_arg_0 30\nxs_iter 4");
  assert.ok(await page.isDisabled("#undo"));
  assert.equal(await page.textContent("#dirty"), "");
});
