import test from "node:test";
import assert from "node:assert/strict";
import { layer, VoxelDocument } from "../src/model/document.ts";
import { VoxelVolume } from "../src/model/volume.ts";
import { EditorSession } from "../src/editor/session.ts";
import { FaceColumns } from "../src/editor/face.ts";
import { FaceLayers } from "../src/editor/face-layers.ts";
import { FaceDraft } from "../src/editor/extrusion.ts";
import { Mask } from "../src/editor/mask.ts";
import { newBrush, visitWrites, visitBrushSelection } from "../src/editor/brushes.ts";

function randomGenerator(seed) {
  return (limit) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed * limit) / 2 ** 32);
  };
}

// Keep the original visitor as a separate reference. It emits mirror copies
// before projecting axes, then checks every destination against the document.
function reference(stroke, depth) {
  const { session, tool } = stroke;
  const mask = new Mask(session.doc.size);
  const face = new FaceColumns(stroke);
  const visit = tool === "select" ? visitBrushSelection : visitWrites;
  let distance = 0;
  const writes = [];
  visit({ ...stroke, face, brush: { ...stroke.brush, depth } }, (x, y, z, c) => {
    writes.push([x, y, z, c]);
    mask.add(x, y, z);
    distance = Math.max(distance, face.step);
  });
  const range = mask.count ? { min: mask.min, max: mask.max } : null;
  return { result: { count: mask.count, distance, range }, bits: mask.bits, writes };
}

function fixture(random, axis, sign, tool, variant) {
  const size = [9 + random(4), 8 + random(5), 10 + random(4)];
  const volume = new VoxelVolume(size);
  const other = new VoxelVolume(size);
  const mask = new Mask(size);
  const session = new EditorSession(new VoxelDocument(volume));
  const normal = [0, 0, 0];
  normal[axis] = sign;
  const hit = size.map((n) => n >> 1);
  const direction = tool === "add" ? sign : -sign;
  hit[axis] = direction > 0 ? 1 : size[axis] - 2;
  for (let x = 0; x < size[0]; x++)
    for (let y = 0; y < size[1]; y++)
      for (let z = 0; z < size[2]; z++) {
        const depth = direction * ([x, y, z][axis] - hit[axis]);
        if (random(5) < 2) mask.add(x, y, z);
        if (depth === 0) {
          if (random(15)) volume.set(x, y, z, random(3) + 1);
          if (!random(14)) other.set(x, y, z, 2);
        } else if (depth > 0) {
          if (tool === "add" ? !random(16) : random(8)) volume.set(x, y, z, random(3) + 1);
          if (!random(21)) other.set(x, y, z, 4);
        }
      }
  volume.set(...hit, 1);
  other.set(...hit, 0);
  const next = hit.map((n, i) => n + normal[i]);
  volume.set(...next, 0);
  other.set(...next, 0);
  session.doc.layers.push(layer("wall", other));
  session.doc.invalidate();
  if (variant % 2) session.setSelection(mask.selection());
  else
    session.selectBox(
      [1, 2, 1],
      size.map((n) => n - 3),
    );
  const brush = {
    ...newBrush(),
    shape: "face",
    mirror: size.map((_, i) => !!((variant + 1) & (1 << i))),
    axes: size.map((_, i) => variant >= 8 && !!((variant - 7) & (1 << i))),
    mask: variant % 4 < 2 ? "inside" : "outside",
    sameColor: false,
    diagonal: !!random(2),
    useFaceColor: variant % 3 === 0,
  };
  return { session, brush, color: 2, normal, hit, tool };
}

test("every depth and bit matches independent visits across signs, masks, mirrors, axes and obstacles", () => {
  const random = randomGenerator(268);
  for (const axis of [0, 1, 2])
    for (const sign of [-1, 1])
      for (const tool of ["add", "erase", "paint", "select"])
        for (let variant = 0; variant < 16; variant++) {
          const stroke = fixture(random, axis, sign, tool, variant);
          const face = new FaceColumns(stroke);
          const layers = new FaceLayers({ ...stroke, face });
          const limit = face.limit;
          for (const depth of [1, 4, 3, limit, 2, 0, limit - 1, limit]) {
            const label = JSON.stringify({ axis, sign, tool, variant, depth });
            const expected = reference(stroke, depth);
            assert.deepEqual(
              FaceLayers.hoverRange({ ...stroke, face: new FaceColumns(stroke) }, depth),
              expected.result.range,
              label,
            );
            assert.deepEqual(layers.measure(depth), expected.result, label);
            assert.deepEqual(layers.bits(depth), expected.bits, label);
            if (tool === "select" && expected.result.count)
              assert.deepEqual(layers.selectionAt(depth).mask.bits, expected.bits, label);
          }
        }
});

