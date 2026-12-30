import test from "node:test";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import assert from "node:assert/strict";
import { dioramas, gallery } from "../src/scene/examples.ts";
import { exampleLayers } from "../src/scene/example-layers.ts";
import { evaluateGraph } from "../src/scene/graph.ts";
import { transformedCells } from "../src/scene/transform.ts";
import { flatten } from "../src/scene/volume.ts";
import { encodeWorkspace, decodeWorkspace } from "../src/io/project.ts";
import { decodeSceneVox, encodeSceneVox } from "../src/io/vox-scene.ts";
import { transformCamera } from "../src/view/viewpoints.ts";
import { packDocument, restoreDocument } from "../src/io/document-transfer.ts";

test("the sample gallery has an independent pair of views and one cover per entry", async () => {
  const sheet = await readFile(new URL("../src/ui/example-gallery.css", import.meta.url), "utf8");
  assert.equal(dioramas.length, 6);
  assert.equal(new Set(gallery.map(({ id }) => id)).size, gallery.length);
  for (const { id } of gallery) {
    assert.ok(sheet.includes('url("./examples/' + id + '.webp")'), id);
    const cover = await readFile(new URL("../src/ui/examples/" + id + ".webp", import.meta.url));
    assert.equal(cover.toString("ascii", 8, 12), "WEBP", id);
  }
});

for (const example of dioramas) {
  test(
    example.id + " keeps local layers and camera slots through VBOX and the gallery worker",
    async () => {
      const { data, view } = example.create();
      const model = data.models.get("m1");
      assert.ok(
        model.layers.length > 1 && model.layers.every((layer) => layer.name && layer.volume.count),
      );
      assert.equal(new Set(model.layers.map((l) => l.name)).size, model.layers.length);
      assert.ok(model.visibleVolume.count > 0);
      const active = model.layers[view.layer];
      assert.ok(active.visible && !active.locked);
      let usesColour = false;
      active.volume.forEach((x, y, z, c) => (usesColour ||= c === view.color));
      assert.ok(usesColour, "active paint belongs to the selected part");
      const original = encodeWorkspace(data, view);
      const loaded = decodeWorkspace(original);
      assert.deepEqual(encodeWorkspace(loaded.data, loaded.view), original);
      const detail = example.create("detail");
      const matrix = evaluateGraph(data).visible[0].matrix;
      assert.deepEqual(data.cameras[0], transformCamera(view.camera, matrix));
      assert.deepEqual(data.cameras[1], transformCamera(detail.view.camera, matrix));
      assert.ok(detail.view.camera.zoom > view.camera.zoom);
      const { result, transfer } = packDocument(detail);
      const copied = await restoreDocument(structuredClone(result, { transfer }));
      assert.deepEqual(encodeWorkspace(copied.data, view), original);
    },
  );

  test(
    example.id + " exports each part as a named VOX object with the same world cells and palette",
    () => {
      const { data } = example.create();
      compareScene(data, encodeSceneVox(exampleLayers(data)));
    },
  );

  // Optional output from MagicaVoxel Save As. See parity/EXAMPLES.md.
  const folder = process.env.VOXELBOX_NATIVE_EXAMPLES;
  if (folder)
    test(example.id + " survives a native Save As", async () => {
      const name = example.id;
      const bytes = await readFile(join(folder, "Re" + name + ".vox"));
      const { data } = decodeWorkspace(
        await readFile(new URL("../out/examples/" + name + ".vbox", import.meta.url)),
      );
      compareScene(data, bytes);
    });
}

function compareScene(data, bytes) {
  const original = evaluateGraph(data);
  const [base] = original.visible;
  const decoded = decodeSceneVox(bytes);
  const graph = evaluateGraph(decoded.data);
  assert.deepEqual([...decoded.data.palette].slice(1), [...data.palette].slice(1));
  assert.equal(graph.visible.length, base.doc.layers.length);
  for (const [i, it] of graph.visible.entries()) {
    const layer = base.doc.layers[i];
    assert.equal(it.node.name, layer.name);
    assert.equal(decoded.data.layers.find((l) => l.id === it.node.layer).name, layer.name);
    const [x0, y0, z0] = base.matrix.t;
    assert.equal(it.doc.visibleVolume.count, layer.volume.count);
    transformedCells(it.doc.visibleVolume, it.matrix, (x, y, z, c) => {
      if (layer.volume.get(x - x0, y - y0, z - z0) !== c)
        assert.fail("misplaced cell in " + layer.name);
    });
  }
  const result = flatten(graph.visible, original.box);
  assert.equal(result.count, base.doc.visibleVolume.count);
  base.doc.visibleVolume.forEach((x, y, z, c) => {
    if (result.get(x, y, z) !== c) assert.fail("wrong overlap order at " + [x, y, z].join(","));
  });

  const copy = decoded.data;
  assert.deepEqual(copy.notes.slice(0, data.notes.length), data.notes);
  for (const [key, material] of Object.entries(data.materials))
    assert.equal(copy.materials[key]?.type, material.type, "material " + key);
  for (const [key, shot] of Object.entries(data.cameras)) {
    const camera = copy.cameras[key];
    assert.equal(camera.projection, shot.projection);
    assert.deepEqual(camera.target, shot.target);
    for (const angle of ["pitch", "yaw", "roll"]) {
      // VOX azimuth wraps at the front view. Compare the signed shortest arc.
      const delta = camera[angle] - shot[angle];
      assert.ok(Math.abs(Math.atan2(Math.sin(delta), Math.cos(delta))) < 1e-5, angle);
    }
    // Different first models can change the stored extent. The orthographic
    // scale is the ratio of zoom to extent, independent of that convention.
    assert.ok(Math.abs(camera.zoom / camera.extent - shot.zoom / shot.extent) < 1e-7);
  }
}
