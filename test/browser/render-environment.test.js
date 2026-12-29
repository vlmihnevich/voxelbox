import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { editor } from "./launch.js";
import { openPanel } from "./panels.js";
import { VoxelDocument } from "../../src/model/document.ts";
import { VoxelVolume } from "../../src/model/volume.ts";
import { OrbitCamera } from "../../src/view/camera.ts";
import { initialData } from "../../src/scene/graph.ts";
import { encodeWorkspace, decodeWorkspace } from "../../src/io/project.ts";

const offline = process.env.VOXELBOX_RENDER_OFFLINE === "1";
const attachment = (name, buffer) => ({
  name,
  mimeType: "application/octet-stream",
  buffer: Buffer.from(buffer),
});
const mode = (page, name) => page.click('#modes [data-mode="' + name + '"]');
const finished = (page) =>
  page.waitForFunction(() => document.getElementById("render-panel").dataset.samples === "1");
const clickDownload = async (page, id) => {
  // Let the renderer present the updated frame between successive exports.
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
  const pending = page.waitForEvent("download");
  await page.click(id);
  return readFile(await (await pending).path());
};

function panorama(name, green) {
  const header = "#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y 2 +X 8\n";
  const row = Buffer.from([
    2,
    2,
    0,
    8,
    132,
    128,
    132,
    0,
    132,
    0,
    132,
    green ? 128 : 0,
    132,
    0,
    132,
    green ? 0 : 128,
    136,
    129,
  ]);
  return attachment(name, Buffer.concat([Buffer.from(header), row, row]));
}

function fixture(name) {
  const doc = new VoxelDocument(new VoxelVolume([5, 5, 5]));
  const camera = new OrbitCamera(doc.size);
  doc.visibleVolume.set(2, 2, 0, 1);
  camera.setView("front");
  camera.target = [2.5, 2.5, 0.5];
  doc.render = {
    sizeMode: "custom",
    width: 64,
    height: 64,
    samples: 1,
    bounces: 4,
    transparent: false,
    ground: false,
    sky: "uniform",
    skyPower: 0,
    sun: false,
    denoise: 0,
    antiAlias: false,
    exposure: 0,
    gamma: 1,
    tone: "linear",
  };
  return attachment(
    name,
    encodeWorkspace(initialData(doc), { mode: "model", camera: camera.snapshot() }),
  );
}

async function open(page, file) {
  await page.setInputFiles("#input", file);
  await page.waitForFunction(
    (name) => document.getElementById("filename").textContent === name,
    file.name,
  );
  await mode(page, "render");
  await finished(page);
}

async function pixel(page) {
  const bytes = await clickDownload(page, "#rt-save");
  return page.evaluate(async (b64) => {
    const img = await createImageBitmap(new Blob([Uint8Array.from(atob(b64), (x) => x.charCodeAt(0))]));
    const ctx = new OffscreenCanvas(img.width, img.height).getContext("2d");
    ctx.drawImage(img, 0, 0);
    return [...ctx.getImageData(0, 0, 1, 1).data];
  }, bytes.toString("base64"));
}

test("local HDR survives replacement, undo, removal, project reset and a saved VBOX", async (t) => {
  const { page, errors } = await editor(t, { width: 1180, height: 880 });
  if (offline) {
    await page.route(/^https?:/, (r) => r.abort());
    await page.goto(new URL("../../out/Voxelbox.html", import.meta.url).href);
    await openPanel(page, "palette");
    await page.locator("#swatches .chip").first().waitFor();
  }
  await page.evaluate(() =>
    Object.defineProperty(window, "showSaveFilePicker", { value: undefined, configurable: true }),
  );
  const green = panorama("green.hdr", true),
    blue = panorama("blue.hdr", false);
  await open(page, fixture("first.vbox"));
  assert.deepEqual(await pixel(page), [0, 0, 0, 255]);
  const load = async (file) => {
    await page.setInputFiles("#rt-hdr", file);
    await page.waitForFunction(
      (name) => document.querySelector(".rt-hdr button").textContent === name,
      file.name,
    );
    await finished(page);
  };
  await load(green);
  assert.deepEqual(await pixel(page), [0, 255, 0, 255]);
  await load(blue);
  assert.deepEqual(await pixel(page), [0, 0, 255, 255]);
  await page.click("#undo");
  await page.waitForFunction(
    () => document.querySelector(".rt-hdr button").textContent === "green.hdr",
  );
  assert.deepEqual(await pixel(page), [0, 255, 0, 255]);
  await page.getByRole("button", { name: "Убрать HDR" }).click();
  assert.deepEqual(await pixel(page), [0, 0, 0, 255]);
  await page.click("#undo");
  await page.locator("#rt-environmentPower").waitFor();
  await page.setInputFiles("#rt-hdr", attachment("bad.hdr", blue.buffer.subarray(0, -1)));
  await page.waitForFunction(() =>
    document.querySelector(".rt-hdr + .hint + [role=alert]").textContent.includes("HDR"),
  );
  assert.deepEqual(await pixel(page), [0, 255, 0, 255]);
  await page.fill("#rt-environmentRotation", "180");
  await page.press("#rt-environmentRotation", "Enter");
  await page.fill("#rt-environmentPower", "0.5");
  await page.press("#rt-environmentPower", "Enter");
  const rotated = await pixel(page);
  assert.ok(rotated[0] >= 127 && rotated[0] <= 129 && rotated[1] === 0 && rotated[2] === 0);
  const saved = await clickDownload(page, "#save");
  const loaded = decodeWorkspace(saved).data;
  assert.equal(loaded.environment.name, green.name);
  assert.deepEqual(Buffer.from(loaded.environment.bytes), green.buffer);
  assert.equal(loaded.render.skyPower, 0);
  assert.equal(loaded.render.environmentRotation, 180);
  assert.equal(loaded.render.environmentPower, 0.5);
  await open(page, fixture("without-hdr.vbox"));
  assert.deepEqual(await pixel(page), [0, 0, 0, 255]);
  await open(page, attachment("restored.vbox", saved));
  assert.deepEqual(await pixel(page), rotated);
  const invalid = JSON.parse(saved.toString());
  invalid.environment.data = "AA==";
  await page.setInputFiles("#input", attachment("corrupt.vbox", JSON.stringify(invalid)));
  await page.waitForFunction(() => document.getElementById("message").textContent.includes("HDR"));
  assert.equal(await page.textContent("#filename"), "restored.vbox");
  assert.deepEqual(await pixel(page), rotated);
  assert.deepEqual(errors, []);
});
