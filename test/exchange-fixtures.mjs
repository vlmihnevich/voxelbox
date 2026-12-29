// Optional network interoperability check. Download open test fixtures into
// memory only, then compare positions and RGB after export and re-import.
import assert from "node:assert/strict";
import {
  encodeQB,
  decodeQB,
  encodeXRaw,
  decodeXRaw,
  encodeSlab,
  decodeSlab,
} from "../src/io/volume-formats.ts";

const vengi = "https://raw.githubusercontent.com/vengi-voxel/vengi/master/data/tests/";
const xraw = "https://raw.githubusercontent.com/chaojian-zhang/InfiniteVoxelWork/main/examples/";
for (const [name, url, read, write] of [
  ...["rgb_small.qb", "rgb.qb", "qubicle.qb", "chr_knight.qb", "robo.qb"].map((name) => [
    name,
    vengi,
    decodeQB,
    encodeQB,
  ]),
  ["slab6_vox_test.vox", vengi, decodeSlab, encodeSlab],
  ["simple_256_palette.xraw", xraw, decodeXRaw, encodeXRaw],
  ["rgb555_max_palette.xraw", xraw, decodeXRaw, encodeXRaw],
]) {
  const response = await fetch(url + name);
  assert.ok(response.ok, url + name);
  const bytes = new Uint8Array(await response.arrayBuffer());
  const source = read(bytes);
  const v = source.visibleVolume;
  const back = read(write(v, source.palette));
  assert.deepEqual(back.size, source.size);
  assert.equal(v.count, back.visibleVolume.count);
  v.forEach((x, y, z, c) => {
    const i = back.visibleVolume.get(x, y, z);
    assert.ok(i);
    assert.equal(source.palette[c], back.palette[i]);
  });
  console.log(name, source.size.join("×"), source.layers.length, v.count);
}
