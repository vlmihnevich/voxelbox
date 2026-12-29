import test from "node:test";
import assert from "node:assert/strict";
import { VoxelVolume } from "../src/model/volume.ts";
import { studioPalette } from "../src/model/palette.ts";
import { indexColors, imageVolume, indexedDocument, slicePixels, EMPTY } from "../src/io/image.ts";
import { parseOBJ, parsePLY } from "../src/io/mesh-read.ts";
import { encodeSurface, encodeXYZ } from "../src/io/mesh-write.ts";
import { voxelize } from "../src/io/mesh-voxelize.ts";

const image = {
  width: 2,
  height: 2,
  data: Uint8Array.of(255, 0, 0, 255, 0, 255, 0, 127, 0, 0, 0, 255, 255, 255, 255, 255),
};
function withColor(doc, x, y, z) {
  const c = doc.visibleVolume.get(x, y, z);
  return c ? doc.palette[c] : null;
}

test("sprite, upright, heightmap and stacks use the selected axes and alpha threshold", () => {
  const sprite = indexedDocument(imageVolume([image]));
  assert.deepEqual(sprite.size, [2, 2, 1]);
  assert.equal(withColor(sprite, 0, 1, 0), 0xff0000);
  assert.equal(withColor(sprite, 0, 0, 0), 0);
  assert.equal(withColor(sprite, 1, 1, 0), null);
  const upright = indexedDocument(imageVolume([image], { mode: "upright", threshold: 1 }));
  assert.deepEqual(upright.size, [2, 1, 2]);
  assert.equal(withColor(upright, 1, 0, 1), 0x00ff00);
  const terrain = indexedDocument(imageVolume([image], { mode: "height", height: 256 }));
  assert.deepEqual(terrain.size, [2, 2, 256]);
  assert.equal(withColor(terrain, 1, 0, 255), 0xffffff);
  assert.equal(withColor(terrain, 0, 0, 0), null);
  assert.equal(terrain.visibleVolume.count, 256 + Math.round(256 * 0.2126));
  const blank = { ...image, data: new Uint8Array(16) };
  const stack = indexedDocument(imageVolume([image, blank], { mode: "slices", reverse: true }));
  assert.equal(withColor(stack, 0, 1, 1), 0xff0000);
  assert.equal(withColor(stack, 0, 1, 0), null);
  assert.throws(() => imageVolume([blank]), /видимых/);
  assert.throws(() => imageVolume([image, { ...image, width: 3 }], { mode: "slices" }), /размера/);
});

test("slice order and RGB survive conversion including a black voxel and an empty section", () => {
  const v = new VoxelVolume([5, 3, 4]),
    palette = studioPalette();
  palette[255] = 0;
  v.set(4, 2, 0, 255);
  v.set(0, 1, 2, 17);
  v.set(3, 0, 3, 91);
  const frames = Array.from({ length: 4 }, (_, z) => slicePixels(v, palette, z));
  const doc = indexedDocument(imageVolume(frames, { mode: "slices" }));
  assert.equal(doc.visibleVolume.count, v.count);
  for (const [x, y, z, i] of v.occupied()) assert.equal(withColor(doc, x, y, z), palette[i]);
});

test("large color sets use deterministic quantization without touching alpha", () => {
  const pixels = Uint32Array.from({ length: 8192 }, (_, i) => Math.imul(i, 41081) & 0xffffff);
  pixels[0] = EMPTY;
  const a = indexColors(pixels),
    b = indexColors(pixels);
  assert.equal(a.quantized, true);
  assert.equal(a.indices[0], 0);
  assert.ok(a.indices.subarray(1).every((i) => i > 0));
  assert.equal(new Set(a.indices).size, 256);
  assert.deepEqual(a, b);
});

test("OBJ supports negative indices, Kd material names, concave polygons and plane orientation", () => {
  const obj = [
    "v 0 0 0",
    "v 4 0 0",
    "v 4 1 0",
    "v 1 1 0",
    "v 1 4 0",
    "v 0 4 0",
    "usemtl green paint",
    "f -6/1/1 -5/1/1 -4 -3 -2 -1",
  ].join("\n");
  const mesh = parseOBJ(obj, "newmtl green paint\nKd 0 .5 0");
  assert.equal(mesh.triangles.length, 4);
  const doc = indexedDocument(voxelize(mesh, { resolution: 16, up: "y" }));
  assert.deepEqual(doc.size, [16, 1, 16]);
  assert.equal(withColor(doc, 1, 0, 14), 0x008000);
  assert.equal(withColor(doc, 14, 0, 14), null);
  assert.throws(() => parseOBJ("v 0 1 2\nf 1 2 3"), /вершин/);
  assert.throws(() => parseOBJ("v 0 1 NaN"), /геометрия/);
});

