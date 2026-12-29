import test from "node:test";
import assert from "node:assert/strict";
import { WorldVolume } from "../src/scene/volume.ts";
import { VoxelDocument } from "../src/model/document.ts";
import { materialTable, packScene } from "../src/render/scene.ts";

const materials = materialTable(new VoxelDocument());
const pack = (world, shape = "cube", max3D = 256) => packScene(world, materials, { shape }, max3D);

function lookup(grid, x, y, z) {
  const at = (x, y, z, [w, h]) => x + w * (y + h * z);
  const local = (x, y, z) => at(x % 8, y % 8, z % 8, [8, 8]);
  const bx = x >> 3,
    by = y >> 3,
    bz = z >> 3;
  let address = at(bx, by, bz, grid.coarse);
  if (grid.roots) {
    const first = grid.blocks[at(x >> 6, y >> 6, z >> 6, grid.roots)];
    if (!first) return 0;
    address = (first - 1) * 512 + local(bx, by, bz);
  }
  const page = grid.blocks[address];
  if (!page) return 0;
  return grid.cells[((page - 1) * 512 + local(x, y, z)) * (grid.marching ? 2 : 1)];
}

test("the region table resolves every axis and the extra Marching Cubes corner on 256³ hardware", (t) => {
  for (const edge of [257, 2049, 8192]) {
    const world = new WorldVolume([edge, edge, edge]);
    world.set(0, 0, 0, 1);
    world.set(63, 63, 63, 2);
    world.set(edge - 1, edge - 1, edge - 1, 3);
    for (const shape of ["cube", "marching", "clay"]) {
      const g = pack(world, shape);
      assert.equal(g.paged, true);
      assert.ok(Math.max(...g.tableSize, ...g.atlasSize) <= 256);
      assert.equal(lookup(g, 0, 0, 0), 1);
      assert.equal(lookup(g, 63, 63, 63), 2);
      assert.equal(lookup(g, 64, 64, 64), g.marching ? 2 : 0);
      assert.equal(lookup(g, 200, 200, 200), 0);
      assert.equal(lookup(g, ...g.size.map((n) => n - 1)), 3);
      assert.equal(g.blocks.byteLength, 4 * g.tableSize.reduce((a, b) => a * b));
      t.diagnostic(
        JSON.stringify({ edge, shape, addresses: g.blocks.byteLength, cells: g.cells.byteLength }),
      );
    }
  }
});

function blocks(size, n, stride = 8) {
  const [w, h] = size.map((x) => x / stride);
  return {
    size,
    forEach(f) {
      for (let i = 0; i < n; i++)
        f((i % w) * stride, (Math.floor(i / w) % h) * stride, Math.floor(i / (w * h)) * stride, 1);
    },
  };
}

test("texture depth limits reflect the actual device and RG8 changes the page budget", () => {
  const world = blocks([512, 512, 128], 32769);
  assert.throws(() => pack(world), /3D.*256/);
  const large = pack(world, "cube", 512);
  assert.deepEqual(large.atlasSize, [256, 256, 257]);
  assert.equal(lookup(large, 0, 0, 64), 1);
  assert.throws(() => pack(blocks([1024, 1024, 1024], 131073), "cube", 2048), /64 МиБ/);
  assert.throws(() => pack(blocks([1024, 1024, 1024], 65537), "clay", 2048), /64 МиБ/);
  assert.throws(() => pack(blocks([4096, 4096, 4096], 16384, 64)), /32 МиБ/);
});

test("unsafe coordinate extents or traversal budgets fail explicitly rather than losing distant data", () => {
  for (const invalid of [8193, 65536, 0, NaN, -1, 3.5]) {
    assert.throws(
      () =>
        pack({
          size: [1, invalid, 1],
          forEach() {
            assert.fail("limits must be checked before traversal");
          },
        }),
      /8192.*оси/,
    );
  }
  assert.throws(() => pack(blocks([4096, 4096, 128], 500)), /8192 шага/);
  const world = new WorldVolume([8192, 1, 1]);
  world.set(8191, 0, 0, 50);
  assert.equal(lookup(pack(world), 8191, 0, 0), 50);
});
