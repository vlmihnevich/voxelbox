// Pair a new set of observations with the exact reference files from REF-06.
// The previous archive stays immutable, including all its failure examples.
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { zipSync, unzipSync } from "three/examples/jsm/libs/fflate.module.js";
import { projectPairs } from "./paired-report.mjs";
import { observe, staticView } from "./observed.mjs";
import { suite, info } from "./paired-data.mjs";

const previous = await readFile(new URL("../../parity/measurements.zip", import.meta.url));
const reference = unzipSync(previous);
const target = new URL("../../parity/verification.zip", import.meta.url);
const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");
const cases = { ...suite(false).cases, ...suite(true).cases };
async function collect(dir) {
  const files = {};
  // No directory walks. Include only outputs of known investigations.
  for (const name of Object.keys(reference)) {
    if (name.startsWith("REF-06/")) {
      const local = await readFile(join(dir, "final-pairs", name.slice(7)));
      if (!name.startsWith("REF-06/V")) assert.ok(local.equals(reference[name]), name);
      files[name] = local;
    } else if (name.startsWith("QA-13/replay2/"))
      files[name] = await readFile(join(dir, "final-qa13", name.split("/").at(-1)));
    else if (name.startsWith("QA-13/x2/"))
      files[name] = await readFile(join(dir, "exchange", name.split("/").at(-1)));
    else if (name.startsWith("QA-14/re3/"))
      files[name] = await readFile(join(dir, "final-qa14", name.split("/").at(-1)));
    else if (name.endsWith(".vox")) files[name] = reference[name];
  }
  for (const [id, path] of [
    ["Copy", "QA-14/cpback.vox"],
    ["Link", "QA-14/rfback.vox"],
    ["Animation", "QA-13/rimpedit.vox"],
  ])
    files[path] = await readFile(join(dir, "Current" + id + ".vox"));
  for (const name of ["Tint", "TintGamma", "TintBend"])
    files["Glass/" + name + "Saved.vox"] = await readFile(join(dir, "glass", name + "Saved.vox"));
  files["README.txt"] = Buffer.from(
    [
      "Voxelbox • December 29, 2026 • checks repeated against MagicaVoxel 0.99.7.2 Win64",
      "The Q inputs and MagicaVoxel M results are unchanged. V files and console responses were captured in the editor after the fixes.",
      "QA-13 and QA-14 keep the previous file names so they can be compared at the same paths.",
      "replay2, x2 and re3 are fresh saves from the browser. cpback, rfback and rimpedit are the next edit in MagicaVoxel.",
      "Glass holds the MagicaVoxel saves of the test with plates of different thickness.",
      "The original measurements from before the fixes are in a separate archive, measurements.zip.",
      "Details and reproduction steps are in parity/ITERATION.md.",
    ].join("\n") + "\n",
  );
  files.SHA256SUMS = Buffer.from(
    Object.keys(files)
      .sort()
      .map((name) => digest(files[name]) + "  " + name + "\n")
      .join(""),
  );
  return zipSync(files, { level: 6, mtime: new Date(2026, 11, 29, 0, 0, 0) });
}
function check(bytes) {
  const files = unzipSync(bytes);
  const sums = Buffer.from(files.SHA256SUMS).toString().trim().split("\n");
  const paths = new Set();
  for (const line of sums) {
    const [hash, name] = line.split("  ");
    assert.ok(!paths.has(name));
    paths.add(name);
    assert.equal(digest(files[name]), hash, name);
    if (/^REF-06\/[MQ]/.test(name)) assert.equal(digest(reference[name]), hash, name + " reference");
  }
  assert.equal(paths.size, Object.keys(files).length - 1);
  for (const [id, { world }] of Object.entries(cases)) {
    const name = "REF-06/V" + id + ".vox";
    const fresh = info(files[name], world),
      raw = staticView(files[name], world);
    assert.deepEqual(fresh.cells, raw.cells, name);
    if (world) {
      assert.deepEqual(fresh.rows.map((r) => r.slice(r.indexOf("/") + 1)).sort(), raw.rows, name);
      assert.equal(fresh.groups, raw.groups, name);
    } else {
      assert.equal(fresh.size, raw.size, name);
      assert.equal(fresh.pose, raw.pose, name);
    }
    for (let i = 1; i <= 255; i++) assert.equal(fresh.palette[i], raw.palette[i], name + " #" + i);
  }
  const { rows } = projectPairs(bytes, { verified: true });
  const actions = rows.filter((r) => r.key !== "QA");
  assert.equal(actions.length, 79);
  assert.deepEqual(
    actions.filter((r) => !r.delta.same).map((r) => r.id),
    [],
  );
  const read = (name) => observe(files[name + ".vox"]);
  for (const [name, shared, paint] of [
    ["cp", false, [441, 0]],
    ["rf", true, [441, 441]],
  ]) {
    for (const suffix of ["re3/" + name + "pass", "re3/" + name + "paint", name + "back"]) {
      const { models, transforms, shapes } = read("QA-14/" + suffix);
      const [a, b] = transforms.sort((a, b) => b.layer - a.layer);
      assert.deepEqual([a.layer, b.layer], [1, 0]);
      assert.equal(a.child === b.child, shared, suffix);
      const counts = [a, b].map(
        (t) => models[shapes.find((s) => s.id === t.child).keys[0].model].colors[79] ?? 0,
      );
      assert.deepEqual(counts, suffix.endsWith("pass") ? [0, 0] : paint, suffix);
    }
  }
  for (const key of ["x2/imported", "rimpedit"]) {
    const { models, shapes, transforms } = read("QA-13/" + key);
    assert.equal(transforms.length, 2);
    assert.equal(transforms[0].child, transforms[1].child);
    assert.equal(shapes.length, 1);
    assert.deepEqual(
      shapes[0].keys.map((k) => [k._f, models[k.model].n]),
      [
        ["0", 441],
        ["1", key === "rimpedit" ? 0 : 441],
      ],
    );
  }
  const remaining = rows.filter((r) => !r.delta.same).map((r) => r.id);
  assert.deepEqual(remaining, ["Record", "Loop"]);
  console.log("REF-06", actions.length, "pairs verified. Other differences", remaining);
  console.log("Checked", paths.size, "files. SHA256", digest(bytes));
}
if (process.argv[2] === "pack" && process.argv[3]) {
  const zip = await collect(process.argv[3]);
  check(zip);
  await writeFile(target, zip);
} else check(await readFile(target));
