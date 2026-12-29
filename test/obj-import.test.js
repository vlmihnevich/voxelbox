import test from "node:test";
import assert from "node:assert/strict";
import { zipSync } from "three/examples/jsm/libs/fflate.module.js";
import { parseOBJ } from "../src/io/mesh-read.ts";
import { voxelize } from "../src/io/mesh-voxelize.ts";
import { unpackMesh } from "../src/io/mesh-archive.ts";
import { meshSelection } from "../src/io/mesh-assets.ts";
import { encodeMeshProfile } from "../src/io/mesh-write.ts";
import { VoxelVolume } from "../src/model/volume.ts";
import { studioPalette } from "../src/model/palette.ts";

const shape =
  "mtllib board.mtl\nv 0 0 0\nv 1 0 0\nv 1 1 0\nv 0 1 0\nvt 0 0\nvt 1 0\nvt 1 1\nvt 0 1\nusemtl paint\n";
const face = "f -4/-4 -3/-3 -2/-2 -1/-1";
const mtl = "newmtl paint\nKd 1 1 1\nmap_Kd ./img/Swatch.PNG";
const texture = {
  width: 2,
  height: 2,
  data: Uint8Array.of(255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 0, 0, 0, 0),
};
const textures = new Map([["swatch.png", texture]]);
function pixels(mesh, resolution = 2) {
  const { indices, palette } = voxelize(mesh, { resolution });
  return Array.from(indices, (i) => (i ? palette[i] : null));
}

test("OBJ interpolates UVs per polygon corner, samples from the bottom and keeps alpha holes", () => {
  assert.deepEqual(pixels(parseOBJ(shape + face, mtl, textures)), [0x0000ff, null, 0xff0000, 0x00ff00]);
  const reversed = "f 1/1 4/4 3/3 2/2";
  assert.deepEqual(pixels(parseOBJ(shape + reversed, mtl, textures)), [
    0x0000ff,
    null,
    0xff0000,
    0x00ff00,
  ]);
  const tinted = mtl.replace("1 1 1", "1 0.5 0.25");
  assert.deepEqual(pixels(parseOBJ(shape + face, tinted, textures)), [
    0x000040,
    null,
    0xff0000,
    0x008000,
  ]);
});

test("OBJ seams may reuse vertex indices with different UVs, vertex RGB and plain Kd remain supported", () => {
  const seam = shape + "f 1/1 2/1 3/1\nf 1/3 3/3 4/3";
  const result = pixels(parseOBJ(seam, mtl, textures), 4);
  assert.equal(result[3], 0x0000ff);
  assert.equal(result[12], 0x00ff00);
  const rgb = shape.replace(/^v .+$/gm, (line) => line + " 1 0.25 0.5");
  assert.deepEqual(pixels(parseOBJ(rgb + face, mtl, textures)), Array(4).fill(0xff4080));
  assert.deepEqual(pixels(parseOBJ(shape + face, mtl)), Array(4).fill(0xffffff));
  assert.deepEqual(
    pixels(parseOBJ(shape + face, "newmtl paint\nKd 0 0 0", textures)),
    Array(4).fill(0),
  );
});

test("OBJ references only supplied assets, with complete finite UV indices", () => {
  for (const path of [
    "../img/swatch.png",
    "https://example.invalid/swatch.png",
    "file:///swatch.png",
    "/swatch.png",
    "C:\\swatch.png",
    "\\\\host\\swatch.png",
    "other.png",
    "missing.jpg",
    "-s 1 1 1 swatch.png",
  ]) {
    assert.throws(() => parseOBJ(shape + face, "newmtl paint\nmap_Kd " + path, textures), path);
  }
  assert.throws(() => parseOBJ(shape + face, mtl, textures, "else.mtl"), /mtllib/);
  for (const ref of ["1/5", "1/0", "1/-5", "1//1", "1/1.5", "1"])
    assert.throws(() => parseOBJ(shape + "f " + ref + " 2/2 3/3", mtl, textures), /UV/);
  assert.throws(() => parseOBJ(shape.replace("vt 1 1", "vt 1 NaN") + face, mtl, textures));
});

