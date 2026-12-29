// Optional hardware check. Invoke explicitly with node --test test/render-photo-metal.mjs.
// The downloaded PNG stays in Playwright's temporary directory. Validation
// keeps a 64 KiB input block and one decoded scanline, never a 576 MB bitmap.
import test from "node:test";
import assert from "node:assert/strict";
import { open } from "node:fs/promises";
import { pipeline } from "node:stream/promises";
import { createInflate, crc32 } from "node:zlib";
import { editor } from "./browser/launch.js";
import { VoxelVolume } from "../src/model/volume.ts";
import { VoxelDocument } from "../src/model/document.ts";
import { initialData } from "../src/scene/graph.ts";
import { encodeWorkspace } from "../src/io/project.ts";

const edge = 12000;
const stride = 1 + edge * 4;

async function checkPNG(filename) {
  const file = await open(filename, "r");
  const { size } = await file.stat();
  let consumed = 0,
    streams = 0,
    rows = 0,
    offset = 0,
    clear = 0,
    red = 0,
    blue = 0;
  async function read(n) {
    const out = Buffer.allocUnsafe(n);
    let at = 0;
    while (at < n) {
      const { bytesRead } = await file.read(out, at, n - at);
      assert.ok(bytesRead > 0, "unexpected end of file");
      at += bytesRead;
    }
    consumed += n;
    return out;
  }
  async function* compressed() {
    assert.equal((await read(8)).toString("hex"), "89504e470d0a1a0a");
    let first = true;
    while (true) {
      const head = await read(8),
        length = head.readUInt32BE(0),
        type = head.toString("ascii", 4);
      if (first) assert.equal(type, "IHDR");
      first = false;
      let crc = crc32(head.subarray(4));
      if (type === "IHDR") {
        assert.equal(length, 13);
        const header = await read(length);
        assert.deepEqual([header.readUInt32BE(0), header.readUInt32BE(4)], [edge, edge]);
        assert.deepEqual([...header.subarray(8)], [8, 6, 0, 0, 0]);
        crc = crc32(header, crc);
      } else if (type === "IDAT") {
        streams++;
        for (let left = length; left > 0;) {
          const chunk = await read(Math.min(65536, left));
          crc = crc32(chunk, crc);
          left -= chunk.length;
          yield chunk;
        }
      } else {
        assert.equal(type, "IEND");
        assert.equal(length, 0);
      }
      assert.equal((await read(4)).readUInt32BE(0), crc, "PNG CRC for " + type);
      if (type === "IEND") break;
    }
    assert.equal(consumed, size);
  }
  async function checkRows(source) {
    const row = Buffer.allocUnsafe(stride);
    for await (const block of source) {
      for (let start = 0; start < block.length;) {
        const count = Math.min(block.length - start, stride - offset);
        block.copy(row, offset, start, start + count);
        offset += count;
        start += count;
        if (offset === stride) {
          assert.equal(row[0], 1, "Sub row filter");
          for (let i = 5; i < stride; i++) row[i] += row[i - 4];
          for (let i = 1; i < stride; i += 4) {
            if (!row[i + 3]) clear++;
            else if (row[i] > row[i + 2] + 40) red++;
            else if (row[i + 2] > row[i] + 40) blue++;
          }
          rows++;
          offset = 0;
        }
      }
    }
  }
  try {
    await pipeline(compressed(), createInflate({ chunkSize: 65536 }), checkRows);
  } finally {
    await file.close();
  }
  assert.equal(rows, edge);
  assert.equal(offset, 0);
  assert.ok(clear > (edge * edge) / 4 && red > 1000000 && blue > 1000000, "visible geometry and alpha");
  return { size, streams, rows, decodedBytes: rows * stride, clear, red, blue };
}

