import test from "node:test";
import assert from "node:assert/strict";
import { VoxelDocument } from "../src/model/document.ts";
import { VoxelVolume } from "../src/model/volume.ts";
import { paletteCommand } from "../src/editor/colors.ts";
import { Project } from "../src/scene/project.ts";
import { Objects } from "../src/scene/objects.ts";
import { PatternLibrary } from "../src/scene/library.ts";
import { combineObjects } from "../src/scene/boolean.ts";
import { repeatPlan, stampTransform } from "../src/scene/world-tools.ts";
import { objectNode, initialData } from "../src/scene/graph.ts";
import { rotate, add, cellAt } from "../src/scene/transform.ts";
import { SceneMeshes } from "../src/view/world.ts";

function model(size = [3, 2, 1], index = 1) {
  const v = new VoxelVolume(size);
  v.set(0, 0, 0, index);
  return new VoxelDocument(v);
}
const fresh = () => new Project(model(), "Кирпич");
const origin = (it) => cellAt(it.matrix, 0, 0, 0);

test("Двусторонний шаг массива, отмена одним действием, границы и сохранность буфера", () => {
  const p = fresh(),
    o = new Objects(p);
  assert.ok(o.copy());
  const before = p.state,
    clip = o.clipboard;
  const copies = [1, 2, 0],
    gap = [3, 1, 0];
  const plan = repeatPlan(o.box, copies, gap, true);
  assert.deepEqual(plan.step, [6, 3, 1]);
  assert.equal(plan.offsets.length, 14);
  assert.equal(o.repeatGrid([63, 63, 63], gap), false);
  assert.equal(o.repeatGrid([0, 0, 0], gap), false);
  assert.equal(o.repeatGrid([1, 0.5, 0], gap), false);
  assert.equal(o.repeat(1, 4, -2), false);
  assert.equal(p.dirty, false);
  assert.ok(o.repeatGrid(copies, gap, true));
  assert.deepEqual(
    p.graph.items.slice(1).map((it) => it.transform.t),
    plan.offsets,
  );
  assert.equal(p.state.models.size, 1);
  assert.equal(p.undoStack.length, 1);
  assert.equal(o.clipboard, clip);
  assert.ok(p.undo());
  assert.equal(p.state, before);
  assert.equal(p.selection.has("n1"), true);
  assert.ok(o.repeatGrid([-1, 0, 1], gap, false, false));
  assert.equal(p.state.models.size, 4);
  assert.deepEqual(
    p.graph.items.map((it) => it.transform.t),
    [
      [0, 0, 0],
      [-6, 0, 0],
      [0, 0, 1],
      [-6, 0, 1],
    ],
  );
  o.change(p.activeId, { locked: true });
  assert.equal(o.repeatGrid(copies, gap), false);
});

test("Мировые оси массива сохраняются внутри повёрнутой группы", () => {
  const p = fresh(),
    o = new Objects(p);
  o.group();
  o.orient(2);
  p.enterGroup(p.roots[0].node.id);
  const first = origin(p.active);
  assert.ok(o.repeatGrid([1, 0, 0], [2, 0, 0]));
  assert.deepEqual(origin(p.active), add(first, [4, 0, 0]));
  assert.equal(p.active.node.parent, p.scope);
  assert.equal(p.active.model, "m1");
});

test("Рекурсивная отвязка учитывает ссылки только в ключах и замки вложенных моделей", () => {
  const data = initialData(model());
  data.models.set("m2", model());
  data.nodes.push(
    objectNode("g", null, 0, "Группа"),
    objectNode("child", "m2", 0, "Дочерняя", [2, 0, 0], "g"),
  );
  data.nodes[2].shapes = [
    { frame: 4, model: "m1" },
    { frame: 5, model: "m1" },
  ];
  const p = new Project(data),
    o = new Objects(p);
  p.select("g");
  assert.equal(o.detach(false), false);
  assert.equal(p.dirty, false);
  assert.ok(o.detach(true));
  const keys = p.graph.byId.get("child").node.shapes;
  assert.notEqual(keys[0].model, "m1");
  assert.equal(keys[0].model, keys[1].model);
  assert.equal(o.detach(true), false);
  p.undo();
  o.change("child", { locked: true });
  assert.equal(o.detach(true), false);
  assert.ok(o.toggleVisible());
  assert.equal(p.graph.byId.get("child").visible, false);
  assert.ok(o.toggleVisible());
  assert.equal(p.graph.byId.get("child").visible, true);
});

