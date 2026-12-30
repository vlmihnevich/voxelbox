import assert from "node:assert/strict";
import test from "node:test";
import { Raycaster, Vector3 } from "three";
import { Footprint, Workplane } from "../src/view/workplane.ts";
import { voxelMaterial, updatePalette } from "../src/view/mesh.ts";
import { EditorSession } from "../src/editor/session.ts";
import { VoxelDocument } from "../src/model/document.ts";
import { VoxelVolume } from "../src/model/volume.ts";

test("model grid only draws exit walls, leaving the bottom to the floor", () => {
  const plane = new Workplane();
  const doc = new VoxelDocument(new VoxelVolume([12, 20, 8]));
  plane.setLayout(doc.size, [0, 0, 0], false, { grid: "#fff", floor: "#eee", edge: "#ccc" });
  const options = { grid: true, spacing: 2, ground: false, shadow: false };
  plane.update(options, doc);
  assert.ok(plane.walls.visible);
  plane.walls.updateMatrixWorld();
  const hit = (origin, direction) =>
    new Raycaster(new Vector3(...origin), new Vector3(...direction))
      .intersectObject(plane.walls)[0]
      ?.point.toArray()
      .map((v) => Number(v.toFixed(6)));
  assert.deepEqual(hit([-5, 7, 3], [1, 0, 0]), [12, 7, 3]);
  assert.deepEqual(hit([9, 28, 5], [0, -1, 0]), [9, 0, 5]);
  assert.deepEqual(hit([3, 8, -4], [0, 0, 1]), [3, 8, 8]);
  assert.equal(hit([3, 8, 15], [0, 0, -1]), undefined);
  plane.update(options, null);
  assert.equal(plane.walls.visible, false);
  plane.update(options, doc, true);
  assert.equal(plane.walls.visible, false);
  plane.update({ ...options, grid: false }, doc);
  assert.equal(plane.walls.visible, false);
});

test("workplane contact is cached above the bottom slab and matches a rebuild after every ground edit", () => {
  const s = new EditorSession(new VoxelDocument(new VoxelVolume([35, 17, 25])));
  const foot = new Footprint(35, 17);
  assert.ok(foot.update(s.doc));
  assert.equal(foot.pixels.some(Boolean), false);
  s.write([[12, 13, 24, 5]]);
  assert.equal(foot.update(s.doc), false);
  const check = () => {
    const reference = new Footprint(35, 17);
    reference.update(s.doc);
    assert.deepEqual(foot.pixels, reference.pixels);
  };
  for (let j = 0; j < 5; j++) {
    s.write([
      [0, 0, j, 8],
      [7, 8, 4 - j, 3],
      [8, 8, j, 1],
      [34, 16, j, 4],
    ]);
    assert.ok(foot.update(s.doc));
    check();
  }
  s.setColor(8, 0xff4444);
  assert.equal(foot.update(s.doc), false);
  for (let j = 0; j < 6; j++) {
    s.undo();
    foot.update(s.doc);
    check();
  }
});
test("raster swatches track emissive surfaces without loading the path tracer or rebuilding geometry", () => {
  const mat = voxelMaterial(),
    doc = new VoxelDocument();
  const texture = mat.userData.voxelUniforms.paletteMap.value;
  updatePalette(mat, doc.palette, {});
  const start = texture.version;
  updatePalette(mat, doc.palette, {});
  assert.equal(texture.version, start);
  const inputs = { 2: { type: "emit", emission: 1.5 } };
  updatePalette(mat, doc.palette, {}, inputs);
  assert.equal(texture.version, start + 1);
  assert.ok(texture.image.data[11] > 0);
  assert.equal(texture.image.data[15], 0);
  updatePalette(mat, doc.palette, {});
  assert.equal(texture.image.data[11], 0);
});
