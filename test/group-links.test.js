import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { VoxelDocument, layer } from "../src/model/document.ts";
import { VoxelVolume } from "../src/model/volume.ts";
import { Objects } from "../src/scene/objects.ts";
import { Project } from "../src/scene/project.ts";
import { objectNode, initialData, evaluateGraph, validateScene } from "../src/scene/graph.ts";
import { addFrame, changeFrames } from "../src/scene/animation.ts";
import { loopChannel } from "../src/scene/timeline-ops.ts";
import { compose } from "../src/scene/transform.ts";
import { encodeWorkspace, decodeWorkspace } from "../src/io/project.ts";
import { encodeSceneVox, decodeSceneVox } from "../src/io/vox-scene.ts";
import { blocks, Writer } from "../src/io/vox-binary.ts";
import { importTarget, insertScene, prepareSceneImport } from "../src/io/import-scene.ts";
import { readSceneImport } from "../src/io/import-scene-read.ts";
import { profileScene } from "../src/io/component-profile.ts";

function model() {
  const v = new VoxelVolume([5, 4, 3]);
  v.set(1, 0, 0, 3);
  return new VoxelDocument(v);
}
function pair() {
  const p = new Project(model(), "Кирпич"),
    o = new Objects(p);
  assert.ok(o.group());
  const first = p.roots[0].node.id;
  assert.ok(o.duplicate(true, [20, 1, 3]));
  const second = p.roots[0].node.id;
  return { p, o, first, second };
}
const row = (p, id) => p.graph.byId.get(id);
const child = (p, id, index = 0) => row(p, id).children[index];
const positions = (p) => p.graph.items.map((it) => it.transform);
const groups = (bytes) => [...blocks(bytes)].filter(([name]) => name === "nGRP").length;
const compare = (p, a, b) => {
  const descendants = (it) =>
    it.children.map((item) => {
      const { id, parent, ...local } = item.node;
      return [local, descendants(item)];
    });
  assert.deepEqual(descendants(row(p, a)), descendants(row(p, b)));
};
function unchanged(p, action) {
  const before = p.state,
    steps = p.undoStack.length,
    future = p.redoStack.length;
  assert.equal(action(), false);
  assert.equal(p.state, before);
  assert.equal(p.undoStack.length, steps);
  assert.equal(p.redoStack.length, future);
}

test("Связанные группы сохраняют независимые размещения и общие локальные правки с одной отменой", () => {
  const { p, o, first, second } = pair();
  const placement = row(p, first).transform;
  assert.ok(o.orient(2));
  assert.ok(o.move([4, 3, 2]));
  assert.ok(o.rename("Копия "));
  assert.deepEqual(row(p, first).transform, placement);
  assert.equal(row(p, first).node.name, "Группа");
  assert.ok(p.enterGroup(second));
  const before = p.state;
  const ids = p.graph.items.map((it) => it.node.id);
  assert.ok(o.move([1, 2, 0]));
  compare(p, first, second);
  assert.deepEqual(
    p.graph.items.map((it) => it.node.id),
    ids,
  );
  assert.deepEqual(child(p, first).transform, compose(placement, child(p, second).local));
  assert.ok(p.undo());
  assert.equal(p.state, before);
  assert.ok(p.redo());
  const document = child(p, first).doc;
  assert.ok(p.session.write([[4, 3, 2, 18]]));
  assert.equal(child(p, second).doc, document);
  assert.equal(document.visibleVolume.get(4, 3, 2), 18);
  assert.ok(o.addLayer());
  assert.ok(o.add([3, 3, 3]));
  compare(p, first, second);
  assert.equal(child(p, first, 1).node.layer, 1);
  const added = p.activeId;
  assert.ok(o.repeatGrid([1, 1, 0], [2, 2, 0]));
  compare(p, first, second);
  assert.equal(row(p, first).children.length, 5);
  assert.ok(o.group());
  compare(p, first, second);
  assert.ok(o.ungroup());
  compare(p, first, second);
  assert.ok(o.remove());
  compare(p, first, second);
  p.select(added);
  assert.ok(o.remove());
  compare(p, first, second);
  assert.equal(p.state.models.size, 1);
  assert.ok(p.undo());
  assert.equal(p.state.models.size, 2);
  assert.ok(p.redo());
  assert.equal(p.state.models.size, 1);
  p.select(child(p, first).node.id);
  unchanged(p, () => o.remove());
  assert.match(p.linkError, /модель/);
});

