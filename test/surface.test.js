import { test } from "node:test";
import assert from "node:assert/strict";
import { VoxelVolume, chunkKey } from "../src/model/volume.ts";
import { visitQuads, tilesFor, tileData } from "../src/view/surface.ts";

function areas(volume) {
  const area = new Map();
  for (const key of tilesFor(volume))
    visitQuads(volume, key, (p, a, s, w, h, c) => {
      area.set(c, (area.get(c) ?? 0) + w * h);
    });
  return area;
}
test("opaque solids merge six exterior walls and skip hidden faces at block seams", () => {
  const volume = new VoxelVolume([48, 48, 48]);
  for (let z = 0; z < 48; z++)
    for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) volume.set(x, y, z, 4);
  assert.equal(areas(volume).get(4), 6 * 48 * 48);
  assert.equal(tileData(volume, 0).indices.length, 18);
  assert.equal(tileData(volume, 273), null);
  volume.set(16, 16, 16, 0);
  assert.equal(areas(volume).get(4), 6 * 48 * 48 + 6);
  assert.equal(tilesFor(volume, [chunkKey(16, 16, 16)]).size, 8);
});
test("exposed area agrees with six-neighbour reference for varied partial tiles and colors", () => {
  const volume = new VoxelVolume([33, 17, 23]);
  for (let z = 0; z < 23; z++)
    for (let y = 0; y < 17; y++)
      for (let x = 0; x < 33; x++)
        if ((x * 3 + y * 7 + z * 11) % 9 < 6) volume.set(x, y, z, ((z + y) % 3) + 1);
  const expected = new Map();
  volume.forEach((x, y, z, c) => {
    let n = 0;
    for (const d of [-1, 1]) {
      if (!volume.get(x + d, y, z)) n++;
      if (!volume.get(x, y + d, z)) n++;
      if (!volume.get(x, y, z + d)) n++;
    }
    expected.set(c, (expected.get(c) ?? 0) + n);
  });
  assert.deepEqual(areas(volume), expected);
  for (const tile of tilesFor(volume)) {
    const { positions: p, indices: i, normals: n } = tileData(volume, tile);
    for (let t = 0; t < i.length; t += 3) {
      const a = i[t] * 3,
        b = i[t + 1] * 3,
        c = i[t + 2] * 3;
      const axis = n[a] ? 0 : n[a + 1] ? 1 : 2,
        u = (axis + 1) % 3,
        v = (axis + 2) % 3;
      const cross =
        (p[b + u] - p[a + u]) * (p[c + v] - p[a + v]) - (p[b + v] - p[a + v]) * (p[c + u] - p[a + u]);
      assert.ok(cross * n[a + axis] > 0);
    }
  }
});
