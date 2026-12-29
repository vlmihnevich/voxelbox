import test from "node:test";
import assert from "node:assert/strict";
import { VoxelDocument, layer } from "../src/model/document.ts";
import { VoxelVolume } from "../src/model/volume.ts";
import { occupiedBounds } from "../src/editor/region.ts";
import { occupiedBounds as cameraBounds } from "../src/view/camera.ts";
import { Project } from "../src/scene/project.ts";
import { initialData, objectNode } from "../src/scene/graph.ts";
import { encodeProject, encodeWorkspace } from "../src/io/project.ts";
import { encodeSceneVox } from "../src/io/vox-scene.ts";
import { decodeDocument, prepareDocument, restoreDocument } from "../src/io/document-transfer.ts";

test("transferring sparse blocks never shares writable cells with the packet, a clone or Undo", async () => {
  const source = new VoxelVolume([256, 256, 256]);
  source.set(0, 0, 0, 1);
  source.set(255, 255, 255, 255);
  const held = source.clone();
  const patch = source.patch((set) => set(255, 255, 255, 13));
  const snapshot = source.copyChunks();
  assert.deepEqual([...snapshot.keys], [0, 32767]);
  assert.equal(snapshot.cells.length, 1024);
  const packet = structuredClone(snapshot, { transfer: [snapshot.keys.buffer, snapshot.cells.buffer] });
  const restored = await VoxelVolume.fromChunks(packet);
  packet.cells.fill(0);
  patch.redo();
  assert.equal(source.get(255, 255, 255), 13);
  assert.equal(restored.get(255, 255, 255), 255);
  assert.equal(held.get(255, 255, 255), 255);
  patch.undo();
  const copy = restored.clone();
  restored.set(255, 255, 255, 0);
  copy.set(0, 0, 0, 0);
  assert.equal(source.count, 2);
  assert.deepEqual([...restored.occupied()], [[0, 0, 0, 1]]);
  assert.deepEqual([...copy.occupied()], [[255, 255, 255, 255]]);
  assert.deepEqual(cameraBounds(copy), { min: [255, 255, 255], max: [255, 255, 255] });
  assert.deepEqual(occupiedBounds([restored, copy]), { min: [0, 0, 0], max: [255, 255, 255] });
});

test("invalid, duplicate, empty and partially out-of-range blocks cannot enter a volume", async () => {
  const volume = new VoxelVolume([9, 8, 8]);
  volume.set(8, 0, 0, 3);
  const snapshot = volume.copyChunks();
  assert.equal((await VoxelVolume.fromChunks(snapshot)).count, 1);
  for (const change of [
    { keys: new Uint16Array([32768]) },
    { keys: new Uint16Array([0, 0]), cells: new Uint8Array(1024).fill(1) },
    { cells: new Uint8Array(511) },
    { cells: new Uint8Array(512) },
    { cells: new Uint8Array(512).fill(1, 0, 2) },
    { size: [8, 8, 8] },
    { size: undefined },
  ])
    await assert.rejects(VoxelVolume.fromChunks({ ...snapshot, ...change }), RangeError);
});

test("bounds include full and partial blocks on non-aligned axes, multiple sources and Undo", () => {
  const v = new VoxelVolume([27, 19, 13]);
  assert.equal(occupiedBounds([]), null);
  assert.equal(cameraBounds(v), null);
  for (let z = 0; z < 8; z++)
    for (let y = 8; y < 16; y++) for (let x = 8; x < 16; x++) v.set(x, y, z, 1);
  v.set(26, 17, 10, 17);
  const patch = v.patch((set) => set(26, 17, 10, 0));
  assert.deepEqual(cameraBounds(v), { min: [8, 8, 0], max: [26, 17, 10] });
  patch.redo();
  assert.deepEqual(occupiedBounds([v]), { min: [8, 8, 0], max: [15, 15, 7] });
  patch.undo();
  const fallback = { forEach: (visit) => visit(4, 3, 711) };
  assert.deepEqual(occupiedBounds([fallback, v]), { min: [4, 3, 0], max: [26, 17, 711] });
  assert.deepEqual(occupiedBounds([fallback]), { min: [4, 3, 711], max: [4, 3, 711] });
});

function model(index) {
  const v = new VoxelVolume([9, 10, 11]);
  v.set(8, 9, 10, index);
  return new VoxelDocument(v);
}

