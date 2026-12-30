import assert from "node:assert/strict";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { zipSync, unzipSync } from "three/examples/jsm/libs/fflate.module.js";
import { dioramas } from "../src/scene/examples.ts";
import { exampleLayers } from "../src/scene/example-layers.ts";
import { encodeWorkspace } from "../src/io/project.ts";
import { encodeSceneVox } from "../src/io/vox-scene.ts";
import { eventsFrom } from "../parity/ledger.js";
import { archiveDate } from "./archive-date.mjs";

const out = (name) => new URL("../out/" + name, import.meta.url);

export async function writeDioramas() {
  const entries = {};
  async function add(name, bytes) {
    await writeFile(out(name), bytes);
    entries[name] = bytes;
  }
  await mkdir(out("examples/"), { recursive: true });
  await add("examples/README.md", await readFile(new URL("./examples.md", import.meta.url)));
  for (const item of dioramas) {
    const { data, view } = item.create();
    const base = "examples/" + item.id;
    await add(base + ".vbox", encodeWorkspace(data, view));
    await add(base + ".vox", encodeSceneVox(exampleLayers(data)));
    console.log(item.name, data.models.get("m1").visibleVolume.count);
  }
  const events = eventsFrom(await readFile(new URL("../parity/INDEX.md", import.meta.url), "utf8"));
  const archive = zipSync(entries, { level: 6, mtime: archiveDate(events) });
  const files = unzipSync(archive);
  for (const [name, bytes] of Object.entries(entries))
    assert.ok(Buffer.from(files[name]).equals(bytes), name);
  await writeFile(out("Examples.zip.tmp"), archive);
  await rename(out("Examples.zip.tmp"), out("Examples.zip"));
  console.log("out/Examples.zip", archive.length, "bytes");
  return Object.keys(entries);
}
