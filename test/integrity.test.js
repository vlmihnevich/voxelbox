import test from "node:test";
import assert from "node:assert/strict";
import { VoxelDocument, layer } from "../src/model/document.ts";
import { VoxelVolume } from "../src/model/volume.ts";
import { paletteCommand, swapMap } from "../src/editor/colors.ts";
import { Project } from "../src/scene/project.ts";
import { Objects } from "../src/scene/objects.ts";
import { addFrame, changeFrames } from "../src/scene/animation.ts";
import { encodeWorkspace, decodeWorkspace } from "../src/io/project.ts";
import { readSceneImport } from "../src/io/import-scene-read.ts";
import { componentCommand } from "../src/io/component-settings.ts";
import { importTarget, prepareSceneImport, insertScene } from "../src/io/import-scene.ts";
import { environmentChange } from "../src/render/environment.ts";

function model(index = 2) {
  const volume = new VoxelVolume([8, 8, 8]);
  volume.set(0, 0, 0, index);
  return new VoxelDocument(volume);
}

function linked() {
  const p = new Project(model()),
    objects = new Objects(p);
  assert.ok(objects.group());
  assert.ok(objects.duplicate(true, [10, 0, 0]));
  assert.ok(p.enterGroup(p.roots[0].node.id));
  assert.ok(addFrame(p, "shapes", 0));
  p.saved = p.current;
  return p;
}

function swap(p) {
  const s = p.session;
  assert.ok(s.execute(paletteCommand(s.doc, p.state.models.values(), null, swapMap([2], 1))));
}

test("Копии таблицы блоков независимы при записи, отмене, наложении и проекции выделения", () => {
  const volume = new VoxelVolume([256, 256, 256]);
  volume.set(0, 0, 0, 1);
  volume.set(255, 255, 255, 2);
  const command = volume.patch((set) => set(0, 0, 0, 3));
  const before = volume.clone(),
    sibling = before.clone();
  command.redo();
  const after = volume.clone();
  command.undo();
  sibling.set(255, 255, 255, 4);
  before.set(255, 255, 255, 0);
  volume.set(0, 0, 1, 5);
  assert.deepEqual([...before.occupied()], [[0, 0, 0, 1]]);
  assert.deepEqual(
    [...sibling.occupied()],
    [
      [0, 0, 0, 1],
      [255, 255, 255, 4],
    ],
  );
  assert.deepEqual(
    [...after.occupied()],
    [
      [0, 0, 0, 3],
      [255, 255, 255, 2],
    ],
  );
  assert.equal(volume.count, 3);
  assert.equal(volume.get(255, 255, 255), 2);

  const overlay = after.clone(),
    projection = after.clone();
  overlay.compose([before]);
  assert.equal(overlay.count, 1);
  projection.project(sibling, { min: [255, 255, 255], max: [255, 255, 255] });
  const mask = projection.clone();
  projection.project(before, { min: [0, 0, 0], max: [255, 255, 255] }, [0, 32767]);
  assert.deepEqual([...mask.occupied()], [[255, 255, 255, 1]]);
  assert.deepEqual([...projection.occupied()], [[0, 0, 0, 1]]);
  assert.deepEqual(
    [...after.occupied()],
    [
      [0, 0, 0, 3],
      [255, 255, 255, 2],
    ],
  );
});

