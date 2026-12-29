import { mkdir, writeFile } from "node:fs/promises";
import { beacon, beaconView, beaconColor } from "../src/model/beacon.ts";
import { VoxelDocument } from "../src/model/document.ts";
import { VoxelVolume } from "../src/model/volume.ts";
import { OrbitCamera } from "../src/view/camera.ts";
import { initialData, objectNode, evaluateGraph } from "../src/scene/graph.ts";
import { add, sub, pivot, transformedCells } from "../src/scene/transform.ts";
import { extent, occupiedBounds } from "../src/editor/region.ts";
import { encodeWorkspace } from "../src/io/project.ts";
import { encodeVox } from "../src/io/vox.ts";
import { encodeSceneVox } from "../src/io/vox-scene.ts";
import { flatten } from "../src/scene/volume.ts";
import assert from "node:assert/strict";

const write = (name, bytes) => writeFile(new URL("../out/" + name, import.meta.url), bytes);
const source = beacon();
const { palette } = source;
const camera = new OrbitCamera(source.size);
Object.assign(camera, beaconView());
const sunset = {
  ...source.render,
  sunPitch: 32,
  sunYaw: -128,
  sunPower: 2.1,
  sunSize: 6,
  sunColor: 0xffd69e,
  skyColor: 0x96bfff,
  skyPower: 0.62,
  horizon: 0xffe5cc,
  groundColor: 0x647890,
  groundRoughness: 0.48,
  groundGloss: 0.05,
  exposure: -0.76,
  contrast: 1.04,
  vignette: 0.18,
  saturation: 0.99,
  denoise: 0.58,
  bloom: 0.14,
  threshold: 1.6,
  samples: 128,
};
function scene() {
  const data = initialData(source);
  data.nodes = [];
  data.models.clear();
  data.layers = ["Остров", "Маяк", "Суда", "Чайки"].map((name, id) => ({
    name,
    id,
    locked: false,
    visible: true,
    color: [0x58c9be, 0xff7c58, 0xf2b858, 0x85caff][id],
  }));
  data.nodes.push(
    objectNode("n-coast", null, 0, "Бухта"),
    objectNode("tower-group", null, 1, "Смотритель"),
  );
  const addModel = (id, name, volume, at, layer, parent) => {
    const doc = new VoxelDocument(volume, palette);
    doc.layers[0].name = name;
    data.models.set(id, doc);
    const node = objectNode("n-" + id, id, layer, name, at, parent);
    data.nodes.push(node);
    return node;
  };
  const part = (index, id, name, layer, parent, include = () => true) => {
    const v = source.layers[index].volume;
    const filtered = new VoxelVolume(v.size);
    v.forEach((x, y, z, c) => {
      if (include(x, y, z)) filtered.set(x, y, z, c);
    });
    const box = occupiedBounds([filtered]),
      size = extent(box),
      copy = new VoxelVolume(size);
    filtered.forEach((x, y, z, c) => copy.set(...sub([x, y, z], box.min), c));
    return addModel(id, name, copy, sub(add(box.min, pivot(size)), [36, 36, 0]), layer, parent);
  };
  part(0, "water", "Вода", 0, "n-coast");
  part(1, "rock", "Гранит", 0, "n-coast");
  part(2, "spruce", "Сосновый лес", 0, "n-coast");
  part(3, "cabin", "Дом смотрителя", 0, "n-coast");
  part(4, "dock", "Причал", 0, "n-coast", (x) => x < 44);
  const boat = part(4, "boat", "Парусник", 2, null, (x) => x >= 44);
  part(5, "tower", "Башня", 1, "tower-group");
  part(6, "lantern", "Фонарь", 1, "tower-group");
  const base = evaluateGraph(data),
    visible = flatten(base.visible, base.box);
  assert.equal(visible.count, source.visibleVolume.count);
  source.visibleVolume.forEach((x, y, z, c) => assert.equal(visible.get(x - 4, y - 6, z), c));
  const key = (node, frame, t) => ({ frame, t, r: node.r });
  for (let i = 0; i <= 12; i++) {
    const phase = (i * Math.PI) / 6;
    boat.keys.push(key(boat, i * 16, add(boat.t, [Math.round(3 * Math.sin(phase)), -1, 0])));
  }
  // Three independent wing poses are shared by two birds with offset beats.
  for (let f = 0; f < 3; f++) {
    const v = new VoxelVolume([7, 3, 5]);
    v.set(3, 0, 2, 55);
    v.set(3, 1, 2, 1);
    v.set(3, 2, 2, 2);
    for (const sign of [-1, 1])
      for (let i = 1; i <= 3; i++)
        v.set(3 + i * sign, 1, 2 + Math.round((f - 1) * i * 0.65), i === 3 ? 255 : 1);
    data.models.set("wing-" + f, new VoxelDocument(v, palette));
  }
  for (let i = 0; i < 2; i++) {
    const bird = objectNode("bird-" + i, "wing-1", 3, "Чайка " + (i + 1), [11, 3, 42 + i * 7]);
    for (let j = 0; j <= 12; j++) {
      const phase = (j * Math.PI) / 6 + i * 0.8;
      bird.keys.push(
        key(bird, j * 16, [
          15 + Math.round(10 * Math.cos(phase)),
          6 + Math.round(15 * Math.sin(phase)),
          42 + i * 7 + Math.round(3 * Math.sin(2 * phase)),
        ]),
      );
    }
    bird.shapes = [0, 1, 2, 1].map((v, j) => ({ frame: 4 * j, model: "wing-" + (i ? 2 - v : v) }));
    bird.loopShape = true;
    data.nodes.push(bird);
  }
  data.timeline = { start: 0, end: 191, fps: 24, interpolate: true, loop: true };
  data.notes = [
    "Белая кладка",
    "Стены и кровля",
    "Медь",
    "Огни",
    "Дюны",
    "Трава",
    "Сосны",
    "Мелководье",
    "Океан",
  ];
  data.render = { ...sunset, width: 1080, height: 1080, sizeMode: "custom", samples: 64 };
  data.materials = { ...source.materials };
  data.materials[51] = { type: "emit", emission: 4.2 };
  camera.target = [0, 0, 25];
  camera.zoom = 1.04;
  data.cameras = {
    0: camera.snapshot(),
    1: { ...camera.snapshot(), projection: "perspective", yaw: -0.62, pitch: 0.36, fov: 26 },
  };
  return data;
}
await mkdir(new URL("../out/", import.meta.url), { recursive: true });
await write(
  "Beacon.vbox",
  encodeWorkspace(initialData(source, "Маяк"), {
    color: beaconColor,
    demo: true,
    camera: camera.snapshot(),
  }),
);
await write("Beacon.vox", encodeVox({ palette, volume: source.visibleVolume }));
const data = scene();
// Verify that the animated birds clear the roof and the hull stays on the
// surface for the whole loop, including interpolated positions.
const moving = new Set(["n-boat", "bird-0", "bird-1"]),
  fixed = new Set();
