import test from "node:test";
import assert from "node:assert/strict";
import { VoxelDocument } from "../src/model/document.ts";
import { VoxelVolume } from "../src/model/volume.ts";
import { initialData, objectNode, evaluateGraph } from "../src/scene/graph.ts";
import { Project } from "../src/scene/project.ts";
import { encodeVox } from "../src/io/vox.ts";
import { encodeSceneVox, decodeSceneVox } from "../src/io/vox-scene.ts";
import { Writer, blocks } from "../src/io/vox-binary.ts";
import { rotationToVox, rotationFromVox } from "../src/io/vox-graph.ts";

function example() {
  const a = new VoxelDocument(new VoxelVolume([256, 3, 2]));
  a.visibleVolume.set(255, 2, 1, 255);
  const data = initialData(a, "Модель А");
  const b = new VoxelDocument(new VoxelVolume([8, 4, 6]));
  b.visibleVolume.set(5, 2, 3, 42);
  data.models.set("m2", b);
  data.layers.push({ id: 7, name: "Стекло", visible: false, locked: true });
  data.nodes = [
    objectNode("n1", null, 0, "Группа", [-4, 10, -1]),
    objectNode("n2", "m1", 7, "Деталь", [3, -7, 12], "n1"),
    objectNode("n3", "m1", 0, "Связь", [-2, 5, 2]),
    objectNode("n4", "m1", 0, "Копия", [4, 5, 2]),
  ];
  data.nodes[0].r = [2, -1, 3];
  data.nodes[1].locked = true;
  data.nodes[1].keys = [
    { frame: 7, t: [-1, -3, 4], r: [-3, 2, 1] },
    { frame: 32, t: [7, 5, 0], r: [-1, 2, -3] },
  ];
  data.nodes[1].shapes = [{ frame: 14, model: "m2" }];
  data.nodes[3].visible = false;
  data.timeline = { start: 7, end: 36, fps: 24, loop: false, interpolate: true };
  data.materials = { 42: { type: "emit", emission: 9 } };
  data.notes = Array.from({ length: 32 }, (_, i) => "Подпись №" + i);
  data.cameras[3] = {
    target: [4, -1, 7],
    extent: 256,
    zoom: 2,
    fov: 45,
    pitch: 0,
    yaw: 0,
    roll: 0,
    projection: "ortho",
  };
  return data;
}
function small() {
  const writer = new Writer();
  writer.chunk("SIZE", 2, 2, 2);
  writer.chunk("XYZI", 1, Uint8Array.of(1, 1, 1, 2));
  return writer;
}

test("VOX 200 preserves linked models, groups, layers, translated keys and signed rotations", () => {
  const original = example();
  const bytes = encodeSceneVox(original);
  const parsed = Array.from(blocks(bytes));
  assert.equal(new DataView(bytes.buffer).getInt32(4, true), 200);
  assert.equal(parsed.filter(([tag]) => tag === "SIZE").length, 2);
  assert.equal(parsed.filter(([tag]) => tag === "nSHP").length, 2);
  const slots = parsed.filter(([tag]) => tag === "rCAM");
  assert.equal(slots.length, 10);
  for (const [, reader] of slots) {
    const id = reader.int();
    assert.equal(Number(reader.dict()._radius) > 0, id === 3);
  }
  const { data, warnings } = decodeSceneVox(bytes);
  assert.deepEqual(warnings, []);
  for (const field of ["nodes", "timeline", "notes", "layers", "palette", "materials"])
    assert.deepEqual(data[field], original[field]);
  assert.deepEqual(data.cameras[3].target, [4, -1, 7]);
  assert.ok(Math.abs(data.cameras[3].zoom - 2) < 1e-7);
  assert.deepEqual([...data.models.get("m1").visibleVolume.occupied()], [[255, 2, 1, 255]]);
  const a = data.models.get("m1"),
    b = data.models.get("m2");
  assert.equal(a.palette, b.palette);
  assert.equal(a.materials, data.materials);
  for (const frame of [0, 7, 10, 14, 32, 36]) {
    const actual = evaluateGraph(data, frame),
      expected = evaluateGraph(original, frame);
    assert.deepEqual(
      actual.items.map((item) => item.matrix),
      expected.items.map((item) => item.matrix),
    );
    assert.equal(actual.byId.get("n2").doc, frame < 14 ? a : b);
    assert.equal(actual.byId.get("n3").doc, actual.byId.get("n4").doc);
    assert.deepEqual(
      actual.visible.map((item) => item.node.id),
      ["n3"],
    );
  }
  const project = new Project(data);
  assert.equal(project.dirty, false);
  assert.deepEqual(decodeSceneVox(encodeSceneVox(project.doc.snapshot())).data.nodes, original.nodes);
});

