import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { unzipSync } from "three/examples/jsm/libs/fflate.module.js";
import { decodeSceneVox, encodeSceneVox } from "../src/io/vox-scene.ts";
import { VoxelDocument, layer } from "../src/model/document.ts";
import { VoxelVolume } from "../src/model/volume.ts";
import { initialData, objectNode, evaluateGraph } from "../src/scene/graph.ts";
import { Project } from "../src/scene/project.ts";
import { transformedCells } from "../src/scene/transform.ts";
import { executeCommands } from "../src/ui/console-commands.ts";
import { info, difference, suite } from "./reference/paired-data.mjs";

function command(p, text, profile = "magic") {
  return executeCommands(
    { profile, getProject: () => p, getSession: () => p.session, getColor: () => 79 },
    text,
  );
}

function model(size, cells) {
  const volume = new VoxelVolume(size);
  for (const cell of cells) volume.set(...cell);
  return new VoxelDocument(volume);
}

function world(p, frame = 0) {
  return evaluateGraph(p.state, frame).items.map((it) => {
    const rows = [];
    transformedCells(it.doc.visibleVolume, it.matrix, (...values) => rows.push(values));
    return rows.sort();
  });
}

test("model transforms reproduce 26 archived native exports and undo in one step", () => {
  const archive = unzipSync(readFileSync(new URL("../parity/measurements.zip", import.meta.url)));
  const file = (name) => archive["REF-06/" + name + ".vox"];
  const { cases } = suite(false);
  const operations = [
    "FlipX",
    "RotX",
    "RotZ",
    "MirrorX",
    "DiagZ",
    "Angle",
    "Shear",
    "Scale",
    "ScaleX",
    "Repeat",
    "Half",
    "Double",
    "Shrink",
  ];
  for (const key of ["QOdd", "QEven"])
    for (const title of operations) {
      const id = key + title;
      const p = new Project(decodeSceneVox(file(key)).data);
      const snapshot = () => info(encodeSceneVox(p.doc.snapshot()));
      const expect = (name) => {
        const diff = difference(snapshot(), info(file(name)));
        assert.ok(diff.same, id + " " + JSON.stringify(diff));
      };
      command(p, cases[id].command);
      assert.equal(p.undoStack.length, 1, id);
      expect("M" + id);
      assert.ok(p.undo());
      expect(key);
      assert.ok(p.redo());
      expect("M" + id);
    }
});

test("a mask rotates locally, mirrors around the grid, scales and halves without touching landmarks", () => {
  const shape = [
    [5, 3, 4, 6],
    [6, 3, 4, 6],
    [7, 3, 4, 6],
    [8, 3, 4, 6],
    [8, 4, 4, 6],
    [7, 5, 6, 6],
  ];
  const markers = [
    [1, 1, 1, 32],
    [14, 12, 10, 38],
  ];
  const p = new Project(model([16, 14, 12], [...shape, ...markers]));
  const s = p.session;
  for (const [line, count, point] of [
    ["flip x", 6, [5, 4, 4]],
    ["rot90 z", 6, [5, 5, 6]],
    ["rot90 x", 6, [8, 5, 5]],
    ["mir x", 8, [10, 3, 4]],
    ["dia z", 12, [3, 8, 4]],
    ["scale xy 2", 24, [10, 5, 4]],
    ["repeat xy 2", 24, [9, 7, 6]],
    ["x2", 48, [8, 7, 8]],
    ["xh", 3, [6, 4, 5]],
  ]) {
    s.selectColor(6);
    command(p, line);
    assert.equal(s.selectionCount, count, line);
    assert.equal(s.active.volume.count, count + 2, line);
    assert.equal(s.active.volume.get(...point), 6, line);
    assert.ok(s.isSelected(...point), line);
    for (const [x, y, z, index] of markers) {
      const j = line === "dia z" ? y + 1 : y;
      assert.equal(s.active.volume.get(x, j, z), index, line);
      assert.equal(s.isSelected(x, j, z), false, line);
    }
    assert.ok(p.undo());
    assert.deepEqual(s.doc.size, [16, 14, 12]);
  }
});

