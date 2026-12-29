import test from "node:test";
import assert from "node:assert/strict";
import { uniqueName, filterEntries } from "../src/io/catalog.ts";
import { projectPixels } from "../src/view/project-preview.ts";
import { Project } from "../src/scene/project.ts";
import { initialData, objectNode } from "../src/scene/graph.ts";
import { VoxelDocument } from "../src/model/document.ts";
import { VoxelVolume } from "../src/model/volume.ts";

const records = [
  { id: 1, name: "Дом 10", date: 3, opened: 2, length: 5 },
  { id: 2, name: "Дом 2", date: 1, opened: 4, length: 8 },
  { id: 3, name: "Сарай", date: 5, opened: 10, trashed: 8, length: 9 },
  { id: 4, name: "Маяк", date: 4, opened: 0, length: 4 },
  { id: 5, name: "Ёлка", date: 2, opened: 0, length: 2 },
];

test("library names compare canonical Unicode, skip trash, preserve spelling and resolve duplicate suffixes", () => {
  assert.equal(uniqueName("  мАяк  ", records), "мАяк (2)");
  assert.equal(uniqueName("маяк", records, 4), "маяк");
  assert.equal(uniqueName("Сарай", records), "Сарай");
  assert.equal(uniqueName("Е\u0308ЛКА", [...records, { name: "Ёлка (2)" }]), "Е\u0308ЛКА (3)");
  assert.throws(() => uniqueName("  ", records), /название/);
});
test("library filtering respects recent opens and trash, with numeric name and descending size sorts", () => {
  const view = (...args) => filterEntries(records, ...args).map((r) => r.id);
  assert.deepEqual(view("all"), [4, 1, 5, 2]);
  assert.deepEqual(view("all", "  дОм ", "name"), [2, 1]);
  assert.deepEqual(view("all", "е\u0308"), [5]);
  assert.deepEqual(view("all", "", "size"), [2, 1, 4, 5]);
  assert.deepEqual(view("recent"), [2, 1]);
  assert.deepEqual(view("trash"), [3]);
  assert.deepEqual(
    records.map((it) => it.id),
    [1, 2, 3, 4, 5],
  );
});
function model(index = 1) {
  const volume = new VoxelVolume([5, 5, 5]);
  volume.set(1, 2, 3, index);
  const doc = new VoxelDocument(volume);
  doc.palette[1] = 0xff0000;
  doc.palette[2] = 0x00ff00;
  return doc;
}
test("project preview follows the active frame and z order, ignores hidden models and handles empty projects", () => {
  const scene = initialData(model());
  scene.models.set("other", model(2));
  const second = objectNode("n2", "other", 0, "Второй", [0, 0, 2]);
  second.keys = [{ frame: 1, r: [1, 2, 3], t: [3, 0, 2] }];
  scene.nodes.push(second);
  const p = new Project(scene);
  const colors = () => {
    const { data } = projectPixels(p, 72, 56);
    return [0, 1].map((channel) => data.some((value, index) => index % 4 === channel && value));
  };
  assert.deepEqual(colors(), [false, true]);
  p.setFrame(1);
  assert.deepEqual(colors(), [true, true]);
  second.visible = false;
  p.setFrame(2);
  assert.deepEqual(colors(), [true, false]);
  assert.equal(projectPixels(new Project(new VoxelDocument())), null);
});
test("project preview frames a sparse voxel and uses transformed instances independently", () => {
  const scene = initialData(model());
  const single = projectPixels(new Project(scene), 64, 64);
  assert.ok(single.data.filter((n, i) => i % 4 === 3 && n > 0).length > 1000);
  const instance = objectNode("n2", "m1", 0, "Копия", [4, 0, 2]);
  instance.r = [-3, 1, 2];
  scene.nodes.push(instance);
  const { data } = projectPixels(new Project(scene), 64, 64);
  const occupied = new Set();
  for (let i = 3; i < data.length; i += 4) if (data[i]) occupied.add(Math.floor(i / 4) % 64);
  assert.ok(Math.min(...occupied) < 24 && Math.max(...occupied) > 40);
  assert.ok(!occupied.has(32));
});
