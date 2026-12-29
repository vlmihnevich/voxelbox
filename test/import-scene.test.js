import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { VoxelVolume } from "../src/model/volume.ts";
import { VoxelDocument, layer } from "../src/model/document.ts";
import { initialData, objectNode, evaluateGraph } from "../src/scene/graph.ts";
import { Project } from "../src/scene/project.ts";
import { transformAt } from "../src/scene/frames.ts";
import { capture } from "../src/editor/region.ts";
import { naturalOrder, movedOrder } from "../src/editor/indices.ts";
import { paletteCommand } from "../src/editor/colors.ts";
import { encodeWorkspace, decodeWorkspace } from "../src/io/project.ts";
import { encodeSceneVox, decodeSceneVox } from "../src/io/vox-scene.ts";
import { planSceneColors, reservedColors } from "../src/io/import-scene-colors.ts";
import { readSceneImport, convertKeys } from "../src/io/import-scene-read.ts";
import {
  importTarget,
  prepareSceneImport,
  chooseSceneImport,
  insertScene,
} from "../src/io/import-scene.ts";

function doc(index) {
  const volume = new VoxelVolume([7, 5, 3]);
  volume.set(6, 4, 2, index);
  return new VoxelDocument(volume);
}
function foreign(interpolate) {
  const data = initialData(doc(11));
  data.models
    .get("m1")
    .layers.push({ ...layer("Тень", doc(13).visibleVolume), visible: false, locked: true });
  data.models.set("__proto__", doc(16));
  data.palette[11] = data.palette[13] = 0x985535;
  data.palette[16] = 0xff00ff;
  data.materials = { 11: { type: "emit", emission: 8 }, 13: { type: "emit", emission: 12 } };
  data.layers.push({ id: 3, name: "Скрытый слой", visible: false, locked: true, color: 0xdd4400 });
  data.nodes = [
    {
      ...objectNode("n1", null, 0, "Группа", [11, 4, 3]),
      r: [-2, 1, 3],
      loopTransform: true,
      keys: [
        { frame: 3, t: [4, 7, 0], r: [1, -2, 3] },
        { frame: 17, t: [20, -17, 5], r: [-2, 3, 1] },
      ],
    },
    {
      ...objectNode("n2", "m1", 0, "Экземпляр", [2, 4, 1], "n1"),
      keys: [
        { frame: 8, t: [11, 3, -42], r: [3, 2, 1] },
        { frame: 26, t: [9, 7, 3], r: [1, -2, 3] },
      ],
      shapes: [
        { frame: 5, model: "m1" },
        { frame: 16, model: "__proto__" },
      ],
      loopShape: true,
    },
    objectNode("other", "m1", 3, "Тот же объект", [2, -11, 3], "n1"),
    { ...objectNode("constructor", "__proto__", 0, "Невидимый"), visible: false },
  ];
  data.timeline = { start: 1, end: 182, fps: 24, interpolate, loop: false };
  data.render = { samples: 123 };
  data.notes = ["do not replace"];
  return data;
}
function host(interpolate) {
  const data = initialData(doc(11));
  data.nodes = [
    {
      ...objectNode("n2", null, 0, "Внешняя", [1, -3, 0]),
      r: [3, 2, -1],
      loopTransform: true,
      keys: [
        { frame: 4, t: [31, 0, 0], r: [2, 1, 3] },
        { frame: 7, t: [-4, -20, 2], r: [2, -3, 1] },
      ],
    },
    {
      ...objectNode("other", null, 0, "Открытая группа", [1, 2, 3], "n2"),
      keys: [{ frame: 9, t: [-18, 0, 43], r: [3, -2, 1] }],
    },
    {
      ...objectNode("n1", "m1", 0, "Моя модель", [2, 0, 1], "other"),
      shapes: [{ frame: 5, model: "m1" }],
    },
  ];
  data.timeline.interpolate = interpolate;
  data.materials[11] = { type: "emit", emission: 5 };
  data.notes = ["old"];
  data.render = { samples: 6 };
  const p = new Project(data);
  p.enterGroup("other");
  p.setFrame(3);
  return p;
}
async function prepare(p, data, extra) {
  const target = importTarget(p);
  const source = await readSceneImport(encodeWorkspace(data), target.options);
  return prepareSceneImport(target, source, extra);
}

