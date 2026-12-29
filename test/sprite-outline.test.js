import test from "node:test";
import assert from "node:assert/strict";
import { VoxelVolume } from "../src/model/volume.ts";
import { profileSprite } from "../src/io/sprite-profile.ts";

const palette = [0xffffff, 0x89badd, 0xf7b55a];
const black = (data, i) => !(data[i] || data[i + 1] || data[i + 2]) && data[i + 3] === 255;

test("solid cuboids only have an outer contour, even on four-way seams and narrow planes", () => {
  for (const dims of [
    [2, 2, 1],
    [1, 3, 2],
    [7, 6, 5],
  ]) {
    const volume = new VoxelVolume(dims);
    for (let z = 0; z < dims[2]; z++)
      for (let y = 0; y < dims[1]; y++)
        for (let x = 0; x < dims[0]; x++) volume.set(x, y, z, 1 + ((x + y + z) & 1));
    for (const [size, height] of [
      [1, 1],
      [2, 4],
      [3, 6],
      [8, 24],
    ]) {
      const { data, width } = profileSprite("iso", volume, palette, { size, height });
      const steps = [4, -4, 4 * width, -4 * width];
      for (let i = 0; i < data.length; i += 4) {
        if (!data[i + 3]) continue;
        const boundary = steps.some((step) => !data[i + step + 3]);
        assert.equal(black(data, i), boundary);
      }
    }
  }
});

test("a cube touching the vertical edge hides an adjacent face without changing the silhouette there", () => {
  const volume = new VoxelVolume([2, 3, 1]);
  volume.set(1, 0, 0, 1);
  volume.set(1, 1, 0, 2);
  volume.set(0, 2, 0, 2);
  const before = profileSprite("iso", volume, palette, { views: 1 });
  volume.set(0, 1, 0, 1);
  const after = profileSprite("iso", volume, palette, { views: 1 });
  const plain = profileSprite("iso", volume, palette, { views: 1, outline: false });
  // Midpoint of the left vertical on the front cube.
  const i = 4 * (16 + 12 * before.width);
  for (const { data, width } of [before, after, plain]) {
    for (const delta of [0, -4, 4, -4 * width, 4 * width]) assert.equal(data[i + delta + 3], 255);
  }
  assert.equal(black(before.data, i), false);
  assert.equal(black(after.data, i), true);
  assert.equal(black(plain.data, i), false);
});