test("OBJ and PLY preserve surface RGB, normals, shell and solid filling", async () => {
  const v = new VoxelVolume([2, 2, 2]),
    palette = studioPalette();
  for (let z = 0; z < 2; z++) for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) v.set(x, y, z, 2);
  for (const format of ["obj", "ply"]) {
    const { data, count, materials } = encodeSurface(
      v,
      palette,
      format,
      format === "obj" ? "model.mtl" : null,
    );
    assert.equal(count, 6, "adjacent coplanar faces merge");
    const mesh =
      format === "ply"
        ? parsePLY(new Uint8Array(await data.arrayBuffer()))
        : parseOBJ(await data.text(), await materials.text());
    assert.equal(mesh.triangles.length, 12);
    assert.ok(mesh.colors.every((c) => c === palette[2]));
    const surface = indexedDocument(voxelize(mesh, { resolution: 8 }));
    assert.equal(surface.visibleVolume.count, 512 - 216);
    assert.equal(withColor(surface, 4, 4, 4), null);
    const solid = indexedDocument(voxelize(mesh, { resolution: 8, fill: true }));
    assert.equal(solid.visibleVolume.count, 512);
    assert.equal(withColor(solid, 4, 4, 4), palette[2]);
  }
  assert.equal((await encodeXYZ(v, palette).text()).trim().split("\n").length, 8);
});

test("binary PLY points, both endiannesses, exact 8-bit color and malformed headers", () => {
  for (const little of [true, false]) {
    const header = new TextEncoder().encode(
      [
        "ply",
        "format binary_" + (little ? "little" : "big") + "_endian 1.0",
        "element vertex 2",
        "property float x",
        "property float y",
        "property float z",
        "property uchar red",
        "property uchar green",
        "property uchar blue",
        "end_header",
        "",
      ].join("\n"),
    );
    const b = new Uint8Array(header.length + 30);
    b.set(header);
    const dv = new DataView(b.buffer);
    dv.setFloat32(header.length + 15, 1.5, little);
    b.set([0, 1, 2], header.length + 12);
    b.set([3, 4, 5], header.length + 27);
    const mesh = parsePLY(b);
    assert.equal(mesh.vertices[1][0], 1.5);
    const doc = indexedDocument(voxelize(mesh, { resolution: 10 }));
    assert.equal(withColor(doc, 0, 0, 0), 0x000102);
    assert.equal(withColor(doc, 9, 0, 0), 0x030405);
  }
  assert.throws(() => parsePLY(new Uint8Array(3)), /заголовок/);
});

import { encodeMarching } from "../src/io/mesh-write.ts";
import { isoSprite, planarSprite } from "../src/io/image-sprites.ts";
import {
  encodeQB,
  decodeQB,
  encodeXRaw,
  decodeXRaw,
  encodeSlab,
  decodeSlab,
  decodeXYZ,
} from "../src/io/volume-formats.ts";
import { exportItems, exportVolume } from "../src/scene/export.ts";
import { Project } from "../src/scene/project.ts";
import { initialData, objectNode } from "../src/scene/graph.ts";
import { VoxelDocument } from "../src/model/document.ts";

test("QB, SLAB and XRAW preserve an asymmetric volume, enforce bounds and reject truncation", () => {
  const v = new VoxelVolume([4, 6, 3]),
    palette = studioPalette();
  v.set(1, 3, 0, 1);
  v.set(0, 0, 2, 255);
  v.set(3, 2, 2, 8);
  palette[255] = 0;
  for (const [encode, decode] of [
    [encodeQB, decodeQB],
    [encodeSlab, decodeSlab],
    [encodeXRaw, decodeXRaw],
  ]) {
    const bytes = encode(v, palette, "Тест");
    const result = decode(bytes);
    assert.deepEqual(result.size, v.size);
    assert.equal(result.visibleVolume.count, 3);
    for (const [x, y, z, i] of v.occupied()) {
      const c = withColor(result, x, y, z);
      assert.notEqual(c, null);
      if (encode !== encodeSlab) assert.equal(c, palette[i]);
      else
        for (const shift of [0, 8, 16])
          assert.ok(Math.abs(((c >> shift) & 255) - ((palette[i] >> shift) & 255)) <= 2);
    }
    assert.throws(() => decode(bytes.slice(0, -1)));
  }
  const u = decodeXYZ("-10 10 5 0 0 0\n-8 10 6 255 2 3");
  assert.deepEqual(u.size, [3, 1, 2]);
  assert.equal(withColor(u, 2, 0, 1), 0xff0203);
  assert.throws(() => decodeXYZ("0 0 0 0 0 0\n256 1 1 1 1 1"), /256/);
});

