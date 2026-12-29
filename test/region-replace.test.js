import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { unzipSync } from "three/examples/jsm/libs/fflate.module.js";
import { VoxelDocument } from "../src/model/document.ts";
import { VoxelVolume } from "../src/model/volume.ts";
import { EditorSession } from "../src/editor/session.ts";
import { modifySpace, primitive } from "../src/editor/patterns.ts";
import { applyFilter, filterSnapshot } from "../src/editor/filters.ts";
import { readFilterRequest } from "../src/editor/filter-messages.ts";
import { decodeSceneVox } from "../src/io/vox-scene.ts";
import { evaluateGraph } from "../src/scene/graph.ts";
import { executeCommands } from "../src/ui/console-commands.ts";
import { info, suite } from "./reference/paired-data.mjs";

const shapes = ["elli", "cyl", "pyra", "cone"];

function model(size = [6, 6, 6]) {
  return new EditorSession(new VoxelDocument(new VoxelVolume(size)));
}
function cells(volume) {
  const result = new Map();
  volume.forEach((x, y, z, index) => result.set([x, y, z].join(), index));
  return result;
}
function sorted(map) {
  return [...map].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
}
function console(s, profile, extra = {}) {
  const context = { profile, getSession: () => s, getColor: () => 79, ...extra };
  return (line) => executeCommands(context, line);
}
function run(s, options, mode) {
  const job = filterSnapshot(s, mode);
  return job.commit(s, job.data.source, applyFilter(job.data, { color: 7, ...options }));
}

// Direct definition of one step, deliberately unlike the separable passes.
function reference(source, [w, h, d], action, color, neighbors, mask) {
  const result = source.slice();
  for (let z = 0; z < d; z++)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const at = x + w * (y + h * z);
        if (mask && !mask[at]) continue;
        let count = 0;
        for (let k = -1; k <= 1; k++)
          for (let j = -1; j <= 1; j++)
            for (let i = -1; i <= 1; i++) {
              const distance = Math.abs(i) + Math.abs(j) + Math.abs(k);
              if (!distance || (neighbors === 6 && distance > 1)) continue;
              const [a, b, c] = [x + i, y + j, z + k];
              if (a < 0 || a >= w || b < 0 || b >= h || c < 0 || c >= d) continue;
              if (source[a + w * (b + h * c)]) count++;
            }
        if (action === "erode" && count < neighbors) result[at] = 0;
        if (action === "dilate" && !source[at] && count) result[at] = color;
      }
  return result;
}

test("magic profile reproduces the archived MagicaVoxel fills, primitives and filters", async () => {
  const files = unzipSync(await readFile(new URL("../parity/measurements.zip", import.meta.url)));
  const { cases } = suite(false);
  const titles = ["Full", "KeyU", "Ellipsoid", "Pyramid", "Cone", "Cylinder", "Dilate", "Erode"];
  for (const key of ["QOdd", "QEven"])
    for (const title of [...titles, "ClearCone", "ClearPyramid", "Fill"]) {
      const { data } = decodeSceneVox(files["REF-06/" + key + ".vox"]);
      const s = new EditorSession(evaluateGraph(data, 0).items[0].doc);
      const execute = console(s, "magic");
      // U and full share one operation. The key itself needs a browser.
      for (const line of [cases[key + title].command].flat()) execute(line === "@u" ? "full" : line);
      const native = info(files["REF-06/M" + key + title + ".vox"], false);
      assert.equal(s.doc.size.join("×"), native.size, key + title);
      assert.deepEqual(sorted(cells(s.active.volume)), sorted(native.cells), key + title);
    }
});

