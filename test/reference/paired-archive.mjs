// Collect ONLY a fixed list of synthetic fixtures and outputs. In particular
// no desktop screenshot, program, configuration, or other VOX can be picked up.
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { zipSync, unzipSync } from "three/examples/jsm/libs/fflate.module.js";
import { difference, info, suite } from "./paired-data.mjs";
import { blocks } from "../../src/io/vox-binary.ts";
import { observe, staticView } from "./observed.mjs";

const archive = new URL("../../parity/measurements.zip", import.meta.url);
const [mode, dir, replay, qa] = process.argv.slice(2);
const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");
const cases = { ...suite(false).cases, ...suite(true).cases };
const inputs = [...new Set(Object.values(cases).map((c) => c.key))];
const qa13 = [
  "ka",
  "esc",
  "del",
  "undo",
  "single",
  "wrap",
  "right",
  "recolor",
  "face",
  "pair",
  "layer",
  "lyrhide",
  "rframe",
  "mvan1",
  "mvan2",
  "oe3",
  "rimpedit",
  "x2/imported",
  "x2/next",
  ...[
    "animated",
    "clear",
    "color",
    "drag",
    "edited",
    "esc",
    "face",
    "hidden",
    "linked",
    "loop",
    "paint",
    "pair",
    "recorded",
    "region",
    "right",
    "undo",
  ].map((s) => "replay2/" + s),
];
const qa14 = [
  "cp14",
  "rf14",
  "cpdirect",
  "rfdirect",
  "cpback",
  "rfback",
  "re3/cppaint",
  "re3/cppass",
  "re3/rfpaint",
  "re3/rfpass",
];
function paths() {
  return [
    ...inputs.map((k) => k + ".vox"),
    ...Object.keys(cases).flatMap((id) => ["M" + id + ".vox", "V" + id + ".vox", "V" + id + ".txt"]),
  ];
}
async function pack() {
  assert.ok(dir && replay && qa, "pack DIR REPLAY QA");
  const files = {};
  for (const path of paths()) {
    const original = path.startsWith("M");
    const first = await readFile(join(original ? dir : replay, path));
    if (!original && path.endsWith(".vox"))
      assert.ok(first.equals(await readFile(join(dir, path))), "Browser outputs differ: " + path);
    files["REF-06/" + path] = first;
  }
  for (const [prefix, relative, entries] of [
    ["QA-13", "", qa13],
    ["QA-14", "qa14", qa14],
  ]) {
    for (const name of entries)
      files[prefix + "/" + name + ".vox"] = await readFile(join(qa, relative, name + ".vox"));
  }
  files["README.txt"] = Buffer.from(
    [
      "Voxelbox 34731ab • MagicaVoxel 0.99.7.2 Win64 • 2026-12-29",
      "Scenarios and steps are described in parity/QA-13.md, QA-14.md and REF-06.md.",
      "In REF-06 the source scenes are named QOdd, QEven, QGroup and QOverlap.",
      "M is the MagicaVoxel result, V is the Voxelbox result. The TXT file holds the Voxelbox console responses from the second run.",
      "Compare MQOddScale.vox and VQOddScale.vox. The tables can be checked with node test/reference/paired-archive.mjs verify.",
      "In QA-13 the replay2 files come from Voxelbox. x2 holds the Voxelbox export of the rframe scene. The other files were saved in MagicaVoxel, except the input model ka.",
      "In QA-14 the inputs cp14 and rf14 come from MagicaVoxel. The Voxelbox export is in re3. The direct and back files show the edit in the original, directly and after the exchange.",
    ].join("\n") + "\n",
  );
  files["SHA256SUMS"] = Buffer.from(
    Object.keys(files)
      .sort()
      .map((k) => hash(files[k]) + "  " + k + "\n")
      .join(""),
  );
  const zip = zipSync(files, { level: 6, mtime: new Date(2026, 11, 29, 0, 0, 0) });
  verify(zip);
  await writeFile(archive, zip);
}
// The historical recordings must document the outcome, including failures.
// Future live exports are intentionally not required to reproduce those bugs.
function verifyGestures(files) {
  const read = (path) => observe(files[path + ".vox"]);
  const count = (path) => read("QA-13/" + path).models[0].n;
  assert.deepEqual(
    ["ka", "single", "replay2/region", "esc", "replay2/esc", "undo", "replay2/undo"].map(count),
    [441, 357, 393, 357, 0, 441, 441],
  );
  assert.deepEqual(read("QA-13/wrap").models[0].x53, [0, 1, 8, 9, 10, 11, 15]);
  for (const [id, colors] of [
    ["mvan1", 3],
    ["mvan2", 1],
    ["replay2/edited", 1],
    ["replay2/recorded", 1],
  ]) {
    const { models, shapes } = read("QA-13/" + id);
    const key = shapes[0].keys.find((k) => k._f === "1");
    assert.equal(Object.keys(models[key.model].colors).length, colors);
  }
  const pair = (path, frame = 0) => {
    const { models, transforms, shapes } = read(path);
    const [first, second] = transforms.sort((a, b) => b.layer - a.layer);
    assert.deepEqual([first.layer, second.layer], [1, 0]);
    const values = [first, second].map((t) => {
      const keys = shapes.find((s) => s.id === t.child).keys;
      const key = keys.find((k) => Number(k._f ?? 0) === frame);
      return models[key.model];
    });
    return {
      shared: first.child === second.child,
      paint: values.map((m) => m.colors[79] ?? 0),
      counts: values.map((m) => m.n),
    };
  };
  for (const id of ["cp", "rf"]) {
    const expected = id === "cp" ? [441, 0] : [441, 441];
    const recorded = (s) => pair("QA-14/" + s);
    assert.equal(recorded(id + "14").shared, id === "rf");
    assert.deepEqual(recorded(id + "direct").paint, expected);
    assert.equal(recorded("re3/" + id + "pass").shared, true);
    for (const s of ["re3/" + id + "paint", id + "back"])
      assert.deepEqual(recorded(s).paint, [441, 441]);
  }
  for (const name of ["rframe", "x2/imported", "oe3", "rimpedit"]) {
    const scene = "QA-13/" + name;
    assert.deepEqual(pair(scene).counts, [441, 441]);
    const edited = pair(scene, 1);
    assert.equal(edited.shared, name === "rframe" || name === "oe3");
    assert.deepEqual(
      edited.counts,
      name === "oe3" ? [0, 0] : name === "rimpedit" ? [0, 441] : [441, 441],
    );
  }
}
function verify(bytes) {
  const files = unzipSync(bytes);
  const sums = Buffer.from(files.SHA256SUMS).toString().trim().split("\n");
  assert.equal(sums.length, Object.keys(files).length - 1);
  const seen = new Set();
  for (const row of sums) {
    const [expected, path] = row.split("  ");
    assert.ok(!seen.has(path));
    seen.add(path);
    assert.equal(hash(files[path]), expected, path);
    if (path.endsWith(".vox"))
      assert.ok(
        [...blocks(files[path])].some(([tag]) => tag === "XYZI"),
        path,
      );
  }
  verifyGestures(files);
  const pairs = { control: 0, match: 0, different: 0 };
  const cache = new Map();
  function read(name, world) {
    if (cache.has(name)) return cache.get(name);
    const bytes = files["REF-06/" + name + ".vox"];
    const value = info(bytes, world),
      raw = staticView(bytes, world);
    assert.deepEqual(raw.cells, value.cells, name);
    for (let index = 1; index <= 255; index++)
      assert.equal(raw.palette[index], value.palette[index], name + " #" + index);
    if (world) {
      assert.equal(raw.groups, value.groups, name);
      assert.deepEqual(raw.rows, value.rows.map((row) => row.slice(row.indexOf("/") + 1)).sort(), name);
    } else {
      assert.equal(raw.size, value.size, name);
      assert.equal(raw.pose, value.pose, name);
    }
    cache.set(name, value);
    return value;
  }
  for (const [id, { key, title, world }] of Object.entries(cases)) {
    const a = read("M" + id, world),
      b = read("V" + id, world);
    const delta = difference(a, b);
    if (title === "Base") {
      assert.ok(delta.same && difference(a, read(key, world)).same, "Control failed: " + id);
      pairs.control++;
    } else pairs[delta.same ? "match" : "different"]++;
    assert.ok(files["REF-06/V" + id + ".txt"]?.length, id);
  }
  // Cross-check the neighbourhood hypothesis from the original voxels,
  // independently of the editor's implementation of the two filters.
  for (const id of ["QOdd", "QEven"]) {
    const original = read(id, false),
      size = original.size.split("×").map(Number);
    for (const [prefix, limit] of [
      ["M", 3],
      ["V", 1],
    ]) {
      const dilate = new Set(),
        erode = new Set();
      for (const key of original.cells.keys()) {
        const origin = key.split(",").map(Number);
        let full = true;
        for (let x = -1; x <= 1; x++)
          for (let y = -1; y <= 1; y++)
            for (let z = -1; z <= 1; z++) {
              if (Math.abs(x) + Math.abs(y) + Math.abs(z) > limit) continue;
              const pos = [x, y, z].map((n, i) => n + origin[i]);
              if (!original.cells.has(pos.join())) full = false;
              if (pos.every((n, i) => n >= 0 && n < size[i])) dilate.add(pos.join());
            }
        if (full) erode.add(key);
      }
      for (const [op, expected] of [
        ["Dilate", dilate],
        ["Erode", erode],
      ]) {
        const name = prefix + id + op;
        assert.deepEqual(new Set(read(name, false).cells.keys()), expected, name);
      }
    }
  }
  console.log("SHA256", hash(bytes), bytes.length, "bytes", sums.length, "checked files", pairs);
}
if (mode === "pack") await pack();
else if (mode === "verify") verify(await readFile(archive));
else throw Error("Use pack DIR REPLAY QA or verify");
