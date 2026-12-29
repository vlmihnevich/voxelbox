import test from "node:test";
import assert from "node:assert/strict";
import { VoxelDocument, layer } from "../src/model/document.ts";
import { VoxelVolume } from "../src/model/volume.ts";
import { initialData, objectNode } from "../src/scene/graph.ts";
import { Project } from "../src/scene/project.ts";
import { paintObjects } from "../src/scene/recolor.ts";
import { decodeWorkspace, encodeWorkspace } from "../src/io/project.ts";

function fixture() {
  const doc = new VoxelDocument(new VoxelVolume([6, 6, 6]));
  const put = (x, c, visible = true) => {
    const l = layer("Пласт " + x, new VoxelVolume(doc.size));
    l.volume.set(x, 0, 0, c);
    l.visible = visible;
    return l;
  };
  doc.layers = [put(0, 4), put(3, 15), put(5, 18, false)];
  doc.layers[2].locked = true;
  const data = initialData(doc);
  data.nodes.push(objectNode("n2", "m1", 0, "Другой вид", [8, 0, 3]));
  return data;
}
const colors = (it) => it.doc.layers.map((l) => l.volume.occupied().next().value[3]);
const saved = (p) => new Project(decodeWorkspace(encodeWorkspace(p.doc.snapshot())).data);

test("world paint updates a shared document once, preserves hidden parts and has a single undo", () => {
  const p = new Project(fixture()),
    model = p.active.doc;
  assert.equal(p.doc.visibleVolume.get(0, 0, 0), 4);
  assert.ok(paintObjects(p, 32));
  assert.equal(p.active.doc, model);
  assert.equal(p.doc.visibleVolume.get(0, 0, 0), 32);
  assert.equal(p.doc.visibleVolume.get(8, 0, 0), 32);
  assert.deepEqual(colors(p.active), [32, 32, 18]);
  assert.equal(p.state.models.size, 1);
  assert.equal(paintObjects(p, 32), false);
  assert.equal(p.undoStack.length, 1);
  p.session.undo();
  assert.equal(p.doc.visibleVolume.get(8, 0, 0), 4);
  assert.equal(p.dirty, false);
  assert.ok(p.redo());
  assert.deepEqual(colors(saved(p).active), [32, 32, 18]);
});

test("layer recolor isolates external users, including hidden references, and restores sharing on undo", () => {
  const data = fixture();
  data.layers.push({ ...data.layers[0], id: 1, name: "Другой слой" });
  data.nodes[1].layer = 1;
  data.nodes.push({ ...data.nodes[0], id: "hidden", visible: false }, { ...data.nodes[0], id: "twin" });
  const p = new Project(data),
    previous = p.active.model;
  assert.ok(paintObjects(p, 11));
  assert.notEqual(p.active.model, previous);
  assert.equal(p.graph.byId.get("twin").model, p.active.model);
  assert.deepEqual(colors(p.graph.byId.get("n2")), [4, 15, 18]);
  assert.deepEqual(colors(p.graph.byId.get("hidden")), [4, 15, 18]);
  assert.deepEqual(colors(saved(p).active), [11, 11, 18]);
  assert.equal(p.state.models.size, 2);
  p.undo();
  assert.equal(p.active.model, previous);
  assert.equal(p.state.models.size, 1);
  p.redo();
  assert.equal(p.state.models.size, 2);
});

test("painting animated instances creates one key on the held frame without overwriting adjacent models", () => {
  const data = fixture();
  data.nodes[0].shapes = [
    { frame: 0, model: "m1" },
    { frame: 6, model: "m1" },
  ];
  const p = new Project(data);
  p.setFrame(4);
  assert.ok(paintObjects(p, 14, "selection"));
  assert.deepEqual(colors(p.active), [14, 14, 18]);
  assert.deepEqual(colors(p.graph.byId.get("n2")), [4, 15, 18]);
  assert.deepEqual(
    p.active.node.shapes.map((k) => k.frame),
    [0, 4, 6],
  );
  p.setFrame(3);
  assert.deepEqual(colors(p.active), [4, 15, 18]);
  p.setFrame(6);
  assert.deepEqual(colors(p.active), [4, 15, 18]);
  p.undo();
  assert.equal(p.state.models.size, 1);
  assert.deepEqual(
    p.active.node.shapes.map((k) => k.frame),
    [0, 6],
  );
  p.redo();
  p.setFrame(5);
  assert.deepEqual(colors(p.active), [14, 14, 18]);
});

test("locked models, local layer locks and partial group edits reject the operation atomically", () => {
  const data = fixture();
  data.nodes[1].locked = true;
  const p = new Project(data);
  assert.throws(() => paintObjects(p, 18), /заблокирован/);
  assert.deepEqual(colors(p.active), [4, 15, 18]);
  p.active.doc.layers[0].locked = true;
  assert.throws(() => paintObjects(p, 18, "selection"), /заблокирован/);
  assert.equal(p.undoStack.length, 0);
  const groups = fixture();
  groups.nodes[1].name = groups.nodes[0].name;
  groups.nodes[1].t = groups.nodes[0].t;
  for (const i of [0, 1]) {
    const group = { ...objectNode("group" + i, null, 0, "Группа", [8 * i, 0, 0]), groupRef: "pair" };
    groups.nodes[i].parent = group.id;
    groups.nodes.push(group);
  }
  const q = new Project(groups);
  q.select("group0");
  assert.throws(() => paintObjects(q, 10, "selection"), /связанных групп/);
  assert.equal(q.undoStack.length, 0);
  assert.ok(paintObjects(q, 10));
  assert.deepEqual(colors(q.active), [10, 10, 18]);
});
