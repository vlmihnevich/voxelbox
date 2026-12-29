import { test } from "node:test";
import assert from "node:assert/strict";
import { PatternLibrary } from "../src/scene/library.ts";
import { Project } from "../src/scene/project.ts";
import { Objects } from "../src/scene/objects.ts";
import { VoxelDocument } from "../src/model/document.ts";
import { decodeWorkspace, encodeWorkspace } from "../src/io/project.ts";
import { settings } from "../src/ui/bindings.ts";

test("linked patterns survive deletion of their source with the latest edits, undo and reopen", () => {
  const p = new Project(new VoxelDocument());
  const o = new Objects(p),
    lib = new PatternLibrary(p),
    first = p.activeId;
  p.session.write([[1, 2, 3, 1]]);
  assert.ok(lib.fromObjects(true));
  p.session.write([[4, 3, 2, 2]]);
  assert.equal(lib.model(lib.items[0]).visibleVolume.count, 2);
  assert.ok(o.add([4, 4, 4]));
  p.select(first);
  o.remove();
  assert.equal(lib.items[0].sourceId, undefined);
  assert.equal(lib.items[0].doc.visibleVolume.count, 2);
  p.undo();
  assert.equal(lib.items[0].sourceId, "m1");
  p.redo();
  const copy = new Project(decodeWorkspace(encodeWorkspace(p.doc.snapshot())).data);
  const other = new PatternLibrary(copy);
  assert.equal(other.model(other.items[0]).visibleVolume.count, 2);
  other.place(other.items[0], new Objects(copy));
  assert.equal(copy.session.doc.visibleVolume.get(4, 3, 2), 2);
});
test("a captured irregular pattern uses only occupied cells and is independent of the source", () => {
  const p = new Project(new VoxelDocument()),
    lib = new PatternLibrary(p);
  p.session.write([
    [7, 7, 7, 2],
    [8, 7, 7, 1],
    [9, 7, 7, 2],
  ]);
  p.session.selectColor(2);
  assert.ok(lib.fromSelection());
  p.session.fill(3, true);
  const pattern = lib.stamp(lib.items[0]);
  assert.deepEqual(pattern.size, [3, 1, 1]);
  assert.deepEqual(pattern.cells, [
    [0, 0, 0, 2],
    [2, 0, 0, 2],
  ]);
});
test("keyboard layouts retain overrides separately, reject duplicates and recover from invalid stored state", () => {
  const k = settings();
  assert.equal(k.get("paint"), "KeyP");
  assert.equal(k.set("paint", "KeyE"), false);
  assert.equal(k.set("paint", "KeyZ"), false);
  assert.equal(k.set("paint", "KeyY"), true);
  assert.equal(k.match("KeyY"), "paint");
  k.setProfile("magic");
  assert.equal(k.match("KeyG"), "paint");
  k.setProfile("voxelbox");
  assert.equal(k.match("KeyY"), "paint");
  k.reset();
  assert.equal(k.match("KeyY"), undefined);
  assert.equal(
    settings({ profile: "magic", custom: { magic: { paint: "KeyR" } } }).match("KeyR"),
    "erase",
  );
});
test("paste previews and the newest clipboard follow slot identity across swap, undo and redo", async () => {
  const { paletteCommand } = await import("../src/editor/colors.ts");
  const p = new Project(new VoxelDocument()),
    s = p.session;
  s.write([
    [9, 10, 0, 1],
    [10, 10, 0, 37],
  ]);
  s.selectColor(1);
  s.copy();
  s.beginPlacement("paste");
  s.placement.origin[0] = 14;
  const map = Uint8Array.from({ length: 256 }, (_, i) => i);
  map[1] = 37;
  map[37] = 1;
  s.execute(paletteCommand(s.doc, [s.doc], null, map));
  assert.equal(s.placement.fragment.cells[0][3], 37);
  assert.equal(s.clipboard.cells[0][3], 37);
  s.commitPlacement();
  assert.equal(s.active.volume.get(14, 10, 0), 37);
  s.undo();
  s.selectColor(1);
  s.copy();
  s.undo();
  assert.equal(s.clipboard.cells[0][3], 37);
  assert.equal(s.clipboard.origin[0], 10);
  s.redo();
  assert.equal(s.clipboard.cells[0][3], 1);
});
test("pattern pack colour matching is optional and keeps locked hidden layers", () => {
  const p = new Project(new VoxelDocument());
  const other = new Project(new VoxelDocument());
  const s = other.session;
  s.setColor(3, p.doc.palette[15]);
  s.write([[0, 0, 0, 3]]);
  s.addLayer(true);
  s.lock();
  s.toggle();
  const lib = new PatternLibrary(p);
  assert.ok(lib.fromPack(other.doc.snapshot(), true));
  assert.ok(lib.fromPack(other.doc.snapshot(), false));
  const [matched, raw] = lib.items;
  assert.equal(matched.doc.layers[0].volume.get(0, 0, 0), 15);
  assert.equal(matched.doc.layers[1].volume.get(0, 0, 0), 15);
  assert.equal(matched.doc.layers[1].visible, false);
  assert.equal(matched.doc.layers[1].locked, true);
  assert.equal(raw.doc.layers[0].volume.get(0, 0, 0), 3);
});
