// Small synthetic models with asymmetries that reveal changed axes, lost
// references, lighting conventions or different animation interpolation.
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { encodeSceneVox } from "../../src/io/vox-scene.ts";
import { initialData, objectNode } from "../../src/scene/graph.ts";
import { VoxelDocument } from "../../src/model/document.ts";
import { VoxelVolume } from "../../src/model/volume.ts";
import { rotate, mirror } from "../../src/scene/transform.ts";
import { OrbitCamera } from "../../src/view/camera.ts";
import { sunFromVox, exposureFromVox } from "../../src/model/vox-units.ts";

export function linked() {
  const v = new VoxelVolume([4, 4, 6]);
  v.set(0, 0, 0, 1);
  v.set(3, 3, 4, 2);
  v.set(2, 3, 5, 255);
  const data = initialData(new VoxelDocument(v));
  data.timeline = { start: 0, end: 33, interpolate: true, fps: 12, loop: true };
  data.layers = [
    { id: 0, visible: true, locked: false, name: "Plinths", color: 0xec8363 },
    { id: 3, visible: true, locked: false, name: "Houses", color: 0x42d7bf },
  ];
  data.nodes = [];
  for (const [i, x] of [-12, 12].entries()) {
    const id = "cluster" + i;
    const parent = objectNode(id, null, 3, "Unit" + i, [x, 0, 3]);
    parent.groupRef = "houses";
    parent.r = rotate(2, i);
    const a = objectNode("a" + i, "m1", 0, "North", [6, 4, 0], id);
    a.keys = [
      { frame: 3, t: [1, 1, 0], r: rotate(1) },
      { frame: 12, t: [-2, 4, 7], r: mirror(0) },
    ];
    a.loopTransform = true;
    const b = objectNode("b" + i, "m1", 0, "South", [-4, 0, 2], id);
    data.nodes.push(parent, a, b);
  }
  data.nodes.push(objectNode("solo", "m1", 3, "Marker", [0, 18, 0]));
  const camera = new OrbitCamera([48, 48, 48]);
  camera.target = [0, 2, 6];
  data.cameras = { 0: camera.snapshot() };
  return data;
}
export function boxes() {
  const data = initialData(new VoxelDocument());
  data.layers = [
    { id: 0, name: "Sides", color: 0x5adbb8, visible: true, locked: false },
    { id: 1, name: "Middle", color: 0xffb157, visible: true, locked: false },
  ];
  data.models.clear();
  data.nodes = [];
  for (const [i, x] of [-13, 0, 13].entries()) {
    const volume = new VoxelVolume([8, 8, 8]);
    for (let a = 0; a < 8; a++)
      for (let b = 0; b < 8; b++) for (let z = 0; z < 8; z++) volume.set(a, b, z, [22, 81, 140][i]);
    data.models.set("m" + i, new VoxelDocument(volume, data.palette));
    data.nodes.push(objectNode("o" + i, "m" + i, i % 2, ["West", "Centre", "East"][i], [x, 0, 4]));
  }
  const camera = new OrbitCamera([32, 32, 32]);
  camera.setView("front");
  camera.target = [0, 0, 4];
  camera.zoom = 1 / 0.68;
  camera.fitByHeight = true;
  data.cameras = { 0: camera.snapshot() };
  return data;
}
export function rod() {
  const v = new VoxelVolume([6, 6, 16]);
  for (let z = 0; z < 16; z++)
    for (let x = 0; x < 6; x++) for (let y = 0; y < 6; y++) v.set(x, y, z, 1);
  const doc = new VoxelDocument(v);
  doc.palette[1] = 0xff0000;
  const data = initialData(doc, "Rod");
  const camera = new OrbitCamera([64, 64, 64]);
  camera.setView("top");
  camera.target = [0, 0, 0];
  camera.zoom = 1 / 0.68;
  data.cameras = { 0: camera.snapshot() };
  data.render = {
    sunPitch: 45,
    sunYaw: -90,
    sunColor: 0xffffff,
    sunPower: sunFromVox(0.25),
    sunSize: 0,
    sky: "uniform",
    skyPower: 0.12,
    skyColor: 0xffffff,
    ground: true,
    groundColor: 0xaaaaaa,
    antiAlias: false,
    exposure: 0,
    tone: "linear",
    denoise: 0,
    colorProfile: "power",
  };
  return data;
}
export function ramp() {
  const data = rod(),
    v = new VoxelVolume([32, 32, 2]);
  for (let i = 0; i < 16; i++) {
    data.palette[1 + i] = i * 17 * 0x010101;
    for (let x = 2 * i; x < 2 * i + 2; x++) for (let y = 0; y < 32; y++) v.set(x, y, 0, 1 + i);
  }
  data.models.set("m1", new VoxelDocument(v, data.palette));
  data.nodes[0].t = [0, 0, 1];
  data.cameras[0].zoom = 2 / 0.68;
  data.render = {
    ...data.render,
    sun: false,
    skyPower: 1,
    tone: "aces",
    exposure: exposureFromVox(1, "aces"),
  };
  return data;
}
export function flat() {
  const data = ramp(),
    v = new VoxelVolume([64, 64, 2]);
  data.palette[1] = 0xcccccc;
  for (let x = 0; x < 64; x++) for (let y = 0; y < 64; y++) v.set(x, y, 0, 1);
  data.models.set("m1", new VoxelDocument(v, data.palette));
  data.render = { ...data.render, gamma: 1, exposure: 0, tone: "linear", vignette: 0.5 };
  return data;
}

if (process.argv[1] && import.meta.url === new URL("file://" + process.argv[1]).href) {
  const dir = process.argv[2];
  if (!dir) throw Error("Pass a temporary folder for the controls.");
  mkdirSync(dir, { recursive: true });
  for (const [name, source] of Object.entries({
    Linked: linked,
    Rod: rod,
    Ramp: ramp,
    Flat: flat,
    Boxes: boxes,
  }))
    writeFileSync(join(dir, name + ".vox"), encodeSceneVox(source(), { bake: true }));
}
