import test from "node:test";
import assert from "node:assert/strict";
import { OrbitCamera } from "../src/view/camera.ts";
import { normalDrag } from "../src/view/normal-drag.ts";
import { VoxelDocument, layer, changedChunksBetween } from "../src/model/document.ts";
import { VoxelVolume } from "../src/model/volume.ts";
import { EditorSession } from "../src/editor/session.ts";
import { FaceDraft } from "../src/editor/extrusion.ts";
import { newBrush } from "../src/editor/brushes.ts";
import { faceHint } from "../src/editor/face-hint.ts";
import { TiledMesh, voxelMaterial } from "../src/view/mesh.ts";

test("fractional grab points project back to exact integer travel across cameras and rolls", () => {
  const w = 1037,
    h = 658,
    camera = new OrbitCamera([64, 64, 64]);
  const cell = [33, 31, 30];
  let checks = 0;
  for (const projection of ["ortho", "perspective", "free"])
    for (const pitch of [-0.92, -0.48, 0.26, 0.75])
      for (const yaw of [-3, -1.18, 0.35, 1.87, 2.44])
        for (const roll of [0, 0.73, Math.PI, -1.57])
          for (const axis of [0, 1, 2]) {
            Object.assign(camera, {
              projection,
              pitch,
              yaw,
              roll,
              fov: 71,
              target: [32, 32, 32],
              zoom: 1.2,
            });
            const eye = camera.update(w, h).position.toArray();
            const sign = Math.sign(eye[axis] - cell[axis]);
            const normal = [0, 0, 0];
            normal[axis] = sign;
            const point = cell.map((v, i) => v + (i === axis ? Number(sign > 0) : 0.26 + 0.17 * i));
            const at = (n) =>
              camera.screen(
                point.map((v, i) => v + n * normal[i]),
                w,
                h,
              );
            const start = at(0).slice(0, 2);
            const projectionLine = normalDrag(camera, start, cell, normal, w, h);
            if (projectionLine.headOn) continue;
            for (const depth of [-12, -4, -1, 0, 1, 5, 11]) {
              const [x, y] = at(depth),
                [dx, dy] = projectionLine.direction;
              assert.equal(projectionLine.steps([x, y]), depth);
              assert.equal(projectionLine.steps([x - 33 * dy, y + 33 * dx]), depth);
              assert.ok(
                Math.abs((x - start[0]) * dx + (y - start[1]) * dy - projectionLine.offset(depth)) <
                  1e-6,
              );
              checks++;
            }
          }
  assert.ok(checks > 4900, checks);
});

test("head-on drag gives a stable vertical handle without tangential drift", () => {
  for (const [name, axis, sign] of [
    ["top", 2, 1],
    ["bottom", 2, -1],
    ["left", 0, -1],
    ["back", 1, 1],
  ]) {
    const camera = new OrbitCamera([32, 32, 32]);
    camera.setView(name);
    const normal = [0, 0, 0];
    normal[axis] = sign;
    const line = normalDrag(camera, [300, 300], [3, 4, 5], normal, 600, 600);
    assert.ok(line.headOn);
    assert.equal(line.steps([100, 300]), 0);
    assert.equal(line.steps([0, 300 - camera.scale * 7]), 7);
    assert.equal(line.steps([600, 300 + camera.scale * 3]), -3);
  }
});

test("one click, a four-cell pull and the native first-layer option have distinct depths", () => {
  const src = marker();
  const current = new FaceDraft(src);
  assert.equal(current.measure().distance, 1);
  current.move(4);
  assert.equal(current.measure().distance, 4);
  current.move(0);
  assert.equal(current.measure().count, 0);
  assert.equal(current.commit(src.session), false);
  assert.equal(src.session.dirty, false);
  src.brush.faceFirst = true;
  const native = new FaceDraft(src);
  native.move(4);
  assert.equal(native.measure().distance, 5);
  native.move(-4);
  assert.equal(native.measure().distance, 1);
  native.move(4);
  assert.ok(native.commit(src.session));
  assert.equal(src.session.active.volume.count, 55 + 54 * 5);
});