for (const linear of [true, false])
  test(
    "inserting into nested animated groups preserves world poses, shape links and layers · " + linear,
    async () => {
      const p = host(linear),
        data = foreign(!linear);
      const original = p.state,
        palette = p.doc.palette,
        colors = palette.slice(),
        before = p.current;
      assert.ok(p.heldFrame);
      const draft = p.session.doc;
      assert.notEqual(draft, p.active.doc);
      const prepared = await prepare(p, data);
      assert.equal(p.current, before);
      assert.equal(prepared.plans.extend.loss, false);
      assert.ok(prepared.source.extra > 0);
      assert.ok(await insertScene(prepared, { name: "Вставка", expand: true }));
      assert.equal(p.undoStack.length, 1);
      assert.equal(p.state.nodes.length, 8);
      assert.ok(p.heldFrame);
      assert.strictEqual(p.session.doc, draft);
      assert.strictEqual(p.state.nodes[2], original.nodes[2]);
      assert.deepEqual(p.doc.notes, ["old"]);
      assert.deepEqual(p.doc.render, { samples: 6 });
      assert.deepEqual(p.state.timeline, { ...original.timeline, end: 182 });
      assert.deepEqual(palette[11], colors[11]);
      assert.equal(p.doc.materials[11].emission, 5);
      assert.equal(p.scope, "other");
      const wrapper = p.roots[0].node;
      assert.equal(wrapper.parent, "other");
      assert.equal(wrapper.name, "Вставка");
      const merged = p.state.nodes.slice(4);
      assert.deepEqual(
        merged.map((n) => n.name),
        data.nodes.map((n) => n.name),
      );
      assert.equal(merged[1].model, merged[2].model);
      assert.equal(merged[1].shapes[1].model, merged[3].model);
      assert.equal(merged[0].loopTransform, true);
      assert.equal(merged[1].loopShape, true);
      assert.equal(merged[3].visible, false);
      assert.equal(p.state.models.size, 3);
      assert.equal(new Set(p.state.layers.map((l) => l.id)).size, 3);
      assert.equal(p.state.layers[2].visible, false);
      assert.equal(p.state.layers[2].color, 0xdd4400);
      assert.equal(p.graph.byId.get(merged[2].id).locked, true);
      const model = p.state.models.get(merged[1].model);
      const index0 = model.layers[0].volume.get(6, 4, 2),
        index1 = model.layers[1].volume.get(6, 4, 2);
      assert.equal(model.layers[1].name, "Тень");
      assert.equal(model.layers[1].visible, false);
      assert.equal(model.layers[1].locked, true);
      assert.equal(palette[index0], 0x985535);
      assert.equal(palette[index1], 0x985535);
      assert.equal(p.doc.materials[index0].emission, 8);
      assert.equal(p.doc.materials[index1].emission, 12);
      assert.notEqual(index0, index1);
      for (let frame = 0; frame <= 360; frame++) {
        const expected = evaluateGraph(data, frame),
          actual = evaluateGraph(p.state, frame);
        for (const [i, n] of data.nodes.entries()) {
          const a = actual.byId.get(merged[i].id),
            b = expected.byId.get(n.id);
          assert.deepEqual(a.transform, b.transform, "frame " + frame);
          assert.equal(a.visible, b.visible);
          if (b.model)
            assert.strictEqual(a.model, b.model === "m1" ? merged[1].model : merged[3].model);
        }
      }
      const saved = encodeWorkspace(p.doc.snapshot());
      assert.deepEqual(decodeWorkspace(saved).data.nodes, p.state.nodes);
      assert.ok(p.session.undo());
      assert.equal(p.dirty, false);
      assert.strictEqual(p.state, original);
      assert.deepEqual(p.doc.palette, colors);
      assert.deepEqual([...p.selection], ["n1"]);
      assert.equal(p.activeId, "n1");
      assert.ok(p.redo());
      assert.deepEqual(encodeWorkspace(p.doc.snapshot()), saved);
    },
  );

