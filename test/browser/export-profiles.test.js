import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { unzipSync } from "../../node_modules/three/examples/jsm/libs/fflate.module.js";
import { encodeWorkspace } from "../../src/io/project.ts";
import { spriteFixtures } from "../reference/sprites.mjs";
import { editor } from "./launch.js";

async function open(t, name = "Unit", translation) {
  const { page, errors } = await editor(t, { width: 1280, height: 720 });
  t.after(() => assert.deepEqual(errors, []));
  const data = spriteFixtures()[name];
  if (translation) data.nodes[0].t = translation;
  await page.setInputFiles("#input", {
    name: name + ".vbox",
    buffer: Buffer.from(encodeWorkspace(data)),
    mimeType: "application/octet-stream",
  });
  await page.waitForFunction(
    (name) => document.querySelector("#filename").textContent === name + ".vbox",
    name,
  );
  const dialog = page.locator("#exchange-export");
  async function choose(kind) {
    await page.focus("#viewport");
    const input = page.locator("#command-console input");
    if (!(await input.isVisible())) await page.keyboard.press("F1");
    await input.fill("o " + kind);
    await input.press("Enter");
    await dialog.waitFor();
    assert.equal(await page.inputValue("#export-profile"), "magic");
  }
  async function submit() {
    const waiting = page.waitForEvent("download");
    await page.click("#export-confirm");
    const dl = await waiting;
    const buffer = await readFile(await dl.path());
    await dialog.waitFor({ state: "hidden" });
    return { name: dl.suggestedFilename(), buffer };
  }
  return { page, choose, submit };
}

test("F1 exports textured OBJ with local UV palette and individual cubes and cloud as PLY", async (t) => {
  const { page, choose, submit } = await open(t);
  await choose("obj");
  assert.equal(await page.inputValue("#export-axis"), "XZ-Y");
  assert.equal(await page.inputValue("#export-scale"), "0.1");
  assert.ok(await page.isChecked("#export-merge"));
  assert.ok(await page.isHidden("#export-offset"));
  const result = await submit();
  assert.match(result.name, /-obj.zip$/);
  const files = unzipSync(result.buffer);
  assert.deepEqual(Object.keys(files).sort(), ["model.mtl", "model.obj", "model.png"]);
  const model = Buffer.from(files["model.obj"]).toString();
  assert.match(model, /vt 0.001953125 0.5/);
  assert.match(model, /v -0.1 0.3 0.1/);
  assert.equal(model.match(/^f /gm).length, 12);
  assert.match(Buffer.from(files["model.mtl"]).toString(), /map_Kd model.png/);
  assert.deepEqual(
    await page.evaluate(
      async (data) => {
        const image = await createImageBitmap(new Blob([Uint8Array.from(data)]));
        const ctx = new OffscreenCanvas(256, 1).getContext("2d");
        ctx.drawImage(image, 0, 0);
        const bytes = ctx.getImageData(0, 0, 256, 1).data;
        return [image.width, image.height, ...bytes.slice(0, 4), ...bytes.slice(-4)];
      },
      [...files["model.png"]],
    ),
    [256, 1, 160, 146, 128, 255, 0, 0, 0, 0],
  );
  await choose("pcl");
  assert.equal(await page.inputValue("#export-axis"), "XYZ");
  assert.equal(await page.inputValue("#export-scale"), "1");
  assert.ok(await page.isHidden("#export-cw"));
  await page.locator("#export-offset input").first().fill("0.5");
  const cloud = await submit();
  assert.match(cloud.name, /-points.ply$/);
  assert.match(cloud.buffer.toString(), /^-0.5 -1 3 160 146 128$/m);
  await choose("cube");
  assert.equal(await page.inputValue("#export-margin"), "0.1");
  const cubic = await submit();
  assert.match(cubic.name, /-cubes.ply$/);
  assert.match(cubic.buffer.toString(), /^-0.095 -0.095 0.305 160 146 128$/m);
  await choose("mc");
  assert.match((await submit()).buffer.toString(), /element face 8/);
  assert.equal(await page.textContent("#dirty"), "");
});