test("all 48 signed permutation matrices round-trip, including the specification example", () => {
  const codes = new Set();
  for (const p of [
    [1, 2, 3],
    [1, 3, 2],
    [2, 1, 3],
    [2, 3, 1],
    [3, 1, 2],
    [3, 2, 1],
  ])
    for (let mask = 0; mask < 8; mask++) {
      const r = p.map((n, i) => (mask & (1 << i) ? -n : n));
      codes.add(rotationToVox(r));
      assert.deepEqual(rotationFromVox(rotationToVox(r)), r);
    }
  assert.equal(codes.size, 48);
  assert.deepEqual(rotationFromVox("105"), [2, -3, -1]);
  for (const bad of ["0", "3", "-1", "128", "foo"]) assert.throws(() => rotationFromVox(bad));
});

test("VOX 150 flat profile supports a non-zero byte offset and legacy PACK without a graph", () => {
  const a = example().models.get("m1");
  const flat = encodeVox({ volume: a.visibleVolume, palette: a.palette });
  const buffer = new Uint8Array(flat.length + 18);
  buffer.set(flat, 7);
  const { data } = decodeSceneVox(buffer.subarray(7, 7 + flat.length));
  assert.deepEqual(data.models.get("m1").size, [256, 3, 2]);
  assert.deepEqual(data.nodes[0].t, [0, 0, 1]);
  assert.deepEqual(data.timeline, initialData(a).timeline);
  const writer = new Writer();
  writer.chunk("PACK", 2);
  writer.model(a.visibleVolume);
  writer.model(new VoxelVolume([1, 1, 1]));
  const result = decodeSceneVox(writer.finish());
  assert.deepEqual(result.data.nodes[0].shapes, [
    { frame: 0, model: "m1" },
    { frame: 1, model: "m2" },
  ]);
  assert.ok(result.warnings.some((msg) => msg.includes("последовательность")));
});

test("IMAP moves voxel indices, palette and materials together, unknown chunks trigger warnings", () => {
  const writer = small();
  const map = Uint8Array.from({ length: 256 }, (_, i) => i + 1);
  [map[0], map[1]] = [2, 1];
  writer.chunk("IMAP", map);
  const colors = new Uint8Array(1024);
  colors.set([0, 0, 1, 255, 255, 0, 128, 255]);
  writer.chunk("RGBA", colors);
  writer.chunk("MATL", 2, { _type: "_emit", _emit: "3" });
  writer.chunk("FUTR", { _custom: "additional fields" });
  const { data, warnings } = decodeSceneVox(writer.finish());
  assert.equal(data.palette[1], 0xff0080);
  assert.equal(data.palette[2], 1);
  assert.equal(data.models.get("m1").visibleVolume.get(1, 1, 1), 1);
  assert.equal(data.materials[1].emission, 3);
  assert.ok(warnings.some((msg) => msg.includes("FUTR")));
});

test("malformed chunk lengths, invalid models, graph cycles and duplicate keys are rejected", () => {
  const bytes = encodeSceneVox(example());
  for (const n of [0, 1, 19, 24, bytes.length - 1])
    assert.throws(() => decodeSceneVox(bytes.subarray(0, n)));
  for (const [offset, bad] of [
    [0, 0],
    [4, 202],
    [16, 0],
    [24, -1],
    [28, 2147483647],
    [32, -1],
  ]) {
    const invalid = bytes.slice();
    new DataView(invalid.buffer).setInt32(offset, bad, true);
    assert.throws(() => decodeSceneVox(invalid));
  }
  for (const extra of [
    (w) => w.chunk("SIZE", 1, 1, 1),
    (w) => w.chunk("PACK", 7),
    (w) => w.chunk("META", { _anim_range: "32 7" }),
    (w) => w.chunk("IMAP", new Uint8Array(256)),
    (w) => w.chunk("nTRN", 0, {}, 1, -1, 0, 1, {}),
    (w) => {
      w.chunk("nTRN", 0, {}, 1, -1, 0, 1, {});
      w.chunk("nGRP", 1, {}, 1, 0);
    },
    (w) => {
      w.chunk("nTRN", 0, {}, 1, -1, 0, 1, {});
      w.chunk("nSHP", 1, {}, 1, 42, {});
    },
    (w) => {
      w.chunk("nTRN", 0, {}, 1, -1, 0, 2, { _f: "2" }, { _f: "2" });
      w.chunk("nSHP", 1, {}, 1, 0, {});
    },
    (w) => {
      w.chunk("SIZE", 3, 1, 1);
      w.chunk("XYZI", 2, Uint8Array.of(1, 0, 0, 1, 1, 0, 0, 2));
    },
    (w) => {
      w.chunk("SIZE", 3, 1, 1);
      w.chunk("XYZI", 1, Uint8Array.of(3, 0, 0, 1));
    },
  ]) {
    const writer = small();
    extra(writer);
    assert.throws(() => decodeSceneVox(writer.finish()));
  }
});

