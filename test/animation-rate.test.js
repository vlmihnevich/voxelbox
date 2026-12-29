import test from "node:test";
import assert from "node:assert/strict";
import { VoxelDocument } from "../src/model/document.ts";
import { VoxelVolume } from "../src/model/volume.ts";
import { initialData, objectNode } from "../src/scene/graph.ts";
import { Project } from "../src/scene/project.ts";
import { encodeColors } from "../src/editor/colors.ts";
import { blocks, Writer } from "../src/io/vox-binary.ts";
import { encodeSceneVox, decodeSceneVox } from "../src/io/vox-scene.ts";
import { decodeWorkspace, encodeWorkspace } from "../src/io/project.ts";
import { extractComponents, recoverComponents } from "../src/io/component-read.ts";
import { encodeProfile, profileAnimated, profileScene } from "../src/io/component-profile.ts";
import { packScene, unpackScene } from "../src/io/component-transfer.ts";

const portable = { bake: true, portableFps: true };
function scene(notes = [], fps = 24) {
  const doc = new VoxelDocument(new VoxelVolume([4, 2, 2]));
  doc.visibleVolume.set(0, 0, 0, 1);
  doc.notes = notes;
  const data = initialData(doc);
  data.timeline.fps = fps;
  data.nodes[0].keys = [{ frame: 4, t: [7, 0, 1], r: [1, 2, 3] }];
  return data;
}
function readNotes(reader) {
  return Array.from({ length: reader.int() }, () => reader.string());
}
function rawNotes(bytes) {
  for (const [tag, reader] of blocks(bytes)) if (tag === "NOTE") return readNotes(reader);
}
// Model a native rewrite without depending on MagicaVoxel or local examples.
function rewrite(bytes, edit = () => {}, meta = { _anim_range: "0 60" }) {
  const writer = new Writer();
  for (const [tag, reader] of blocks(bytes)) {
    if (tag === "META") {
      if (meta) writer.chunk(tag, meta);
    } else if (tag === "NOTE") {
      const notes = readNotes(reader);
      edit(notes);
      writer.chunk(tag, notes.length, notes);
    } else writer.chunk(tag, reader.data);
  }
  return writer.finish();
}

