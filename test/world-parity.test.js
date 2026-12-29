// Сохранения MagicaVoxel из REF-06 служат эталоном. Архив только читается.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { unzipSync } from "three/examples/jsm/libs/fflate.module.js";
import { suite, info, difference } from "./reference/paired-data.mjs";
import { decodeSceneVox, encodeSceneVox } from "../src/io/vox-scene.ts";
import { VoxelDocument, layer } from "../src/model/document.ts";
import { VoxelVolume } from "../src/model/volume.ts";
import { Project } from "../src/scene/project.ts";
import { Objects } from "../src/scene/objects.ts";
import { combineObjects } from "../src/scene/boolean.ts";
import { initialData, objectNode } from "../src/scene/graph.ts";
import { mergeBoxes, rotate } from "../src/scene/transform.ts";
import { OrbitCamera } from "../src/view/camera.ts";
import { executeCommands } from "../src/ui/console-commands.ts";

const files = unzipSync(await readFile(new URL("../parity/measurements.zip", import.meta.url)));
const { cases } = suite(true);
const load = (name) => new Project(decodeSceneVox(files["REF-06/" + name + ".vox"]).data);
const saved = (p) => info(encodeSceneVox(p.doc.snapshot()), true);

function open(p, profile = "magic") {
  const operands = new Set();
  const objects = new Objects(p);
  const context = {
    profile,
    camera: new OrbitCamera(p.session.doc.size),
    getProject: () => p,
    getSession: () => p.session,
    getColor: () => 79,
    setColor() {},
    // The panel supplies marked operands in the application.
    world: {
      getObjects: () => objects,
      combine: (op) => combineObjects(p, op, { operands, magic: objects.magic }),
    },
  };
  const run = (line) => {
    if (line === "ooper") for (const it of p.leaves) operands.add(it.node.id);
    else if (line === "@g") assert.ok(objects.align(2, "ground"));
    else return executeCommands(context, line);
  };
  return { run, objects, operands };
}
const everyObject = (p) => p.graph.items.map((it) => it.node.id);
function choose(p, ids = everyObject(p)) {
  p.selection = new Set(ids);
  p.activeId = p.leaves[0].node.id;
}

for (const [id, { key, command }] of Object.entries(cases))
  test("REF-06 " + id + " совпадает с сохранением MagicaVoxel", () => {
    const p = load(key),
      { run } = open(p),
      native = info(files["REF-06/M" + id + ".vox"], true);
    run("osel_all 0");
    const steps = [command].flat().filter(Boolean);
    const before = p.state;
    if (["QOverlapSubtract", "QOverlapReplace"].includes(id)) {
      assert.throws(() => run(steps[0]), /отметьте резец/);
      assert.equal(p.state, before);
      assert.equal(p.undoStack.length, 0);
    } else steps.forEach(run);
    const result = saved(p);
    assert.deepEqual(
      { ...difference(native, result), rows: result.rows.map((s) => s.slice(s.indexOf("/"))).sort() },
      {
        shape: 0,
        tint: 0,
        palette: [],
        metadata: false,
        same: true,
        rows: native.rows.map((s) => s.slice(s.indexOf("/"))).sort(),
      },
    );
    if (p.state !== before) {
      while (p.undoStack.length) p.undo();
      assert.equal(p.state, before);
    }
  });

for (const id of Object.keys(cases))
  test("Профиль Voxelbox · " + id + " сохраняет прежний результат", () => {
    const { key, command } = cases[id];
    // In the recorded run the panel used one active base for marked operands.
    if (id.endsWith("Marked")) return checkMarkedVoxelbox(id, key);
    const p = load(key),
      { run } = open(p, "voxelbox");
    run("osel_all 0");
    [command].flat().filter(Boolean).forEach(run);
    const archived = info(files["REF-06/V" + id + ".vox"], true);
    assert.equal(difference(archived, saved(p)).same, true);
  });
function checkMarkedVoxelbox(id, key) {
  const p = load(key);
  choose(p);
  const [first, middle] = everyObject(p);
  const op = id === "QOverlapCutMarked" ? "subtract" : "replace";
  assert.ok(combineObjects(p, op, { baseId: first, operands: new Set([middle]) }));
  assert.equal(difference(info(files["REF-06/V" + id + ".vox"], true), saved(p)).same, true);
}

const solid = (size, index = 1) => {
  const v = new VoxelVolume(size);
  for (let z = 0; z < size[2]; z++)
    for (let y = 0; y < size[1]; y++) for (let x = 0; x < size[0]; x++) v.set(x, y, z, index);
  return new VoxelDocument(v);
};
function assembly(parts) {
  const data = initialData(new VoxelDocument());
  data.models.clear();
  data.nodes = parts.map(({ size, t, index }, i) => {
    data.models.set("m" + i, solid(size, index));
    return objectNode("n" + i, "m" + i, 0, "Деталь " + i, t);
  });
  const p = new Project(data),
    o = new Objects(p);
  o.magic = true;
  choose(p);
  return { p, o };
}
const poses = (p) => p.graph.items.map((it) => [it.transform.t, it.transform.r]);
const bounds = (p) => mergeBoxes(p.graph.items.map((it) => it.box));

