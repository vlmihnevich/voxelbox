import test from "node:test";
import assert from "node:assert/strict";
import { Euler, Quaternion, Vector3 } from "three";
import { VoxelDocument } from "../src/model/document.ts";
import { EditorSession } from "../src/editor/session.ts";
import { Manipulation } from "../src/editor/manipulation.ts";
import { makeFragment } from "../src/editor/region.ts";
import { turnFragment } from "../src/editor/transform.ts";
import { rotationSampler } from "../src/editor/rotation.ts";
import { rotationGesture } from "../src/ui/rotation.ts";

const rad = Math.PI / 180;
const orientation = (degrees) =>
  new Quaternion().setFromEuler(new Euler(...degrees.map((n) => n * rad), "ZYX"));
const cells = (fragment) => [...fragment.cells].sort();
function block(size) {
  return makeFragment(size, [3, 2, 1], true, (push) => {
    for (let z = 0; z < size[2]; z++)
      for (let y = 0; y < size[1]; y++)
        for (let x = 0; x < size[0]; x++) {
          const color = (x + size[0] * (y + size[1] * z)) % 256;
          if (color % 5) push(x, y, z, color);
        }
  });
}

test("combined quarter turns stay exact and each axis matches the original field tool", () => {
  const source = block([6, 5, 7]),
    rotate = rotationSampler(source);
  for (const x of [0, 90, -90, 180])
    for (const y of [0, 90, -90, 180])
      for (const z of [0, 90, -90, 180]) {
        const actual = rotate([x, y, z]);
        const expected = [x, y, z].reduce((f, d, i) => turnFragment(f, i, d), source);
        assert.deepEqual(actual.size, expected.size);
        assert.deepEqual(cells(actual), cells(expected));
      }
  for (let i = 0; i < 3; i++)
    for (const d of [-45, 12, 45, 50, 115.75]) {
      const values = [0, 0, 0];
      values[i] = d;
      assert.deepEqual(cells(rotate(values)), cells(turnFragment(source, i, d)));
    }
  assert.equal(rotate([180, 180, 180]), source);
  assert.equal(rotate([360, 0, -360]), source);
});

test("a compound rotation samples every destination centre from the original mask once", () => {
  const size = [18, 19, 20],
    source = block(size),
    rotate = rotationSampler(source);
  assert.ok(source.cells.length > 4096);
  const values = [18.31, -52.7, 34.5];
  const actual = rotate(values);
  const inverse = orientation(values).invert();
  const samples = new Map([...source.cells].map(([x, y, z, c]) => [[x, y, z].join(), c]));
  const expected = [];
  const [w, h, d] = actual.size;
  for (let z = 0; z < d; z++)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const point = new Vector3(x + 0.5 - w / 2, y + 0.5 - h / 2, z + 0.5 - d / 2).applyQuaternion(
          inverse,
        );
        const key = point
          .toArray()
          .map((n, i) => Math.floor(n + size[i] / 2))
          .join();
        const color = samples.get(key);
        if (color) expected.push([x, y, z, color]);
      }
  assert.deepEqual([...actual.cells], expected);
  assert.equal(actual.masked, true);
  assert.deepEqual(actual.origin, source.origin);
  assert.notDeepEqual(actual.size, values.reduce((f, n, i) => turnFragment(f, i, n), source).size);
  rotate([130, 50, 10]);
  assert.deepEqual([...rotate(values).cells], expected);
});

