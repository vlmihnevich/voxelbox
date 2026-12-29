import assert from "node:assert/strict";
import test from "node:test";
import { Footprint } from "../src/view/workplane.ts";
import { voxelMaterial, updatePalette } from "../src/view/mesh.ts";
import { EditorSession } from "../src/editor/session.ts";
import { VoxelDocument } from "../src/model/document.ts";
import { VoxelVolume } from "../src/model/volume.ts";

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