const packed = (x, y, z) => x + 256 * y + 65536 * z;
for (const it of evaluateGraph(data).items)
  if (!moving.has(it.node.id))
    transformedCells(it.doc.visibleVolume, it.matrix, (x, y, z) => fixed.add(packed(x, y, z)));
for (let frame = 0; frame <= data.timeline.end; frame++) {
  const dynamic = new Set();
  for (const it of evaluateGraph(data, frame).items)
    if (moving.has(it.node.id)) {
      transformedCells(it.doc.visibleVolume, it.matrix, (x, y, z) => {
        const cell = packed(x, y, z);
        assert.ok(
          !fixed.has(cell) && !dynamic.has(cell),
          it.node.name + " crosses another object at frame " + frame,
        );
        if (it.node.id === "n-boat" && z === 5) assert.ok(fixed.has(packed(x, y, z - 1)));
        dynamic.add(cell);
      });
    }
}
// Leave enough room for the world toolbar. Slot 1 retains the tighter
// square composition used by the still and the turntable.
await write(
  "Harbor.vbox",
  encodeWorkspace(data, {
    id: "n-boat",
    mode: "world",
    color: 51,
    camera: { ...camera.snapshot(), zoom: 0.94 },
  }),
);
await write("Harbor.vox", encodeSceneVox(data, { bake: true }));
await write("Harbor-24.vox", encodeSceneVox(data, { bake: true, portableFps: true }));
console.log(
  data.nodes.length,
  "scene nodes,",
  data.models.size,
  "models,",
  data.timeline.end + 1,
  "frames",
);
