import assert from "node:assert/strict";
import { editor } from "./browser/launch.js";
import { instrument, summary } from "./latency-probe.mjs";
import { VoxelVolume } from "../src/model/volume.ts";
import { VoxelDocument } from "../src/model/document.ts";
import { OrbitCamera } from "../src/view/camera.ts";
import { initialData } from "../src/scene/graph.ts";
import { encodeWorkspace } from "../src/io/project.ts";

const cleanup = [];
try {
  const { page, errors } = await editor(
    { after: (fn) => cleanup.unshift(fn) },
    { width: 1366, height: 768, hardware: true },
  );
  await page.waitForSelector(".layer-row.active");
  const plane = new VoxelVolume([256, 256, 256]);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) plane.set(x, y, 0, 2);
  const orbit = Object.assign(new OrbitCamera(plane.size), {
    target: [128, 128, 74],
    pitch: 0.53,
    zoom: 1,
  });
  const bytes = encodeWorkspace(initialData(new VoxelDocument(plane)), {
    camera: orbit.snapshot(),
    color: 25,
  });
  await page.setInputFiles("#input", {
    name: "Floor.vbox",
    mimeType: "application/octet-stream",
    buffer: Buffer.from(bytes),
  });
  await page.waitForFunction(() => document.querySelector("#filename").textContent === "Floor.vbox");
  const rect = await page.locator("#viewport").boundingBox();
  const point = (depth, shift = 0) => {
    const [x, y] = orbit.screen([128.5 + shift, 128.5, 1 + depth], rect.width, rect.height);
    return [x + rect.x, y + rect.y];
  };
  const idle = () =>
    page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const mode = (name) =>
    page.evaluate((n) => {
      window.probe.mode = n;
    }, name);
  const rows = () => page.evaluate(() => window.probe.results.splice(0));
  const reading = async (n) => {
    const result = await page.evaluate(() => ({
      delta: [...document.querySelectorAll("#guide-info b")].map((b) => Number(b.textContent)),
      total: Number(document.querySelector("#guide-volume").textContent.replace(/\D/g, "")),
      voxels: Number(document.querySelector("#count").textContent.replace(/\D/g, "")),
    }));
    assert.deepEqual(result, { delta: [0, 0, n], total: n * 65536, voxels: 65536 });
  };
  const count = async (n) =>
    assert.equal(Number((await page.textContent("#count")).replace(/\D/g, "")), 65536 * n);
  const info = await page.evaluate(instrument);
  assert.doesNotMatch(info.renderer, /swiftshader|software|llvmpipe/i);
  console.log(JSON.stringify({ ...info, ms: ["median", "p95", "max"] }));
  await page.keyboard.press("g");
  const { mouse } = page;
  for (const mirror of [false, true]) {
    if (mirror) await page.click('[data-mirror="x"]');
    await idle();
    await mode("cold");
    await mouse.move(...point(0));
    await idle();
    await mode("hover");
    for (let i = 1; i <= 20; i++) await mouse.move(...point(0, i % 2 ? i : 0));
    await idle();
    await mode("click");
    await mouse.down();
    await idle();
    await reading(1);
    await mode("first");
    for (const d of [2, 3, 4]) {
      await mouse.move(...point(d));
      await idle();
      await reading(d);
    }
    await mode("jump");
    await mouse.move(...point(108));
    await idle();
    await reading(108);
    for (const [op, start, step] of [
      ["forward", 109, 1],
      ["back", 147, -1],
    ]) {
      await mode(op);
      for (let i = 0; i < 40; i++) await mouse.move(...point(start + i * step));
      await idle();
      await reading(start + 39 * step);
    }
    await mode("click");
    await mouse.up();
    await idle();
    await mode("");
    await count(109);
    const events = await rows();
    for (const [op, group] of Object.entries(Object.groupBy(events, (e) => e.op))) {
      const get = (name) => summary(group.map((row) => row[name]));
      console.log(
        JSON.stringify({
          mirror,
          op,
          events: group.length,
          frames: new Set(group.map((g) => g.frame)).size,
          input: get("input"),
          draw: get("draw"),
          total: get("total"),
        }),
      );
    }
    assert.equal(events.filter((e) => e.op === "forward").length, 40);
    assert.equal(events.filter((e) => e.op === "back").length, 40);
    await page.keyboard.press("Control+z");
    await idle();
    await count(1);
    assert.ok(await page.isDisabled("#undo"));
    assert.equal(await page.textContent("#dirty"), "");
  }
  assert.deepEqual(errors, []);
} finally {
  for (const fn of cleanup) await fn();
}
