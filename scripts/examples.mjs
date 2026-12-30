import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { lighthouse, port } from "../src/scene/examples.ts";
import { writeDioramas } from "./dioramas.mjs";
import { evaluateGraph } from "../src/scene/graph.ts";
import { transformedCells } from "../src/scene/transform.ts";
import { encodeWorkspace } from "../src/io/project.ts";
import { encodeVox } from "../src/io/vox.ts";
import { encodeSceneVox } from "../src/io/vox-scene.ts";
import { flatten } from "../src/scene/volume.ts";

const write = (name, bytes) => writeFile(new URL("../out/" + name, import.meta.url), bytes);
await mkdir(new URL("../out/", import.meta.url), { recursive: true });
const original = lighthouse.create();
const source = original.data.models.get("m1");
await write("Beacon.vbox", encodeWorkspace(original.data, original.view));
await write("Beacon.vox", encodeVox({ palette: source.palette, volume: source.visibleVolume }));
const { data, view } = port.create();
// Compare the pieces to the original before the first animation key.
const base = evaluateGraph({
  ...data,
  nodes: data.nodes
    .filter((node) => !node.id.startsWith("bird-"))
    .map((node) => ({ ...node, keys: [] })),
});
const visible = flatten(base.visible, base.box);
assert.equal(visible.count, source.visibleVolume.count);
source.visibleVolume.forEach((x, y, z, c) => assert.equal(visible.get(x - 4, y - 6, z), c));
// Verify that the animated birds clear the roof and the hull stays on the
// surface for the whole loop, including interpolated positions.
const moving = new Set(["n-boat", "bird-0", "bird-1"]),
  fixed = new Set();
const packed = (x, y, z) => x + 256 * y + 65536 * z;
for (const it of evaluateGraph(data).items)
  if (!moving.has(it.node.id))
    transformedCells(it.doc.visibleVolume, it.matrix, (x, y, z) => fixed.add(packed(x, y, z)));
for (let frame = 0; frame <= data.timeline.end; frame++) {
  const dynamic = new Set();
  for (const it of evaluateGraph(data, frame).items)
    if (moving.has(it.node.id)) {
      transformedCells(it.doc.visibleVolume, it.matrix, (x, y, z) => {
        const cell = packed(x, y, z);
        assert.ok(
          !fixed.has(cell) && !dynamic.has(cell),
          it.node.name + " crosses another object at frame " + frame,
        );
        if (it.node.id === "n-boat" && z === 5) assert.ok(fixed.has(packed(x, y, z - 1)));
        dynamic.add(cell);
      });
    }
}
await write("Harbor.vbox", encodeWorkspace(data, view));
await write("Harbor.vox", encodeSceneVox(data, { bake: true }));
await write("Harbor-24.vox", encodeSceneVox(data, { bake: true, portableFps: true }));
console.log(
  data.nodes.length,
  "scene nodes,",
  data.models.size,
  "models,",
  data.timeline.end + 1,
  "frames",
);

await writeDioramas();
