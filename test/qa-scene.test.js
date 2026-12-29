import test from "node:test";
import assert from "node:assert/strict";
import { VoxelDocument } from "../src/model/document.ts";
import { Project } from "../src/scene/project.ts";
import { Objects } from "../src/scene/objects.ts";
import { evaluateGraph, initialData, objectNode } from "../src/scene/graph.ts";

const key = (frame, x) => ({ frame, r: [1, 2, 3], t: [x, 0, 0] });
const positions = (p) =>
  Array.from({ length: 7 }, (_, f) => evaluateGraph(p.state, f).byId.get("n1").transform.t[0]);

test("grouping preserves integer positions between keys on either side of the new pivot", () => {
  const data = initialData(new VoxelDocument());
  data.timeline.interpolate = true;
  data.nodes[0].keys = [key(0, 0), key(4, 2)];
  data.nodes.push(objectNode("n2", "m1", 0, "Copy", [10, 0, 0]));
  const p = new Project(data),
    objects = new Objects(p);
  p.select("n2", "add");
  const before = positions(p);
  assert.deepEqual(before, [0, 0, 1, 1, 2, 2, 2]);
  assert.ok(objects.group());
  assert.deepEqual(positions(p), before);
  assert.ok(p.undo());
  assert.deepEqual(positions(p), before);
});

test("ungroup preserves the parent's local transform loop after its last key", () => {
  const data = initialData(new VoxelDocument());
  const group = objectNode("group", null, 0, "Parent");
  group.loopTransform = true;
  group.keys = [key(0, 0), key(2, 5)];
  data.nodes[0].parent = group.id;
  data.nodes.unshift(group);
  const p = new Project(data),
    objects = new Objects(p);
  p.select(group.id);
  const before = positions(p);
  assert.deepEqual(before, [0, 0, 5, 0, 0, 5, 0]);
  assert.ok(objects.ungroup());
  assert.deepEqual(positions(p), before);
  assert.ok(p.undo());
  assert.deepEqual(positions(p), before);
});