test("VOX 200 gives the first overlapping instance priority, VOX 150 the last, including nested groups", () => {
  const writer = new Writer();
  for (const index of [7, 23]) {
    writer.chunk("SIZE", 1, 1, 1);
    writer.chunk("XYZI", 1, Uint8Array.of(0, 0, 0, index));
  }
  const transform = (id, child, attrs = {}) => writer.chunk("nTRN", id, attrs, child, -1, 0, 1, {});
  transform(0, 1);
  writer.chunk("nGRP", 1, {}, 1, 2);
  transform(2, 3, { _name: "Parent" });
  // The first instance has a larger node ID, so numeric sorting would fail.
  writer.chunk("nGRP", 3, {}, 2, 8, 4);
  transform(4, 5);
  writer.chunk("nSHP", 5, {}, 1, 1, {});
  transform(8, 9);
  writer.chunk("nSHP", 9, {}, 1, 0, {});
  writer.chunk("LAYR", 0, { _color: "255 128 15" }, -1);
  const bytes = writer.finish();
  for (const [version, expected] of [
    [150, 23],
    [200, 7],
  ]) {
    new DataView(bytes.buffer).setInt32(4, version, true);
    const { data, warnings } = decodeSceneVox(bytes);
    assert.deepEqual(warnings, []);
    assert.equal(data.layers[0].color, 0xff800f);
    const project = new Project(data);
    assert.equal(project.doc.visibleVolume.get(0, 0, 0), expected);
    const encoded = encodeSceneVox(project.doc.snapshot());
    const exported = decodeSceneVox(encoded).data;
    assert.equal(exported.layers[0].color, 0xff800f);
    assert.equal(new Project(exported).doc.visibleVolume.get(0, 0, 0), expected);
    // Check the physical child listing without running the decoder.
    const groups = [...blocks(encoded)].filter(([id]) => id === "nGRP");
    const inner = groups[1][1];
    inner.int();
    inner.dict();
    assert.equal(inner.int(), 2);
    assert.deepEqual([inner.int(), inner.int()], [4, 6]);
    // Both transform IDs match their chunk ordinals, and the first shape
    // still points to the winning model even if input IDs were sparse.
    const physical = [...blocks(encoded)].filter(([tag]) => ["nGRP", "nTRN", "nSHP"].includes(tag));
    physical.forEach(([, r], i) => assert.equal(r.int(), i));
    const first = physical[5][1];
    first.dict();
    assert.equal(first.int(), 1);
    assert.equal(first.int(), expected === 7 ? 0 : 1);
  }
});