test("Повтор связанных групп, боковые ссылки из подгрупп и кадры формы после первого мазка", () => {
  const { p, o, first, second } = pair();
  assert.ok(o.repeatGrid([0, 0, 1], [0, 0, 1]));
  const third = p.roots[0].node.id;
  p.enterGroup(third);
  assert.ok(o.group());
  assert.ok(o.duplicate(true, [1, 2, 3]));
  const inner = p.roots[0].node.id,
    ref = row(p, inner).node.groupRef;
  assert.equal(p.graph.groupRefs.get(ref).length, 6);
  p.enterGroup(inner);
  assert.ok(addFrame(p, "shapes", 0));
  assert.ok(addFrame(p, "shapes", 12));
  p.setFrame(5);
  assert.ok(p.heldFrame);
  const before = p.state;
  assert.ok(p.session.write([[4, 3, 0, 15]]));
  assert.ok(
    p.graph.items.every((it) => it.doc === p.active.doc && it.node.shapes.some((k) => k.frame === 5)),
  );
  p.undo();
  assert.equal(p.state, before);
  p.redo();
  assert.ok(addFrame(p, "keys", 5));
  p.setFrame(10);
  assert.ok(o.move([3, 0, 0]));
  assert.ok(loopChannel(p, "keys", true));
  assert.ok(loopChannel(p, "shapes", true));
  assert.ok(
    changeFrames(p, { local: true, track: "shapes", action: "move", delta: 1, frames: new Set([5]) }),
  );
  compare(p, first, second);
  compare(p, first, third);
  for (const it of p.graph.items) {
    assert.equal(it.node.loopShape, true);
    assert.equal(it.node.loopTransform, true);
    assert.deepEqual(
      it.node.shapes.map((k) => k.frame),
      [0, 6, 12],
    );
  }
});

test("Отделение структуры, полная отвязка, обычная копия и снимок слоёв", () => {
  const { p, o, first, second } = pair();
  const doc = child(p, first).doc;
  const hidden = { ...layer("Подложка", model().visibleVolume), visible: false, locked: true };
  doc.layers.push(hidden);
  assert.ok(o.detach(false));
  assert.equal(row(p, second).node.groupRef, undefined);
  assert.equal(child(p, second).doc, doc);
  p.enterGroup(second);
  assert.ok(o.move([1, 0, 0]));
  assert.notDeepEqual(child(p, first).local, child(p, second).local);
  p.undo();
  p.undo();
  assert.equal(row(p, first).node.groupRef, row(p, second).node.groupRef);
  p.select(second);
  assert.ok(o.detach(true));
  assert.notEqual(child(p, second).doc, doc);
  assert.equal(child(p, second).doc.layers[1].locked, true);
  assert.equal(child(p, second).doc.layers[1].visible, false);
  p.undo();
  assert.ok(o.duplicate(false));
  const copy = p.roots[0];
  assert.equal(copy.node.groupRef, undefined);
  assert.notEqual(copy.children[0].doc, doc);
  assert.equal(copy.children[0].doc.layers[1].volume.get(1, 0, 0), 3);
});

test("Вставка ссылки учитывает правки после копирования и отказывается от вложения в себя", () => {
  const p = new Project(model()),
    o = new Objects(p);
  assert.ok(o.group());
  const id = p.roots[0].node.id;
  assert.ok(o.copy(true));
  p.enterGroup(id);
  assert.ok(o.add([1, 1, 1]));
  unchanged(p, () => o.paste());
  assert.match(p.linkError, /себя/);
  p.leaveGroup();
  assert.ok(o.paste());
  const second = p.roots[0].node.id;
  compare(p, id, second);
  assert.equal(row(p, second).children.length, 2);
  p.enterGroup(second);
  unchanged(p, () => o.paste());
  assert.match(p.linkError, /себя/);
  p.leaveGroup();
  assert.ok(o.copy(false));
  p.enterGroup(id);
  assert.ok(o.paste());
  compare(p, id, second);
  assert.equal(row(p, id).children.length, 3);
});