test("Нулевой мазок на удержанном кадре убирает временный ключ, сохраняя выделение и повтор", () => {
  const p = linked(),
    before = p.state;
  assert.ok(new Objects(p).move([1, 0, 0]));
  const repeat = p.current;
  p.undo();
  p.setFrame(3);
  const s = p.session;
  s.selectAll();
  s.beginStroke();
  s.write([[1, 0, 0, 9]]);
  assert.equal(p.doc.visibleVolume.count, 4);
  s.write([[1, 0, 0, 0]]);
  assert.equal(s.endStroke(), false);
  assert.equal(p.state, before);
  assert.ok(p.heldFrame);
  assert.equal(p.session.selectionCount, 1);
  assert.equal(p.doc.visibleVolume.count, 2);
  assert.ok(p.graph.items.every((it) => it.doc === before.models.get(it.model)));
  s.beginStroke();
  s.write([[1, 0, 0, 9]]);
  assert.ok(s.endStroke(true));
  assert.equal(p.session, s);
  assert.equal(s.selectionCount, 1);
  assert.equal(p.state, before);
  s.beginStroke();
  s.write([[1, 0, 0, 9]]);
  s.write([[1, 0, 0, 0]]);
  const stale = p.state.nodes.map((n) => ({ ...n, name: "Устаревший снимок" }));
  assert.equal(p.commit({ nodes: stale }), false);
  assert.equal(p.state, before);
  assert.equal(p.dirty, false);
  assert.ok(p.redo());
  assert.equal(p.current, repeat);
});

test("Первый мазок после перестановки палитры сворачивается по блокам и переживает отмену на другом кадре", () => {
  const p = linked(),
    original = p.doc.palette.slice();
  p.setFrame(3);
  const draft = p.session;
  draft.selectAll();
  assert.ok(draft.beginPlacement("duplicate"));
  swap(p);
  assert.equal(p.session, draft);
  assert.equal(draft.selectionCount, 1);
  assert.equal(draft.placement.fragment.cells[0][3], 3);
  assert.ok(p.heldFrame);
  draft.clearSelection();
  draft.beginStroke();
  for (let i = 1; i <= 200; i++) draft.write([[1, 0, 0, i]]);
  draft.endStroke();
  assert.ok(p.current.bytes < 4096);
  assert.ok(p.graph.items.every((it) => it.doc === draft.doc && it.node.shapes.length === 2));
  const saved = encodeWorkspace(p.doc.snapshot());
  p.setFrame(0);
  assert.ok(p.undo());
  assert.equal(p.doc.visibleVolume.count, 2);
  assert.equal(p.active.doc.visibleVolume.get(0, 0, 0), 3);
  assert.ok(p.undo());
  assert.equal(p.dirty, false);
  assert.deepEqual(p.doc.palette, original);
  assert.equal(p.active.doc.visibleVolume.get(0, 0, 0), 2);
  assert.ok(p.redo());
  p.setFrame(3);
  assert.ok(p.heldFrame);
  assert.ok(p.redo());
  assert.equal(p.active.doc.visibleVolume.get(1, 0, 0), 200);
  assert.equal(p.doc.visibleVolume.count, 4);
  assert.deepEqual(encodeWorkspace(p.doc.snapshot()), saved);
});

test("Ссылка на снятый отменой ключ учитывает перестановку до и после создания черновика", () => {
  for (const held of [false, true]) {
    const p = linked(),
      objects = new Objects(p);
    if (held) p.setFrame(3);
    swap(p);
    if (!held) p.setFrame(3);
    assert.ok(p.session.write([[1, 0, 0, 9]]));
    assert.ok(objects.copy(true, true));
    assert.ok(p.undo());
    assert.ok(p.undo());
    assert.ok(objects.paste());
    assert.equal(p.active.doc.visibleVolume.get(0, 0, 0), 2);
  }
});

test("Разреженное копирование меняет только новые ключи, разворот одного среднего ключа пуст", () => {
  const p = linked();
  assert.ok(addFrame(p, "shapes", 2));
  assert.ok(addFrame(p, "shapes", 6));
  const before = p.current,
    last = p.active.node.shapes.at(-1);
  const reverse = (frames) =>
    changeFrames(p, { action: "reverse", frames: new Set(frames), track: "shapes" });
  assert.equal(reverse([1, 2, 3]), false);
  assert.equal(reverse([2, 361]), false);
  assert.equal(p.current, before);
  assert.ok(changeFrames(p, { action: "copy", frames: new Set([2, 4]), delta: 2, track: "shapes" }));
  for (const it of p.graph.items) {
    assert.deepEqual(
      it.node.shapes.map((k) => k.frame),
      [0, 2, 4, 6],
    );
    assert.equal(it.node.shapes.at(-1).model, last.model);
    assert.notEqual(it.node.shapes[1].model, it.node.shapes[2].model);
  }
  p.undo();
  assert.equal(p.current, before);
});

