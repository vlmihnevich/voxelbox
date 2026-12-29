// Files come from actual Save As operations in the reference editor, never
// from this script or from the tests of our own editor.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import assert from "node:assert/strict";
import { decodeSceneVox } from "../../src/io/vox-scene.ts";
const dir = process.argv[2];
if (!dir) throw Error("Pass the directory of the native Boxes control copies");
const original = [
  [-13, 0, 4],
  [0, 0, 4],
  [13, 0, 4],
];
const shifted = [
  [-13, 0, 8],
  [0, 0, 6],
  [13, 0, 4],
];
const stacked = [
  [-1, -8, 3],
  [0, 0, 4],
  [13, 0, 4],
];
const tests = [
  ["WestOnly", [[-13, 0, 8], ...original.slice(1)]],
  ["MiddlePart", shifted],
  [
    "SidesBoth",
    [
      [-11, 0, 8],
      [0, 0, 6],
      [15, 0, 4],
    ],
  ],
  ["ShiftWorld", original],
  ["ShiftGizmo", [...original, [-13, 0, 10]], 0],
  ["FreeCentre", stacked],
  ["FreeAt", [...stacked, [0, -16, 5]], 2],
];
for (const [name, positions, link] of tests) {
  const data = decodeSceneVox(readFileSync(join(dir, name + ".vox"))).data;
  const { nodes, models } = data;
  assert.equal(models.size, 3, name);
  assert.deepEqual(
    nodes.map((n) => n.t),
    positions,
    name,
  );
  assert.deepEqual(
    nodes.slice(0, 3).map((n) => [n.name, n.layer]),
    [
      ["West", 0],
      ["Centre", 1],
      ["East", 0],
    ],
  );
  if (link != null) assert.equal(nodes.at(-1).model, nodes[link].model);
  for (const model of models.values()) assert.equal(model.visibleVolume.count, 512);
  console.log(name, positions.length, "placements");
}
