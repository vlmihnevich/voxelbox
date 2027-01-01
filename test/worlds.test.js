import test from "node:test";
import assert from "node:assert/strict";
import { largeWorlds } from "../src/scene/examples.ts";
import { Project } from "../src/scene/project.ts";
import { VoxelVolume } from "../src/model/volume.ts";
import { WorldVolume } from "../src/scene/volume.ts";
import { transformedCells, identity, sub } from "../src/scene/transform.ts";
import { packScene, materialTable } from "../src/render/scene.ts";
import { VoxelDocument } from "../src/model/document.ts";

test("whole block placement agrees with individual cells for 48 axis permutations, overlaps and partial blocks", () => {
  const a = new WorldVolume([96, 96, 96]),
    b = new WorldVolume(a.size);
  const source = new VoxelVolume([12, 17, 23]);
  for (let x = 0; x < 12; x++)
    for (let y = 0; y < 17; y++)
      for (let z = 0; z < 23; z++)
        if ((x + 3 * y + z) % 5 !== 0) source.set(x, y, z, 1 + ((x + 9 * y + 23 * z) % 251));
  for (const r of [
    [1, 2, 3],
    [1, 3, 2],
    [2, 1, 3],
    [2, 3, 1],
    [3, 1, 2],
    [3, 2, 1],
  ])
    for (let mask = 0; mask < 8; mask++) {
      const m = { r: r.map((n, i) => (mask & (1 << i) ? -n : n)), t: [48, 48, 48] };
      a.place(source, m);
      transformedCells(source, m, (x, y, z, c) => b.set(x, y, z, c));
      assert.equal(a.count, b.count);
      b.forEach((x, y, z, c) => {
        if (a.get(x, y, z) !== c) assert.fail([x, y, z, c, m.r].join());
      });
    }
  const optimized = packScene(a, materialTable(new VoxelDocument()), {
    shape: "cube",
    sparseVolume: true,
  });
  const plain = packScene(b, materialTable(new VoxelDocument()), { shape: "cube", sparseVolume: true });
  assert.deepEqual(optimized.cells, plain.cells);
  assert.deepEqual(optimized.blocks, plain.blocks);
  const n = a.allocatedChunks;
  a.set(0, 0, 0, 12);
  assert.equal(a.allocatedChunks, n + 1);
  a.set(0, 0, 0, 0);
  assert.equal(a.allocatedChunks, n);
  a.place(source, identity());
  assert.equal(a.get(0, 0, 1), source.get(0, 0, 1));
  a.set(0, 0, 1, 0);
  assert.notEqual(source.get(0, 0, 1), 0);
});

for (const ex of largeWorlds)
  test(ex.name + " reaches all six planes and maps every occupied position to the GPU", () => {
    const { data, view } = ex.create();
    const p = new Project(data);
    assert.equal(view.mode, "world");
    assert.ok(p.graph.byId.get(view.id).visible);
    assert.equal(p.graph.visible.length, ex.scale.objects);
    assert.deepEqual(p.doc.size, ex.scale.size);
    const [w, d, h] = ex.scale.size;
    const [bw, bd] = ex.scale.size.map((n) => n / 8);
    assert.deepEqual(
      Object.values(data.cameras).map((v) => v.projection),
      ["ortho", "ortho", "perspective", "perspective"],
    );
    const voxels = p.doc.visibleVolume;
    assert.equal(voxels.count, ex.scale.occupied);
    // Independent scalar baseline, including last-solid order on collisions.
    const reference = new WorldVolume(voxels.size);
    for (const { matrix, doc } of p.graph.visible)
      transformedCells(
        doc.visibleVolume,
        { r: matrix.r, t: sub(matrix.t, p.graph.box.min) },
        (x, y, z, c) => reference.set(x, y, z, c),
      );
    assert.equal(reference.count, voxels.count);
    const result = packScene(voxels, materialTable(p.doc), { shape: "cube", sparseVolume: true }, 1024);
    assert.ok(result.cells.byteLength <= 64 * 1024 * 1024);
    assert.deepEqual(
      result.coarse,
      ex.scale.size.map((n) => n / 8),
    );
    assert.equal(
      result.blocks.reduce((n, b) => n + Number(b > 0), 0),
      voxels.allocatedChunks,
    );
    let planes = 0,
      seen = 0;
    reference.forEach((x, y, z, c) => {
      if (!x) planes |= 1;
      if (!y) planes |= 2;
      if (!z) planes |= 4;
      if (x === w - 1) planes |= 8;
      if (y === d - 1) planes |= 16;
      if (z === h - 1) planes |= 32;
      const page = result.blocks[(x >> 3) + bw * ((y >> 3) + bd * (z >> 3))];
      const idx = (page - 1) * 512 + (x & 7) + 8 * ((y & 7) + 8 * (z & 7));
      if (!page || result.cells[idx] !== c) assert.fail([x, y, z, c].join());
      seen++;
    });
    assert.equal(planes, 63);
    assert.equal(seen, ex.scale.occupied);
  });