test("different interpolation policies preserve all original key times and exact poses including integer truncation", () => {
  const node = objectNode("id", "model", 0, "Test", [30, -998311, 5]);
  for (const loopTransform of [false, true])
    for (const linear of [false, true]) {
      node.loopTransform = loopTransform;
      node.keys = [
        { frame: 6, t: [3, 8, 20], r: [2, 1, 3] },
        { frame: 55, t: [3, 8, 20], r: [2, -1, 3] },
        { frame: 183, t: [9, -81346, 29], r: [-3, 2, 1] },
      ];
      const adapted = { ...node, keys: convertKeys(node, linear, !linear) };
      for (const key of node.keys) assert.ok(adapted.keys.some((k) => k.frame === key.frame));
      for (let f = 0; f <= 360; f++)
        assert.deepEqual(transformAt(adapted, f, !linear), transformAt(node, f, linear));
    }
});

test("extract one animated object or one held form and never reveal hidden ancestors", async () => {
  const p = new Project(doc(11)),
    data = foreign(true);
  p.setFrame(16);
  const full = await prepare(p, data);
  const one = chooseSceneImport(full, "object", 0);
  assert.equal(one.source.data.models.size, 2);
  assert.equal(one.source.data.layers.length, 1);
  assert.equal(one.source.data.nodes.length, 2);
  assert.equal(one.source.data.nodes[1].shapes.length, 2);
  const pose = evaluateGraph(data, 16).items[0].transform;
  const still = chooseSceneImport(one, "model", 0);
  assert.equal(still.source.data.models.size, 1);
  assert.equal(still.source.keys, 0);
  assert.deepEqual(
    still.plans.extend.rows.map((r) => r.from),
    [16],
  );
  assert.ok(await insertScene(still, { name: "Snapshot", expand: true }));
  for (const frame of [0, 5, 16, 79, 360]) {
    p.setFrame(frame);
    assert.deepEqual(p.graph.items[1].transform, pose);
    assert.equal(p.state.timeline.end, 60);
  }
  p.undo();
  p.setFrame(16);
  const hidden = chooseSceneImport(full, "object", 1);
  assert.equal(hidden.source.visible, 0);
  assert.ok(await insertScene(hidden, { name: "Hidden" }));
  assert.equal(p.graph.visible.length, 1);
  assert.equal(p.graph.items[1].visible, false);
  assert.equal(p.graph.items[1].locked, true);
});

test("protected slots cover hidden and unused layers, pattern fallbacks, selected colors and cut clipboards", async () => {
  const p = host(false);
  const items = [...p.state.models.values()];
  items[0].layers.push({ ...layer("Hidden", doc(1).visibleVolume), visible: false, locked: true });
  p.state.models.set("unlinked", doc(2));
  p.state.patterns.push({ name: "Pattern", doc: doc(3) });
  p.doc.materials[4] = { type: "emit", emission: 5 };
  const fragment = (i) => capture(doc(i).visibleVolume, { min: [0, 0, 0], max: [6, 4, 2] });
  p.clipboard = fragment(5);
  const objects = { models: new Map([["removed", doc(7)]]), colorOrder: naturalOrder };
  const map = Uint8Array.from(naturalOrder);
  [map[7], map[8]] = [8, 7];
  p.doc.colorOrder = movedOrder(naturalOrder, map);
  const options = { indices: [6], stamp: fragment(9), stampOrder: naturalOrder, objects };
  const reserved = await reservedColors(p, options);
  assert.deepEqual(
    [...reserved].sort((a, b) => a - b),
    [1, 2, 3, 4, 5, 6, 8, 9, 11],
  );
  const { plans } = await prepare(p, foreign(true), options);
  assert.ok(plans.extend.changed.every((i) => !reserved.has(i)));
});

