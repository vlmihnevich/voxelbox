import test from "node:test";
import assert from "node:assert/strict";
import { VoxelDocument } from "../src/model/document.ts";
import { VoxelVolume } from "../src/model/volume.ts";
import { EditorSession } from "../src/editor/session.ts";
import { applyFilter, filterSnapshot } from "../src/editor/filters.ts";
import { shaderArguments } from "../src/editor/filters-shader.ts";

function model(n) {
  return new EditorSession(new VoxelDocument(new VoxelVolume([n, n, n])));
}
function run(s, action, options = {}, mode) {
  const job = filterSnapshot(s, mode);
  const result = applyFilter(job.data, { action, color: 7, ...options });
  return job.commit(s, job.data.source, result);
}

test("shell thickness, enclosed versus open cavities and undo", () => {
  const s = model(7);
  s.selectBox([1, 1, 1], [5, 5, 5]);
  s.fill(3);
  s.clearSelection();
  assert.ok(run(s, "shell", { iterations: 2 }));
  assert.equal(s.active.volume.count, 124);
  s.undo();
  assert.ok(run(s, "shell"));
  assert.equal(s.active.volume.count, 98);
  assert.ok(run(s, "seal"));
  assert.equal(s.active.volume.count, 125);
  assert.equal(s.active.volume.get(3, 3, 3), 7);
  assert.equal(s.active.volume.get(1, 1, 1), 3);
  s.undo();
  s.write([[3, 3, 1, 0]]);
  assert.equal(run(s, "seal"), false);
  assert.equal(s.active.volume.count, 97);
});

test("morphology reads old neighbours and honors the exact mask", () => {
  const s = model(5);
  s.write([[2, 2, 2, 255]]);
  s.selectCells([
    [3, 2, 2],
    [1, 2, 2],
  ]);
  run(s, "dilate");
  assert.equal(s.active.volume.count, 3);
  s.undo();
  s.selectCells([
    [3, 2, 2],
    [1, 2, 2],
  ]);
  run(s, "dilate", {}, "outside");
  assert.equal(s.active.volume.count, 5);
  s.clearSelection();
  run(s, "smooth");
  assert.equal(s.active.volume.count, 1);
  run(s, "clean");
  assert.equal(s.active.volume.count, 0);
  s.undo();
  run(s, "dilate", { iterations: 2 });
  assert.equal(s.active.volume.count, 25);
  run(s, "erode", { iterations: 2 });
  assert.equal(s.active.volume.count, 1);
});

test("repeatable seeded terrain and noise, replace, paint, erase, undo", () => {
  const s = model(12);
  const options = { seed: 11, amount: 50, scale: 3 };
  run(s, "terrain", options);
  const first = filterSnapshot(s).data.source;
  assert.ok(s.active.volume.count && s.active.volume.count < 12 ** 3);
  s.undo();
  run(s, "terrain", options);
  assert.deepEqual(filterSnapshot(s).data.source, first);
  run(s, "noise", { ...options, operation: "replace" });
  const pattern = filterSnapshot(s).data.source;
  assert.notDeepEqual(pattern, first);
  s.undo();
  assert.deepEqual(filterSnapshot(s).data.source, first);
  run(s, "noise", { ...options, operation: "replace" });
  assert.deepEqual(filterSnapshot(s).data.source, pattern);
  run(s, "checker", { scale: 1, operation: "replace" });
  assert.equal(s.active.volume.count, 12 ** 3 / 2);
  run(s, "checker", { scale: 1, operation: "paint", color: 255 });
  assert.equal(s.active.volume.get(0, 0, 0), 255);
  run(s, "checker", { scale: 1, operation: "erase" });
  assert.equal(s.active.volume.count, 0);
});

test("late worker results cannot overwrite edits, changed masks or another layer", () => {
  const s = model(4);
  for (const change of [
    () => s.write([[1, 1, 1, 2]]),
    () => s.selectAll(),
    () => s.addLayer(),
    () => s.lock(),
  ]) {
    const job = filterSnapshot(s);
    change();
    const before = s.current;
    assert.throws(() => job.commit(s, job.data.source, job.data.source.fill(5)));
    assert.equal(s.current, before);
  }
});

test("shader metadata provides named numeric controls without interpreting source code", () => {
  const args =
    shaderArguments(`// arg : {name='Радиус' var='radius' range='2 15' step='0.5' value='4.5'}
    // arg : {var='bad name'}
    float map(vec3 v) { return radius; }`);
  assert.deepEqual(args[0], {
    label: "Радиус",
    variable: "radius",
    min: 2,
    max: 15,
    step: 0.5,
    value: 4.5,
  });
  assert.equal(args[1].variable, null);
});