test("Штамп в повёрнутой группе совпадает с предпросмотром во всех шести направлениях", () => {
  const p = fresh(),
    o = new Objects(p),
    lib = new PatternLibrary(p);
  lib.fromObjects(true);
  o.group();
  o.orient(2);
  p.enterGroup(p.roots[0].node.id);
  for (let axis = 0; axis < 3; axis++)
    for (const sign of [-1, 1]) {
      const world = [10, 3, 5],
        normal = [0, 0, 0];
      normal[axis] = sign;
      const place = stampTransform([3, 2, 1], rotate(0, -1), null, { world, normal });
      assert.ok(lib.place(lib.items[0], o, true, place.t, place.r));
      assert.equal(p.active.node.parent, p.scope);
      assert.equal(p.active.model, "m1");
      assert.deepEqual(p.active.matrix, place.matrix);
      assert.deepEqual(p.active.box, place.box);
      assert.equal((sign > 0 ? place.box.min : place.box.max)[axis], world[axis] + sign);
      p.undo();
    }
  const floor = stampTransform([3, 2, 1], rotate(1), { origin: [0.5, 0.5, 8], direction: [0, 0, -1] });
  assert.equal(floor.box.min[2], 0);
  assert.equal(
    stampTransform([3, 2, 1], rotate(1), { origin: [0.5, 0.5, 8], direction: [1, 0, 0] }),
    null,
  );
  o.change(p.scope, { visible: false });
  assert.equal(lib.place(lib.items[0], o, false, floor.t, floor.r), false);
});

test("Смена родителя и вставка сохраняют мировые позы внутри анимированных групп", () => {
  const data = initialData(model());
  const g1 = objectNode("g1", null, 0, "А", [3, -5, 2]),
    g2 = objectNode("g2", null, 0, "Б", [-4, 8, 0]);
  const key = (frame, x, y, n) => ({ frame, t: [x, y, 0], r: rotate(2, n) });
  g1.keys = [key(3, 5, 3, -1), key(7, -4, 2, 2)];
  g1.loopTransform = true;
  g2.keys = [key(0, 0, 7, 1), key(12, -5, 3, 3)];
  g2.loopTransform = true;
  data.nodes[0].parent = "g1";
  data.nodes.push(g1, g2);
  data.timeline.interpolate = true;
  const p = new Project(data),
    o = new Objects(p);
  const poses = () =>
    Array.from({ length: 361 }, (_, f) => {
      p.setFrame(f);
      return p.active.transform;
    });
  const before = poses();
  assert.ok(o.copy(true));
  assert.ok(o.reparent("g2"));
  assert.deepEqual(poses(), before);
  p.undo();
  assert.equal(p.active.node.parent, "g1");
  assert.ok(p.enterGroup("g2"));
  assert.ok(o.paste([0, 0, 0]));
  assert.deepEqual(poses(), before);
  assert.equal(p.active.node.parent, "g2");
  assert.equal(p.active.model, "m1");
  p.leaveGroup();
  assert.equal(o.reparent("g2"), false);
});

test("Вычитание и замена используют указанную основу и порядок наложения операндов", () => {
  const p = fresh(),
    o = new Objects(p);
  p.session.write([[1, 0, 0, 2]]);
  o.group();
  o.orient(2);
  p.enterGroup(p.roots[0].node.id);
  const original = p.active,
    first = origin(original);
  o.duplicate(false, [0, 0, 0]);
  p.session.write([
    [0, 0, 0, 5],
    [1, 0, 0, 0],
  ]);
  const b = p.activeId;
  o.duplicate(false, [0, 0, 0]);
  p.session.write([[0, 0, 0, 6]]);
  const c = p.activeId;
  p.select(original.node.id);
  const options = { baseId: original.node.id, operands: new Set([c, b]) };
  assert.equal(combineObjects(p, "subtract", { ...options, baseId: c }), false);
  assert.equal(combineObjects(p, "replace", { ...options, operands: new Set(["missing"]) }), false);
  assert.ok(combineObjects(p, "replace", { ...options, keep: true }));
  assert.equal(p.graph.items.length, 3);
  assert.equal(p.active.node.parent, p.scope);
  assert.deepEqual(p.active.box, original.box);
  assert.equal(p.active.doc.visibleVolume.get(...first.map((v, i) => v - p.active.box.min[i])), 6);
  p.undo();
  assert.ok(combineObjects(p, "subtract", options));
  assert.equal(p.graph.items.length, 1);
  assert.equal(p.active.doc.visibleVolume.count, 1);
  p.undo();
  assert.equal(p.graph.items.length, 3);
});

