import test from "node:test";
import assert from "node:assert/strict";
import { VoxelDocument, layer } from "../src/model/document.ts";
import { VoxelVolume } from "../src/model/volume.ts";
import { initialData, objectNode } from "../src/scene/graph.ts";
import { Project } from "../src/scene/project.ts";
import { encodeWorkspace } from "../src/io/project.ts";
import { restoreDocument } from "../src/io/document-transfer.ts";
import { captureWorkspace } from "../src/ui/document-save.ts";

function scene() {
  const volume = new VoxelVolume([41, 42, 43]);
  for (let z = 0; z < 43; z++)
    for (let y = 0; y < 42; y++) for (let x = 0; x < 41; x++) volume.set(x, y, z, x + 1);
  const doc = new VoxelDocument(volume);
  const sparse = new VoxelVolume(volume.size);
  for (let z = 42; z >= 0; z -= 3)
    for (let y = 0; y < 42; y++) for (let x = 0; x < 41; x += 3) sparse.set(x, y, z, 255);
  doc.layers.push({ ...layer("Скрытый", sparse), visible: false, locked: true });
  const data = initialData(doc);
  data.nodes.push(objectNode("n2", "m1", 0, "Ссылка"));
  data.nodes[0].keys.push({ frame: 5, t: [1, 2, 3], r: [1, 2, 3] });
  data.models.set("m2", new VoxelDocument(volume.clone()));
  data.nodes[0].shapes.push({ frame: 10, model: "m2" });
  const stamp = new VoxelVolume([2, 3, 4]);
  stamp.set(1, 2, 3, 255);
  data.patterns = [{ name: "Штамп", sourceId: "m1", doc: new VoxelDocument(stamp) }];
  data.environment = {
    name: "light.hdr",
    bytes: Uint8Array.from([
      ...new TextEncoder().encode("#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y 1 +X 1\n"),
      70,
      40,
      0,
      128,
    ]),
  };
  const project = new Project(data);
  project.session.selectLayer(doc.layers[0]);
  return project;
}

function worker(t, Worker) {
  const previous = globalThis.Worker;
  globalThis.Worker = Worker;
  t.after(() => {
    if (previous === undefined) delete globalThis.Worker;
    else globalThis.Worker = previous;
  });
}

test("save transfer captures exact grid8, xyzi, cells, shape keys, resources and view without detaching Undo", async (t) => {
  const project = scene(),
    view = { camera: { target: [2, 3, 4] }, frame: 2 };
  const original = encodeWorkspace(project.doc.snapshot(), view);
  assert.ok(project.session.write([[0, 0, 0, 9]]));
  const expected = encodeWorkspace(project.doc.snapshot(), view);
  let received = false,
    stopped = false;
  worker(
    t,
    class {
      postMessage(packet, transfer) {
        const clone = structuredClone(packet, { transfer });
        assert.ok(transfer.length && transfer.every((b) => b.byteLength === 0));
        received = true;
        restoreDocument(clone).then(({ data, view }) =>
          this.onmessage({ data: { bytes: encodeWorkspace(data, view) } }),
        );
      }
      terminate() {
        stopped = true;
      }
    },
  );
  const encode = captureWorkspace(project.doc.snapshot(), view);
  assert.ok(project.undo());
  assert.deepEqual(encodeWorkspace(project.doc.snapshot(), view), original);
  const pending = encode();
  assert.ok(project.redo());
  assert.deepEqual(encodeWorkspace(project.doc.snapshot(), view), expected);
  view.camera.target[0] = 20;
  project.doc.palette[9] = 555;
  project.doc.environment.bytes[0] = 1;
  project.doc.notes.push("Новая");
  project.state.nodes[0].keys[0].t[0] = 2;
  project.active.doc.layers[0].name = "Новый";
  project.active.doc.layers[1].volume.set(0, 0, 0, 0);
  project.state.patterns[0].doc.visibleVolume.set(1, 2, 3, 3);
  assert.deepEqual(await pending, expected);
  assert.ok(received && stopped);
  assert.equal(project.doc.environment.bytes[0], 1);
  assert.equal(project.doc.palette[9], 555);
  assert.ok(project.undo());
  assert.equal(project.active.doc.layers[0].volume.get(0, 0, 0), 1);
  assert.ok(project.redo());
  assert.equal(project.active.doc.layers[0].volume.get(0, 0, 0), 9);
});

test("small saves stay local, denied workers fall back to the captured edit, stamps count towards the budget before packing", async (t) => {
  let started = 0;
  worker(
    t,
    class {
      constructor() {
        started++;
        throw new DOMException("Запрещено", "SecurityError");
      }
    },
  );
  const small = initialData(new VoxelDocument());
  assert.deepEqual(captureWorkspace(small)(), encodeWorkspace(small));
  assert.equal(started, 0);
  const project = scene();
  const expected = encodeWorkspace(project.doc.snapshot());
  const encode = captureWorkspace(project.doc.snapshot());
  assert.ok(project.session.write([[1, 1, 1, 5]]));
  assert.deepEqual(await encode(), expected);
  assert.equal(started, 1);
  const data = initialData(new VoxelDocument());
  data.models.get("m1").layers = Array(16384).fill(data.models.get("m1").layers[0]);
  data.patterns = [{ name: "Штамп", doc: new VoxelDocument() }];
  assert.throws(() => captureWorkspace(data), /объём моделей/);
  assert.equal(started, 1);
});

test("a failed module load after transfer can still save the original COW snapshot", async (t) => {
  const project = scene();
  const expected = encodeWorkspace(project.doc.snapshot());
  let stopped = false;
  worker(
    t,
    class {
      postMessage(packet, transfer) {
        structuredClone(packet, { transfer });
        this.onerror(new Event("error"));
      }
      terminate() {
        stopped = true;
      }
    },
  );
  const encode = captureWorkspace(project.doc.snapshot());
  assert.ok(project.session.write([[0, 0, 0, 9]]));
  assert.deepEqual(await encode(), expected);
  assert.ok(stopped);
  assert.equal(project.active.doc.layers[0].volume.get(0, 0, 0), 9);
});
