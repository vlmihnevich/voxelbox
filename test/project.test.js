import { test } from "node:test";
import assert from "node:assert/strict";
import { encodeProject, encodeWorkspace, decodeWorkspace } from "../src/io/project.ts";
import { beacon } from "../src/model/beacon.ts";
import { Project } from "../src/scene/project.ts";
import { Objects } from "../src/scene/objects.ts";
import { addFrame } from "../src/scene/animation.ts";

const parse = (bytes) => JSON.parse(new TextDecoder().decode(bytes));
const serialize = (data) => new TextEncoder().encode(JSON.stringify(data));
test("old v1 projects load with default flags and independently editable layers", () => {
  const data = parse(encodeProject(beacon()));
  for (const l of data.layers) delete l.locked;
  delete data.render;
  delete data.materials;
  delete data.cameras;
  delete data.notes;
  const { data: restored } = decodeWorkspace(serialize(data));
  const p = new Project(restored);
  assert.equal(p.doc.visibleVolume.count, 40129);
  assert.equal(p.session.active.locked, false);
  assert.deepEqual(p.doc.render, {});
});
test("workspace preserves shared models, locks, invisible layers, notes, rendering, keys and editor view", () => {
  const p = new Project(beacon()),
    o = new Objects(p);
  p.session.lock(p.session.doc.layers[0]);
  p.session.toggle(p.session.doc.layers[2]);
  p.doc.notes = ["Утро", "Туман"];
  o.duplicate(true, [30, 0, 0]);
  p.setFrame(10);
  addFrame(p, "keys");
  const view = { id: p.activeId, mode: "world", frame: 10 };
  const bytes = encodeWorkspace(p.doc.snapshot(), view);
  const loaded = decodeWorkspace(bytes);
  const copy = new Project(loaded.data);
  assert.equal(copy.state.nodes.length, 2);
  assert.equal(copy.state.models.size, 1);
  assert.equal(copy.session.doc.layers[0].locked, true);
  assert.equal(copy.session.doc.layers[2].visible, false);
  assert.deepEqual(copy.doc.notes, p.doc.notes);
  assert.deepEqual(copy.doc.materials[51], p.doc.materials[51]);
  assert.deepEqual(copy.doc.render, p.doc.render);
  assert.deepEqual(encodeWorkspace(copy.doc.snapshot(), loaded.view), bytes);
});
test("reject duplicate models, invalid packed volumes, cyclic references and truncated input", () => {
  const p = new Project(beacon()),
    original = encodeWorkspace(p.doc.snapshot());
  for (const mutate of [
    (d) => d.models.push(d.models[0]),
    (d) => (d.models[0].layers[0].data = "AAAAA"),
    (d) => (d.nodes[0].parent = d.nodes[0].id),
    (d) => (d.nodes[0].model = "bad"),
    (d) => (d.nodes[0].keys = [{ frame: 0, r: [1, 1, 3], t: [1, 1, 1] }]),
  ]) {
    const data = parse(original);
    mutate(data);
    assert.throws(() => decodeWorkspace(serialize(data)));
  }
  assert.throws(() => decodeWorkspace(original.slice(0, -5)));
});
