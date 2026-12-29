import test from "node:test";
import assert from "node:assert/strict";
import { VoxelDocument } from "../src/model/document.ts";
import { VoxelVolume } from "../src/model/volume.ts";
import { EditorSession } from "../src/editor/session.ts";
import { newBrush } from "../src/editor/brushes.ts";
import { FaceDraft } from "../src/editor/extrusion.ts";
import { faceHint } from "../src/editor/face-hint.ts";

// The default scene is deliberately small. Run ARCH05_BENCH=1 for timings
// on broad walls, with the same correctness checks and no hardware thresholds.
for (const size of process.env.ARCH05_BENCH ? [64, 128, 256] : [16]) {
  test(`mirror and full box mask on a symmetric floor · ${size}³`, (t) => {
    const volume = new VoxelVolume([size, size, size]);
    for (let x = 0; x < size; x++) for (let y = 0; y < size; y++) volume.set(x, y, 0, 3);
    const session = new EditorSession(new VoxelDocument(volume));
    const stroke = {
      session,
      hit: [0, 0, 0],
      normal: [0, 0, 1],
      brush: { ...newBrush(), shape: "face" },
      tool: "add",
      color: 4,
    };
    const hint = faceHint();
    const first = hint(stroke);
    const start = performance.now();
    for (let i = 0; i < 1000; i++)
      assert.equal(hint({ ...stroke, hit: [i % size, (i >> 8) % size, 0] }), first);
    if (process.env.ARCH05_BENCH)
      t.diagnostic("1000 warm hovers, ms " + (performance.now() - start).toFixed(2));
    for (const mode of ["plain", "mirror", "mask"]) {
      if (mode === "mask") session.selectBox([0, 0, 0], [size - 1, size - 1, size - 1]);
      stroke.brush.mirror[0] = mode === "mirror";
      const draft = new FaceDraft(stroke);
      const times = [];
      for (const extra of [0, 1, 2, 3]) {
        const depth = size / 2 + extra;
        draft.move(depth);
        const start = performance.now();
        const result = draft.measure();
        if (extra) times.push((performance.now() - start).toFixed(2));
        assert.equal(result.count, depth * size * size);
        assert.deepEqual(result.delta, [0, 0, depth]);
        assert.equal(volume.count, size * size);
      }
      if (process.env.ARCH05_BENCH) t.diagnostic(mode + " ms " + times.join(", "));
      draft.move(0);
      assert.equal(draft.commit(session), false);
      assert.equal(session.dirty, false);
    }
  });
}
