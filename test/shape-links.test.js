import test from "node:test";
import assert from "node:assert/strict";
import { decodeSceneVox, encodeSceneVox } from "../src/io/vox-scene.ts";
import { decodeWorkspace, encodeWorkspace } from "../src/io/project.ts";
import { prepareDocument, restoreDocument } from "../src/io/document-transfer.ts";
import { packScene, unpackScene } from "../src/io/component-transfer.ts";
import { Writer } from "../src/io/vox-binary.ts";
import { modifySpace } from "../src/editor/patterns.ts";
import { Project } from "../src/scene/project.ts";
import { Objects } from "../src/scene/objects.ts";
import { addFrame, changeFrames } from "../src/scene/animation.ts";
import { loopChannel } from "../src/scene/timeline-ops.ts";
import { observe } from "./reference/observed.mjs";
import { fixture, sceneContents } from "./reference/shape-fixtures.mjs";

const open = (bytes) => new Project(decodeSceneVox(bytes).data);
const save = (p) => encodeSceneVox(p.doc.snapshot());
const vbox = (p) => new Project(decodeWorkspace(encodeWorkspace(p.doc.snapshot())).data);
const selectCopy = (p) => p.select(p.graph.items.find((item) => item.node.layer === 1).node.id);

for (const [source, reference] of [
  ["cp14", "cpdirect"],
  ["rf14", "rfdirect"],
]) {
  test(
    "QA-14 " + source + " preserves actual shape ownership across worker, VOX, VBOX and repaint",
    async () => {
      const bytes = fixture("QA-14/" + source);
      const { result, transfer } = prepareDocument(bytes, "vox");
      const loaded = await restoreDocument(structuredClone(result, { transfer }));
      const original = new Project(loaded.data);
      const [a, b] = original.graph.items;
      assert.equal(a.doc === b.doc, source === "rf14");
      assert.equal(a.doc.visibleVolume.storageIdentity, b.doc.visibleVolume.storageIdentity);
      const pass = save(original);
      assert.equal(observe(pass).models.length, 1);
      assert.deepEqual(sceneContents(pass), sceneContents(bytes));
      for (const p of [original, open(pass), vbox(open(pass)), open(save(vbox(original)))]) {
        selectCopy(p);
        assert.ok(modifySpace(p.session, "fill", 79));
        const edited = save(p);
        assert.deepEqual(sceneContents(edited), sceneContents(fixture("QA-14/" + reference)));
        assert.ok(p.undo());
        assert.deepEqual(sceneContents(save(p)), sceneContents(bytes));
        assert.ok(p.redo());
        assert.deepEqual(save(p), edited);
        assert.deepEqual(sceneContents(save(vbox(open(edited)))), sceneContents(edited));
      }
    },
  );
}

test("QA-13 explicit shape keys propagate across layers and retain independent pose keys", () => {
  const p = open(fixture("QA-13/layer"));
  selectCopy(p);
  assert.ok(addFrame(p, "shapes"));
  p.setFrame(1);
  assert.ok(addFrame(p, "shapes"));
  assert.ok(modifySpace(p.session, "fill", 79));
  assert.equal(addFrame(p, "shapes"), false);
  assert.deepEqual(sceneContents(save(p)), sceneContents(fixture("QA-13/rframe")));
  assert.ok(addFrame(p, "keys"));
  assert.ok(new Objects(p).move([4, 8, 0]));
  for (const q of [p, vbox(p), open(save(p))]) {
    q.setFrame(1);
    const [a, b] = q.graph.items;
    assert.equal(a.doc, b.doc);
    assert.deepEqual(a.transform.t, [0, 0, 4]);
    assert.deepEqual(b.transform.t, [4, 8, 4]);
    assert.equal(a.node.keys.length, 0);
    assert.equal(b.node.keys.length, 1);
    assert.equal(observe(save(q)).shapes.length, 1);
  }
});

