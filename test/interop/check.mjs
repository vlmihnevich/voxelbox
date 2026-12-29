import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, basename } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { decodeSceneVox, encodeSceneVox } from "../../src/io/vox-scene.ts";
import { encodeVox } from "../../src/io/vox.ts";
import { beacon } from "../../src/model/beacon.ts";
import { Project } from "../../src/scene/project.ts";
import { Objects } from "../../src/scene/objects.ts";
import { addFrame } from "../../src/scene/animation.ts";
import { evaluateGraph, initialData } from "../../src/scene/graph.ts";
import { VoxelDocument } from "../../src/model/document.ts";

const flags = process.argv.slice(2).filter((v) => v.startsWith("--"));
const [header, ...fixtures] = process.argv.slice(2).filter((v) => !v.startsWith("--"));
const output = (data) => encodeSceneVox(data, { bake: flags.includes("--bake") });
const fp = flags.includes("--no-contract") ? ["-ffp-contract=off"] : [];
if (!header) throw Error("Supply the local path to ogt_vox.h and, optionally, sample .vox files");
const executable = join(mkdtempSync(join(tmpdir(), "voxelbox-interop-")), "reader");
execFileSync(process.env.CXX ?? "c++", [
  "-std=c++17",
  "-O2",
  ...fp,
  "-I",
  dirname(header),
  fileURLToPath(new URL("reader.cpp", import.meta.url)),
  "-o",
  executable,
]);
function report(bytes, frames) {
  const buffer = execFileSync(executable, frames.map(String), {
    input: bytes,
    maxBuffer: 512 * 1024 * 1024,
  });
  let at = 0;
  const n = () => {
    const value = buffer.readInt32LE(at);
    at += 4;
    return value;
  };
  const version = n(),
    models = n(),
    instances = n(),
    groups = n(),
    layers = n(),
    start = n(),
    end = n();
  const palette = Array.from({ length: 256 }, n);
  const geometry = [];
  for (let i = 0; i < models; i++) {
    const size = [n(), n(), n()],
      count = size.reduce((a, b) => a * b);
    geometry.push({ size, cells: buffer.subarray(at, at + count) });
    at += count;
  }
  const timeline = frames.map(() =>
    Array.from({ length: instances }, () => Array.from({ length: 9 }, n)),
  );
  assert.equal(at, buffer.length);
  return { version, models, instances, groups, layers, start, end, palette, geometry, timeline };
}
function sorted(rows) {
  return rows.map((row) => row.join(",")).sort();
}
function compare(data, bytes, label, flat = false, extra = []) {
  const frames = [
    ...new Set([
      ...extra,
      0,
      data.timeline.start,
      data.timeline.end,
      Math.floor((data.timeline.start + data.timeline.end) / 2),
      1,
      2,
      3,
      7,
      8,
      11,
      30,
      ...data.nodes.flatMap((n) => [...n.keys, ...n.shapes].map((k) => k.frame)),
    ]),
  ].sort((a, b) => a - b);
  const result = report(bytes, frames);
  assert.equal(result.version, flat ? 150 : 200);
  assert.equal(result.models, data.models.size);
  if (!flat) {
    assert.equal(result.start, data.timeline.start);
    assert.equal(result.end, data.timeline.end);
  }
  assert.deepEqual(result.palette.slice(1), [...data.palette].slice(1), label + " palette");
  const ids = [...data.models.keys()];
  let count = 0;
  for (const [i, doc] of [...data.models.values()].entries()) {
    const { size, cells } = result.geometry[i];
    assert.deepEqual(size, doc.size);
    const volume = doc.visibleVolume;
    const expected = Buffer.alloc(cells.length);
    volume.forEach((x, y, z, c) => {
      expected[x + size[0] * (y + size[1] * z)] = c;
    });
    assert.ok(cells.equals(expected), label + " geometry " + i);
    count += volume.count;
  }
  if (!flat)
    for (const [i, frame] of frames.entries()) {
      const graph = evaluateGraph(data, frame);
      const expected = graph.items.map(({ model, node, transform: m }) => [
        ids.indexOf(model),
        node.layer,
        +!node.visible,
        ...m.t,
        ...m.r,
      ]);
      assert.deepEqual(sorted(result.timeline[i]), sorted(expected), label + " transforms at " + frame);
    }
  console.log(
    label +
      ": " +
      result.models +
      " models, " +
      result.instances +
      " instances, " +
      count +
      " cells, " +
      frames.length +
      " time points",
  );
}
const p = new Project(beacon()),
  o = new Objects(p);
compare(
  p.doc.snapshot(),
  encodeVox({ volume: p.session.doc.visibleVolume, palette: p.doc.palette }),
  "flat",
  true,
);
o.duplicate(true, [90, 0, 0]);
o.orient(2);
o.addLayer();
o.assign({ layer: 1 });
p.select("n1", "add");
o.group();
o.orient(0);
addFrame(p, "keys");
p.setFrame(9);
o.move([7, 5, 4]);
addFrame(p, "shapes");
p.session.write([[3, 2, 1, 1]]);
let failures = 0;
// The reader interpolates in float32. A stationary component can round to
// ±29 instead of ±30 even if both FMA implementations agree with each other.
for (const [end, offset, dx] of [
  [3, 30, 3],
  [30, 20, 10],
]) {
  const doc = new VoxelDocument();
  doc.layers[0].volume.set(1, 2, 3, 5);
  const data = initialData(doc);
  data.timeline.interpolate = true;
  const node = data.nodes[0];
  node.t = [0, -offset, offset];
  node.keys = [
    { frame: 0, t: node.t, r: node.r },
    { frame: end, t: [dx, -offset, offset], r: node.r },
  ];
  compare(
    data,
    output(data),
    "Constant axes ±" + offset,
    false,
    Array.from({ length: end + 1 }, (_, i) => i),
  );
}
try {
  compare(p.doc.snapshot(), output(p.doc.snapshot()), "animated group");
} catch (e) {
  console.error(e.message.slice(0, 700));
  failures++;
}
try {
  assert.ok(o.duplicate(true, [170, 10, 0]));
  assert.ok(o.orient(2));
  const group = p.roots[0].node;
  assert.equal(p.graph.groupRefs.get(group.groupRef).length, 2);
  const bytes = output(p.doc.snapshot());
  const { data } = decodeSceneVox(bytes);
  assert.equal(evaluateGraph(data, 0).groupRefs.size, 1);
  compare(p.doc.snapshot(), bytes, "Два размещения общей анимированной группы");
} catch (e) {
  console.error(e.message.slice(0, 700));
  failures++;
}
for (const path of fixtures) {
  try {
    const { data } = decodeSceneVox(readFileSync(path));
    compare(data, output(data), basename(path));
  } catch (e) {
    console.error(basename(path), e.message.slice(0, 700));
    failures++;
  }
}
if (failures) process.exitCode = 1;
