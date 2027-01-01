// The gallery builds the same worlds in its worker. Keep the exchange
// copies outside the editor download and verify both encodings on release.
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile, rename } from "node:fs/promises";
import { zipSync, unzipSync } from "three/examples/jsm/libs/fflate.module.js";
import { archiveDate } from "./archive-date.mjs";
import { eventsFrom } from "../parity/ledger.js";
import { largeWorlds } from "../src/scene/examples.ts";
import { evaluateGraph } from "../src/scene/graph.ts";
import { encodeWorkspace, decodeWorkspace } from "../src/io/project.ts";
import { encodeSceneVox, decodeSceneVox } from "../src/io/vox-scene.ts";

const out = (name) => new URL("../out/" + name, import.meta.url);
const entries = {};
await mkdir(out("worlds/"), { recursive: true });
entries["worlds/README.md"] = await readFile(new URL("./worlds.md", import.meta.url));
// The 2048 worlds take about 50 MB each. They stay in the gallery only.
for (const item of largeWorlds.filter(({ scale }) => scale.size[0] <= 1024)) {
  const { data, view } = item.create();
  const name = "worlds/" + item.id;
  const original = encodeWorkspace(data, view);
  const reopened = decodeWorkspace(original);
  assert.ok(Buffer.from(original).equals(encodeWorkspace(reopened.data, reopened.view)));
  const motion = data.nodes.some((n) => n.keys.length);
  const exchange = encodeSceneVox(data, { bake: motion, portableFps: motion });
  const other = decodeSceneVox(exchange).data;
  assert.equal(other.models.size, data.models.size);
  assert.equal(Object.keys(other.cameras).length, 4);
  assert.equal(other.layers.length, data.layers.length);
  assert.deepEqual([...data.palette].slice(1), [...other.palette].slice(1));
  if (motion) assert.equal(other.timeline.fps, data.timeline.fps);
  const checked = new Map();
  // Compare all local cells once per source, then world matrices on every
  // frame. This also checks the mapping from linked objects to geometry.
  for (let frame = 0; frame <= (motion ? data.timeline.end : 0); frame++) {
    const a = evaluateGraph(data, frame),
      b = evaluateGraph(other, frame);
    assert.equal(a.visible.length, item.scale.objects);
    assert.equal(b.visible.length, a.visible.length);
    assert.deepEqual(a.box, b.box);
    for (const [i, it] of a.visible.entries()) {
      const copy = b.visible[i];
      assert.deepEqual(it.matrix, copy.matrix);
      if (!checked.has(it.doc)) {
        assert.ok(it.doc.visibleVolume.sameCells(copy.doc.visibleVolume), it.node.name);
        checked.set(it.doc, copy.doc);
      } else assert.equal(checked.get(it.doc), copy.doc);
    }
  }
  assert.equal(checked.size, data.models.size);
  entries[name + ".vbox"] = original;
  entries[name + ".vox"] = exchange;
  console.log(item.name, original.length, exchange.length, "bytes");
}
const events = eventsFrom(await readFile(new URL("../parity/INDEX.md", import.meta.url), "utf8"));
const archive = zipSync(entries, { level: 6, mtime: archiveDate(events) });
const unpacked = unzipSync(archive);
for (const [name, bytes] of Object.entries(entries)) {
  assert.ok(Buffer.from(unpacked[name]).equals(bytes), name);
  await writeFile(out(name), bytes);
}
await writeFile(out("Worlds.zip.tmp"), archive);
await rename(out("Worlds.zip.tmp"), out("Worlds.zip"));
console.log("out/Worlds.zip", archive.length, "bytes");
