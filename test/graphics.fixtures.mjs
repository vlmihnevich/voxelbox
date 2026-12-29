// Shared by the CPU harness and the real WebGL viewport in Chromium.
import { VoxelVolume } from "../src/model/volume.ts";
import { VoxelDocument } from "../src/model/document.ts";
import { beacon } from "../src/model/beacon.ts";
import { raycast } from "../src/model/raycast.ts";
import { Project } from "../src/scene/project.ts";
import { initialData, objectNode, pickObject } from "../src/scene/graph.ts";
import { OrbitCamera } from "../src/view/camera.ts";

export const names = [
  "demo",
  "sparse128",
  "dense128",
  "sparse256",
  "dense256",
  "mixed128",
  "mixed256",
  "world",
];
export const width = 512,
  height = 384;

function model(name) {
  if (name === "demo") return beacon();
  const match = /^(sparse|dense|mixed|selected|checker)([0-9]+)$/.exec(name);
  if (!match) throw Error("Unknown benchmark case: " + name);
  const side = Number(match[2]),
    volume = new VoxelVolume([side, side, side]);
  const step = name.startsWith("sparse") ? 16 : 1;
  const mixed = /^(mixed|selected)/.test(name),
    checker = name.startsWith("checker");
  for (let z = 0; z < side; z += step)
    for (let y = 0; y < side; y += step)
      for (let x = 0; x < side; x += step) {
        if (checker && (x + y + z) % 2) continue;
        if (mixed && (x & 7) === 4 && (y & 7) === 4 && (z & 7) === 4) continue;
        volume.set(x, y, z, mixed ? 1 + ((x + 3 * y + 7 * z) % 254) : 24);
      }
  return new VoxelDocument(volume);
}

function world() {
  const models = new Map(),
    nodes = [];
  for (let i = 0; i < 18; i++) {
    const volume = new VoxelVolume([32, 32, 32]);
    for (let x = 0; x < 32; x++)
      for (let y = 0; y < 32; y++) {
        const h = 1 + (((x >> 2) * i + (y >> 2) * 3 + i) % 32);
        for (let z = 0; z < h; z++) volume.set(x, y, z, 1 + ((i * 11 + (z >> 3)) % 254));
      }
    models.set("m" + i, new VoxelDocument(volume));
  }
  for (let i = 0; i < 144; i++)
    nodes.push(
      objectNode("n" + i, "m" + (i % 18), 0, "Block " + i, [
        36 * (i % 12),
        36 * Math.floor(i / 12),
        16,
      ]),
    );
  return new Project({ ...initialData(models.get("m0")), nodes, models });
}

export function fixture(name) {
  const scene = name === "world",
    project = scene ? world() : new Project(model(name));
  const { session } = project,
    { doc } = session;
  if (name.startsWith("selected"))
    session.selectBox(
      [0, 0, 0],
      doc.size.map((n) => n - 1),
    );
  const camera = new OrbitCamera(doc.size);
  if (scene) camera.reset(project.doc.size, project.graph.box);
  else camera.target = doc.size.map((n) => n * 0.5);
  if (name === "demo") {
    camera.target = [36, 36, 27];
    camera.zoom = 0.94;
  }
  const at = scene
    ? [16, 16, 31]
    : name === "demo"
      ? [32, 32, 65]
      : [doc.size[0] >> 1, doc.size[1] >> 1, doc.size[2] - 1];
  function action(kind, i) {
    if (kind === "hover") {
      const ray = camera.ray(width / 2 + (i % 24) - 12, height / 2, width, height);
      if (scene) pickObject(project.graph, ray);
      else return raycast(doc.visibleVolume, ray.origin, ray.direction)?.cell ?? [i % 16, 0, 0];
    }
    if (kind === "rotate") camera.orbit(3, 0);
    if (kind === "edit" || kind === "shape") {
      const index = kind === "shape" ? (doc.visibleVolume.get(...at) ? 0 : 39) : i % 2 ? 39 : 63;
      if (!session.write([[...at, index]]) || doc.visibleVolume.get(...at) !== index)
        throw new Error("No change at " + at);
    }
    return null;
  }
  return { name, scene, project, session, camera, action };
}

export function round(n) {
  return Number(n.toFixed(4));
}
export function summary(times) {
  times.sort((a, b) => a - b);
  return {
    median: round(times[Math.floor(times.length / 2)]),
    p95: round(times[Math.ceil(times.length * 0.95) - 1]),
  };
}
export function buffers(sources) {
  const seen = new Set();
  let bytes = 0,
    quads = 0,
    batches = 0;
  function add(array) {
    if (array && !seen.has(array.buffer)) {
      seen.add(array.buffer);
      bytes += array.buffer.byteLength;
    }
  }
  for (const source of sources) {
    for (const mesh of source.children) {
      const g = mesh.geometry;
      batches++;
      quads += ((g.index?.count ?? g.attributes.position.count) / 6) * (g.instanceCount ?? 1);
      add(g.index?.array);
      for (const attr of Object.values(g.attributes)) add(attr.array);
    }
    add(source.slices?.texture.image.data);
  }
  return { batches, quads, bufferMiB: round(bytes / 1024 ** 2) };
}
