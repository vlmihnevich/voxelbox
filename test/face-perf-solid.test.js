import test from "node:test";
import assert from "node:assert/strict";
import { layer, VoxelDocument } from "../src/model/document.ts";
import { VoxelVolume } from "../src/model/volume.ts";
import { EditorSession } from "../src/editor/session.ts";
import { FaceDraft } from "../src/editor/extrusion.ts";
import { newBrush, applyBrush } from "../src/editor/brushes.ts";
import { packedTile, tilesFor } from "../src/view/surface.ts";
import { TiledMesh, voxelMaterial } from "../src/view/mesh.ts";
import { Guides } from "../src/view/guides.ts";

function stroke(volume, hit, normal, tool) {
  return {
    hit,
    normal,
    tool,
    color: 9,
    session: new EditorSession(new VoxelDocument(volume)),
    brush: { ...newBrush(), shape: "face" },
  };
}

test("column bits preserve partial rows, holes and obstructions for six normals and both tools", () => {
  for (const axis of [0, 1, 2])
    for (const sign of [-1, 1])
      for (const tool of ["add", "erase"])
        for (const varied of [false, true]) {
          const size = [39, 35, 33],
            v = new VoxelVolume(size),
            origin = [1, 1, 1],
            normal = [0, 0, 0];
          normal[axis] = sign;
          const direction = tool === "add" ? sign : -sign;
          origin[axis] = direction > 0 ? 1 : size[axis] - 2;
          const u = (axis + 1) % 3,
            w = (axis + 2) % 3;
          for (let j = 1; j < size[w] - 2; j++)
            for (let i = 1; i < size[u] - 2; i++) {
              const p = [...origin];
              p[u] = i;
              p[w] = j;
              const steps = varied ? 4 + ((i * 3 + j * 7) % 26) : 31;
              if (tool === "add") {
                v.set(...p, 2);
                if (varied) {
                  p[axis] += direction * steps;
                  v.set(...p, 6);
                }
              } else
                for (let k = 0; k < steps; k++) {
                  p[axis] = origin[axis] + direction * k;
                  v.set(...p, 2);
                }
            }
          const before = v.clone(),
            source = stroke(v, origin, normal, tool);
          const reference = stroke(v.clone(), origin, normal, tool);
          reference.brush.depth = 23;
          assert.ok(applyBrush(reference));
          const draft = new FaceDraft(source);
          draft.move(tool === "add" ? 27 : -27);
          draft.measure();
          draft.move(tool === "add" ? 23 : -23);
          const expected = reference.session.active.volume;
          assert.equal(draft.measure().count, Math.abs(before.count - expected.count));
          assert.ok(draft.commit(source.session));
          assert.ok(v.sameCells(expected));
          source.session.undo();
          assert.ok(v.sameCells(before));
          source.session.redo();
          assert.ok(v.sameCells(expected));
        }
});

function slab() {
  const v = new VoxelVolume([128, 128, 32]);
  for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) v.set(x, y, 0, 2);
  return stroke(v, [1, 1, 0], [0, 0, 1], "add");
}

