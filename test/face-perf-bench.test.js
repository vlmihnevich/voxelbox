import test from "node:test";
import assert from "node:assert/strict";
import { VoxelDocument } from "../src/model/document.ts";
import { VoxelVolume } from "../src/model/volume.ts";
import { EditorSession } from "../src/editor/session.ts";
import { newBrush } from "../src/editor/brushes.ts";
import { FaceDraft } from "../src/editor/extrusion.ts";
import { faceHint } from "../src/editor/face-hint.ts";

// Optional large replay. Timings include the history command and exclude GPU
// work. In CI stay above the 220000-cell preview threshold on a smaller wall.
const bench = process.env.FACE_PERF_BENCH;
const size = bench ? 256 : 80;
const depth = size / 2 + 1;

for (const mode of ["mirror", "mask", "both"]) {
  test(`${mode} · hover, cancellation, reversal, commit, undo and redo on ${size}³`, (t) => {
    const volume = new VoxelVolume([size, size, size]);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) volume.set(x, y, 0, 1);
    const original = volume.clone();
    const session = new EditorSession(new VoxelDocument(volume));
    const stroke = {
      session,
      hit: [0, 0, 0],
      normal: [0, 0, 1],
      color: 3,
      tool: "add",
      brush: { ...newBrush(), shape: "face", mirror: [mode !== "mask", false, false] },
    };
    const margin = mode === "both" ? 7 : 0;
    const edge = size - margin - 1;
    if (mode !== "mirror") session.selectBox([margin, margin, 1], [edge, edge, size - 1]);
    const area = (size - 2 * margin) ** 2;
    const range = { min: [margin, margin, 1], max: [edge, edge, 1] };
    const hint = faceHint();
    const samples = [];
    function timed(name, callback) {
      const start = performance.now();
      const result = callback();
      samples.push(name + "=" + (performance.now() - start).toFixed(2));
      return result;
    }
    global.gc?.();
    const first = timed("hover", () => hint(stroke));
    assert.deepEqual(first.range, range);
    const cancelled = new FaceDraft(stroke);
    cancelled.move(depth);
    assert.equal(cancelled.measure().count, area * depth);
    cancelled.move(0);
    assert.equal(cancelled.measure().count, 0);
    assert.equal(cancelled.commit(session), false);
    assert.equal(session.dirty, false);
    assert.equal(session.undoStack.length, 0);
    assert.equal(hint(stroke), first);
    global.gc?.();
    const startMemory = process.memoryUsage();
    const draft = timed("draft", () => new FaceDraft(stroke));
    for (const d of [depth - 1, depth, depth + 1, depth]) {
      draft.move(d);
      const result = timed("depth " + d, () => draft.measure());
      assert.equal(result.count, area * d);
      assert.deepEqual(result.range, { ...range, max: [edge, edge, d] });
      assert.deepEqual(result.delta, [0, 0, d]);
      assert.equal(draft.preview, null);
    }
    const measured = process.memoryUsage();
    assert.equal(volume.sameCells(original), true);
    assert.ok(timed("commit", () => draft.commit(session)));
    const committed = process.memoryUsage();
    assert.equal(volume.count, size * size + area * depth);
    assert.equal(session.undoStack.length, 1);
    assert.equal(volume.get(edge, edge, depth + 1), 0);
    assert.equal(volume.get(edge, edge, depth), 3);
    assert.ok(!draft.matches(session));
    const changed = hint(stroke);
    assert.notEqual(changed, first);
    assert.equal(changed.range, undefined);
    timed("undo", () => session.undo());
    assert.ok(volume.sameCells(original));
    const refreshed = hint(stroke);
    assert.notEqual(refreshed, first);
    // The journal clears an editing selection on Undo. The cached bounds
    // must now include the whole restored face, including the old margins.
    assert.equal(session.selection, null);
    assert.deepEqual(refreshed.range, { min: [0, 0, 1], max: [size - 1, size - 1, 1] });
    if (mode !== "mirror") {
      session.selectBox([margin, margin, 1], [edge, edge, size - 1]);
      assert.deepEqual(hint(stroke).range, range);
    }
    session.redo();
    assert.equal(volume.count, size * size + area * depth);
    assert.equal(volume.get(edge, edge, depth), 3);
    if (bench) {
      t.diagnostic("ms " + samples.join(", "));
      const memory = (m) =>
        ["heapUsed", "arrayBuffers"].map((k) => (m[k] / 2 ** 20).toFixed(2)).join("/");
      t.diagnostic(
        "MiB heap/arrayBuffers before " +
          memory(startMemory) +
          ", after measure " +
          memory(measured) +
          ", after commit " +
          memory(committed) +
          ", process peak RSS " +
          (process.resourceUsage().maxRSS / 1024).toFixed(1),
      );
    }
  });
}
