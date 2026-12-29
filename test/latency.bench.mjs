// The complete editor, a trusted pointer and a hardware WebGL context.
// Run from the project root with node test/latency.bench.mjs.
import assert from "node:assert/strict";
import { editor } from "./browser/launch.js";

const windowSize = { width: 1366, height: 768 };
const warmup = 4,
  samples = 40,
  repeats = warmup + samples;
const cleanup = [];
import { instrument, summary } from "./latency-probe.mjs";
const round = (n) => Number(n.toFixed(2));

try {
  const { page, errors } = await editor(
    { after: (f) => cleanup.unshift(f) },
    { ...windowSize, hardware: true },
  );
  await page.waitForSelector("#layer-list .active");
  const info = await page.evaluate(instrument);
  assert.doesNotMatch(info.renderer, /swiftshader|software|llvmpipe/i);
  if (process.platform === "darwin") assert.match(info.renderer, /Metal/);
  console.log(
    JSON.stringify({
      chromium: page.context().browser().version(),
      ...windowSize,
      ...info,
      warmup,
      samples,
      ms: ["median", "p95", "max"],
    }),
  );
  const { mouse, keyboard } = page;
  const box = await page.locator("#viewport").boundingBox();
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2;
  const count = async () => Number((await page.textContent("#count")).replace(/\s/g, ""));
  const idle = () =>
    page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const mode = (op) =>
    page.evaluate((op) => {
      window.probe.mode = op;
    }, op);
  const undo = async (expected) => {
    await keyboard.press("Control+z");
    await idle();
    assert.equal(await count(), expected);
    assert.equal(await page.textContent("#dirty"), "");
  };
  // Style and layout counters also include work *after* the GL readback.
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Performance.enable");
  const metrics = async () =>
    Object.fromEntries(
      (await cdp.send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value]),
    );
  const demo = 40129;
  assert.equal(await count(), demo);
  for (const op of ["hover", "stroke", "rotate"]) {
    await mouse.move(x, y);
    if (op === "rotate") await mouse.down({ button: "right" });
    if (op === "stroke") await mouse.down();
    await idle();
    const before = await metrics();
    await mode(op);
    for (let i = 1; i <= repeats; i++) await mouse.move(x + i * 4, y + i * 2);
    await idle();
    await mode("");
    const after = await metrics();
    const delta = (name) => after[name] - before[name];
    console.log(
      JSON.stringify({
        op,
        events: repeats,
        layouts: delta("LayoutCount"),
        styles: delta("RecalcStyleCount"),
        layoutMsPerEvent: round((1000 * delta("LayoutDuration")) / repeats),
        styleMsPerEvent: round((1000 * delta("RecalcStyleDuration")) / repeats),
      }),
    );
    if (op === "rotate") await mouse.up({ button: "right" });
    if (op === "stroke") {
      await mouse.up();
      const added = (await count()) - demo;
      console.log(JSON.stringify({ op, added }));
      assert.equal(added, 22, "The fixed demo path should add 22 cells");
      await undo(demo);
    }
  }
  await page.click("#reset");
  await mouse.move(x, y);
  await idle();
  await mode("click");
  for (let i = 0; i < repeats; i++) {
    await mouse.click(x, y);
    await idle();
    assert.equal(await count(), demo + 1);
    await undo(demo);
  }
  await mode("");
  const { pending, results } = await page.evaluate(() => window.probe);
  assert.deepEqual(pending, []);
  for (const op of ["hover", "rotate", "stroke", "pointerdown", "pointerup"]) {
    const rows = results.filter((r) => r.op === op);
    assert.equal(rows.length, repeats, op);
    const measured = rows.slice(warmup);
    const timings = Object.fromEntries(
      ["input", "wait", "draw", "read", "total"].map((key) => [
        key,
        summary(measured.map((r) => r[key])),
      ]),
    );
    console.log(
      JSON.stringify({
        op,
        frames: new Set(measured.map((r) => r.frame)).size,
        ...timings,
        over33ms: measured.filter((r) => r.total > 1000 / 30).length,
      }),
    );
  }

  // Independent correctness check. Use known cells and no readback or
  // artificial delay between rapid clicks, so that edits can share a frame.
  for (const selector of [
    "#file-button",
    "#new",
    "button[value=create]",
    "#views",
    '[data-view="top"]',
  ]) {
    await page.click(selector);
  }
  const pitch = Math.min(box.width * 0.68, box.height * 0.76) / 32;
  const cell = (i, j) => [x + (i - 15.5) * pitch, y - (j - 15.5) * pitch];
  const position = async () => {
    await idle();
    return (await page.textContent("#position")).replace(/\s+/g, " ");
  };
  await mouse.move(...cell(4, 16));
  assert.equal(await position(), "X 4 Y 16 Z 0");
  await mouse.down();
  await mouse.move(...cell(27, 16), { steps: 10 });
  assert.equal(await position(), "X 27 Y 16 Z 0");
  await mouse.up();
  assert.equal(await count(), 24);
  await undo(0);
  for (let i = 4; i <= 27; i++) await mouse.click(...cell(i, 16));
  assert.equal(await count(), 24);
  for (let i = 23; i >= 0; i--) {
    await keyboard.press("Control+z");
    assert.equal(await count(), i);
  }
  assert.equal(await page.textContent("#dirty"), "");
  await page.keyboard.press("Tab");
  assert.equal(await page.getAttribute("body", "data-mode"), "world");
  assert.equal(await position(), await page.inputValue("#object-name"));
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ strokeCells: 24, rapidClicks: 24, undoSteps: 24, errors }));
} finally {
  for (const finish of cleanup) await finish();
}
