import { readFile, writeFile, rename } from "node:fs/promises";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import { zipSync, unzipSync } from "three/examples/jsm/libs/fflate.module.js";
import { eventsFrom, replay } from "../parity/ledger.js";
import { archiveDate } from "./archive-date.mjs";
import { writeDioramas } from "./dioramas.mjs";
import { manualMedia } from "./manual.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
process.chdir(root);
const entries = {};
const events = eventsFrom(await readFile("parity/INDEX.md", "utf8"));
const tasks = replay(events);
const manifest = {
  editor: "Voxelbox",
  reference: "MagicaVoxel 0.99.7.2",
  events: events.length,
  tasks: tasks.size,
  files: {},
};
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
async function add(name, source = "out/" + name) {
  const data = await readFile(source);
  assert.ok(data.length > 0, name);
  const level = /\.(gif|png|webp|mp4|webm)$/.test(name) ? 0 : 6;
  entries["Voxelbox/" + name] = [data, { level }];
  manifest.files[name] = { bytes: data.length, sha256: sha(data) };
}
for (const name of [
  "Voxelbox.html",
  "media/panorama.js",
  ...(await manualMedia()).map((file) => "media/" + file),
  "Comparison.html",
  "Actions.html",
  "History.html",
  "Beacon.vbox",
  "Beacon.vox",
  "Harbor.vbox",
  "Harbor.vox",
  "Harbor-Resaved.vox",
  "Harbor-24.vox",
  "Harbor-24-Resaved.vox",
  "Harbor.png",
  "Harbor.mp4",
  "Harbor.webm",
  "Editor.png",
  "World.png",
  "Renderer.png",
  "Inspector.png",
  "Materials.png",
  "gestures/index.html",
  "gestures/Poster.png",
  "gestures/Extrusion.png",
  "gestures/Extrusion.mp4",
  "gestures/Extrusion.webm",
  "gestures/Extrusion.gif",
  "gestures/manifest.json",
])
  await add(name);
for (const name of await writeDioramas()) await add(name);
await add("README.md", "scripts/portable.md");
for (const [name, path] of Object.entries({
  "three.txt": "node_modules/three/LICENSE",
  "earcut.txt": "scripts/licenses/earcut.txt",
  "fflate.txt": "scripts/licenses/fflate.txt",
  "shadcn.txt": "scripts/licenses/shadcn.txt",
  "react-router.txt": "node_modules/react-router/LICENSE.md",
  "route-pattern.txt": "node_modules/@remix-run/route-pattern/LICENSE",
  "cookie-es.txt": "node_modules/cookie-es/LICENSE",
  "video.txt": "scripts/licenses/video.txt",
  "mediabunny.txt": "node_modules/mediabunny/LICENSE",
  "appearance.txt": "scripts/licenses/appearance.txt",
  "flag-icons.txt": "scripts/licenses/flag-icons.txt",
  "Golos-Text.txt": "src/ui/fonts/OFL.txt",
  "oidn-webgpu.txt": "node_modules/oidn-webgpu/LICENSE",
  "oidn-weights.txt": "scripts/licenses/oidn-weights.txt",
  "float16.txt": "node_modules/@petamoriken/float16/LICENSE",
}))
  await add("licenses/" + name, path);

const history = entries["Voxelbox/History.html"][0].toString("utf8");
const records = history.match(/globalThis\.voxelboxHistory=(\[.*?\]);/s);
assert.ok(records, "History.html lacks an embedded ledger");
assert.deepEqual(JSON.parse(records[1]), events, "Rebuild the ledger before packaging");
const gallery = entries["Voxelbox/gestures/index.html"][0].toString("utf8");
for (const [, part] of gallery.matchAll(/(?:href|poster|src)="([^"]+)"/g)) {
  const path = new URL(part, "file:///Voxelbox/gestures/index.html");
  assert.equal(path.protocol, "file:");
  assert.ok(Object.hasOwn(entries, path.pathname.slice(1)), part);
}
entries["Voxelbox/manifest.json"] = Buffer.from(JSON.stringify(manifest, null, 2) + "\n");
const archive = zipSync(entries, { mtime: archiveDate(events) });
const files = unzipSync(archive);
assert.equal(Object.keys(files).length, Object.keys(entries).length);
for (const [name, expected] of Object.entries(manifest.files)) {
  const bytes = files["Voxelbox/" + name];
  assert.equal(bytes.length, expected.bytes, name);
  assert.equal(sha(bytes), expected.sha256, name);
}
const target = "out/Voxelbox.zip";
await writeFile(target + ".tmp", archive);
await rename(target + ".tmp", target);
console.log(
  target,
  archive.length,
  "bytes,",
  Object.keys(files).length,
  "files,",
  events.length,
  "events",
);
console.log("SHA-256", sha(archive));