test("Voxelbox profile keeps adding to occupied layers and uses six neighbours", () => {
  const s = model();
  const execute = console(s, "voxelbox");
  s.write([
    [0, 0, 0, 3],
    [2, 2, 2, 4],
  ]);
  execute("prim cone");
  assert.equal(s.active.volume.get(0, 0, 0), 3);
  assert.equal(s.active.volume.get(2, 2, 2), 4);
  s.undo();
  execute("full 9");
  assert.equal(s.active.volume.count, 216);
  assert.equal(s.active.volume.get(2, 2, 2), 4);
  assert.equal(s.active.volume.get(1, 0, 0), 9);
  s.undo();
  s.write([[0, 0, 0, 0]]);
  execute("dil");
  assert.equal(s.active.volume.count, 7);
  execute("ero");
  assert.equal(s.active.volume.count, 1);
});

test("replacement respects box and cell masks, restores colours in one Undo and adds no empty step", () => {
  for (const masked of [false, true]) {
    const build = () => {
      const s = model();
      s.write([
        [0, 0, 0, 3],
        [1, 1, 1, 4],
        [4, 4, 4, 5],
        [5, 5, 5, 6],
      ]);
      const select = () => {
        s.selectBox([1, 1, 1], [4, 4, 4]);
        if (masked)
          s.selectCells(
            Array.from({ length: 64 }, (_, i) => [
              1 + (i % 4),
              1 + ((i >> 2) % 4),
              1 + (i >> 4),
            ]).filter(([x, y, z]) => x !== 2 || y !== 2 || z !== 2),
          );
      };
      select();
      return { s, select };
    };
    const selectedCount = masked ? 63 : 64;
    const actions = [
      ["full", (s) => modifySpace(s, "full", 9, true)],
      ...shapes.map((kind) => [kind, (s) => primitive(s, kind, 9, true)]),
    ];
    for (const [name, act] of actions) {
      const { s, select } = build();
      const before = sorted(cells(s.active.volume)),
        steps = s.undoStack.length;
      assert.equal(act(s), true, name);
      const { volume } = s.active;
      assert.equal(volume.get(0, 0, 0), 3, name);
      assert.equal(volume.get(5, 5, 5), 6, name);
      assert.equal(volume.get(2, 2, 2), masked ? 0 : 9, name);
      if (name === "full") assert.equal(volume.count, selectedCount + 2);
      // Everything left in the region belongs to the new shape.
      for (const [position, index] of cells(volume))
        if (position !== "0,0,0" && position !== "5,5,5") assert.equal(index, 9, name);
      if (name === "pyra" || name === "cone") assert.equal(volume.get(4, 4, 4), 0, name);
      assert.equal(s.undoStack.length, steps + 1);

      const after = sorted(cells(volume)),
        current = s.current;
      assert.equal(act(s), false, name + " repeated");
      assert.equal(s.current, current);
      s.undo();
      assert.deepEqual(sorted(cells(volume)), before, name);
      s.redo();
      assert.deepEqual(sorted(cells(volume)), after, name);
      s.undo();
      select();
      s.lock();
      const locked = s.current;
      assert.equal(act(s), false, name + " locked");
      assert.equal(s.current, locked);
      assert.deepEqual(sorted(cells(volume)), before);
    }
  }
});

test("replacement changes only the active layer", () => {
  const s = model();
  s.write([[1, 1, 1, 3]]);
  const lower = s.active;
  s.addLayer();
  assert.ok(modifySpace(s, "full", 8, true));
  assert.ok(primitive(s, "cone", 9, true));
  assert.deepEqual(sorted(cells(lower.volume)), [["1,1,1", 3]]);
});

test("26 neighbours join diagonal contacts, treat borders as air and keep source colours", () => {
  const s = model([5, 5, 5]);
  s.write([[2, 2, 2, 255]]);
  run(s, { action: "dilate", neighbors: 26 });
  assert.equal(s.active.volume.count, 27);
  assert.equal(s.active.volume.get(1, 1, 1), 7);
  assert.equal(s.active.volume.get(2, 2, 2), 255);
  s.undo();
  run(s, { action: "dilate", neighbors: 26, iterations: 2 });
  assert.equal(s.active.volume.count, 125);
  run(s, { action: "erode", neighbors: 26, iterations: 2 });
  assert.deepEqual(sorted(cells(s.active.volume)), [["2,2,2", 255]]);
  s.undo();
  // Missing one corner removes the diagonal neighbour only for 26 contacts.
  s.write([[0, 0, 0, 0]]);
  const holed = s.current;
  run(s, { action: "erode", neighbors: 26 });
  assert.equal(s.active.volume.get(1, 1, 1), 0);
  s.undo();
  assert.equal(s.current, holed);
  run(s, { action: "erode", neighbors: 6 });
  assert.equal(s.active.volume.get(1, 1, 1), 7);
});

