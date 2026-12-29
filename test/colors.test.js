import test from "node:test";
import assert from "node:assert/strict";
import {
  allIndices,
  adjust,
  copyColors,
  decodeColors,
  encodeColors,
  fromHSV,
  gradient,
  paletteCommand,
  pasteColors,
  rowNotes,
  sortMap,
  swapMap,
  toHSV,
  usedIndices,
} from "../src/editor/colors.ts";
import { EditorSession } from "../src/editor/session.ts";
import { layer, VoxelDocument } from "../src/model/document.ts";
import { VoxelVolume } from "../src/model/volume.ts";
import { artistPalette } from "../src/model/palette.ts";

test("HSV and RGB adjustments clamp channels and the hue wraps at zero", () => {
  for (const value of artistPalette()) assert.equal(fromHSV(toHSV(value)), value);
  assert.equal(adjust(0xff0000, "hsv", [-120, 0, 0]), 0x0000ff);
  assert.equal(adjust(0x101010, "rgb", [-80, 4, 255]), 0x0014ff);
  const p = artistPalette();
  p[1] = 0xff0080;
  p[4] = 0xff8000;
  assert.equal(gradient(p, [1, 2, 4], "hsv")[2], 0xff0000);
  assert.equal(gradient(p, [1, 2, 4], "rgb")[2], 0xff4040);
  assert.equal(gradient(p, [1, 2, 4], "rgb")[3], p[3]);
});

test("dragging colours with overlapping destinations always makes a permutation", () => {
  assert.deepEqual(Array.from(swapMap([1, 2, 3], 1).slice(0, 5)), [0, 2, 3, 4, 1]);
  assert.deepEqual(Array.from(swapMap([2, 3, 4], -1).slice(0, 5)), [0, 4, 1, 2, 3]);
  assert.equal(swapMap([1, 4], -1), null);
  assert.equal(swapMap([249, 255], 1), null);
  for (let delta = -6; delta <= 6; delta++) {
    const m = swapMap([10, 12, 13, 14, 18, 23], delta);
    assert.equal(new Set(m).size, 256);
    assert.equal(m[0], 0);
  }
});

test("a palette reorder preserves voxels, materials and cached hidden documents across undo", () => {
  const owner = new VoxelDocument(),
    other = new VoxelDocument();
  other.palette = owner.palette;
  owner.materials = other.materials = { 1: { type: "emit", emission: 4 }, 2: { type: "metal" } };
  other.layers.push(layer("Extra", new VoxelVolume()));
  other.layers.at(-1).volume.set(0, 0, 0, 1);
  other.layers[0].volume.set(1, 0, 0, 2);
  owner.layers[0].volume.set(0, 0, 0, 2);
  const docs = [owner, other];
  assert.equal(other.visibleVolume.get(0, 0, 0), 1);
  const session = new EditorSession(owner);
  const before = owner.palette.slice();
  assert.equal(session.execute(paletteCommand(owner, docs, null, swapMap([1, 2], 1))), true);
  assert.equal(owner.visibleVolume.get(0, 0, 0), 3);
  assert.equal(other.visibleVolume.get(0, 0, 0), 2);
  assert.equal(other.visibleVolume.get(1, 0, 0), 3);
  assert.equal(other.palette[2], before[1]);
  assert.equal(owner.palette[3], before[2]);
  assert.equal(other.materials[2].type, "emit");
  assert.equal(owner.materials[3].type, "metal");
  assert.equal(session.undoStack.length, 1);
  session.undo();
  assert.deepEqual(owner.palette, before);
  assert.equal(owner.materials[1].type, "emit");
  assert.equal(other.visibleVolume.get(0, 0, 0), 1);
  assert.equal(other.visibleVolume.get(1, 0, 0), 2);
  session.redo();
  assert.equal(other.visibleVolume.get(0, 0, 0), 2);
  const sorted = sortMap(owner.palette, allIndices, "vsh");
  const after = owner.palette[3];
  assert.ok(session.execute(paletteCommand(owner, docs, null, sorted)));
  assert.equal(owner.palette[owner.visibleVolume.get(0, 0, 0)], after);
  assert.deepEqual(
    usedIndices(docs),
    [sorted[2], sorted[3]].sort((a, b) => a - b),
  );
});

test("palette copy snapshots do not alias materials or cross index 255", () => {
  const doc = new VoxelDocument(),
    s = new EditorSession(doc);
  doc.materials = { 1: { type: "emit", emission: 7 }, 255: { type: "metal" } };
  const values = copyColors(doc, [1, 2]);
  assert.equal(pasteColors(doc, [255], values), null);
  const next = pasteColors(doc, [254], values);
  assert.ok(s.execute(paletteCommand(doc, [doc], next)));
  assert.equal(doc.palette[254], doc.palette[1]);
  assert.equal(doc.palette[255], doc.palette[2]);
  assert.notEqual(doc.materials[254], doc.materials[1]);
  assert.equal(doc.materials[254].type, "emit");
  assert.equal(doc.materials[255], undefined);
  assert.equal(s.execute(paletteCommand(doc, [doc], next)), false);
  s.undo();
  assert.equal(doc.materials[255].type, "metal");
});

test("JSON and RGB palette round-trips, row 16 note and invalid files", () => {
  const doc = new VoxelDocument();
  doc.materials = { 255: { type: "emit", emission: 10 } };
  doc.notes = rowNotes(doc);
  doc.notes[15] = "Свет в окне";
  doc.notes.push(...Array(15).fill(""), "Заметка из исходного VOX");
  assert.equal(rowNotes(doc)[31], "Заметка из исходного VOX");
  const json = decodeColors(encodeColors(doc));
  assert.deepEqual(json.colors, Array.from(doc.palette.slice(1)));
  assert.deepEqual(json.notes, doc.notes);
  assert.deepEqual(json.materials, doc.materials);
  assert.deepEqual(decodeColors(encodeColors(doc, "rgb")).colors, json.colors);
  assert.deepEqual(decodeColors("#FF0000\n0 255 0\n0,0,255").colors, [0xff0000, 0xff00, 0xff]);
  for (const payload of ["-1 2 3", "255 256 0", "not a colour", "{}", "fff", "001122\n".repeat(256)])
    assert.throws(() => decodeColors(payload));
});