test("draft reverses before commit, including locks, original colours and selection", () => {
  const random = randomGenerator(437);
  for (const axis of [0, 1, 2])
    for (const sign of [-1, 1])
      for (const tool of ["add", "erase", "paint", "select"])
        for (const variant of [8, 9, 10, 11]) {
          const stroke = fixture(random, axis, sign, tool, variant);
          const { session: s } = stroke;
          if (tool === "select") s.active.locked = true;
          const draft = new FaceDraft(stroke);
          const original = s.active.volume.clone();
          const before = original.copyChunks();
          const expected = reference(stroke, 2);
          for (const depth of [15, 1, 4, 0, 2]) {
            draft.move(tool === "add" ? depth : -depth);
            const result = draft.measure();
            const ref = reference(stroke, draft.depth).result;
            assert.deepEqual(
              result.delta,
              draft.face.direction.map((d) => d * ref.distance || 0),
            );
            assert.deepEqual(result.count, ref.count);
            assert.deepEqual(result.range?.min, ref.range?.min);
            assert.deepEqual(result.range?.max, ref.range?.max);
            assert.equal(s.undoStack.length, 0);
          }
          assert.deepEqual(s.active.volume.copyChunks(), before);
          assert.equal(draft.commit(s), !!expected.result.count);
          if (tool === "select") {
            assert.deepEqual(s.selection?.mask.bits, expected.result.count ? expected.bits : undefined);
            assert.equal(s.undoStack.length, 0);
          } else if (expected.result.count) {
            const after = original.clone();
            for (const point of expected.writes) after.set(...point);
            assert.equal(s.undoStack.length, 1);
            assert.equal(s.active.volume.count, after.count);
            after.forEach((x, y, z, c) => assert.equal(s.active.volume.get(x, y, z), c));
            s.undo();
            assert.equal(s.active.volume.count, original.count);
            original.forEach((x, y, z, c) => assert.equal(s.active.volume.get(x, y, z), c));
          }
        }
});

test("dense mask patch validates input, clips partial chunks, skips no-ops, detaches clones and replays", () => {
  const random = randomGenerator(465);
  for (const size of [
    [1, 1, 1],
    [31, 4, 3],
    [35, 9, 11],
    [65, 7, 9],
    [64, 8, 8],
  ]) {
    const volume = new VoxelVolume(size);
    const mask = new Mask(size);
    const empty = volume.clone();
    for (let x = 0; x < size[0]; x++)
      for (let y = 0; y < size[1]; y++)
        for (let z = 0; z < size[2]; z++) if (!random(2)) mask.add(x, y, z);
    mask.add(0, 0, 0);
    assert.throws(() => volume.patchMask(mask.bits, 256), RangeError);
    assert.throws(() => volume.patchMask(new Uint32Array(), 2), RangeError);
    if (size[0] === 1) assert.throws(() => volume.patchMask(new Uint32Array([2]), 2), RangeError);
    assert.equal(volume.patchMask(mask.bits, 0), null);
    const originalBits = mask.bits.slice();
    const cmd = volume.patchMask(mask.bits, 3);
    mask.bits.fill(0);
    assert.equal(volume.count, 0);
    cmd.redo();
    assert.equal(volume.count, mask.count);
    assert.equal(empty.count, 0);
    mask.bits.set(originalBits);
    mask.forEach((x, y, z) => assert.equal(volume.get(x, y, z), 3));
    assert.equal(volume.patchMask(mask.bits, 3), null);
    const held = volume.clone();
    cmd.undo();
    assert.equal(volume.count, 0);
    assert.equal(held.count, mask.count);
    cmd.redo();
    const erase = volume.patchMask(mask.bits, 0);
    erase.redo();
    assert.equal(volume.count, 0);
    erase.undo();
    assert.equal(volume.count, mask.count);
    assert.equal(cmd.compact([cmd, erase]), null);
  }
});

test("uniform full blocks detach independently without changing the redo image", () => {
  const volume = new VoxelVolume([32, 16, 8]);
  const bits = new Uint32Array((32 * 16 * 8) / 32).fill(0xffffffff);
  const command = volume.patchMask(bits, 9);
  command.redo();
  assert.equal(volume.count, 32 * 16 * 8);
  const held = volume.clone();
  volume.set(0, 0, 0, 7);
  assert.equal(volume.get(8, 0, 0), 9);
  assert.equal(held.get(0, 0, 0), 9);
  command.undo();
  assert.equal(volume.count, 0);
  command.redo();
  assert.equal(volume.get(0, 0, 0), 9);
  assert.equal(volume.count, 32 * 16 * 8);
});