test("custom Voxelbox OBJ preserves palette slots through merged triangle edges, both orientations and windings", async () => {
  const v = new VoxelVolume([4, 3, 2]),
    palette = studioPalette();
  palette[255] = palette[1] = 0xdead45;
  v.set(0, 0, 0, 255);
  v.set(1, 0, 0, 1);
  v.set(1, 0, 1, 85);
  v.set(2, 0, 1, 85);
  v.set(3, 0, 1, 85);
  v.set(3, 1, 1, 225);
  v.set(2, 2, 1, 2);
  const strip = new Uint8Array(1024);
  for (let i = 1; i < 256; i++)
    strip.set([palette[i] >> 16, palette[i] >> 8, palette[i], 255], 4 * (i - 1));
  for (const axis of ["XYZ", "XZ-Y"])
    for (const cw of [false, true])
      for (const merge of [true, false]) {
        const { data, materials } = await encodeMeshProfile("obj", v, palette, {
          axis,
          scale: 0.15,
          cw,
          merge,
        });
        const mesh = parseOBJ(
          await data.text(),
          await materials.text(),
          new Map([["model.png", { width: 256, height: 1, data: strip }]]),
        );
        const {
          size,
          indices,
          palette: out,
        } = voxelize(mesh, { up: axis === "XYZ" ? "z" : "y", resolution: "auto", step: 0.15 });
        assert.deepEqual(size, v.size);
        assert.deepEqual(out.slice(1), palette.slice(1));
        let i = 0;
        for (let z = 0; z < 2; z++)
          for (let y = 0; y < 3; y++)
            for (let x = 0; x < 4; x++) {
              assert.equal(indices[i++], v.get(x, y, z), [axis, cw, merge, x, y, z].join(" "));
            }
      }
});

function pngHeader(width, height) {
  const header = Buffer.alloc(33);
  header.set([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82]);
  header.writeUInt32BE(width, 16);
  header.writeUInt32BE(height, 20);
  return header;
}
function zipped(entries, level = 0) {
  const raw = Object.fromEntries(
    Object.entries(entries).map(([name, bytes]) => [name, Buffer.from(bytes)]),
  );
  return Buffer.from(zipSync(raw, { level }));
}
const objFile = new File([shape + face], "board.obj");
const library = new File([mtl], "board.mtl");
test("OBJ image budgets are checked before decoding and unsupported selections are rejected", async () => {
  const selection = (...files) => meshSelection([objFile, library, ...files]);
  await assert.rejects(selection(new File(["garbage"], "image.png")), /PNG/);
  await assert.rejects(selection(new File([pngHeader(4097, 1)], "image.png")), /4096/);
  await assert.rejects(
    selection(new File([pngHeader(4096, 2048)], "a.png"), new File([pngHeader(1, 1)], "b.png")),
    /8 Мп/,
  );
  await assert.rejects(
    selection(new File([pngHeader(16, 16)], "a.png"), new File([pngHeader(2, 2)], "A.PNG")),
    /уникал/,
  );
  await assert.rejects(selection(objFile), /OBJ/);
  await assert.rejects(selection(new File(["text"], "extra.obj")), /OBJ/);
  await assert.rejects(selection(new File(["jpg"], "image.jpg")), /PNG/);
  const selected = await meshSelection([
    new File([shape.replace("vt 0 0", "vt 0.00195312 0.5") + face], "board.obj"),
    library,
    new File([pngHeader(256, 1)], "swatch.png"),
  ]);
  assert.equal(selected.up, "Y");
  assert.equal(selected.scale, 0.1);
});

test("bounded ZIP detects OBJ before PNG slices, reads both STORE and Deflate, rejects corruption and ambiguous assets", async () => {
  const read = (bytes) => unpackMesh(new File([bytes], "sample.zip"));
  const images = { "z000.png": pngHeader(1, 1), "z001.png": pngHeader(1, 1) };
  assert.equal(await read(zipped(images)), null);
  const files = {
    "root/board.obj": shape + face,
    "root/board.mtl": mtl,
    "root/img/swatch.png": pngHeader(2, 2),
  };
  for (const level of [0, 6]) {
    const data = zipped(files, level);
    const { file, materials, textures } = await meshSelection(await read(data));
    assert.equal(await file.text(), shape + face);
    assert.equal(await materials.text(), mtl);
    assert.equal(textures[0].name, "swatch.png");
    await assert.rejects(read(data.subarray(0, data.length - 1)));
    const directory = data.readUInt32LE(data.length - 6);
    const corrupt = Buffer.from(data);
    corrupt[directory + 16] ^= 1;
    await assert.rejects(read(corrupt), /ZIP/);
    data.writeUInt32LE(1, directory + 24);
    await assert.rejects(read(data), /ZIP/);
    data.writeUInt32LE(0xffffffff, directory + 24);
    await assert.rejects(read(data), /100 МиБ/);
  }
  for (const invalid of [
    "../x.png",
    "foo/../x.png",
    "/x.png",
    "C:/x.png",
    "other.OBJ",
    "alias/SWATCH.PNG",
    "dup.mtl",
  ])
    await assert.rejects(read(zipped({ ...files, [invalid]: "x" })), invalid);
});
