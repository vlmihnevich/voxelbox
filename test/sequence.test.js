import test from "node:test";
import assert from "node:assert/strict";
import { unzipSync } from "../node_modules/three/examples/jsm/libs/fflate.module.js";
import { imageArchive } from "../src/io/sequence-zip.ts";

test("frame archiving produces a portable ZIP and the streamed writer produces identical bytes", async () => {
  const zip = imageArchive(),
    chunks = [];
  let closed = false;
  const stream = imageArchive({ write: (part) => chunks.push(part), close: () => (closed = true) });
  for (let i = 0; i < 14; i++) {
    const frame = new Blob([Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10, i)]);
    await zip.add(i, frame);
    await stream.add(i, frame);
  }
  assert.equal(await stream.finish(), null);
  assert.ok(closed);
  const bytes = new Uint8Array(await (await zip.finish()).arrayBuffer());
  assert.deepEqual(bytes, new Uint8Array(await new Blob(chunks).arrayBuffer()));
  const restored = unzipSync(bytes);
  assert.equal(Object.keys(restored).length, 14);
  assert.equal(restored["frame-0013.png"][8], 13);
});
test("a cancelled animation never commits a partially written archive", async () => {
  const calls = [];
  const w = imageArchive({
    write: () => calls.push("write"),
    close: () => calls.push("close"),
    abort: () => calls.push("abort"),
  });
  await w.add(0, new Blob(["pixel"]));
  await w.abort();
  await assert.rejects(w.finish());
  assert.deepEqual(calls, ["write", "write", "abort"]);
});