async function roundTrip(bytes, format) {
  const before = bytes.slice();
  const { result, transfer } = prepareDocument(bytes, format);
  const reply = structuredClone(result, { transfer });
  assert.ok(transfer.every((buffer) => !buffer.byteLength));
  assert.deepEqual(bytes, before);
  return restoreDocument(reply);
}

test("VBOX preserves shared models, independent stamps, hidden layers, HDR, timeline and saved view", async () => {
  const doc = model(3);
  doc.layers.unshift({ ...layer("Запас", model(7).visibleVolume), visible: false, locked: true });
  const data = initialData(doc);
  data.patterns = [{ name: "Штамп", sourceId: "m1", doc: model(8) }];
  data.nodes.push(objectNode("n2", "m1", 0, "Ссылка", [11, 12, 13]));
  data.nodes[0].keys.push({ frame: 12, t: [4, 5, 6], r: [2, -1, 3] });
  data.materials = { 3: { type: "emit", emission: 2 } };
  data.notes = ["Свет"];
  data.environment = {
    name: "light.hdr",
    bytes: Uint8Array.from([
      ...new TextEncoder().encode("#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y 1 +X 1\n"),
      70,
      40,
      0,
      128,
    ]),
  };
  const view = { id: "n2", layer: 1, frame: 12, mode: "world" };
  const bytes = encodeWorkspace(data, view);
  const restored = await roundTrip(bytes, "vbox");
  const p = new Project(restored.data);
  assert.deepEqual(encodeWorkspace(p.doc.snapshot(), restored.view), bytes);
  assert.equal(p.graph.items[0].doc, p.graph.items[1].doc);
  assert.equal(p.state.patterns[0].doc.palette, p.doc.palette);
  assert.equal(p.active.doc.environment, p.doc.environment);
  assert.notEqual(p.doc.environment.bytes.buffer, data.environment.bytes.buffer);
  p.session.selectLayer(p.active.doc.layers[1]);
  assert.ok(p.session.write([[8, 9, 10, 9]]));
  assert.equal(p.graph.items[1].doc.visibleVolume.get(8, 9, 10), 9);
  assert.equal(p.state.patterns[0].doc.visibleVolume.get(8, 9, 10), 8);
  assert.equal(doc.visibleVolume.get(8, 9, 10), 3);
  assert.ok(p.undo());
  assert.equal(p.dirty, false);
  assert.deepEqual(encodeWorkspace(p.doc.snapshot(), view), bytes);
  assert.ok(p.redo());
  assert.equal(p.active.doc.visibleVolume.get(8, 9, 10), 9);
});

test("VOX warnings, world mode, VBOX v1, damaged files and SLAB6 keep the direct codec semantics", async () => {
  const data = initialData(model(17));
  data.nodes.push(objectNode("n2", "m1", 0, "Ссылка"));
  data.render = { samples: 40 };
  const vox = encodeSceneVox(data);
  const restored = await roundTrip(vox, "vox");
  assert.equal(restored.view.mode, "world");
  assert.ok(restored.warnings.length);
  assert.deepEqual(restored.warnings, decodeDocument(vox, "vox").warnings);
  assert.equal(new Project(restored.data).active.doc.visibleVolume.get(8, 9, 10), 17);
  const legacy = await roundTrip(encodeProject(model(21)), "vbox");
  assert.equal(new Project(legacy.data).active.doc.visibleVolume.get(8, 9, 10), 21);
  assert.deepEqual(await roundTrip(new Uint8Array(780), "vox"), { slab: true });
  assert.throws(() => prepareDocument(vox.subarray(0, 28), "vox"), /VOX/);
  assert.throws(() => prepareDocument(new Uint8Array(5), "vbox"), SyntaxError);
});

test("sparse inputs can be interrupted during restoration and excessive layer counts fail early", async () => {
  const volume = new VoxelVolume([256, 256, 16]);
  for (let z = 0; z < 16; z += 8)
    for (let x = 0; x < 256; x += 8) for (let y = 0; y < 256; y += 8) volume.set(x, y, z, 2);
  await assert.rejects(
    VoxelVolume.fromChunks(volume.copyChunks(), () => {
      throw new DOMException("Отмена", "AbortError");
    }),
    { name: "AbortError" },
  );
  assert.equal(volume.count, 2048);
  const fixture = JSON.parse(new TextDecoder().decode(encodeProject(model(1))));
  fixture.layers = Array(16385).fill({ name: "A", visible: true, cells: [] });
  assert.throws(
    () => prepareDocument(new TextEncoder().encode(JSON.stringify(fixture)), "vbox"),
    /объём моделей/,
  );
});