test("allocate rare exact colors before duplicates, handle exhaustion and explicit loss confirmation", async () => {
  const p = new Project(doc(1));
  for (let i = 1; i < 256; i++) p.doc.palette[i] = i;
  const data = foreign(false);
  data.palette[11] = data.palette[13] = 1;
  data.palette[16] = 0xffffff;
  data.materials = {};
  const counts = new Uint32Array(256);
  counts[11] = counts[13] = counts[16] = 1;
  const reserved = new Set(Array.from({ length: 254 }, (_, i) => i + 1));
  const plan = planSceneColors(p.doc, { data, counts }, reserved);
  assert.equal(plan.map[16], 255);
  assert.equal(plan.map[11], 1);
  assert.equal(plan.map[13], 1);
  assert.equal(plan.merged, 1);
  assert.equal(plan.colors, 0);
  const prepared = await prepare(p, foreign(true), { indices: naturalOrder.slice(1) });
  assert.equal(prepared.plans.extend.surfaces, 2);
  assert.ok(prepared.plans.match.loss);
  const initial = p.doc.palette.slice();
  await assert.rejects(insertScene(prepared, { name: "Group" }), /Подтвердите/);
  assert.equal(p.dirty, false);
  assert.equal(p.state.models.size, 1);
  assert.ok(
    await insertScene(prepared, { name: "Group", mode: "match", allowLoss: true, offset: [2, 4, 7] }),
  );
  assert.deepEqual(p.doc.palette, initial);
  assert.deepEqual(p.roots[0].transform.t, [2, 4, 7]);
  assert.equal(p.state.timeline.end, 60);
  p.undo();
  assert.equal(p.dirty, false);
});

test("locks, excessive depth, stale destinations and cancellation cannot change a project", async () => {
  const p = host(false);
  const old = p.state;
  p.state.layers[0].locked = true;
  assert.throws(() => importTarget(p), /слой/);
  p.state.layers[0].locked = false;
  p.state.nodes[0].locked = true;
  p.doc.invalidate();
  assert.throws(() => importTarget(p), /группа/);
  p.state.nodes[0].locked = false;
  p.state.nodes[0].visible = false;
  p.doc.invalidate();
  assert.throws(() => importTarget(p), /группа/);
  p.state.nodes[0].visible = true;
  p.doc.invalidate();
  const nested = initialData(doc(12));
  for (let i = 1; i <= 126; i++) {
    const id = "base" + i;
    nested.nodes.unshift(objectNode(id, null, 0, id));
    nested.nodes[1].parent = id;
  }
  await assert.rejects(prepare(p, nested), /глубину/);
  const prepared = await prepare(p, foreign(true));
  const palette = p.doc.palette.slice();
  await assert.rejects(
    insertScene(prepared, { name: "Group" }, async () => {
      throw Error("cancelled");
    }),
    /cancelled/,
  );
  assert.strictEqual(p.state, old);
  assert.deepEqual(p.doc.palette, palette);
  await assert.rejects(
    insertScene(prepared, { name: "Group" }, async () => {
      p.setFrame(8);
    }),
    /кадр/,
  );
  assert.equal(p.dirty, false);
  assert.deepEqual(p.doc.palette, palette);
  p.setFrame(3);
  p.scope = null;
  await assert.rejects(insertScene(prepared, { name: "Group" }), /изменились/);
  assert.strictEqual(p.state, old);
  assert.equal(p.undoStack.length, 0);
});