test("both neighbourhoods match a direct count over masks, thin grids and several steps", () => {
  let state = 17;
  const random = () => (state = Math.imul(state ^ (state >>> 15), 0x2c1b3c6d) + 0x3ade68b1) >>> 0;
  for (const size of [
    [9, 7, 5],
    [8, 8, 8],
    [1, 6, 4],
    [5, 1, 1],
    [1, 1, 1],
  ])
    for (const density of [10, 85])
      for (const mode of [null, "mask"]) {
        const length = size[0] * size[1] * size[2];
        const fill = (percent, value) =>
          Uint8Array.from({ length }, () => (random() % 100 < percent ? value() : 0));
        const source = fill(density, () => 1 + (random() % 200));
        const mask = mode && fill(60, () => 1);
        for (const action of ["dilate", "erode"])
          for (const neighbors of [6, 26])
            for (const iterations of [1, 3]) {
              let expected = source;
              for (let i = 0; i < iterations; i++)
                expected = reference(expected, size, action, 201, neighbors, mask);
              const original = source.slice();
              const options = { action, color: 201, iterations, neighbors };
              const label = [size, density, mode, action, neighbors, iterations].join(" ");
              assert.deepEqual(applyFilter({ source, size, mask }, options), expected, label);
              assert.deepEqual(source, original, label);
            }
      }
});

test("console sends the profile neighbourhood to the worker, other filters stay unchanged", () => {
  const s = model();
  const sent = [];
  const effects = { filter: (options) => (sent.push(options), "ok") };
  for (const profile of ["magic", "voxelbox"]) {
    const execute = console(s, profile, { effects });
    for (const line of ["dil", "ero", "dilate 3", "erode 2", "shell 2", "smooth"]) execute(line);
  }
  assert.deepEqual(
    sent.map(({ action, iterations, neighbors }) => [action, iterations, neighbors]),
    [26, 6].flatMap((n) => [
      ["dilate", 1, n],
      ["erode", 1, n],
      ["dilate", 3, n],
      ["erode", 2, n],
      ["shell", 2, undefined],
      ["smooth", 1, undefined],
    ]),
  );
  const { data } = filterSnapshot(s);
  const request = (neighbors) => ({ data, options: { action: "dilate", color: 7, neighbors } });
  for (const neighbors of [undefined, 6, 26])
    assert.equal(readFilterRequest(request(neighbors)).options.neighbors, neighbors);
  for (const neighbors of [0, 18, "26", null])
    assert.throws(() => readFilterRequest(request(neighbors)));
});

test("filters without an effect record no history, masks and locks hold with 26 neighbours", () => {
  const s = model();
  assert.equal(run(s, { action: "dilate", neighbors: 26 }), false);
  assert.equal(run(s, { action: "erode", neighbors: 26 }), false);
  assert.equal(s.undoStack.length, 0);
  s.write([[2, 2, 2, 5]]);
  s.selectCells([
    [3, 3, 3],
    [1, 2, 2],
    [5, 5, 5],
  ]);
  run(s, { action: "dilate", neighbors: 26 });
  assert.deepEqual(sorted(cells(s.active.volume)), [
    ["1,2,2", 7],
    ["2,2,2", 5],
    ["3,3,3", 7],
  ]);
  s.undo();
  s.clearSelection();
  s.lock();
  const locked = s.current;
  const job = filterSnapshot(s);
  const result = applyFilter(job.data, { action: "dilate", color: 7, neighbors: 26 });
  assert.throws(() => job.commit(s, job.data.source, result));
  assert.equal(s.current, locked);
});