test("Изоляция, массовое переименование и блокировки не создают пустых команд", () => {
  const p = fresh(),
    o = new Objects(p);
  assert.equal(o.visibility("nodes", "all"), false);
  assert.equal(o.rename(), false);
  assert.ok(o.duplicate(true));
  assert.ok(o.visibility("nodes", "solo"));
  assert.equal(p.graph.visible.length, 1);
  o.visibility("nodes", "all");
  p.select("n1", "add");
  const before = p.state;
  assert.ok(o.rename("А-", "-01"));
  assert.deepEqual(
    p.state.nodes.map((n) => n.name),
    ["А-Кирпич-01", "А-Кирпич · ссылка-01"],
  );
  p.undo();
  assert.equal(p.state, before);
  o.change("n1", { locked: true });
  assert.equal(o.rename("Б-"), false);
  o.addLayer();
  assert.ok(o.visibility("layers", "solo"));
  assert.deepEqual(
    p.state.layers.map((l) => l.visible),
    [false, true],
  );
  assert.equal(o.visibility("layers", "solo"), false);
});

test("Независимая копия в буфере сохраняет цвета после перестановки палитры и её отмены", () => {
  const p = fresh(),
    o = new Objects(p);
  o.copy();
  const map = Uint8Array.from({ length: 256 }, (_, i) => i);
  [map[1], map[7]] = [7, 1];
  p.session.execute(paletteCommand(p.session.doc, [], {}, map));
  assert.ok(o.paste());
  assert.equal(p.active.doc.visibleVolume.get(0, 0, 0), 7);
  p.undo();
  p.undo();
  assert.ok(o.paste());
  assert.equal(p.active.doc.visibleVolume.get(0, 0, 0), 1);
});

test("Предпросмотр не сдвигает оригинал, не создаёт тень и исключается из чистого снимка", () => {
  const p = fresh(),
    view = new SceneMeshes(),
    doc = p.active.doc;
  const preview = { ghosts: [{ doc, matrix: { r: rotate(2), t: [5, 6, 7] } }], boxes: [p.active.box] };
  view.updateProject(p, {}, { preview });
  assert.equal(view.sources.size, 1);
  const ghost = view.instances.get(0),
    base = view.instances.get("n1");
  assert.equal(ghost.children[0].geometry, base.children[0].geometry);
  assert.equal(ghost.children[0].castShadow, false);
  assert.equal(ghost.children[0].material.transparent, true);
  assert.equal(base.transform, p.active.matrix);
  view.updateProject(p, {}, { clean: true, preview });
  assert.equal(view.instances.size, 1);
  assert.ok(view.boxes.every((it) => !it.visible));
  view.dispose();
});

test("После удаления источника ссылка восстанавливает порядок индексов на момент удаления", () => {
  const p = fresh(),
    o = new Objects(p);
  o.add([1, 1, 1]);
  p.select("n1");
  o.copy(true);
  const swap = (a, b) => {
    const map = Uint8Array.from({ length: 256 }, (_, i) => i);
    [map[a], map[b]] = [b, a];
    p.session.execute(paletteCommand(p.session.doc, [...p.state.models.values()], {}, map));
  };
  swap(1, 7);
  p.session.write([[1, 0, 0, 7]]);
  o.remove();
  swap(7, 8);
  assert.ok(o.paste());
  assert.deepEqual(
    [...p.active.doc.visibleVolume.occupied()],
    [
      [0, 0, 0, 8],
      [1, 0, 0, 8],
    ],
  );
  const restored = p.active.doc;
  assert.ok(o.paste());
  assert.equal(p.active.doc, restored);
});

test("Снимок текущего кадра из подвижной группы остаётся статическим при вставке в корень", () => {
  const p = fresh(),
    o = new Objects(p);
  o.group();
  const id = p.roots[0].node.id;
  o.change(id, { keys: [{ frame: 7, r: rotate(2), t: [10, 12, 0] }] });
  p.enterGroup(id);
  p.setFrame(7);
  const pose = p.active.transform;
  assert.ok(o.copy(false, true));
  p.leaveGroup();
  p.setFrame(0);
  assert.ok(o.paste([0, 0, 0]));
  assert.deepEqual(p.active.transform, pose);
  assert.equal(p.active.node.keys.length, 0);
});

test("Группа с повтором на границе координат не создаёт частичного массива", () => {
  const p = fresh(),
    o = new Objects(p);
  o.move([1048573, 0, 0]);
  const before = p.state;
  assert.equal(o.repeatGrid([2, 0, 0], [0, 0, 0]), false);
  assert.equal(p.state, before);
  assert.equal(o.move([4, 0, 0]), false);
  assert.equal(p.undoStack.length, 1);
});