test("QA-13 editing one instance after exchange clears frame 1 for both and leaves frame 0 intact", () => {
  const source = fixture("QA-13/rframe");
  const p = open(source);
  const expected = sceneContents(fixture("QA-13/oe3"));
  for (const q of [open(save(p)), vbox(p), open(save(vbox(p))), p]) {
    selectCopy(q);
    q.setFrame(1);
    assert.ok(modifySpace(q.session, "zero", 79));
    assert.equal(addFrame(q, "shapes"), false);
    assert.deepEqual(sceneContents(save(q)), expected);
    q.setFrame(0);
    assert.ok(q.undo());
    assert.deepEqual(sceneContents(save(q)), sceneContents(source));
    assert.ok(q.redo());
    assert.deepEqual(sceneContents(save(vbox(q))), expected);
  }
});

test("native duplicate XYZI frames and equal keys on different nSHP stay independently editable", () => {
  const p = open(fixture("QA-13/mvan1"));
  p.setFrame(1);
  assert.ok(modifySpace(p.session, "fill", 79));
  const saved = observe(save(p));
  assert.deepEqual(
    saved.shapes[0].keys.map((k) => saved.models[k.model].colors),
    [{ 13: 336, 42: 21, 53: 84 }, { 79: 441 }],
  );
  const writer = new Writer();
  writer.model(p.active.doc.visibleVolume);
  for (const id of [0, 2]) {
    writer.chunk("nTRN", id, {}, id + 1, -1, id, 1, {});
    writer.chunk("nSHP", id + 1, { _loop: 1 }, 2, 0, { _f: 0 }, 0, { _f: 1 });
  }
  const q = vbox(open(save(open(writer.finish()))));
  q.setFrame(1);
  assert.ok(modifySpace(q.session, "zero", 1));
  assert.deepEqual(
    q.graph.items.map((it) => it.doc.visibleVolume.count),
    [0, 441],
  );
  q.setFrame(0);
  assert.deepEqual(
    q.graph.items.map((it) => it.doc.visibleVolume.count),
    [441, 441],
  );
  assert.equal(observe(save(q)).shapes.length, 2);
});

test("one edit on a repeated key updates all placements and only the current frame", () => {
  const p = open(fixture("QA-13/mvan1"));
  assert.ok(new Objects(p).duplicate(true));
  const q = open(save(vbox(p)));
  const original = save(q);
  const track = observe(original).shapes;
  assert.equal(track.length, 1);
  assert.equal(track[0].keys[0].model, track[0].keys[1].model);
  q.setFrame(1);
  assert.equal(q.heldFrame, false);
  assert.equal(addFrame(q, "shapes"), false);
  const session = q.session;
  session.beginStroke();
  assert.ok(session.write([[0, 0, 0, 9]]));
  assert.ok(session.endStroke(true));
  assert.deepEqual(save(q), original);
  assert.ok(modifySpace(q.session, "zero", 1));
  for (const restored of [q, open(save(vbox(q)))]) {
    restored.setFrame(1);
    assert.deepEqual(
      restored.graph.items.map((it) => it.doc.visibleVolume.count),
      [0, 0],
    );
    restored.setFrame(0);
    assert.deepEqual(
      restored.graph.items.map((it) => it.doc.visibleVolume.count),
      [441, 441],
    );
    assert.equal(observe(save(restored)).shapes.length, 1);
  }
  assert.ok(q.undo());
  assert.deepEqual(save(q), original);
});

test("256³ copies transfer one block table per XYZI and detach on first write", async () => {
  const writer = new Writer();
  const cells = new Uint8Array(4 * 4096);
  for (let i = 0; i < 4096; i++)
    cells.set([(i % 16) * 16, ((i >> 4) % 16) * 16, (i >> 8) * 16, 7], i * 4);
  writer.chunk("SIZE", 256, 256, 256);
  writer.chunk("XYZI", 4096, cells);
  for (let i = 0; i < 32; i++) {
    writer.chunk("nTRN", 2 * i, {}, 2 * i + 1, -1, 0, 1, {});
    writer.chunk("nSHP", 2 * i + 1, {}, 1, 0, {});
  }
  const { result, transfer } = prepareDocument(writer.finish(), "vox");
  assert.equal(transfer.length, 3); // palette, sparse block keys and cells
  const restored = await restoreDocument(structuredClone(result, { transfer }));
  const packed = await packScene(restored.data, { visible: true });
  assert.equal(packed.transfer.length, 1);
  const p = new Project(await unpackScene(structuredClone(packed.data, { transfer: packed.transfer })));
  assert.equal(p.state.models.size, 32);
  const output = observe(save(p));
  assert.equal(output.shapes.length, 32);
  assert.equal(output.models.length, 1);
  assert.ok(p.session.write([[0, 0, 0, 9]]));
  const indexes = p.graph.items.map((it) => it.doc.visibleVolume.get(0, 0, 0));
  assert.deepEqual(indexes, [9, ...Array(31).fill(7)]);
  assert.equal(observe(save(p)).models.length, 2);
});

