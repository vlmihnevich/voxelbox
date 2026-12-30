import { readFile, readdir, mkdir, writeFile, rename } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { zipSync, unzipSync } from "three/examples/jsm/libs/fflate.module.js";
import { eventsFrom, replay } from "../parity/ledger.js";
import { archiveDate } from "./archive-date.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
process.chdir(root);
const paths = [
  "README.md",
  "README.ru.md",
  ".github/workflows/pages.yml",
  "package.json",
  "package-lock.json",
  "index.html",
  "tsconfig.json",
  ".prettierignore",
  ".prettierrc.json",
  ".gitignore",
  "style.css",
  "render.css",
  "parity/measurements.zip",
  "parity/verification.zip",
];

// Only the named source directories. Never include installed dependencies,
// the output folder, local credentials, symlinks or reference installations.
async function visit(folder, allowed) {
  for (const entry of await readdir(folder, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
    const path = folder + "/" + entry.name;
    if (entry.isDirectory()) await visit(path, allowed);
    if (entry.isFile() && allowed.test(entry.name)) paths.push(path);
  }
}
await visit("docs", /\.(md|webp|mp4|webm)$/);
await visit("src", /\.(tsx?|css|tza|woff2|png|webp|svg|txt)$/);
await visit("test", /\.(js|mjs|cpp)$|^Dockerfile$/);
await visit("scripts", /\.(mjs|html|md|txt)$/);
await visit("parity", /\.(md|js|html|css)$/);
await visit("specs", /\.md$/);
const prefix = "voxelbox/";
const entries = {};
for (const path of paths.sort()) entries[prefix + path] = await readFile(path);
const events = eventsFrom(entries[prefix + "parity/INDEX.md"].toString("utf8"));
replay(events);
const bytes = zipSync(entries, { level: 6, mtime: archiveDate(events) });
const restored = unzipSync(bytes);
assert.equal(Object.keys(restored).length, paths.length);
for (const [path, data] of Object.entries(entries))
  assert.ok(data.equals(restored[path]), "Source verification failed for " + path);
const output = "out/Voxelbox-source.zip";
await mkdir("out", { recursive: true });
await writeFile(output + ".tmp", bytes);
await rename(output + ".tmp", output);
console.log(output, bytes.length, "bytes,", paths.length, "files,", events.length, "events");
console.log("SHA-256", createHash("sha256").update(bytes).digest("hex"));