test("Несовместимые изменения двух экземпляров отклоняются вместе с сопутствующими правками", () => {
  const { p, o, first, second } = pair();
  o.orient(2);
  p.select(child(p, first).node.id);
  p.select(child(p, second).node.id, "add");
  unchanged(p, () => o.move([1, 0, 0]));
  assert.match(p.linkError, /разные правки/);
  const nodes = p.state.nodes.map((n) => (n.model ? { ...n, name: n.id } : n));
  let ran = false;
  unchanged(p, () =>
    p.commit({ nodes }, undefined, undefined, {
      redo() {
        ran = true;
      },
      undo() {
        ran = false;
      },
    }),
  );
  assert.equal(ran, false);
  const broken = { ...p.doc.snapshot(), nodes };
  assert.throws(() => encodeWorkspace(broken), /разные правки/);
  assert.throws(() => encodeSceneVox(broken), /разные правки/);
  assert.ok(o.move([0, 0, 2]));
  compare(p, first, second);
});

test("VBOX и общий nGRP сохраняют вложенные связи, отдельные nTRN, циклы и все 361 позы", () => {
  const { p, o, first, second } = pair();
  o.orient(2);
  addFrame(p, "keys", 0);
  p.setFrame(7);
  o.move([0, 3, 0]);
  p.enterGroup(second);
  o.group();
  o.duplicate(true, [5, 0, 0]);
  p.enterGroup(p.roots[0].node.id);
  addFrame(p, "keys", 0);
  o.move([2, -4, 0]);
  loopChannel(p, "keys", true);
  addFrame(p, "shapes", 1);
  addFrame(p, "shapes", 5);
  loopChannel(p, "shapes", true);
  compare(p, first, second);
  const data = p.doc.snapshot(),
    vbox = encodeWorkspace(data);
  assert.deepEqual(decodeWorkspace(vbox).data.nodes, data.nodes);
  for (const bake of [true, false]) {
    const bytes = encodeSceneVox(data, { bake });
    assert.equal(groups(bytes), 3);
    const decoded = decodeSceneVox(bytes).data;
    assert.equal(decoded.nodes.length, data.nodes.length);
    for (let f = 0; f <= 360; f++) {
      const poses = (d) =>
        evaluateGraph(d, f).items.map((it) => [it.transform, [...d.models.keys()].indexOf(it.model)]);
      assert.deepEqual(poses(decoded), poses(data));
    }
    const q = new Project(decoded),
      ops = new Objects(q);
    assert.equal(q.graph.groupRefs.size, 2);
    assert.ok(ops.move([2, 2, 2]));
    assert.ok(q.graph.items.every((it) => it.node.keys.some((k) => k.frame === 0)));
    assert.ok(q.graph.items.every((it) => it.local.t.join() === q.active.local.t.join()));
  }
});

test("Отдельный nGRP не объединяется с одинаковой по содержимому группой", () => {
  const { p, o, first, second } = pair();
  assert.ok(o.detach(false));
  const bytes = encodeSceneVox(p.doc.snapshot());
  assert.equal(groups(bytes), 3);
  const q = new Project(decodeSceneVox(bytes).data);
  assert.equal(q.graph.groupRefs.size, 0);
  assert.equal(q.graph.items[0].doc, q.graph.items[1].doc);
  assert.notEqual(row(p, first).node.groupRef, row(p, second).node.groupRef);
});