test("Поворот и отражение не сдвигают сборку при любой чётности габаритов", () => {
  for (let parity = 0; parity < 8; parity++) {
    const [a, b, c] = [0, 1, 2].map((i) => (parity >> i) & 1);
    const { p, o } = assembly([
      { size: [3, 2, 5], t: [-4, 7, 3] },
      { size: [2 + a, 4 + b, 1 + c], t: [9, -2, 11] },
    ]);
    const start = poses(p),
      box = bounds(p),
      anchor = o.anchor;
    for (let axis = 0; axis < 3; axis++) {
      for (let turn = 0; turn < 4; turn++) {
        assert.ok(o.orient(axis));
        assert.deepEqual(o.anchor, anchor);
      }
      assert.deepEqual(poses(p), start);
      assert.ok(o.orient(axis, "flip"));
      assert.deepEqual(bounds(p), box);
      assert.ok(o.orient(axis, "flip"));
      assert.deepEqual(poses(p), start);
      o.orient(axis);
      o.orient(axis, "rotate", -1);
      assert.deepEqual(poses(p), start);
    }
  }
});

test("Группа и отдельные детали преобразуются одинаково, в том числе во вложенной группе", () => {
  const parts = [
    { size: [3, 5, 3], t: [-6, -1, 5] },
    { size: [6, 4, 5], t: [2, 3, 7] },
    { size: [5, 4, 4], t: [11, 4, 10] },
  ];
  const actions = [
    (o) => o.orient(2),
    (o) => o.orient(0, "rotate", -1),
    (o) => o.orient(1, "flip"),
    (o) => o.align(2, "ground"),
    (o) => o.place(0, 4),
    (o) => o.resetAxis(1),
  ];
  const loose = assembly(parts),
    grouped = assembly(parts);
  choose(grouped.p, ["n0", "n1"]);
  assert.ok(grouped.o.group());
  grouped.p.select("n2", "add");
  assert.ok(grouped.o.group());
  assert.deepEqual(grouped.o.position, loose.o.position);
  for (const act of actions) {
    assert.ok(act(loose.o));
    assert.ok(act(grouped.o));
    assert.deepEqual(poses(grouped.p), poses(loose.p));
    assert.deepEqual(grouped.o.position, loose.o.position);
  }
});

test("Одиночная модель сохраняет собственную опору при повороте", () => {
  const { p, o } = assembly([{ size: [3, 2, 5], t: [4, 5, 6] }]);
  o.orient(2);
  o.orient(0, "flip");
  assert.deepEqual(p.active.transform.t, [4, 5, 6]);
  assert.deepEqual(o.position, [4, 5, 6]);
});

test("G на кадре с ключом сдвигает всю сборку и не меняет другие ключи", () => {
  const { p, o } = assembly([
    { size: [2, 2, 2], t: [0, 0, 4] },
    { size: [2, 2, 3], t: [5, 0, 9] },
  ]);
  o.change("n1", {
    keys: [
      { frame: 0, t: [5, 0, 9], r: [1, 2, 3] },
      { frame: 7, t: [5, 0, 20], r: rotate(2) },
    ],
  });
  p.setFrame(7);
  choose(p);
  assert.ok(o.align(2, "ground"));
  assert.deepEqual(
    p.graph.items.map((it) => it.transform.t[2]),
    [1, 17],
  );
  assert.deepEqual(p.graph.byId.get("n1").node.keys[0].t, [5, 0, 9]);
  assert.equal(o.align(2, "ground"), false);
  p.undo();
  assert.equal(p.graph.byId.get("n1").node.keys[1].t[2], 20);
});

test("Вставка на месте сохраняет координаты при переходе в повёрнутую группу", () => {
  const { p, o } = assembly([
    { size: [3, 2, 1], t: [0, 0, 0] },
    { size: [2, 3, 1], t: [8, 1, 0] },
  ]);
  p.select("n0");
  o.group();
  const id = p.roots[0].node.id;
  o.orient(2);
  p.leaveGroup();
  p.select("n1");
  const pose = p.active.transform;
  assert.ok(o.copy(true));
  p.enterGroup(id);
  assert.ok(o.paste());
  assert.equal(p.active.node.parent, id);
  assert.deepEqual(p.active.transform, pose);
  assert.equal(p.active.model, "m1");
  o.magic = false;
  assert.ok(o.paste());
  assert.deepEqual(p.active.transform.t, [pose.t[0] + 2, pose.t[1] + 2, pose.t[2]]);
});

function blocks() {
  const { p, o } = assembly([
    { size: [6, 4, 4], t: [0, 0, 2], index: 22 },
    { size: [6, 4, 4], t: [2, 0, 2], index: 81 },
    { size: [6, 4, 4], t: [4, 0, 2], index: 140 },
  ]);
  const options = { operands: new Set(["n1"]), magic: true };
  return { p, o, cut: (op, more) => combineObjects(p, op, { ...options, ...more }) };
}
const count = (p, id) => p.graph.byId.get(id).doc.visibleVolume.count;