test("QB run length, matrix offset, BGRA, reverse depth and slice overrun", () => {
  const words = (...values) =>
    values.flatMap((v) => [v, v >>> 8, v >>> 16, v >>> 24].map((c) => c & 255));
  const bytes = Uint8Array.from([
    ...words(257, 1, 1, 1, 1, 2),
    1,
    65,
    ...words(2, 1, 2, 0, 0, 0, 2, 2, 0xff123456, 6, 0, 0, 6),
    1,
    66,
    ...words(1, 1, 1, 2, 0, 0, 0xff789abc, 6),
  ]);
  const doc = decodeQB(bytes);
  assert.deepEqual(doc.size, [3, 2, 1]);
  assert.deepEqual(
    doc.layers.map((l) => l.name),
    ["A", "B"],
  );
  assert.equal(withColor(doc, 1, 1, 0), 0x123456);
  assert.equal(withColor(doc, 2, 1, 0), 0x789abc);
  assert.equal(withColor(doc, 1, 0, 0), null);
  bytes[54] = 3;
  assert.throws(() => decodeQB(bytes), /границу/);
});

test("sprite depth, cube objects and MC triangle winding", async () => {
  const v = new VoxelVolume([1, 1, 2]),
    palette = studioPalette();
  palette[1] = 0xff0000;
  palette[2] = 0x00ff00;
  v.set(0, 0, 0, 1);
  v.set(0, 0, 1, 2);
  assert.deepEqual([...planarSprite(v, palette, "top").data], [0, 255, 0, 255]);
  assert.deepEqual([...planarSprite(v, palette, "bottom").data], [255, 0, 0, 255]);
  for (let i = 0; i < 4; i++) {
    const s = isoSprite(v, palette, i);
    assert.equal(s.width, 4);
    assert.equal(s.height, 6);
    assert.equal(s.data.filter((c, i) => i % 4 === 3 && c === 255).length, 20);
  }
  assert.equal(encodeSurface(v, palette, "cubes").count, 12);
  v.set(0, 0, 1, 0);
  const blob = await encodeMarching(v, palette);
  const mesh = parsePLY(new Uint8Array(await blob.arrayBuffer()));
  assert.equal(mesh.triangles.length, 8);
  for (const [i, j, k] of mesh.triangles) {
    const a = mesh.vertices[i],
      b = mesh.vertices[j],
      c = mesh.vertices[k];
    const u = b.map((n, i) => n - a[i]),
      v = c.map((n, i) => n - a[i]);
    const dot = a.reduce(
      (sum, n, i) =>
        sum + (n - 0.5) * (u[(i + 1) % 3] * v[(i + 2) % 3] - u[(i + 2) % 3] * v[(i + 1) % 3]),
      0,
    );
    assert.ok(dot > 0);
  }
});

test("export handles group selection, child transforms, local coordinates and hidden instances", () => {
  const doc = new VoxelDocument(new VoxelVolume([3, 2, 1]));
  doc.visibleVolume.set(1, 0, 0, 1);
  const data = initialData(doc, "Example");
  const group = objectNode("g", null, 0, "Group", [12, 0, 0]);
  const child = objectNode("c", "m1", 0, "Child", [2, 0, 0], "g");
  child.r = [-2, 1, 3];
  const hidden = { ...child, id: "hidden", visible: false };
  data.nodes.push(group, child, hidden);
  const project = new Project(data);
  project.select("g");
  project.select("c", "add");
  assert.deepEqual(
    exportItems(project, true).map((i) => i.node.id),
    ["c"],
  );
  assert.deepEqual(exportVolume(project, "selected").size, [2, 3, 1]);
  assert.deepEqual(exportVolume(project, "local").size, [3, 2, 1]);
  assert.equal(exportVolume(project, "scene").count, 2);
  project.selection.clear();
  assert.throws(() => exportVolume(project, "selected"), /Выберите/);
});