test("global playback and local loops are independent with reversible stepped positions", () => {
  const data = example(),
    target = data.nodes[1];
  data.timeline.loop = true;
  data.timeline.interpolate = false;
  function rawTracks() {
    const fields = {};
    for (const [id, r] of blocks(encodeSceneVox(data))) {
      if (id !== "nTRN" && id !== "nSHP") continue;
      r.int();
      const dict = r.dict();
      if (id === "nTRN") {
        if (dict._name !== target.name) continue;
        r.take(12);
        fields.transform = dict;
        fields.positions = Array.from({ length: r.int() }, () => r.dict());
      } else if (dict._vb_id != null) {
        fields.shape = dict;
        fields.models = Array.from({ length: r.int() }, () => [r.int(), r.dict()]);
      }
    }
    return fields;
  }
  let tracks = rawTracks();
  assert.equal(tracks.shape._frm_id, undefined);
  assert.equal(tracks.transform._frm_t, undefined);
  assert.equal(tracks.transform._frm_r, undefined);
  assert.equal(tracks.transform._loop, undefined);
  assert.equal(tracks.shape._loop, undefined);
  const before = (frame) => tracks.positions.find((k) => +k._f === frame)?._t;
  assert.equal(before(0), target.t.join(" "));
  assert.equal(before(6), target.t.join(" "));
  assert.equal(before(31), target.keys[0].t.join(" "));
  assert.equal(before(32), target.keys[1].t.join(" "));
  assert.deepEqual(decodeSceneVox(encodeSceneVox(data)).data.nodes, data.nodes);
  target.loopTransform = target.loopShape = true;
  data.timeline.loop = false;
  tracks = rawTracks();
  assert.equal(tracks.transform._loop, "1");
  assert.equal(tracks.shape._loop, "1");
  assert.equal(tracks.positions[0]._f, "0");
  assert.equal(tracks.positions.find((k) => !k._vb_sample)._f, "7");
  assert.equal(tracks.models[0][1]._f, "14");
  assert.deepEqual(decodeSceneVox(encodeSceneVox(data)).data.nodes, data.nodes);
});

test("movement cycles still give the intended frames after a native Save As drops the loop flag", () => {
  const data = initialData(new VoxelDocument());
  const n = data.nodes[0];
  n.keys = [
    { frame: 3, t: [1, 1, 0], r: [3, 2, -1] },
    { frame: 12, t: [-2, 4, 7], r: [-1, 2, 3] },
  ];
  n.loopTransform = true;
  data.timeline.end = 33;
  for (const interpolate of [false, true]) {
    data.timeline.interpolate = interpolate;
    const exported = encodeSceneVox(data, { bake: true });
    assert.deepEqual(decodeSceneVox(exported).data.nodes, data.nodes);
    const writer = new Writer();
    for (const [type, r] of blocks(exported)) {
      if (type !== "nTRN") {
        writer.chunk(type, r.take(r.left));
        continue;
      }
      const id = r.int(),
        dict = r.dict();
      const reserved = r.take(12),
        count = r.int(),
        rows = [];
      for (let i = 0; i < count; i++) {
        const fields = r.dict();
        delete fields._vb_sample;
        delete fields._vb_hold;
        rows.push(fields);
      }
      writer.chunk(type, id, dict._name ? { _name: dict._name } : {}, reserved, count, rows);
    }
    const after = decodeSceneVox(writer.finish()).data;
    assert.equal(after.nodes[0].loopTransform, undefined);
    for (let f = 0; f <= data.timeline.end; f++) {
      assert.deepEqual(
        evaluateGraph(after, f).items[0].matrix,
        evaluateGraph(data, f).items[0].matrix,
        "frame " + f,
      );
    }
  }
});

test("optional precision baking inserts reversible samples only in unstable intervals", () => {
  const data = initialData(new VoxelDocument());
  const n = data.nodes[0];
  data.timeline.interpolate = true;
  n.keys = [
    { frame: 0, t: [14, -29, 20], r: [1, 2, 3] },
    { frame: 9, t: [-29, 31, 20], r: [1, 2, 3] },
    { frame: 17, t: [-21, 39, 20], r: [1, 2, 3] },
  ];
  const normal = encodeSceneVox(data),
    baked = encodeSceneVox(data, { bake: true });
  assert.ok(baked.length > normal.length);
  assert.deepEqual(decodeSceneVox(baked).data.nodes, data.nodes);
  const [, tr] = [...blocks(baked)].filter(([id]) => id === "nTRN")[1];
  tr.int();
  tr.dict();
  tr.take(12);
  const frames = Array.from({ length: tr.int() }, () => tr.dict());
  assert.equal(frames.length, 11);
  assert.equal(frames[3]._t, "0 -8 20");
  assert.equal(frames[3]._vb_sample, "1");
  assert.equal(frames[10]._f, "17");
  assert.equal(frames[10]._vb_sample, undefined);
  n.keys.shift();
  n.keys[0].frame = 0;
  n.keys[1].frame = 8;
  assert.deepEqual(encodeSceneVox(data, { bake: true }), encodeSceneVox(data));
});