test("Основы после вычитания редактируются отдельно и возвращаются одной отменой", () => {
  const { p, cut } = blocks(),
    before = p.state;
  assert.ok(cut("subtract"));
  assert.equal(p.undoStack.length, 1);
  assert.deepEqual(everyObject(p), ["n0", "n2"]);
  assert.deepEqual([...p.selection], ["n0", "n2"]);
  assert.deepEqual([count(p, "n0"), count(p, "n2")], [32, 32]);
  p.select("n0");
  p.session.write([[0, 0, 0, 0]]);
  assert.deepEqual([count(p, "n0"), count(p, "n2")], [31, 32]);
  p.undo();
  p.undo();
  assert.equal(p.state, before);
  assert.deepEqual([...p.selection], ["n0", "n1", "n2"]);
  p.redo();
  assert.equal(count(p, "n2"), 32);
});

test("Резец можно сохранить, а основу назначить одну", () => {
  const { p, cut } = blocks();
  assert.ok(cut("subtract", { keep: true, baseId: "n2" }));
  assert.deepEqual(everyObject(p), ["n0", "n1", "n2"]);
  assert.deepEqual(
    ["n0", "n1", "n2"].map((id) => count(p, id)),
    [96, 96, 32],
  );
  assert.equal(cut("subtract", { baseId: "n1" }), false);
  assert.match(p.linkError, /основу/);
});

test("Вычитание не трогает связанный экземпляр вне выбора и сохраняет позу с ключами", () => {
  const { p, o, cut } = blocks();
  p.select("n0");
  assert.ok(o.duplicate(true, [0, 40, 0]));
  const linked = p.activeId;
  const keys = [{ frame: 0, t: [0, 0, 2], r: [1, 2, 3] }];
  o.change("n0", { keys, name: "Корпус" });
  choose(p, ["n0", "n1", "n2"]);
  assert.ok(cut("subtract"));
  assert.equal(count(p, "n0"), 32);
  assert.equal(count(p, linked), 96);
  assert.equal(p.graph.byId.get(linked).model, "m0");
  const { node } = p.graph.byId.get("n0");
  assert.equal(node.name, "Корпус");
  assert.deepEqual(node.keys, keys);
});

test("Вычитание внутри повёрнутой группы сохраняет слои модели", () => {
  const { p, o, cut } = blocks();
  const doc = p.state.models.get("m0");
  const extra = new VoxelVolume(doc.size),
    hidden = new VoxelVolume(doc.size);
  extra.set(5, 0, 0, 9);
  extra.set(0, 0, 0, 9);
  hidden.set(5, 1, 1, 7);
  doc.layers.push(layer("Деталь", extra), { ...layer("Скрытый", hidden), visible: false });
  doc.invalidate();
  choose(p, ["n0", "n1"]);
  o.group();
  o.orient(2);
  const group = p.roots[0].node.id;
  assert.ok(cut("subtract"));
  assert.deepEqual([...p.selection], [group]);
  const result = p.graph.byId.get("n0");
  assert.equal(result.node.parent, group);
  assert.deepEqual(
    result.doc.layers.map((l) => [l.name, l.volume.count]),
    [
      ["Слой 1", 32],
      ["Деталь", 1],
      ["Скрытый", 1],
    ],
  );
  p.undo();
  p.state.models.get("m0").layers[1].locked = true;
  const before = p.state;
  assert.equal(cut("subtract"), false);
  assert.match(p.linkError, /блокировку слоёв/);
  assert.equal(p.state, before);
});

test("При блокировке, невидимости или отсутствии пересечения сцена не меняется", () => {
  for (const patch of [{ locked: true }, { visible: false }])
    for (const id of ["n0", "n1"]) {
      const { p, o, cut } = blocks();
      assert.ok(o.change(id, patch));
      const before = p.state;
      assert.equal(cut("subtract"), false);
      assert.equal(cut("replace"), false);
      assert.equal(p.state, before);
    }
  const { p, o, cut } = blocks();
  p.select("n1");
  o.move([0, 50, 0]);
  choose(p);
  const before = p.state;
  for (const op of ["subtract", "replace", "intersect"]) {
    assert.equal(cut(op), false);
    assert.ok(p.linkError);
    assert.equal(p.state, before);
  }
});

test("Цвет пересечения задаёт верхняя деталь независимо от активной основы", () => {
  for (const active of ["n0", "n1", "n2"]) {
    const { p } = blocks();
    p.activeId = active;
    assert.ok(combineObjects(p, "intersect", { magic: true }));
    assert.deepEqual(p.active.doc.size, [2, 4, 4]);
    const colors = new Set();
    p.active.doc.visibleVolume.forEach((x, y, z, c) => colors.add(c));
    assert.deepEqual([...colors], [140]);
    p.undo();
    assert.equal(p.graph.items.length, 3);
  }
});
