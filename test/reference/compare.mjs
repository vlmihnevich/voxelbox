// Compare the OUTPUT of a native Save As, not a second serialization made by
// our own encoder. Native saves can renumber shapes and expand unused slots.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { decodeSceneVox } from "../../src/io/vox-scene.ts";
import { evaluateGraph } from "../../src/scene/graph.ts";
import { emissionEnergy, defaultSettings } from "../../src/model/materials.ts";
import { blocks } from "../../src/io/vox-binary.ts";

const [original, resaved] = process.argv.slice(2);
if (!original || !resaved) throw Error("Pass original.vox and the separate result of Save As.");
const input = readFileSync(original),
  output = readFileSync(resaved);
assert.ok(!output.equals(input), "The file has not been rewritten.");
assert.equal(output.readUInt32LE(4), 200);
const main = [...blocks(output)];
assert.ok(
  main.filter(([id]) => id === "MATL").length >= 255,
  "Expected a complete native material table",
);
const flat = input.readUInt32LE(4) === 150;
const [a, b] = [input, output].map((bytes) => decodeSceneVox(bytes).data);
assert.deepEqual(a.palette, b.palette);
const same = (actual, expected, tolerance, label) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, label + ": " + actual + " / " + expected);
const pairs = new Map(),
  sources = new Map();
let cells = 0,
  poses = 0;
function model(x, y) {
  if (pairs.has(x)) {
    assert.equal(pairs.get(x), y, "a reference was split");
    return;
  }
  assert.ok(!sources.has(y), "independent models merged");
  pairs.set(x, y);
  sources.set(y, x);
  const v = x.visibleVolume,
    w = y.visibleVolume;
  assert.deepEqual(w.size, v.size);
  assert.equal(w.count, v.count);
  v.forEach((i, j, k, color) => assert.equal(w.get(i, j, k), color));
  cells += v.count;
}
if (flat) {
  assert.equal(b.models.size, 1);
  model([...a.models.values()][0], [...b.models.values()][0]);
} else {
  assert.equal(b.nodes.length, a.nodes.length);
  assert.equal(b.models.size, a.models.size);
  assert.equal(b.timeline.start, a.timeline.start);
  assert.equal(b.timeline.end, a.timeline.end);
  for (const layer of a.layers) {
    const copy = b.layers.find((l) => l.id === layer.id);
    assert.ok(copy);
    for (const key of ["name", "color", "visible"])
      if (layer[key] != null) assert.equal(copy[key], layer[key], "layer " + layer.id + " " + key);
  }
  assert.deepEqual(b.notes.slice(0, a.notes.length), a.notes);
  const sourceGroups = new Map(),
    copyGroups = new Map();
  for (const [i, n] of a.nodes.entries()) {
    const copy = b.nodes[i];
    for (const key of ["name", "layer", "parent", "visible"])
      assert.equal(copy[key], n[key], n.name + " " + key);
    if (n.groupRef) {
      assert.ok(copy.groupRef);
      if (sourceGroups.has(n.groupRef)) assert.equal(sourceGroups.get(n.groupRef), copy.groupRef);
      else {
        assert.ok(!copyGroups.has(copy.groupRef));
        sourceGroups.set(n.groupRef, copy.groupRef);
        copyGroups.set(copy.groupRef, n.groupRef);
      }
    }
  }
  for (let frame = a.timeline.start; frame <= a.timeline.end; frame++) {
    const original = evaluateGraph(a, frame),
      copy = evaluateGraph(b, frame);
    assert.equal(copy.items.length, original.items.length);
    for (const [i, x] of original.items.entries()) {
      const y = copy.items[i];
      assert.equal(x.node.name, y.node.name);
      assert.equal(x.visible, y.visible);
      assert.deepEqual(y.matrix, x.matrix, x.node.name + " frame " + frame);
      model(x.doc, y.doc);
      poses++;
    }
  }
  for (const [slot, c] of Object.entries(a.cameras)) {
    const d = b.cameras[slot];
    assert.ok(d, "missing camera " + slot);
    assert.equal(d.projection, c.projection);
    for (const key of ["pitch", "yaw", "roll", "fov"]) same(d[key], c[key], 1e-4, "camera " + key);
    for (let i = 0; i < 3; i++) same(d.target[i], c.target[i], 1e-4, "camera target");
    same(d.zoom / d.extent, c.zoom / c.extent, 1e-5, "camera scale");
  }
  for (const [index, m] of Object.entries(a.materials)) {
    const native = b.materials[index];
    assert.equal(native?.type, m.type, "material " + index);
    if (m.type === "emit") same(emissionEnergy(native), emissionEnergy(m), 1e-4, "emission");
  }
  if (Object.keys(a.render).length) {
    const p = { ...defaultSettings, ...a.render },
      q = { ...defaultSettings, ...b.render };
    for (const key of ["sunPitch", "sunYaw", "sunSize", "sunPower", "skyPower", "exposure", "vignette"])
      same(q[key], p[key], 1e-4, key);
    for (const key of ["sunColor", "skyColor", "groundColor"]) assert.equal(q[key], p[key], key);
  }
}
console.log(
  JSON.stringify({
    original,
    resaved,
    models: pairs.size,
    cells,
    poses,
    nodes: b.nodes.length,
    groups: b.nodes.filter((n) => !n.model).length,
    slots: Object.keys(a.cameras).length,
    notes: a.notes.length,
    fps: [a.timeline.fps, b.timeline.fps],
    bytes: [input.length, output.length],
  }),
);
