import { test } from "node:test";
import assert from "node:assert/strict";
import { VoxelDocument } from "../src/model/document.ts";
import { VoxelVolume } from "../src/model/volume.ts";
import { EditorSession } from "../src/editor/session.ts";
import { TiledMesh, voxelMaterial, QUAD_LIMIT } from "../src/view/mesh.ts";
import { SceneMeshes } from "../src/view/world.ts";
import { Guides } from "../src/view/guides.ts";
import { tilesFor, visitQuads } from "../src/view/surface.ts";
import { fixture, buffers } from "./graphics.fixtures.mjs";

function packedFaces(model) {
  const actual = [];
  for (const { geometry } of model.children) {
    const { position, normal, voxel } = geometry.attributes;
    assert.ok(position.array instanceof Uint16Array);
    for (let i = 0; i < position.count; i += 4) {
      const p = [position.getX(i), position.getY(i), position.getZ(i)];
      const n = [normal.getX(i), normal.getY(i), normal.getZ(i)];
      const axis = n.findIndex(Boolean),
        u = (axis + 1) % 3,
        v = (axis + 2) % 3;
      const end = [position.getX(i + 2), position.getY(i + 2), position.getZ(i + 2)];
      let ao = 0;
      for (let j = 0; j < 4; j++) ao |= voxel.getY(i + j) << (2 * j);
      actual.push([...p, axis, n[axis], end[u] - p[u], end[v] - p[v], voxel.getX(i), ao].join());
    }
  }
  return actual.sort();
}

function expectedFaces(volume) {
  const result = [];
  for (const key of tilesFor(volume))
    visitQuads(volume, key, (p, ...face) => result.push([...p, ...face].join()));
  return result.sort();
}

test("packed geometry preserves vertex 256, partial tiles, orientation and corner AO across batch seams", () => {
  const volume = new VoxelVolume([256, 121, 67]);
  for (const x of [15, 16, 63, 64, 127, 128, 255])
    for (const y of [62, 63, 64, 120])
      for (const z of [63, 64, 66]) if ((x + y + z) % 3) volume.set(x, y, z, 1 + ((x * y + z) % 255));
  const session = new EditorSession(new VoxelDocument(volume)),
    model = new TiledMesh(voxelMaterial());
  model.updateDocument(session.doc);
  const check = () => assert.deepEqual(packedFaces(model), expectedFaces(session.doc.visibleVolume));
  check();
  const original = packedFaces(model);
  session.write([
    [63, 63, 63, 255],
    [64, 64, 64, 0],
  ]);
  model.updateDocument(session.doc);
  check();
  session.undo();
  model.updateDocument(session.doc);
  assert.deepEqual(packedFaces(model), original);
});

test("paint updates only affected ranges, palette edits retain buffers, empty batches are disposed", () => {
  const session = new EditorSession(new VoxelDocument(new VoxelVolume([128, 16, 16])));
  const model = new TiledMesh(voxelMaterial());
  session.write([
    [8, 8, 8, 5],
    [24, 8, 8, 6],
    [80, 8, 8, 7],
  ]);
  model.updateDocument(session.doc);
  const [first, other] = model.children.map((mesh) => mesh.geometry);
  assert.equal(model.children.length, 2);
  const before = model.rebuilds;
  session.setColor(5, 0xff1122);
  assert.equal(model.updateDocument(session.doc), false);
  assert.equal(model.rebuilds, before);
  for (let i = 0; i < 80; i++) {
    session.write([[8, 8, 8, 1 + (i % 2)]]);
    model.updateDocument(session.doc);
  }
  assert.equal(model.rebuilds, before + 80);
  assert.equal(first, model.children[0].geometry);
  assert.equal(other, model.children[1].geometry);
  assert.deepEqual(first.attributes.voxel.updateRanges, [{ start: 0, count: 6 * 4 * 2 }]);
  assert.equal(other.attributes.voxel.version, 0);
  let disposed = 0;
  first.addEventListener("dispose", () => disposed++);
  session.write([
    [8, 8, 8, 0],
    [24, 8, 8, 0],
  ]);
  model.updateDocument(session.doc);
  assert.equal(disposed, 1);
  assert.equal(model.children.length, 1);
  assert.equal(model.children[0].geometry, other);
  model.dispose();
  assert.ok(model.updateDocument(session.doc));
  assert.equal(model.children.length, 1);
});

