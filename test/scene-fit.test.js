import test from "node:test";
import assert from "node:assert/strict";
import { VoxelDocument, layer } from "../src/model/document.ts";
import { VoxelVolume } from "../src/model/volume.ts";
import { Project } from "../src/scene/project.ts";
import { initialData, objectNode } from "../src/scene/graph.ts";
import { transformedCells, rotate, mirror } from "../src/scene/transform.ts";
import { fitObjects } from "../src/scene/fit.ts";
import { encodeWorkspace, decodeWorkspace } from "../src/io/project.ts";

function model(size, first, last) {
  const volume = new VoxelVolume(size);
  volume.set(...first, 7);
  volume.set(...last, 10);
  return new VoxelDocument(volume);
}
function key(frame, t, r = [1, 2, 3]) {
  return { frame, t, r };
}
function world(p) {
  const cells = [];
  for (const it of p.graph.items)
    for (const l of it.doc.layers)
      transformedCells(l.volume, it.matrix, (...v) =>
        cells.push([it.node.id, l.visible, ...v].join("|")),
      );
  return cells.sort();
}
function everyFrame(p) {
  const current = p.doc.frame;
  const all = Array.from({ length: 361 }, (_, f) => {
    p.setFrame(f);
    return world(p);
  });
  p.setFrame(current);
  return all;
}

test("multiple world fits preserve hidden cells, mirrored positions, parent cycles and every sampled pose", () => {
  const doc = model([17, 12, 20], [1, 4, 5], [5, 10, 11]);
  const hidden = layer("Скрыто", new VoxelVolume(doc.size));
  hidden.visible = false;
  hidden.volume.set(6, 8, 15, 17);
  doc.layers.push(hidden);
  const data = initialData(doc);
  data.timeline.interpolate = true;
  data.models.set("m2", model([24, 18, 8], [16, 1, 0], [21, 13, 4]));
  const group = objectNode("g", null, 0, "Сборка", [8, 23, 0]);
  group.r = rotate(1);
  group.keys = [key(8, [10, 1, 3]), key(61, [9, 10, -21], rotate(0))];
  group.loopTransform = true;
  const n = data.nodes[0];
  n.parent = "g";
  n.r = mirror(2);
  n.keys = [
    key(0, [0, 0, 0], mirror(0)),
    key(22, [5, 19, -7], rotate(0)),
    key(163, [-2, -4, 7], rotate(2)),
  ];
  n.loopTransform = true;
  data.nodes.push(group, objectNode("n2", "m2", 0, "Б", [7, 12, 20], "g"));
  const p = new Project(data);
  p.select("g");
  const before = everyFrame(p);
  assert.ok(fitObjects(p));
  assert.deepEqual(p.state.models.get("m1").size, [6, 7, 11]);
  assert.deepEqual(p.state.models.get("m2").size, [6, 13, 5]);
  assert.deepEqual(everyFrame(p), before);
  assert.deepEqual(
    everyFrame(new Project(decodeWorkspace(encodeWorkspace(p.doc.snapshot())).data)),
    before,
  );
  assert.equal(fitObjects(p), false);
  assert.equal(p.undoStack.length, 1);
  assert.ok(p.undo());
  assert.equal(p.active.doc, doc);
  assert.deepEqual(everyFrame(p), before);
  assert.ok(p.redo());
  assert.deepEqual(everyFrame(p), before);
});

test("linked shape frames use one fitted box, other placements retain the original document", () => {
  const data = initialData(model([16, 12, 10], [1, 1, 1], [4, 3, 2]));
  data.models.set("middle", model([12, 9, 16], [6, 3, 2], [7, 4, 3]));
  data.models.set("end", model([16, 20, 20], [1, 3, 7], [6, 4, 8]));
  data.nodes[0].shapes = [{ frame: 8, model: "middle" }];
  const second = objectNode("two", "end", 0, "Б", [20, 0, 0]);
  second.shapes = [
    { frame: 3, model: "middle" },
    { frame: 16, model: "end" },
  ];
  data.nodes.push(second, objectNode("other", "middle", 0, "В"));
  const p = new Project(data);
  const other = p.graph.byId.get("other").doc;
  p.select("two", "add");
  const before = everyFrame(p);
  assert.ok(fitObjects(p));
  assert.deepEqual(everyFrame(p), before);
  assert.equal(p.graph.byId.get("other").doc, other);
  p.setFrame(8);
  assert.equal(p.graph.byId.get("two").doc, p.graph.byId.get("n1").doc);
  assert.notEqual(p.active.doc, other);
  assert.equal(p.state.models.size, 4);
  assert.ok(p.undo());
  assert.equal(p.active.doc, other);
  assert.equal(p.state.models.size, 3);
});

test("a lock or invalid pivot prevents a partial fit", () => {
  const doc = model([32, 32, 32], [21, 1, 1], [23, 1, 4]);
  const data = initialData(doc);
  data.nodes[0].t = [1048576, 0, 0];
  const p = new Project(data);
  assert.throws(() => fitObjects(p), /за пределы/);
  doc.layers[0].locked = true;
  assert.throws(() => fitObjects(p), /блокиров/);
  assert.equal(p.state.models.get("m1"), doc);
  assert.equal(p.dirty, false);
});