function marker() {
  const v = new VoxelVolume([80, 48, 64]);
  for (let x = 5; x < 14; x++) for (let y = 12; y < 18; y++) v.set(x, y, 7, 23);
  v.set(69, 22, 33, 6);
  const doc = new VoxelDocument(v);
  const session = new EditorSession(doc);
  const brush = { ...newBrush(), shape: "face" };
  return { hit: [6, 14, 7], normal: [0, 0, 1], session, brush, color: 70, tool: "add" };
}

test("partial obstructions, mirrors and masks count unique changes without early mutation", () => {
  const source = marker(),
    { session: s } = source;
  const wall = new VoxelVolume(s.doc.size);
  for (let y = 12; y < 18; y++) wall.set(8, y, 10, 1);
  // Same index on a different layer must not join this face.
  wall.set(5, 12, 7, 23);
  s.doc.layers.push(layer("wall", wall));
  s.doc.invalidate();
  const d = new FaceDraft(source);
  d.move(5);
  const result = d.measure();
  assert.equal(result.count, 53 * 5 - 6 * 3);
  assert.equal(result.distance, 5);
  assert.deepEqual(result.delta, [0, 0, 5]);
  const before = s.active.volume.count;
  assert.equal(d.preview.active.volume.count, before + result.count);
  for (const step of [4, 3, 2, 0, 1, 5]) {
    d.move(step);
    d.measure();
  }
  assert.equal(s.active.volume.count, before);
  assert.equal(s.undoStack.length, 0);
  assert.ok(d.commit(s));
  assert.equal(s.active.volume.count, before + result.count);
  assert.equal(s.active.volume.get(8, 12, 11), 0);
  assert.equal(s.active.volume.get(5, 12, 8), 0);
  assert.equal(s.doc.visibleVolume.get(8, 12, 10), 1);
  s.undo();
  s.selectBox([0, 0, 8], [79, 47, 10]);
  const both = new FaceDraft({ ...source, brush: { ...source.brush, mirror: [true, false, false] } });
  both.move(8);
  assert.equal(both.measure().distance, 3);
  assert.ok(both.commit(s));
  assert.equal(s.active.volume.count - before, both.result.count);
});

test("switching wall previews and cancelling only rebuild touched tiles, including after 64 revisions", () => {
  const source = marker(),
    { session: s } = source;
  const mesh = new TiledMesh(voxelMaterial());
  mesh.updateDocument(s.doc);
  const far = [...mesh.tiles.values()].find((t) => t.mesh.position && t.mesh.geometry);
  const untouched = [...mesh.tiles.values()].at(-1).mesh;
  assert.ok(far);
  const draft = new FaceDraft(source);
  for (let i = 0; i < 77; i++) {
    draft.move((i % 6) + 1);
    draft.measure();
    const preview = draft.preview.doc;
    assert.ok(changedChunksBetween(preview, s.doc, 0)?.size);
    mesh.updateDocument(preview);
    assert.equal(mesh.tiles.size, 2);
    assert.equal([...mesh.tiles.values()].at(-1).mesh, untouched);
  }
  assert.ok(mesh.updateDocument(s.doc));
  assert.equal([...mesh.tiles.values()].at(-1).mesh, untouched);
  const restored = new TiledMesh(voxelMaterial());
  restored.updateDocument(s.doc);
  assert.equal(mesh.quads, restored.quads);
  s.rename("Renamed");
  assert.equal(draft.commit(s), false);
  mesh.dispose();
  restored.dispose();
});

test("hover reuses the connected face only while footprint and editing context are unchanged", () => {
  const hint = faceHint(),
    source = marker();
  const first = hint(source);
  assert.equal(first.cells.length, 54);
  assert.equal(hint({ ...source, hit: [12, 16, 7] }), first);
  assert.notEqual(hint({ ...source, hit: [69, 22, 33] }), first);
  const refreshed = hint(source);
  source.session.write([[12, 16, 7, 0]]);
  const latest = hint(source);
  assert.notEqual(latest, refreshed);
  assert.equal(latest.cells.length, 53);
  assert.equal(hint({ ...source, brush: { ...source.brush, depth: 255 } }).range.max[2], 63);
});
