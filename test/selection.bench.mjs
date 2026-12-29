import { performance } from "node:perf_hooks";
import { OrbitCamera } from "../src/view/camera.ts";
import { screenSelection } from "../src/editor/screen.ts";
import { newBrush, visitWrites } from "../src/editor/brushes.ts";
import { VoxelVolume } from "../src/model/volume.ts";
import { VoxelDocument } from "../src/model/document.ts";
import { EditorSession } from "../src/editor/session.ts";

function time(fn, label) {
  const results = [];
  fn();
  let count;
  for (let i = 0; i < 7; i++) {
    const at = performance.now();
    count = fn();
    results.push(performance.now() - at);
  }
  console.log(label, "median", results.sort((a, b) => a - b)[3].toFixed(2), "ms,", count, "cells");
}
const points = Array.from({ length: 192 }, (_, i) => [
  400 + 300 * Math.cos((i * Math.PI) / 96),
  400 + 300 * Math.sin((i * Math.PI) / 96),
]);
for (const side of [64, 96, 128]) {
  const volume = new VoxelVolume([side, side, side]);
  for (let z = 0; z < side; z++)
    for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) volume.set(x, y, z, 1);
  const camera = new OrbitCamera(volume.size);
  camera.setView("top");
  const m = camera.matrix(800, 800).elements;
  for (const lasso of [false, true])
    time(
      () => screenSelection(volume, m, 800, 800, points, lasso).mask.count,
      side + "^3 " + (lasso ? "lasso" : "rectangle"),
    );
}
const session = new EditorSession(new VoxelDocument(new VoxelVolume([256, 256, 256])));
const brush = { ...newBrush(), shape: "line", radius: 31, even: true, mirror: [true, true, true] };
time(() => {
  let count = 0;
  visitWrites(
    {
      session,
      brush,
      start: [32, 128, 0],
      end: [39, 128, 0],
      normal: [0, 0, 1],
      tool: "add",
      color: 2,
    },
    () => count++,
  );
  return count;
}, "64^3 mirrored line");