test("a checkerboard above the quad budget uses a bounded texture, updates layers and releases it", () => {
  const { session } = fixture("checker072"),
    model = new TiledMesh(voxelMaterial());
  assert.ok(session.doc.visibleVolume.count * 6 > QUAD_LIMIT);
  model.updateDocument(session.doc);
  const slices = model.slices;
  assert.equal(model.tiles.size, 0);
  assert.equal(model.children.length, 1);
  assert.equal(buffers([model]).quads, 6 * 72);
  const { texture } = slices;
  assert.equal(texture.image.data.length, 72 ** 3);
  texture.onUpdate();
  session.write([
    [8, 8, 8, 0],
    [71, 71, 71, 66],
  ]);
  model.updateDocument(session.doc);
  assert.equal(texture.image.data[8 + 72 * (8 + 72 * 8)], 0);
  assert.equal(texture.image.data.at(-1), 66);
  assert.deepEqual(
    [...texture.layerUpdates],
    [8, 9, 10, 11, 12, 13, 14, 15, 64, 65, 66, 67, 68, 69, 70, 71],
  );
  session.undo();
  model.updateDocument(session.doc);
  assert.equal(texture.image.data[8 + 72 * (8 + 72 * 8)], 24);
  assert.equal(texture.image.data.at(-1), 0);
  let disposed = 0;
  for (const item of [
    texture,
    slices.mesh.geometry,
    slices.mesh.material,
    slices.mesh.customDepthMaterial,
  ])
    item.addEventListener("dispose", () => disposed++);
  model.updateVolume(new VoxelVolume([72, 72, 72]));
  assert.equal(disposed, 4);
  assert.equal(model.children.length, 0);
  assert.equal(model.slices, null);
});

test("linked placements share GPU buffers, preserve source order and release removed documents", () => {
  const { project } = fixture("world"),
    world = new SceneMeshes();
  world.updateProject(project, {});
  assert.equal(world.sources.size, 18);
  assert.equal(world.instances.size, 144);
  const a = world.instances.get("n0"),
    b = world.instances.get("n18");
  assert.equal(a.children[0].geometry, b.children[0].geometry);
  assert.ok(a.renderOrder < b.renderOrder);
  assert.equal(world.updateProject(project, {}), false);
  project.session.write([[16, 16, 31, 23]]);
  world.updateProject(project, {});
  assert.equal(a.children[0].geometry, b.children[0].geometry);
  const source = world.sources.get(a.source);
  project.commit({ nodes: project.state.nodes.filter((n) => n.model !== "m0") });
  world.updateProject(project, {});
  assert.equal(world.sources.size, 17);
  assert.equal(source.children.length, 0);
});

test("hover uploads the visible preview range and keeps the selection mesh unchanged", () => {
  const { session } = fixture("sparse128");
  session.selectBox([0, 0, 0], [127, 127, 127]);
  const guides = new Guides();
  for (let x = 0; x < 10; x++) guides.update(session, [x, 2, 3], "paint", 5, {});
  assert.equal(guides.highlight.rebuilds, 512);
  assert.equal(guides.highlight.children.length, 8);
  assert.deepEqual(guides.preview.instanceMatrix.updateRanges, [{ start: 0, count: 16 }]);
  assert.deepEqual(guides.preview.instanceColor.updateRanges, [{ start: 0, count: 3 }]);
});

test("solid shortcut preserves coloured outer walls on partial and one-cell axes", () => {
  const volume = new VoxelVolume([19, 37, 1]),
    expected = [0, 0, 0];
  for (let y = 0; y < 37; y++)
    for (let x = 0; x < 19; x++) {
      const color = 1 + ((x + y) % 2);
      volume.set(x, y, 0, color);
      expected[color] += 2 + Number(x === 0 || x === 18) + Number(y === 0 || y === 36);
    }
  const area = [0, 0, 0];
  for (const key of tilesFor(volume))
    visitQuads(volume, key, (p, axis, side, w, h, color, ao) => {
      assert.equal(ao, 0);
      assert.equal(p[axis], side === 1 ? volume.size[axis] : 0);
      area[color] += w * h;
    });
  assert.deepEqual(area, expected);
});