test("filled guides honour original color, holes, masks, hidden layers, cancellation and restoration", () => {
  const source = slab();
  const { session: s, brush } = source;
  const wall = new VoxelVolume(s.doc.size);
  wall.set(32, 32, 5, 4);
  s.doc.layers.push({ ...layer("wall", wall), visible: false });
  s.doc.invalidate();
  brush.useFaceColor = true;
  const draft = new FaceDraft(source);
  const material = voxelMaterial(),
    guides = new Guides(material);
  for (const depth of [1, 25, 3, 0]) {
    draft.move(depth);
    const result = draft.measure();
    assert.equal(draft.preview, null);
    assert.equal(draft.solid, depth ? 2 : null);
    assert.equal(guides.updateSolid({ ...result, solid: draft.solid }), true);
    assert.equal(guides.solid.visible, !!depth);
    assert.equal(guides.solid.material, material);
    if (depth) {
      const g = guides.solid.geometry;
      g.computeBoundingBox();
      assert.deepEqual(g.boundingBox.min.toArray(), [0, 0, 1]);
      assert.deepEqual(g.boundingBox.max.toArray(), [128, 128, 1 + depth]);
      assert.equal(g.attributes.voxel.getX(0), 2);
      assert.ok(guides.solid.castShadow && guides.solid.receiveShadow);
    }
  }
  assert.equal(draft.commit(s), false);
  assert.equal(s.dirty, false);
  s.doc.layers[1].visible = true;
  s.doc.invalidate();
  const stopped = new FaceDraft(source);
  stopped.move(26);
  assert.equal(stopped.measure().count, 128 * 128 * 26 - 22);
  assert.equal(stopped.solid, null);
  s.selectBox([0, 0, 1], [127, 127, 19]);
  const masked = new FaceDraft(source);
  masked.move(21);
  masked.measure();
  assert.equal(masked.solid, null);
  s.clearSelection();
  s.doc.layers[1].visible = false;
  s.active.volume.set(2, 1, 0, 3);
  s.doc.invalidate();
  brush.sameColor = false;
  const mixed = new FaceDraft(source);
  mixed.move(25);
  mixed.measure();
  assert.equal(mixed.solid, null);
  assert.ok(mixed.commit(s));
  assert.equal(s.active.volume.get(2, 1, 25), 3);
  assert.equal(s.active.volume.get(1, 1, 25), 2);
  assert.equal(wall.get(32, 32, 5), 4);
});

test("full tile wall AO and colour are byte-identical to the general halo mesher", () => {
  const v = new VoxelVolume([42, 42, 42]);
  for (let z = 16; z < 32; z++)
    for (let y = 16; y < 32; y++) for (let x = 16; x < 32; x++) v.set(x, y, z, 1 + ((x + y + z) % 4));
  // Underreport a block count to force the generic interior path without
  // changing any colour, occluder or cell visited by the reference.
  const generic = {
    size: v.size,
    count: v.count,
    chunkCount: (key) => Math.min(511, v.chunkCount(key)),
    forEach: v.forEach.bind(v),
    get: v.get.bind(v),
  };
  for (const variant of [0, 1, 2]) {
    if (variant)
      for (let z = 15; z < 33; z++)
        for (let y = 15; y < 33; y++)
          for (let x = 15; x < 33; x++)
            if (variant === 2 || (x + 3 * y + 7 * z) % 5 === 0) v.set(x, y, z, 6);
    assert.deepEqual(packedTile(v, 273), packedTile(generic, 273));
  }
});

test("bulk updates of an offset multicolour cuboid and a cavity preserve all packed tiles", () => {
  const v = new VoxelVolume([144, 144, 80]);
  const command = v.patch((set) => {
    for (let z = 1; z < 79; z++)
      for (let y = 1; y < 143; y++) for (let x = 1; x < 143; x++) set(x, y, z, z < 17 ? 3 : 6);
  });
  command.redo();
  const mesh = new TiledMesh(voxelMaterial());
  const changed = new Set(command.chunks);
  assert.ok(changed.size >= 2048);
  for (const index of [6, 0]) {
    v.set(66, 65, 66, index);
    mesh.updateVolume(v, changed);
    for (const key of tilesFor(v)) {
      const actual = mesh.tiles.get(key & 0xccc)?.tiles.get(key) ?? null;
      assert.deepEqual(actual, packedTile(v, key));
    }
  }
  mesh.dispose();
});

test("only mirrored cells covered by another visible layer suppress the solid guide", () => {
  const v = new VoxelVolume([256, 128, 32]);
  for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) v.set(x, y, 0, 2);
  const source = stroke(v, [1, 1, 0], [0, 0, 1], "add");
  source.brush.mirror[0] = true;
  const wall = new VoxelVolume(v.size);
  wall.set(230, 20, 13, 7);
  source.session.doc.layers.push(layer("wall", wall));
  source.session.doc.invalidate();
  const draft = new FaceDraft(source);
  for (const depth of [8, 13, 25, 8]) {
    draft.move(depth);
    assert.equal(draft.measure().count, 256 * 128 * depth);
    assert.equal(draft.solid, depth < 13 ? 9 : null);
  }
  assert.ok(draft.commit(source.session));
  assert.equal(v.get(230, 20, 8), 9);
  assert.equal(v.get(230, 20, 13), 0);
  assert.equal(source.session.doc.visibleVolume.get(230, 20, 13), 7);
});