test("crop keeps world coordinates through instance rotations, nested groups, pose keys and undo", () => {
  const data = initialData(
    model(
      [12, 9, 8],
      [
        [2, 1, 1, 7],
        [6, 3, 2, 11],
      ],
    ),
  );
  const group = objectNode("parent", null, 0, "Group", [-7, 1, 4]);
  group.r = [3, 1, 2];
  const second = objectNode("second", "m1", 0, "Linked", [12, 13, 18], group.id);
  second.r = [-2, 1, 3];
  second.keys = [{ frame: 1, t: [3, 1, 2], r: [1, -2, 3] }];
  data.nodes.push(group, second);
  const p = new Project(data);
  const original = [world(p), world(p, 1)];
  command(p, "shrink");
  assert.deepEqual(p.active.doc.size, [5, 3, 2]);
  assert.deepEqual([world(p), world(p, 1)], original);
  p.undo();
  assert.deepEqual(p.active.doc.size, [12, 9, 8]);
  assert.deepEqual([world(p), world(p, 1)], original);
  p.redo();
  assert.deepEqual([world(p), world(p, 1)], original);
});

test("multi-axis expansion checks all axes and layers atomically before publishing", () => {
  const doc = model(
    [128, 129, 1],
    [
      [0, 0, 0, 11],
      [127, 128, 0, 134],
    ],
  );
  const other = layer("Hidden", new VoxelVolume(doc.size));
  other.volume.set(6, 8, 0, 221);
  other.visible = false;
  doc.layers.unshift(other);
  const p = new Project(doc);
  const initial = doc.layers.map((l) => l.volume);
  const unchanged = () => {
    assert.deepEqual(doc.size, [128, 129, 1]);
    assert.equal(p.undoStack.length, 0);
    doc.layers.forEach((l, i) => assert.equal(l.volume, initial[i]));
  };
  for (const line of ["repeat xy 2", "scale xy 2", "x2", "rot90 x", "scale x 2 | repeat x 2"]) {
    assert.throws(() => command(p, line));
    unchanged();
  }
  other.locked = true;
  for (const line of ["scale x 2", "repeat x 2", "xh"]) {
    assert.throws(() => command(p, line));
    unchanged();
  }
  other.locked = false;
  command(p, "scale x 2");
  assert.deepEqual(doc.size, [256, 129, 1]);
  assert.equal(other.volume.get(70, 8, 0), 221);
  assert.equal(p.session.active.volume.get(255, 128, 0), 134);
  assert.ok(p.undo());
  unchanged();
});

test("halving keeps isolated detail and deterministically chooses the first colour across chunks", () => {
  const p = new Project(
    model(
      [18, 19, 20],
      [
        [3, 5, 7, 11],
        [4, 5, 7, 12],
        [5, 5, 7, 13],
        [6, 5, 7, 14],
        [6, 6, 7, 14],
        [7, 5, 7, 34],
        [8, 5, 7, 20],
        [10, 9, 9, 16],
        [12, 9, 11, 17],
        [13, 10, 13, 18],
      ],
    ),
  );
  command(p, "xh");
  const v = p.session.active.volume;
  assert.equal(v.count, 6);
  assert.equal(v.get(1, 2, 3), 11);
  assert.equal(v.get(2, 2, 3), 13);
  assert.equal(v.get(3, 2, 3), 34);
  assert.equal(v.get(6, 4, 6), 18);
  const single = new Project(model([6, 6, 6], [[5, 5, 5, 132]]));
  for (const profile of ["magic", "voxelbox"]) {
    command(single, "xh", profile);
    assert.equal(single.session.active.volume.get(2, 2, 2), 132);
    single.undo();
  }
});

test("out-of-bounds shear and blocked crop do not lose the mask, content or redo state", () => {
  const p = new Project(
    model(
      [8, 8, 8],
      [
        [2, 1, 1, 5],
        [7, 6, 6, 5],
      ],
    ),
  );
  const s = p.session;
  s.selectColor(5);
  const before = s.selection;
  const initial = s.active.volume;
  assert.throws(() => command(p, "shear z 1 0"));
  assert.equal(s.selection, before);
  assert.equal(s.active.volume, initial);
  s.active.locked = true;
  assert.throws(() => command(p, "shrink"));
  assert.equal(s.selection, before);
  assert.equal(s.active.volume, initial);
  assert.equal(p.undoStack.length, 0);
});

test("F1 undo restores the original mask dimensions after expansion", () => {
  const p = new Project(
    model(
      [4, 2, 1],
      [
        [0, 0, 0, 7],
        [3, 1, 0, 7],
      ],
    ),
  );
  const s = p.session;
  p.journal.restoresSelection = true;
  s.selectColor(7);
  command(p, "repeat x 2");
  assert.deepEqual(s.selection.mask.size, [8, 2, 1]);
  assert.equal(s.selectionCount, 4);
  assert.ok(s.undo());
  assert.deepEqual(s.selection.mask.size, [4, 2, 1]);
  assert.equal(s.selectionCount, 2);
  assert.ok(s.redo());
  assert.deepEqual(s.selection.mask.size, [8, 2, 1]);
  assert.equal(s.selectionCount, 4);
});