test("Чтение внешнего nGRP без имён сохраняет ссылку и не меняет порядок дочерних объектов", () => {
  const w = new Writer();
  w.model(model().visibleVolume);
  const tr = (id, child, x) => w.chunk("nTRN", id, {}, child, -1, 0, 1, { _t: x + " 0 0" });
  tr(0, 1, 0);
  w.chunk("nGRP", 1, {}, 2, 3, 2);
  tr(2, 4, 0);
  tr(3, 4, 10);
  w.chunk("nGRP", 4, {}, 2, 6, 5);
  tr(5, 7, 2);
  tr(6, 7, 3);
  w.chunk("nSHP", 7, {}, 1, 0, {});
  const p = new Project(decodeSceneVox(w.finish()).data);
  assert.equal(p.graph.groupRefs.size, 1);
  assert.deepEqual(decodeSceneVox(encodeSceneVox(p.doc.snapshot())).data.nodes, p.state.nodes);
  assert.deepEqual(
    positions(p).map((m) => m.t[0]),
    [2, 3, 12, 13],
  );
  assert.ok(new Objects(p).move([0, 1, 0]));
  assert.deepEqual(
    positions(p).map((m) => m.t[1]),
    [1, 0, 1, 0],
  );
});

test("Импорт двух сцен с одинаковыми именами связей не объединяет чужие ветки и не меняет слой", async () => {
  const { p, o, first, second } = pair();
  const src = pair();
  src.p.enterGroup(src.first);
  src.o.addLayer();
  src.o.add([4, 5, 6]);
  const bytes = encodeWorkspace(src.p.doc.snapshot());
  p.enterGroup(first);
  const before = p.state;
  const target = importTarget(p),
    read = await readSceneImport(bytes, target.options);
  const prepared = await prepareSceneImport(target, read);
  assert.ok(await insertScene(prepared, { name: "Монтаж", allowLoss: true }));
  compare(p, first, second);
  assert.equal(p.graph.groupRefs.size, 2);
  const incoming = child(p, first, 1).children;
  assert.equal(incoming[0].node.groupRef, incoming[1].node.groupRef);
  assert.notEqual(incoming[0].node.groupRef, row(p, first).node.groupRef);
  assert.equal(incoming[0].children[1].node.layer, 2);
  p.select(incoming[0].children[1].node.id);
  assert.ok(o.move([0, 0, 1]));
  compare(p, first, second);
  compare(p, incoming[0].node.id, incoming[1].node.id);
  assert.ok(p.undo());
  assert.ok(p.undo());
  assert.equal(p.state, before);
});

test("Выборочный экспорт двух разных фрагментов не смешивает неполные общие группы", () => {
  const { p, o, first, second } = pair();
  p.enterGroup(first);
  o.add([4, 4, 4]);
  p.select(child(p, first).node.id);
  p.select(child(p, second, 1).node.id, "add");
  const data = profileScene(p, "selected").data;
  assert.ok(!data.nodes.some((n) => n.groupRef));
  const parsed = decodeSceneVox(encodeSceneVox(data)).data;
  assert.equal(parsed.nodes.length, 4);
  assert.deepEqual(
    [...parsed.models.values()].map((m) => m.size),
    [
      [5, 4, 3],
      [4, 4, 4],
    ],
  );
});

test("Лимиты и проверка цикла действуют до раскрытия общих веток", () => {
  const data = initialData(model()),
    nodes = data.nodes;
  const group = (id, ref, parent = null) => ({
    ...objectNode(id, null, 0, id, [0, 0, 0], parent),
    groupRef: ref,
  });
  for (let i = 0; i < 18; i++) nodes.push(group("a" + i, "g" + i), group("b" + i, "g" + i));
  const p = new Project(data);
  const heavy = [...nodes];
  for (let i = 1; i < 18; i++)
    for (let j = 0; j < 2; j++) heavy.push(group("v" + i + "-" + j, "g" + (i - 1), "a" + i));
  unchanged(p, () => p.commit({ nodes: heavy }));
  assert.match(p.linkError, /100 000/);
  unchanged(p, () => p.commit({ nodes: [...nodes, group("xx", "g0", "a1"), group("yy", "g1", "a0")] }));
  assert.match(p.linkError, /себя/);
  assert.throws(() => validateScene({ ...data, nodes: [...nodes, group("x", "g1", "a1")] }), /себя/);
  assert.throws(() => validateScene({ ...data, nodes: [{ ...nodes[0], groupRef: "x" }] }), /ссылк/);
  assert.throws(() => validateScene({ ...data, nodes: Array(100001).fill(nodes[0]) }), /100 000/);
});