test("VOX references, dense volumes, later palette reorder and undo stay independent", async () => {
  const p = new Project(doc(11)),
    data = foreign(false);
  const model = new VoxelVolume([64, 64, 80]);
  for (let z = 0; z < 80; z++)
    for (let x = 0; x < 64; x++) for (let y = 0; y < 64; y++) model.set(x, y, z, 11);
  data.models.set("m1", new VoxelDocument(model));
  const target = importTarget(p);
  const bytes = encodeSceneVox(data);
  const source = await readSceneImport(bytes, target.options);
  const prepared = await prepareSceneImport(target, source);
  const initial = p.doc.palette.slice();
  let ticks = 0;
  await insertScene(prepared, { name: "Added" }, () => ticks++);
  assert.ok(ticks >= 5);
  const inserted = p.state.models.get(p.state.nodes[3].model),
    i = inserted.visibleVolume.get(63, 63, 79);
  assert.equal(inserted.visibleVolume.count, 64 * 64 * 80);
  assert.equal(p.doc.materials[i].emission, 8);
  const map = Uint8Array.from(naturalOrder);
  [map[i], map[255]] = [255, i];
  const session = p.session;
  session.execute(paletteCommand(session.doc, [...p.state.models.values()], null, map));
  assert.equal(inserted.visibleVolume.get(63, 63, 79), 255);
  assert.ok(p.undo());
  assert.equal(inserted.visibleVolume.get(63, 63, 79), i);
  p.undo();
  assert.deepEqual(p.doc.palette, initial);
  assert.equal(p.dirty, false);
  p.redo();
  assert.equal(inserted.visibleVolume.get(63, 63, 79), i);
  await assert.rejects(readSceneImport(bytes.subarray(0, bytes.length - 1), target.options));
});

const root = process.env.VOXELBOX_REFERENCE_09972;
test("volume budget can stop either decoder before a later layer or model is allocated", async () => {
  const data = foreign(false);
  for (const [read, bytes] of [
    [decodeWorkspace, encodeWorkspace(data)],
    [decodeSceneVox, encodeSceneVox(data)],
  ]) {
    let calls = 0;
    assert.throws(
      () =>
        read(bytes, {
          checkVolume: (volume) => {
            assert.equal(volume.count, 1);
            calls++;
            throw Error("stop reading");
          },
        }),
      /stop reading/,
    );
    assert.equal(calls, 1);
  }
  const large = {
    format: "voxelbox",
    version: 1,
    palette: Array(256).fill(0),
    size: [1, 1, 1],
    layers: Array(16385).fill({ name: "A", visible: true, cells: [] }),
  };
  large.layers.push({ name: "invalid" });
  const bytes = new TextEncoder().encode(JSON.stringify(large));
  await assert.rejects(readSceneImport(bytes, { interpolate: false }), /объём моделей/);
});

if (root)
  test("insert every reference VOX and compare poses, mapped cells and undo", async (t) => {
    const path = root + "/vox/";
    const files = readdirSync(path, { recursive: true }).filter((f) => f.endsWith(".vox"));
    const p = new Project(doc(255)),
      initial = encodeWorkspace(p.doc.snapshot());
    let models = 0,
      cells = 0;
    for (const filename of files) {
      const bytes = readFileSync(path + filename);
      const { data } = decodeSceneVox(bytes);
      const target = importTarget(p);
      const source = await readSceneImport(bytes, target.options);
      const prepared = await prepareSceneImport(target, source);
      const map = prepared.plans.extend.map,
        offset = p.state.nodes.length + 1;
      await insertScene(prepared, { name: filename, allowLoss: true });
      const inserted = p.state.nodes.slice(offset);
      const original = [...data.models.values()];
      const copies = [...p.state.models.values()].slice(-original.length);
      for (const [i, item] of original.entries()) {
        const copy = copies[i].visibleVolume;
        assert.equal(item.visibleVolume.count, copy.count);
        item.visibleVolume.forEach((x, y, z, c) => assert.equal(copy.get(x, y, z), map[c]));
        cells += copy.count;
        models++;
      }
      const added = { ...p.state, nodes: [p.roots[0].node, ...inserted] };
      for (let f = 0; f <= 360; f++) {
        const from = evaluateGraph(data, f),
          to = evaluateGraph(added, f);
        for (const [i, n] of inserted.entries()) {
          const before = from.byId.get(data.nodes[i].id),
            after = to.byId.get(n.id);
          assert.deepEqual(after.transform, before.transform);
          assert.equal(after.visible, before.visible);
          if (before.doc) assert.strictEqual(after.doc, copies[original.indexOf(before.doc)]);
        }
      }
    }
    t.diagnostic(files.length + " files, " + models + " models, " + cells + " voxels");
    for (const _ of files) assert.ok(p.undo());
    assert.deepEqual(encodeWorkspace(p.doc.snapshot()), initial);
  });