test("portable FPS keeps note lengths, empty rows and the ordinary VOX bytes", () => {
  for (const fps of [1, 24, 120]) {
    for (const notes of [[], ["металл", "", ""], Array(31).fill("x"), Array(32).fill("")]) {
      const data = scene(Object.freeze(notes), fps);
      const before = encodeSceneVox(data);
      const bytes = encodeSceneVox(data, portable);
      const raw = rawNotes(bytes);
      assert.equal(raw.length, 32);
      assert.match(raw[31], /^VB1F\d+N\d+#[a-f0-9]{4}$/);
      assert.ok(raw[31].length <= 15);
      assert.deepEqual(raw.slice(0, Math.min(31, notes.length)), notes.slice(0, 31));
      for (const input of [bytes, rewrite(bytes), rewrite(bytes, undefined, null)]) {
        const { data: decoded } = decodeSceneVox(input);
        assert.equal(decoded.timeline.fps, fps);
        assert.deepEqual(decoded.notes, notes);
        assert.equal(decoded.models.get("m1").notes, decoded.notes);
        assert.deepEqual(extractComponents(input).bundle.notes, notes.length ? notes : undefined);
      }
      assert.equal(data.notes, notes);
      assert.deepEqual(encodeSceneVox(data), before);
      assert.deepEqual(encodeProfile(data, { portableFps: false }), before);
      assert.deepEqual(rawNotes(before), notes.length ? notes : undefined);
    }
  }
});

test("an edited note in the padding survives, and explicit META wins", () => {
  const bytes = encodeSceneVox(scene(["один", "", ""]), portable);
  const changed = rewrite(bytes, (notes) => {
    notes[0] = "медь";
    notes[7] = "трава";
    notes[30] = " ";
  });
  const { data } = decodeSceneVox(changed);
  assert.equal(data.timeline.fps, 24);
  assert.deepEqual(data.notes, rawNotes(changed).slice(0, 31));
  assert.deepEqual(extractComponents(changed).bundle.notes, data.notes);
  const meta = { _vb_rate_note: rawNotes(bytes)[31], _vb_fps: "48" };
  const decoded = decodeSceneVox(rewrite(bytes, undefined, meta)).data;
  assert.equal(decoded.timeline.fps, 48);
  assert.deepEqual(decoded.notes, ["один", "", ""]);
  assert.throws(() => decodeSceneVox(rewrite(bytes, undefined, { ...meta, _vb_fps: "121" })));
});

test("near matches, changed lengths and out-of-range signatures remain author text", () => {
  const bytes = encodeSceneVox(scene(), portable);
  const good = "VB1F24N0#7a28";
  assert.equal(rawNotes(bytes)[31], good);
  const invalid = [
    "",
    "24 fps",
    " " + good,
    good + "\n",
    good + "!",
    good.toLowerCase(),
    good.replace("24", "25"),
    good.replace("24", "024"),
    good.replace("N0", "N00"),
    "VB1F0N0#0000",
    "VB1F121N0#" + ((121 * 33 * 40503) & 65535).toString(16).padStart(4, "0"),
    "VB1F23N33#7a28",
  ];
  for (const edit of [
    ...invalid.map((s) => (notes) => (notes[31] = s)),
    (notes) => notes.push("ещё"),
    (notes) => notes.shift(),
    (notes) => notes.reverse(),
  ]) {
    const file = rewrite(bytes, edit);
    const { data } = decodeSceneVox(file);
    assert.equal(data.timeline.fps, 12);
    assert.deepEqual(data.notes, rawNotes(file));
    assert.deepEqual(extractComponents(file).bundle.notes, data.notes);
  }
});

test("literal signatures in ordinary VOX, workspace and palette stay verbatim", () => {
  const notes = Array(32).fill("");
  notes[31] = "VB1F24N0#7a28";
  const data = scene(notes, 35);
  const ordinary = encodeSceneVox(data);
  assert.throws(() => encodeSceneVox(data, portable), /32 занята/);
  assert.deepEqual(decodeSceneVox(ordinary).data.notes, notes);
  assert.equal(decodeSceneVox(ordinary).data.timeline.fps, 35);
  const vbox = encodeWorkspace(data);
  assert.deepEqual(decodeWorkspace(vbox).data.notes, notes);
  for (const bytes of [ordinary, vbox, new TextEncoder().encode(encodeColors(data))])
    assert.deepEqual(extractComponents(bytes).bundle.notes, notes);
  const conflict = rewrite(ordinary, undefined, { _vb_rate_note: "different", _vb_fps: "35" });
  assert.deepEqual(decodeSceneVox(conflict).data.notes, notes);
  assert.deepEqual(extractComponents(conflict).bundle.notes, notes);
  const broken = rewrite(ordinary, undefined, new Uint8Array([1]));
  assert.deepEqual(extractComponents(broken).bundle.notes, notes);
  assert.equal(recoverComponents(broken).data.models.size, 1);
});

test("occupied, excessive, omitted or static notes never receive a marker", () => {
  for (const notes of [Array(32).fill(" "), Array(33).fill(""), Array(256).fill("ряд")]) {
    const data = scene(notes);
    assert.throws(() => encodeProfile(data, portable), /32/);
    assert.deepEqual(rawNotes(encodeProfile(data)), notes);
  }
  const p = new Project(scene(["автор"]));
  const omitted = profileScene(p, "scene", ["palette"]).data;
  assert.throws(() => encodeProfile(omitted, portable), /заметок/);
  assert.equal(rawNotes(encodeProfile(omitted)), undefined);
  const local = profileScene(p, "model").data;
  assert.throws(() => encodeProfile(local, portable), /ключи/);
  assert.deepEqual(rawNotes(encodeProfile(local)), ["автор"]);
});

test("worker profile includes selected ancestor and shape keys, excluding static siblings", async () => {
  const data = scene(["краска"]);
  const group = objectNode("g", null, 0, "Группа");
  group.keys = data.nodes[0].keys;
  const child = objectNode("c", "m1", 0, "Модель", undefined, "g");
  const shape = objectNode("s", "m1", 0, "Форма");
  shape.shapes = [{ model: "m1", frame: 7 }];
  data.nodes = [group, child, shape, objectNode("x", "m1", 0, "Статика")];
  const p = new Project(data);
  const before = p.current;
  assert.ok(profileAnimated(p, "scene"));
  for (const id of ["g", "c", "s", "x"]) {
    p.select(id);
    assert.equal(profileAnimated(p, "selected"), id !== "x");
    const { data } = profileScene(p, "selected");
    const packed = await packScene(data, { visible: true });
    const copy = await unpackScene(packed.data);
    if (id === "x") assert.throws(() => encodeProfile(copy, portable), /ключи/);
    else {
      const bytes = encodeProfile(copy, { ...portable, palette: false });
      assert.ok(![...blocks(bytes)].some(([tag]) => tag === "RGBA"));
      assert.equal(decodeSceneVox(rewrite(bytes)).data.timeline.fps, 24);
    }
  }
  assert.equal(before, p.current);
  assert.deepEqual(p.doc.notes, ["краска"]);
});