test("Правка и Undo между слоями прерывают устаревший расчёт свободных цветов импорта", async () => {
  const doc = model();
  doc.layers.push(layer("Верх", model(7).visibleVolume));
  const p = new Project(doc),
    incoming = new Project(model(7));
  incoming.doc.palette[7] = 0x123456;
  const target = importTarget(p),
    before = encodeWorkspace(p.doc.snapshot());
  const source = await readSceneImport(encodeWorkspace(incoming.doc.snapshot()), target.options);
  let tick = 0;
  await assert.rejects(
    prepareSceneImport(target, source, {}, () => {
      if (++tick === 1) p.session.write([[0, 0, 0, 0]]);
      if (tick === 2) p.undo();
    }),
    /палитры/,
  );
  assert.deepEqual(encodeWorkspace(p.doc.snapshot()), before);
  assert.equal(p.dirty, false);
  const prepared = await prepareSceneImport(importTarget(p), source);
  assert.ok(prepared.reserved.has(7));
  assert.ok(!prepared.plans.extend.changed.includes(7));
});

test("Импорт настроек сохраняет выделение на удержанном кадре и обновляет ревизию без смены формы", () => {
  const p = linked();
  p.setFrame(3);
  const s = p.session,
    revision = s.doc.revision;
  s.selectAll();
  const bundle = { render: { samples: 42 }, notes: ["Общий цвет"] };
  assert.ok(p.execute(componentCommand(p, {}, bundle, ["render", "notes"])));
  assert.equal(p.session, s);
  assert.equal(s.selectionCount, 1);
  assert.deepEqual(s.doc.changedChunks(revision), new Set());
  assert.ok(s.doc.revision > revision);
  assert.equal(s.doc.render.samples, 42);
  assert.equal(s.doc.notes, p.doc.notes);
  assert.ok(p.undo());
  assert.equal(p.session, s);
  assert.deepEqual(s.doc.notes, []);
  assert.ok(p.heldFrame);
  assert.equal(p.dirty, false);
});

test("Импорт в связанную группу и сохранение не заменяют HDR и не создают промежуточную форму", async () => {
  const p = linked(),
    incoming = new Project(model(7));
  p.setFrame(3);
  const s = p.session,
    source = p.active.doc,
    geometry = p.doc.visibleVolume;
  const header = new TextEncoder().encode("#?RGBE\nFORMAT=32-bit_rle_rgbe\n\n-Y 1 +X 1\n");
  const hdr = { name: "room.hdr", bytes: Uint8Array.from([...header, 1, 2, 3, 129]) };
  assert.ok(s.execute(environmentChange(s.doc, hdr)));
  assert.equal(p.doc.visibleVolume, geometry);
  assert.equal(source.environment, hdr);
  incoming.doc.environment = { ...hdr, name: "other.hdr" };
  const target = importTarget(p);
  const packed = await readSceneImport(encodeWorkspace(incoming.doc.snapshot()), target.options);
  const prepared = await prepareSceneImport(target, packed);
  assert.ok(await insertScene(prepared, { name: "Вставка" }));
  assert.ok(p.heldFrame);
  assert.equal(p.session, s);
  assert.equal(p.graph.items.length, 4);
  const saved = encodeWorkspace(p.doc.snapshot());
  const restored = new Project(decodeWorkspace(saved).data);
  assert.deepEqual(restored.doc.environment, hdr);
  assert.ok(restored.graph.items.every((it) => it.doc.environment === restored.doc.environment));
  assert.ok(p.undo());
  assert.equal(p.doc.environment, hdr);
  assert.ok(p.undo());
  assert.equal(p.doc.environment, null);
  assert.equal(p.dirty, false);
  assert.ok(p.redo());
  assert.ok(p.redo());
  assert.deepEqual(encodeWorkspace(p.doc.snapshot()), saved);
});
