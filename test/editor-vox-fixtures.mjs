// Optional external samples. Supply their paths locally, never bundle the assets.
import { readFileSync } from "node:fs";
import { basename } from "node:path";
import assert from "node:assert/strict";
import { encodeSceneVox, decodeSceneVox } from "../src/io/vox-scene.ts";
import { Project } from "../src/scene/project.ts";

const files = process.argv.slice(2);
if (!files.length) throw new Error("Укажите пути к образцам .vox.");
let total = 0;
for (const path of files) {
  const bytes = readFileSync(path),
    { data, warnings } = decodeSceneVox(bytes);
  const project = new Project(data);
  assert.ok(project.session.active);
  assert.equal(project.dirty, false);
  const { data: copy } = decodeSceneVox(encodeSceneVox(project.doc.snapshot()));
  for (const key of ["nodes", "timeline", "palette", "materials", "layers", "notes", "cameras"])
    assert.deepEqual(copy[key], data[key], basename(path) + " · " + key);
  assert.equal(copy.models.size, data.models.size);
  let cells = 0;
  for (const [key, model] of data.models) {
    const a = model.visibleVolume,
      b = copy.models.get(key).visibleVolume;
    assert.deepEqual(b.size, a.size);
    assert.equal(b.count, a.count);
    a.forEach((x, y, z, index) => assert.equal(b.get(x, y, z), index));
    cells += a.count;
  }
  total += cells;
  let render = "совпал";
  try {
    assert.deepEqual(copy.render, data.render);
  } catch {
    render = "отличается";
  }
  console.log(
    basename(path),
    bytes.readInt32LE(4),
    data.models.size,
    data.nodes.length,
    cells,
    data.notes.length,
    "рендер",
    render,
    "предупреждений",
    warnings.length,
  );
}
console.log("Проверено файлов", files.length, "вокселей", total);
