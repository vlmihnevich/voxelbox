import { openMenu } from "./menubar.js";
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { editor } from "./launch.js";

async function exportFromMenu(page, id) {
  await openMenu(page, "export");
  let button = "#export-" + id;
  if (!["obj", "ply", "slices"].includes(id)) {
    await page.locator("#export-more").click();
    await page.locator("#export-format").selectOption(id);
    button = "#export-confirm";
  }
  const waiting = page.waitForEvent("download");
  await page.locator(button).click();
  const dl = await waiting;
  return {
    name: dl.suggestedFilename(),
    buffer: await readFile(await dl.path()),
    mimeType: "application/octet-stream",
  };
}

test("import OBJ and MTL, export the colored solid and reopen both slice formats", async (t) => {
  const { page, errors } = await editor(t, { width: 1220, height: 810 });
  await page.locator("#mesh-files").setInputFiles([
    {
      name: "square.obj",
      mimeType: "text/plain",
      buffer: Buffer.from(
        "mtllib blue.mtl\nv 0 0 0\nv 1 0 0\nv 1 1 0\nv 0 1 0\nusemtl blue\nf 1 2 3 4",
      ),
    },
    { name: "blue.mtl", mimeType: "text/plain", buffer: Buffer.from("newmtl blue\nKd 0 0 1") },
  ]);
  await page.locator("#exchange-size").fill("12");
  await page.locator("#exchange-submit").click();
  await page.waitForFunction(() => document.querySelector("#filename").textContent === "square.vbox");
  assert.equal(await page.locator("#count").textContent(), "144");
  const obj = await exportFromMenu(page, "obj");
  assert.match(obj.buffer.toString(), /^v \S+ \S+ \S+ 0 0 1$/m);
  const xyz = await exportFromMenu(page, "xyz");
  assert.equal(xyz.buffer.toString().trim().split("\n").length, 144);
  assert.match(xyz.buffer.toString(), /^0 0 0 0 0 255/);
  const ply = await exportFromMenu(page, "ply");
  assert.match(ply.buffer.toString(), /^ply\nformat ascii/);
  const mtl = await exportFromMenu(page, "obj-mtl");
  assert.ok(mtl.buffer.includes("model.mtl"));
  const planar = await exportFromMenu(page, "planar");
  const iso = await exportFromMenu(page, "iso");
  assert.deepEqual([planar.buffer.readUInt32BE(16), planar.buffer.readUInt32BE(20)], [12, 12]);
  assert.deepEqual([iso.buffer.readUInt32BE(16), iso.buffer.readUInt32BE(20)], [48, 26]);
  const mc = await exportFromMenu(page, "mc");
  assert.match(mc.buffer.toString(), /Voxelbox MC/);
  const cubes = await exportFromMenu(page, "cubes");
  assert.equal(cubes.buffer.toString().match(/^o voxel_/gm).length, 144);
  const qb = await exportFromMenu(page, "qb");
  const xraw = await exportFromMenu(page, "xraw");
  const slab = await exportFromMenu(page, "slab");
  assert.ok(qb.name.endsWith(".qb"));
  assert.ok(xraw.name.endsWith(".xraw"));
  assert.ok(slab.name.endsWith(".slab.vox"));
  const sheet = await exportFromMenu(page, "slices");
  const zip = await exportFromMenu(page, "slices-zip");
  assert.ok(zip.buffer.includes("z000.png"));
  await page.locator("#image-files").setInputFiles({ ...sheet, mimeType: "image/png" });
  assert.equal(await page.locator("#exchange-mode").inputValue(), "sheet");
  await page.locator("#exchange-submit").click();
  await page.locator("#exchange-dialog").waitFor({ state: "hidden" });
  assert.equal(await page.locator("#count").textContent(), "144");
  await page.locator("#image-files").setInputFiles({ ...zip, mimeType: "application/zip" });
  await page.locator("#exchange-submit").click();
  await page.locator("#exchange-dialog").waitFor({ state: "hidden" });
  assert.equal(await page.locator("#count").textContent(), "144");
  await page.locator("#mesh-files").setInputFiles(ply);
  await page.locator("#exchange-size").fill("6");
  await page.locator("#exchange-submit").click();
  await page.locator("#exchange-dialog").waitFor({ state: "hidden" });
  assert.equal(await page.locator("#count").textContent(), "36");
  for (const file of [qb, xraw, slab, xyz]) {
    await page.locator("#input").setInputFiles({ ...file, name: "from-" + file.name });
    const expected = "from-" + file.name.replace(/\.[^.]+$/, "") + ".vbox";
    await page.waitForFunction(
      (name) => document.querySelector("#filename").textContent === name,
      expected,
    );
    assert.equal(await page.locator("#count").textContent(), "144");
  }
  await openMenu(page, "export");
  await page.locator("#export-more").click();
  await page.locator("#export-format").selectOption("qb");
  await page.locator("#export-scope").selectOption("selected");
  await page.locator("#export-local").check();
  const pending = page.waitForEvent("download");
  await page.locator("#export-confirm").click();
  const archive = await pending;
  assert.ok((await readFile(await archive.path())).includes(".qb"));
  await page.locator("#mesh-files").setInputFiles({
    name: "broken.obj",
    mimeType: "text/plain",
    buffer: Buffer.from("v 0 0 0\nf 1 2 3"),
  });
  await page.locator("#exchange-submit").click();
  await page.locator("#exchange-error").waitFor();
  assert.match(await page.locator("#exchange-error").textContent(), /вершин/);
  await page.locator("#exchange-cancel").click();
  assert.equal(await page.locator("#count").textContent(), "144");
  assert.deepEqual(errors, []);
});
