// node --expose-gc test/editor.bench.mjs [128|256]
import assert from "node:assert/strict";
import { platform, arch, cpus } from "node:os";
import { VoxelDocument } from "../src/model/document.ts";
import { VoxelVolume } from "../src/model/volume.ts";
import { EditorSession } from "../src/editor/session.ts";

const side = Number(process.argv[2] ?? 128);
assert([128, 256].includes(side));
const round = (n) => Number(n.toFixed(4));
function memory() {
  global.gc?.();
  const { heapUsed, arrayBuffers } = process.memoryUsage();
  return (heapUsed + arrayBuffers) / 1024 ** 2;
}
function sample(n, run) {
  const times = [];
  for (let i = 0; i < n + 8; i++) {
    const start = performance.now();
    run(i);
    if (i >= 8) times.push(performance.now() - start);
  }
  times.sort((a, b) => a - b);
  return { median: round(times[Math.floor(n / 2)]), p95: round(times[Math.floor(n * 0.95)]) };
}
function measure(step) {
  const before = memory();
  const base = new VoxelVolume([side, side, side]);
  for (let z = 0; z < side; z += step)
    for (let y = 0; y < side; y += step) for (let x = 0; x < side; x += step) base.set(x, y, z, 1);
  const doc = new VoxelDocument(base),
    s = new EditorSession(doc);
  s.addLayer();
  assert.equal(doc.visibleVolume.count, base.count);
  const modelMiB = round(memory() - before);
  function edit(i, force) {
    const index = (i % 2) * 2;
    s.write([[0, 0, 0, index]]);
    if (force) doc.invalidate();
    assert.equal(doc.visibleVolume.get(0, 0, 0), index || 1);
    assert.equal(doc.visibleVolume.count, base.count);
  }
  const local = sample(512, (i) => edit(i, false));
  const full = sample(64, (i) => edit(i, true));
  const undoRedo = sample(256, () => {
    s.undo();
    assert.equal(doc.visibleVolume.get(0, 0, 0), 1);
    s.redo();
    assert.equal(doc.visibleVolume.get(0, 0, 0), 2);
  });
  return {
    voxels: base.count,
    chunks: [...base.chunkKeys()].length,
    modelMiB,
    withHistoryMiB: round(memory() - before),
    history: s.undoStack.length,
    local,
    full,
    undoRedo,
  };
}
console.log(
  JSON.stringify(
    {
      node: process.version,
      platform: platform(),
      arch: arch(),
      cpu: cpus()[0].model,
      side,
      gc: !!global.gc,
      unit: "ms",
      sparse: measure(16),
      dense: measure(1),
    },
    null,
    2,
  ),
);
