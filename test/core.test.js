import test from "node:test";
import assert from "node:assert/strict";
import { VoxelVolume } from "../src/model/volume.ts";
import { studioPalette, defaultPalette } from "../src/model/palette.ts";
import { brushTarget } from "../src/brush.ts";
import { raycast } from "../src/model/raycast.ts";
import { encodeVox, decodeVox } from "../src/io/vox.ts";

test("chunk transitions, independent RGB indices, far corner and deletion", () => {
  const v = new VoxelVolume([256, 10, 13]);
  for (const p of [
    [7, 7, 7, 4],
    [8, 8, 8, 5],
    [255, 9, 12, 255],
  ])
    v.set(...p);
  v.set(8, 8, 8, 2);
  v.set(7, 7, 7, 0);
  assert.equal(v.count, 2);
  assert.deepEqual(
    [...v.occupied()],
    [
      [8, 8, 8, 2],
      [255, 9, 12, 255],
    ],
  );
  assert.throws(() => v.set(256, 0, 0, 1), RangeError);
  assert.throws(() => v.set(0, 0, 0, 256), RangeError);
  assert.equal(v.get(-1, 0, 0), 0);
});
test("grid rays select nearest occupied cell and report the entered face", () => {
  const v = new VoxelVolume([8, 6, 4]);
  v.set(3, 2, 0, 1);
  v.set(3, 2, 2, 2);
  assert.deepEqual(raycast(v, [3.5, 2.5, 10], [0, 0, -1]), {
    cell: [3, 2, 2],
    normal: [0, 0, 1],
    index: 2,
    t: 7,
  });
  assert.deepEqual(raycast(v, [8, 2.5, 0.5], [-1, 0, 0]).normal, [1, 0, 0]);
  assert.equal(raycast(v, [8, 2.5, 10], [0, 0, -1]), null);
  assert.deepEqual(raycast(v, [3.5, 2.5, 0.5], [1, 0, 0]).normal, [0, 0, 0]);
  v.set(1, 0, 0, 2);
  v.set(1, 1, 0, 1);
  assert.deepEqual(raycast(v, [-1, -1, 0.5], [1, 1, 0]).cell, [1, 1, 0]);
});
test("floor, exposed face, occupied boundary and missed floor", () => {
  const v = new VoxelVolume([4, 3, 2]);
  const ray = { origin: [1.5, 1.5, 10], direction: [0, 0, -1] };
  assert.deepEqual(brushTarget(v, ray, "add"), [1, 1, 0]);
  v.set(1, 1, 0, 1);
  assert.deepEqual(brushTarget(v, ray, "add"), [1, 1, 1]);
  v.set(1, 1, 1, 2);
  assert.equal(brushTarget(v, ray, "add"), null);
  assert.deepEqual(brushTarget(v, ray, "erase"), [1, 1, 1]);
  assert.equal(brushTarget(v, { ...ray, origin: [-1, -1, 10] }, "add"), null);
});
test("VOX 150 preserves empty margins and palette entries including index 255", () => {
  const volume = new VoxelVolume([256, 6, 4]),
    palette = studioPalette();
  palette[255] = palette[1];
  volume.set(255, 2, 3, 255);
  const bytes = encodeVox({ volume, palette });
  assert.equal(Buffer.from(bytes.subarray(0, 8)).toString("hex"), "564f582096000000");
  const copy = decodeVox(bytes);
  assert.deepEqual(copy.volume.size, [256, 6, 4]);
  assert.deepEqual([...copy.volume.occupied()], [[255, 2, 3, 255]]);
  assert.deepEqual(copy.palette, palette);
  const empty = encodeVox({ volume: new VoxelVolume([1, 1, 1]), palette });
  const basic = empty.slice(0, -1036);
  new DataView(basic.buffer).setUint32(16, basic.length - 20, true);
  assert.deepEqual(decodeVox(basic).palette, defaultPalette());
  assert.equal(decodeVox(basic).volume.count, 0);
  assert.throws(() => decodeVox(bytes.subarray(0, bytes.length - 1)));
  bytes[44] = 110;
  assert.throws(() => decodeVox(bytes), /Дополнительный блок/);
});
