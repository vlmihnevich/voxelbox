import test from "node:test";
import assert from "node:assert/strict";
import { VoxelDocument } from "../src/model/document.ts";
import { VoxelVolume } from "../src/model/volume.ts";
import { defaultSettings, normalizeSettings } from "../src/model/materials.ts";
import { materialTable, packScene, packVolume, pathKey } from "../src/render/scene.ts";
import { encodeWorkspace, decodeWorkspace } from "../src/io/project.ts";
import { initialData } from "../src/scene/graph.ts";

const table = materialTable(new VoxelDocument());

test("pt_sv is optional, survives project serialization and leaves radiance unchanged", () => {
  const doc = new VoxelDocument();
  doc.render = { sparseVolume: true };
  const original = encodeWorkspace(initialData(doc), { mode: "model" });
  assert.equal(decodeWorkspace(original).data.render.sparseVolume, true);
  assert.equal(defaultSettings.sparseVolume, false);
  assert.deepEqual(normalizeSettings({ sparseVolume: false }), {});
  assert.deepEqual(normalizeSettings({ sparseVolume: "true" }), {});
  const key = (sparseVolume) => pathKey({ ...defaultSettings, sparseVolume }, {}, 80, 50);
  assert.equal(key(false), key(true));
});

test("the small-model atlas uses the known brick count without padding to 64 KiB", (t) => {
  const v = new VoxelVolume([128, 128, 128]);
  const empty = packVolume(v, table, true);
  assert.deepEqual(empty.atlasSize, [1, 1, 1]);
  assert.deepEqual([...empty.cells], [0]);
  for (const [x, y, z] of [
    [0, 0, 0],
    [7, 7, 7],
    [8, 8, 8],
    [127, 127, 127],
    [65, 1, 85],
  ])
    v.set(x, y, z, 12);
  const plain = packVolume(v, table, false),
    sparse = packVolume(v, table, true);
  const size = (s) => s.cells.buffer.byteLength + s.blocks.buffer.byteLength;
  assert.equal(plain.paged, false);
  assert.equal(sparse.paged, true);
  assert.equal(v.allocatedChunks, 4);
  assert.deepEqual(sparse.atlasSize, [256, 8, 1]);
  assert.equal(size(plain), 2101248);
  assert.equal(size(sparse), 18432);
  t.diagnostic(
    JSON.stringify({
      size: v.size,
      blocks: v.allocatedChunks,
      dense: size(plain),
      sparse: size(sparse),
    }),
  );
  for (const toggle of [false, true]) {
    const world = packVolume(
      {
        size: [257, 1, 1],
        forEach(f) {
          f(256, 0, 0, 8);
        },
      },
      table,
      toggle,
    );
    assert.equal(world.paged, true);
    assert.equal(world.blocks[32], 1);
    assert.equal(world.cells[0], 8);
  }
});

test("mixed materials, emitters and sparse isosurfaces match the dense lattice across page boundaries", () => {
  const volume = new VoxelVolume([65, 41, 33]);
  const doc = new VoxelDocument(volume);
  doc.materials[3] = { type: "emit", emission: 4 };
  for (let x = 0; x < 65; x += 7)
    for (let y = 0; y < 41; y += 7)
      for (let z = 0; z < 33; z += 7) volume.set(x, y, z, ((x + y + z) % 3) + 1);
  for (let x = 0; x < 22; x++)
    for (let y = 0; y < 22; y++) for (let z = 0; z < 22; z++) volume.set(x, y, z, 2);
  volume.set(64, 40, 32, 3);
  const materials = materialTable(doc);
  for (const shape of ["cube", "marching", "clay"]) {
    const dense = packScene(volume, materials, { shape }),
      sparse = packScene(volume, materials, { shape, sparseVolume: true });
    assert.equal(sparse.paged, true);
    assert.ok(sparse.atlasSize[2] > 1);
    assert.equal(sparse.lightCount, dense.lightCount);
    assert.deepEqual(sparse.lights, dense.lights);
    assert.deepEqual(sparse.size, dense.size);
    const [w, h, d] = dense.size,
      [cx, cy] = dense.coarse;
    const stride = sparse.marching ? 2 : 1;
    for (let z = 0; z < d; z++)
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const key = (x >> 3) + cx * ((y >> 3) + cy * (z >> 3));
          const page = sparse.blocks[key];
          const slot = 512 * (page - 1) + (x % 8) + 8 * ((y % 8) + 8 * (z % 8));
          const source = x + w * (y + h * z);
          assert.equal(Boolean(page), Boolean(dense.blocks[key]));
          assert.equal(page ? sparse.cells[slot * stride] : 0, dense.cells[source * stride]);
          if (page && sparse.marching)
            assert.equal(sparse.cells[slot * 2 + 1], dense.cells[source * 2 + 1]);
        }
  }
});
