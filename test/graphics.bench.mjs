// node --expose-gc test/graphics.bench.mjs [sparse128 dense256 world ...]
import { arch, cpus, platform } from "node:os";
import { TiledMesh, voxelMaterial, updatePalette } from "../src/view/mesh.ts";
import { SceneMeshes } from "../src/view/world.ts";
import { Guides } from "../src/view/guides.ts";
import { fixture, names, width, height, buffers, summary, round } from "./graphics.fixtures.mjs";

function memory() {
  global.gc?.();
  global.gc?.();
  const { heapUsed, arrayBuffers } = process.memoryUsage();
  return (heapUsed + arrayBuffers) / 1024 ** 2;
}
function measure(name) {
  const start = memory();
  const { scene, project, session, camera, action } = fixture(name);
  const model = scene ? new SceneMeshes() : new TiledMesh(voxelMaterial());
  const guides = new Guides();
  const options = { frame: true, shadow: true, ao: true };
  const setup = memory();
  function draw(hover) {
    if (scene) model.updateProject(project, options);
    else {
      model.updateDocument(session.doc);
      updatePalette(model.material, session.doc.palette, options);
      guides.update(session, hover, "paint", 24, options);
    }
    camera.update(width, height);
    model.updateMatrixWorld();
    guides.updateMatrixWorld();
  }
  const t0 = performance.now();
  draw(null);
  const first = round(performance.now() - t0);
  const meshMiB = round(memory() - setup);
  const result = {
    name,
    first,
    modelMiB: round(setup - start),
    meshMiB,
    ...buffers(scene ? model.sources.values() : [model, guides.highlight]),
  };
  for (const kind of ["hover", "rotate", "edit", "shape"]) {
    const elapsed = [];
    for (let i = 0; i < 136; i++) {
      const t = performance.now();
      draw(action(kind, i));
      if (i >= 8) elapsed.push(performance.now() - t);
    }
    result[kind] = summary(elapsed);
  }
  model.dispose();
  return result;
}
console.log(
  JSON.stringify({
    cpu: cpus()[0].model,
    os: platform(),
    arch: arch(),
    node: process.version,
    gc: !!global.gc,
    unit: "ms",
    runs: 128,
    warmup: 8,
  }),
);
for (const name of process.argv.length > 2 ? process.argv.slice(2) : names)
  console.log(JSON.stringify(measure(name)));
