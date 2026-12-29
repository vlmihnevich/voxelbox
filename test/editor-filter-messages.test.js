import assert from "node:assert/strict";
import test from "node:test";
import { readFilterRequest, readFilterResult } from "../src/editor/filter-messages.ts";
import { filterSnapshot, applyFilter } from "../src/editor/filters.ts";
import { ShaderRegion } from "../src/editor/shader-region.ts";
import { EditorSession } from "../src/editor/session.ts";
import { VoxelDocument } from "../src/model/document.ts";
import { VoxelVolume } from "../src/model/volume.ts";

function sample() {
  const session = new EditorSession(new VoxelDocument(new VoxelVolume([3, 3, 3])));
  session.write([[1, 1, 1, 5]]);
  session.selectBox([0, 0, 0], [2, 2, 1]);
  session.saved = session.current;
  return session;
}

test("filter messages transfer the snapshot, preserve the live model and commit one reversible change", () => {
  const session = sample();
  const snapshot = filterSnapshot(session);
  const { source, mask } = snapshot.data;
  const message = structuredClone(
    { data: snapshot.data, options: { action: "dilate", color: 7 } },
    { transfer: [source.buffer, mask.buffer] },
  );
  assert.equal(source.byteLength, 0);
  const { data, options } = readFilterRequest(message);
  const before = data.source,
    after = applyFilter(data, options);
  const response = structuredClone({ before, after }, { transfer: [before.buffer, after.buffer] });
  assert.equal(session.dirty, false);
  const edit = readFilterResult(response);
  assert.ok(snapshot.commit(session, edit.before, edit.after));
  assert.equal(session.active.volume.count, 6);
  assert.equal(session.active.volume.get(1, 1, 2), 0);
  assert.ok(session.undo());
  assert.equal(session.dirty, false);
  assert.equal(session.active.volume.count, 1);
});

test("an unmasked external shader uses the complete input without copying the volume", () => {
  const data = { size: [2, 2, 1], source: Uint8Array.from([9, 0, 10, 0]) };
  const options = { action: "shader", code: "float map(vec3 p) { return voxel(p); }", color: 9 };
  const job = readFilterRequest({ data, options });
  assert.equal(job.data.mask, null);
  assert.equal(job.data.source, data.source);
  assert.equal(Object.hasOwn(data, "mask"), false);
  assert.throws(() => readFilterRequest({ data: { ...data, mask: new Uint8Array(3) }, options }));
});

test("invalid worker messages and incomplete shader frames never consume redo", () => {
  const session = sample();
  session.setColor(7, 123);
  session.undo();
  const region = new ShaderRegion(session, { min: [1, 0, 0], max: [2, 2, 1] });
  const { data } = region;
  const options = {
    action: "shader",
    color: 5,
    code: "float map(vec3 p) { return voxel(p); }",
    args: [1],
    mirror: [true, false, false],
    axes: [false, false, false],
    origin: data.origin,
    indices: [5],
    palette: session.doc.palette,
  };
  assert.equal(readFilterRequest({ data, options }).data, data);
  for (const input of [
    null,
    [],
    { data },
    { data, options: { ...options, args: [NaN] } },
    { data, options: { ...options, action: "unknown" } },
    { data, options: { ...options, indices: [256] } },
    { data, options: { ...options, mirror: [1, 0, 0] } },
    { data, options: { ...options, mirror: [true, , false] } },
    { data: { ...data, size: [0, 2, 1] }, options },
    { data: { ...data, source: new Uint8Array(1) }, options },
    { data: { ...data, mask: new Uint32Array(data.source.length) }, options },
  ])
    assert.throws(() => readFilterRequest(input));
  for (const output of [
    null,
    {},
    { before: data.source, after: [] },
    { before: data.source, after: new Uint8Array(1) },
  ])
    assert.throws(() => readFilterResult(output));
  assert.throws(() => readFilterResult({ error: "Ошибка GLSL" }), /Ошибка GLSL/);
  assert.throws(() => region.prepare(new Uint8Array(1), new Uint8Array(1)));
  assert.equal(region.commit(session), false);
  assert.equal(session.dirty, false);
  assert.ok(session.redo());
  assert.equal(session.doc.palette[7], 123);
});