test(
  "Metal renders 12000² RGBA at one path per pixel through the photo dialog",
  { timeout: 240000 },
  async (t) => {
    const { page, errors } = await editor(t, { hardware: true, width: 1152, height: 720 });
    const volume = new VoxelVolume([16, 16, 16]),
      doc = new VoxelDocument(volume);
    for (let x = 1; x < 15; x++)
      for (let y = 2; y < 14; y++)
        for (let z = 0; z < (x < 8 ? 11 : 7); z++) volume.set(x, y, z, x < 8 ? 2 : 1);
    doc.palette[1] = 0x1c58ee;
    doc.palette[2] = 0xee401b;
    doc.render = {
      sizeMode: "custom",
      width: edge,
      height: edge,
      samples: 1,
      bounces: 3,
      transparent: true,
      denoise: 0,
    };
    const buffer = Buffer.from(encodeWorkspace(initialData(doc), { mode: "model" }));
    await page.setInputFiles("#input", {
      name: "metal-photo.vbox",
      mimeType: "application/octet-stream",
      buffer,
    });
    await page.waitForFunction(
      () => document.getElementById("filename").textContent === "metal-photo.vbox",
    );
    await page.click('#modes [data-mode="render"]');
    await page.waitForFunction(
      () => document.getElementById("render-panel").dataset.samples === "1",
      null,
      { timeout: 30000 },
    );
    const renderer = await page.evaluate(() => {
      const gl = document.getElementById("render-canvas").getContext("webgl2");
      const info = gl.getExtension("WEBGL_debug_renderer_info");
      return info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL);
    });
    assert.match(renderer, /Metal/i);
    t.diagnostic(renderer);
    await page.locator("#render-panel").getByRole("button", { name: "Кадр", exact: true }).click();
    assert.equal(await page.inputValue("#rt-width"), String(edge));
    assert.equal(await page.inputValue("#rt-height"), String(edge));
    const start = performance.now();
    const received = page.waitForEvent("download", { timeout: 190000 });
    await page.click("#rt-photo");
    const download = await received;
    const path = await download.path();
    const renderTime = performance.now() - start;
    const result = await checkPNG(path);
    t.diagnostic(
      JSON.stringify({
        ...result,
        renderMs: Math.round(renderTime),
        verifyMs: Math.round(performance.now() - start - renderTime),
      }),
    );
    assert.deepEqual(errors, []);
  },
);

test(
  "Metal issues exactly 100000 sample draws on a one-pixel frame",
  { timeout: 120000 },
  async (t) => {
    const { page, errors } = await editor(t, { hardware: true, width: 1152, height: 720 });
    const volume = new VoxelVolume([1, 1, 1]),
      doc = new VoxelDocument(volume);
    volume.set(0, 0, 0, 1);
    doc.palette[1] = 0xff0000;
    doc.render = {
      sizeMode: "custom",
      width: 1,
      height: 1,
      samples: 100000,
      bounces: 2,
      antiAlias: false,
      sunPower: 2,
      sunPitch: 55,
      clamp: 5000,
      denoise: 0,
      transparent: true,
    };
    const buffer = Buffer.from(encodeWorkspace(initialData(doc), { mode: "model" }));
    await page.setInputFiles("#input", {
      name: "metal-samples.vbox",
      mimeType: "application/octet-stream",
      buffer,
    });
    await page.waitForFunction(
      () => document.getElementById("filename").textContent === "metal-samples.vbox",
    );
    await page.evaluate(() => {
      const canvas = document.getElementById("render-canvas");
      const api = WebGL2RenderingContext.prototype;
      const draw = api.drawArrays,
        bind = api.bindFramebuffer;
      let target = null;
      window.samplingDraws = 0;
      api.bindFramebuffer = function (where, fbo) {
        if (this.canvas === canvas) target = fbo;
        return bind.call(this, where, fbo);
      };
      api.drawArrays = function (...args) {
        if (this.canvas === canvas && target) window.samplingDraws++;
        return draw.apply(this, args);
      };
    });
    const start = performance.now();
    await page.click('#modes [data-mode="render"]');
    await page.waitForFunction(
      () => document.getElementById("render-panel").dataset.samples === "100000",
      null,
      { timeout: 100000 },
    );
    const result = await page.evaluate(() => {
      const canvas = document.getElementById("render-canvas");
      const gl = canvas.getContext("webgl2"),
        info = gl.getExtension("WEBGL_debug_renderer_info");
      return {
        draws: window.samplingDraws,
        size: [canvas.width, canvas.height],
        renderer: gl.getParameter(info.UNMASKED_RENDERER_WEBGL),
        error: gl.getError(),
      };
    });
    assert.match(result.renderer, /Metal/i);
    assert.equal(result.error, 0);
    assert.equal(result.draws, 100000);
    assert.deepEqual(result.size, [1, 1]);
    t.diagnostic(JSON.stringify({ ...result, elapsedMs: Math.round(performance.now() - start) }));
    assert.equal(await page.inputValue("#rt-clamp"), "5000");
    const waiting = page.waitForEvent("download");
    await page.click("#rt-save");
    const download = await waiting;
    const f = await open(await download.path(), "r");
    const png = await f.readFile();
    await f.close();
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1, 1]);
    const color = await page.evaluate(async (b64) => {
      const img = await createImageBitmap(
        new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))]),
      );
      const ctx = new OffscreenCanvas(1, 1).getContext("2d");
      ctx.drawImage(img, 0, 0);
      return [...ctx.getImageData(0, 0, 1, 1).data];
    }, png.toString("base64"));
    assert.ok(color[0] > 100 && color[1] < 5 && color[2] < 5 && color[3] === 255);
    assert.deepEqual(errors, []);
  },
);