test("Изоляция скрывает размещение, а не общий объект, повторная отвязка не создаёт команду", () => {
  const { p, o, first, second } = pair();
  assert.ok(p.enterGroup(first));
  unchanged(p, () => o.detach());
  assert.ok(o.visibility("nodes", "solo"));
  assert.equal(row(p, second).visible, false);
  assert.equal(child(p, first).visible, true);
  assert.equal(child(p, second).node.visible, true);
  assert.ok(o.visibility("nodes", "all"));
  p.leaveGroup();
  assert.ok(o.detach(true));
  p.select(second);
  unchanged(p, () => o.detach(true));
});

test("Локальная перестановка сохраняет номер соответствующего узла и не меняет положение корня", () => {
  const { p, o, first, second } = pair();
  p.enterGroup(first);
  assert.ok(o.add([3, 2, 1]));
  const ids = row(p, second).children.map((it) => it.node.id);
  const pose = row(p, second).transform;
  assert.ok(o.reorder(-1));
  assert.deepEqual(
    row(p, second).children.map((it) => it.node.id),
    ids.toReversed(),
  );
  assert.deepEqual(row(p, second).transform, pose);
  assert.ok(p.undo());
  assert.deepEqual(
    row(p, second).children.map((it) => it.node.id),
    ids,
  );
});

test("Граница глубины 128 и циклические nGRP отвергаются без разрушения документа", () => {
  const data = initialData(model());
  let parent = null;
  for (let i = 0; i < 128; i++) {
    const group = objectNode("group" + i, null, 0, "Группа", [0, 0, 0], parent);
    data.nodes.push(group);
    parent = group.id;
  }
  data.nodes[0].parent = parent;
  const p = new Project(data);
  unchanged(p, () => new Objects(p).group());
  assert.match(p.linkError, /128/);
  const w = new Writer();
  w.model(model().visibleVolume);
  w.chunk("nTRN", 0, {}, 1, -1, 0, 1, {});
  w.chunk("nGRP", 1, {}, 1, 2);
  w.chunk("nTRN", 2, {}, 3, -1, 0, 1, {});
  w.chunk("nGRP", 3, {}, 1, 2);
  assert.throws(() => decodeSceneVox(w.finish()), /Цикл/);
});

test("Одновременное удаление подгруппы и правка её внутренней ссылки не теряют данные", () => {
  const { p, o, first, second } = pair();
  p.enterGroup(first);
  o.group();
  o.duplicate(true);
  const removed = child(p, first),
    other = child(p, second);
  const nodes = p.state.nodes
    .filter((n) => n.id !== removed.node.id && n.parent !== removed.node.id)
    .map((n) => (n.parent === other.node.id ? { ...n, name: "Другая правка" } : n));
  unchanged(p, () => p.commit({ nodes }));
  assert.match(p.linkError, /разные правки/);
});

const example = process.env.VOXELBOX_GROUP_FIXTURE;
if (example)
  test("Внешний test-transform.vox сохраняет четыре отражённых размещения при правке вложенной модели", () => {
    const { data } = decodeSceneVox(readFileSync(example));
    const p = new Project(data),
      o = new Objects(p);
    const roots = p.graph.roots;
    assert.equal(roots.length, 4);
    assert.equal(p.graph.groupRefs.size, 1);
    const ids = roots.map((it) => it.node.id);
    const before = p.state;
    p.select(roots[1].children[0].children[0].node.id);
    assert.ok(o.move([1, 0, 0]));
    for (const id of ids) compare(p, ids[0], id);
    assert.deepEqual(
      p.graph.roots.map((it) => it.transform),
      roots.map((it) => it.transform),
    );
    const bytes = encodeSceneVox(p.doc.snapshot(), { bake: true });
    assert.deepEqual(decodeSceneVox(bytes).data.nodes, p.state.nodes);
    assert.ok(p.undo());
    assert.equal(p.state, before);
  });
