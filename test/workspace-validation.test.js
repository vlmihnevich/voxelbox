import assert from "node:assert/strict";
import test from "node:test";
import { decodeWorkspace, encodeWorkspace } from "../src/io/project.ts";
import { packScene, unpackScene } from "../src/io/component-transfer.ts";
import { prepareDocument, restoreDocument } from "../src/io/document-transfer.ts";
import { VoxelDocument } from "../src/model/document.ts";
import { initialData } from "../src/scene/graph.ts";
import { Project } from "../src/scene/project.ts";
import { Objects } from "../src/scene/objects.ts";
import { addFrame } from "../src/scene/animation.ts";
import { loopChannel } from "../src/scene/timeline-ops.ts";

function workspace() {
  const doc = new VoxelDocument();
  doc.visibleVolume.set(1, 2, 3, 9);
  return JSON.parse(new TextDecoder().decode(encodeWorkspace(initialData(doc))));
}
const encode = (data) => new TextEncoder().encode(JSON.stringify(data));

async function transferWorkspace(bytes) {
  const { result, transfer } = prepareDocument(bytes, "vbox");
  return restoreDocument(structuredClone(result, { transfer }));
}

test("VBOX refuses a malformed world layer label before either decoder can publish it", () => {
  const data = workspace();
  for (const color of [{ toString: 1 }, [], null, false, "0", -1, 0.25, 0x1000000]) {
    data.layers[0].color = color;
    const bytes = encode(data);
    assert.throws(() => decodeWorkspace(bytes), /метка слоя/);
    assert.throws(() => prepareDocument(bytes, "vbox"), /метка слоя/);
  }
});

test("VBOX preserves black, white and missing world labels when old files have no pattern library", async () => {
  const data = workspace();
  delete data.patterns;
  for (const color of [undefined, 0, 0x102030, 0xffffff]) {
    if (color !== undefined) data.layers[0].color = color;
    const bytes = encode(data);
    for (const decoded of [decodeWorkspace(bytes), await transferWorkspace(bytes)]) {
      const project = new Project(decoded.data);
      assert.deepEqual(project.state.patterns, []);
      assert.deepEqual(project.state.layers[0], data.layers[0]);
      assert.equal(project.active.doc.visibleVolume.get(1, 2, 3), 9);
    }
  }
  data.patterns = null;
  assert.deepEqual(decodeWorkspace(encode(data)).data.patterns, []);
});

test("legacy null links restore independent stamps and malformed links fail", async () => {
  const data = workspace();
  data.patterns = [{ name: "Штамп", model: data.models[0], sourceId: null }];
  const bytes = encode(data);
  for (const decoded of [decodeWorkspace(bytes), await transferWorkspace(bytes)]) {
    const project = new Project(decoded.data);
    const [stamp] = project.state.patterns;
    assert.equal(Object.hasOwn(stamp, "sourceId"), false);
    project.active.doc.visibleVolume.set(1, 2, 3, 2);
    assert.equal(stamp.doc.visibleVolume.get(1, 2, 3), 9);
  }
  data.patterns[0].sourceId = 123;
  assert.throws(() => decodeWorkspace(encode(data)), /библиотека штампов/);
});

test("linked paste restores the captured loop setting, including its absence, through Undo and Redo", () => {
  const project = new Project(new VoxelDocument());
  const objects = new Objects(project);
  assert.ok(objects.group());
  assert.ok(addFrame(project, "keys", 0));
  assert.ok(addFrame(project, "keys", 5));
  assert.ok(objects.copy(true));
  assert.ok(loopChannel(project, "keys", true));
  const before = project.state;
  assert.ok(objects.paste());
  const pasted = project.roots[0].node;
  assert.equal(Object.hasOwn(pasted, "loopTransform"), false);
  assert.equal(project.graph.roots[0].node.loopTransform, true);
  assert.ok(project.undo());
  assert.equal(project.state, before);
  assert.ok(project.redo());
  assert.equal(project.roots[0].node, pasted);
});

test("component transfers omit the stamp library and leave it available for document saves", async () => {
  const scene = initialData(new VoxelDocument());
  const stamp = new VoxelDocument();
  stamp.visibleVolume.set(1, 2, 3, 9);
  scene.patterns = [{ name: "Штамп", doc: stamp }];
  const { data, transfer } = await packScene(scene);
  assert.equal(Object.hasOwn(data, "patterns"), false);
  const restored = await unpackScene(structuredClone(data, { transfer }));
  assert.equal(Object.hasOwn(restored, "patterns"), false);
  assert.deepEqual(new Project(restored).state.patterns, []);
  assert.equal(scene.patterns[0].doc, stamp);
  const full = await transferWorkspace(encodeWorkspace(scene));
  assert.equal(full.data.patterns[0].doc.visibleVolume.get(1, 2, 3), 9);
});