test("profiled export preserves world origin, user scale and selection without changing the quick model exporter", async (t) => {
  const { page, choose, submit } = await open(t, "Unit", [20, -8, 5]);
  for (const [scope, x] of [
    ["scene", 19],
    ["selected", 19],
    ["model", -1],
  ]) {
    await choose("ply");
    await page.selectOption("#export-scope", scope);
    await page.fill("#export-scale", "0.5");
    await page.selectOption("#export-axis", "XZ-Y");
    await page.check("#export-cw");
    const text = (await submit()).buffer.toString();
    const vertices = text
      .split("end_header")[1]
      .trim()
      .split("\n")
      .slice(0, 24)
      .map((line) => line.split(" ").map(Number));
    const lo = [0, 1, 2].map((i) => Math.min(...vertices.map((v) => v[i])));
    assert.deepEqual(lo, x === 19 ? [9.5, 2.5, 4] : [-0.5, 1.5, 0]);
  }
  await choose("ply");
  assert.equal(await page.inputValue("#export-scale"), "0.5");
  await page.fill("#export-scale", "-1");
  await page.click("#export-confirm");
  assert.ok(await page.isVisible("#exchange-export"));
  await page.selectOption("#export-profile", "local");
  assert.ok(await page.isHidden("#export-scale"));
  assert.match((await submit()).buffer.toString(), /^1 2 3 160 146 128$/m);
  assert.equal(await page.textContent("#dirty"), "");
});

test("native sprite dimensions follow the active model, projection and view count at desktop and compact widths", async (t) => {
  const { page, choose, submit } = await open(t, "Duo");
  const size = ({ buffer }) => [buffer.readUInt32BE(16), buffer.readUInt32BE(20)];
  await choose("2d");
  assert.equal(await page.inputValue("#export-pixel"), "16");
  assert.equal(await page.isChecked("#export-shade"), true);
  assert.ok(await page.isHidden("#export-views"));
  assert.deepEqual(size(await submit()), [80, 112]);
  await choose("iso");
  assert.equal(await page.inputValue("#export-pixel"), "2");
  assert.equal(await page.inputValue("#export-views"), "4");
  assert.equal(await page.isChecked("#export-outline"), true);
  assert.deepEqual(size(await submit()), [100, 25]);
  await choose("iso");
  await page.selectOption("#export-views", "2");
  await page.fill("#export-rise", "8");
  await page.fill("#export-pixel", "3");
  assert.deepEqual(size(await submit()), [66, 37]);
  await choose("iso");
  for (const [width, height] of [
    [1280, 720],
    [1024, 600],
    [390, 844],
    [320, 640],
  ]) {
    await page.setViewportSize({ width, height });
    for (const kind of ["iso", "obj", "xyz", "planar", "cubes"]) {
      await page.selectOption("#export-format", kind);
      const bounds = await page.locator("#exchange-export").evaluate((el) => {
        const fields = [...el.querySelectorAll("input[type=number]:not([disabled]),select")].filter(
          (x) => x.offsetWidth > 0,
        );
        return [
          el.scrollWidth - el.clientWidth,
          el.getBoundingClientRect().right - window.innerWidth,
          Math.min(...fields.map((el) => el.offsetWidth)),
        ];
      });
      assert.ok(
        bounds[0] <= 1 && bounds[1] <= 0 && bounds[2] >= 24,
        JSON.stringify({ width, kind, bounds }),
      );
      if (process.env.EXPORT_LAYOUT && width !== 390 && width !== 1024)
        await page.screenshot({ path: process.env.EXPORT_LAYOUT + "-" + width + "-" + kind + ".png" });
    }
  }
  await page.click("#export-cancel");
  assert.equal(await page.textContent("#dirty"), "");
});