test("held frame stroke, local timeline operations and looping update one shared track", () => {
  const p = vbox(open(fixture("QA-13/rframe")));
  selectCopy(p);
  p.setFrame(3);
  const state = p.state;
  const s = p.session;
  s.beginStroke();
  s.write([[0, 0, 0, 9]]);
  assert.ok(s.endStroke(true));
  assert.equal(p.state, state);
  assert.ok(p.session.write([[0, 0, 0, 9]]));
  assert.equal(p.graph.items[0].doc, p.graph.items[1].doc);
  assert.ok(p.undo());
  assert.equal(p.state, state);
  assert.ok(p.redo());
  const local = (action, frame, delta) =>
    changeFrames(p, { action, delta, frames: new Set([frame]), local: true, track: "shapes" });
  assert.ok(local("copy", 3, 1));
  assert.ok(local("move", 4, 1));
  assert.ok(local("delete", 3));
  assert.ok(loopChannel(p, "shapes", true));
  for (const q of [p, open(save(p)), vbox(p)]) {
    for (const n of q.state.nodes) {
      assert.equal(n.loopShape, true);
      assert.deepEqual(
        n.shapes.map((k) => k.frame),
        [0, 1, 5],
      );
    }
    q.setFrame(5);
    assert.equal(q.graph.items[0].doc, q.graph.items[1].doc);
    assert.equal(q.active.doc.visibleVolume.get(0, 0, 0), 9);
    assert.equal(observe(save(q)).shapes.length, 1);
  }
});

test("linked clipboard tracks live keys while ordinary copies retain their snapshot", () => {
  const p = open(fixture("QA-13/ka"));
  const links = new Objects(p),
    snapshots = new Objects(p);
  assert.ok(links.copy(true));
  assert.ok(snapshots.copy());
  assert.ok(addFrame(p, "shapes"));
  assert.ok(loopChannel(p, "shapes", true));
  assert.ok(links.paste());
  assert.ok(snapshots.paste());
  const [a, b, c] = p.graph.items;
  assert.equal(a.doc, b.doc);
  assert.equal(b.node.loopShape, true);
  assert.equal(c.node.shapes.length, 0);
  assert.notEqual(c.doc, b.doc);
  assert.equal(observe(save(p)).shapes.length, 2);
});

test("detaching one animated placement and undoing it restore the entire shape track", () => {
  const p = open(fixture("QA-13/rframe"));
  selectCopy(p);
  const state = p.state;
  assert.ok(new Objects(p).detach());
  assert.equal(observe(save(p)).shapes.length, 2);
  for (const q of [open(save(p)), vbox(p)]) {
    selectCopy(q);
    q.setFrame(1);
    assert.ok(modifySpace(q.session, "zero", 1));
    assert.deepEqual(
      q.graph.items.map((it) => it.doc.visibleVolume.count),
      [441, 0],
    );
    assert.ok(addFrame(q, "shapes", 3));
    assert.deepEqual(
      q.state.nodes.map((n) => n.shapes.length),
      [2, 3],
    );
  }
  assert.ok(p.undo());
  assert.equal(p.state, state);
  assert.equal(observe(save(p)).shapes.length, 1);
  assert.ok(p.redo());
  assert.equal(observe(save(p)).shapes.length, 2);
});