test("screen spin and trackball use the camera basis and drag-start rotation, including at the poles", () => {
  const view = orientation([67, 19, 32]);
  const initial = [25, -43, 61];
  for (const [mode, start, end, axis] of [
    ["screen", [100, 0], [0, -100], [0, 0, 1]],
    ["trackball", [0, 0], [100, 0], [0, 1, 0]],
    ["trackball", [0, 0], [0, 100], [1, 0, 0]],
  ]) {
    const move = rotationGesture(mode, view, initial, start, 100);
    const expected = new Quaternion().setFromAxisAngle(
      new Vector3(...axis).applyQuaternion(view),
      Math.PI / 2,
    );
    expected.multiply(orientation(initial));
    const next = move(end);
    assert.ok(orientation(next.values).angleTo(expected) < 1e-7);
    assert.deepEqual(move(start).values, initial);
    assert.deepEqual(move(end), next);
  }
  const top = new Quaternion();
  const tilt = rotationGesture("trackball", top, [0, 0, 0], [0, 0], 100);
  assert.deepEqual(tilt([100, 0]).values, [0, 90, 0]);
  assert.deepEqual(tilt([-100, 0]).values, [0, -90, 0]);
  assert.deepEqual(tilt([52, 0], 15).values, [0, 45, 0]);
  assert.deepEqual(tilt([52, 0], 5).values, [0, 45, 0]);
  assert.ok(Math.abs(tilt([99.99, 0]).values[1] - 89.991) < 1e-8);
  const reverse = rotationGesture("trackball", top, [0, 0, 0], [100, 0], 100)([-100, 0]);
  assert.ok(orientation(reverse.values).angleTo(orientation([0, 180, 0])) < 1e-7);
});

test("mask rotation protects unselected cells, overwrites occupied targets and restores all indices on undo", () => {
  const session = new EditorSession(new VoxelDocument());
  session.write([
    [10, 10, 10, 255],
    [12, 10, 10, 2],
    [10, 12, 10, 3],
    [11, 11, 10, 17],
    [12, 12, 10, 23],
  ]);
  session.selectCells([
    [10, 10, 10],
    [12, 10, 10],
    [10, 12, 10],
  ]);
  session.doc.materials[255] = { type: "emit", emission: 3 };
  const original = [...session.active.volume.occupied()];
  session.saved = session.current;
  const steps = session.undoStack.length;
  const draft = new Manipulation(session, "rotate");
  for (const values of [
    [17.2, 34.16, 28.33],
    [90, 0, 0],
    [0, 0, 90],
  ])
    assert.ok(draft.update(values));
  assert.deepEqual([...session.active.volume.occupied()], original);
  assert.equal(session.dirty, false);
  assert.equal(draft.preview.doc.materials, session.doc.materials);
  assert.equal(draft.preview.active.volume.get(12, 10, 10), 255);
  assert.ok(draft.commit());
  assert.equal(session.active.volume.get(11, 11, 10), 17);
  assert.equal(session.active.volume.get(12, 12, 10), 2);
  assert.equal(session.selectionCount, 3);
  assert.equal(session.isSelected(11, 11, 10), false);
  assert.equal(session.isSelected(12, 12, 10), true);
  assert.equal(session.undoStack.length, steps + 1);
  assert.equal(draft.commit(), false);
  const final = [...session.active.volume.occupied()];
  session.undo();
  assert.deepEqual([...session.active.volume.occupied()], original);
  assert.equal(session.dirty, false);
  assert.ok(session.redo());
  assert.deepEqual([...session.active.volume.occupied()], final);
});

test("invalid and stale layer turns cannot publish a preview, consume redo or mark a saved session dirty", () => {
  const session = new EditorSession(new VoxelDocument());
  session.write([
    [0, 0, 0, 1],
    [7, 0, 0, 15],
  ]);
  session.saved = session.current;
  session.write([[10, 0, 0, 20]]);
  session.undo();
  const draft = new Manipulation(session, "rotate");
  assert.ok(draft.update([0, 0, 180]));
  for (const values of [
    [0, 0, 90],
    [0, NaN, 90],
    [0, Infinity, 0],
  ]) {
    assert.equal(draft.update(values), false);
    assert.equal(draft.commit(), false);
    assert.equal(draft.preview, session);
  }
  assert.ok(draft.update([0, 0, 360]));
  assert.equal(draft.commit(), false);
  assert.equal(session.dirty, false);
  assert.ok(draft.update([0, 0, 180]));
  assert.ok(session.redo());
  assert.equal(draft.commit(), false);
  assert.equal(session.active.volume.count, 3);
  assert.equal(rotationSampler(block([255, 100, 1]))([0, 0, 18]), null);
});
