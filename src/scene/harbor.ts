import { VoxelDocument, type CameraSnapshot } from "../model/document.ts";
import { VoxelVolume, type Vec3 } from "../model/volume.ts";
import { extent, occupiedBounds } from "../editor/region.ts";
import { initialData, objectNode, type SceneNode } from "./graph.ts";
import { add, sub, pivot } from "./transform.ts";

// Turn the lighthouse drawing into a world with independent objects,
// a moving boat and two birds sharing three wing poses.
export function harbor(source: VoxelDocument, base: CameraSnapshot) {
  const { palette } = source;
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
  const addModel = (
    id: string,
    name: string,
    volume: VoxelVolume,
    at: Vec3,
    layer: number,
    parent: string | null,
  ) => {
    const doc = new VoxelDocument(volume, palette);
    doc.layers[0].name = name;
    data.models.set(id, doc);
    const node = objectNode("n-" + id, id, layer, name, at, parent);
    data.nodes.push(node);
    return node;
  };
  const part = (
    index: number,
    id: string,
    name: string,
    layer: number,
    parent: string | null,
    include: (x: number, y: number, z: number) => boolean = () => true,
  ) => {
    const v = source.layers[index].volume;
    const filtered = new VoxelVolume(v.size);
    v.forEach((x, y, z, c) => {
      if (include(x, y, z)) filtered.set(x, y, z, c);
    });
    const box = occupiedBounds([filtered]);
    if (!box) throw Error("Нет вокселей для объекта «" + name + "».");
    const size = extent(box),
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
  const key = (node: SceneNode, frame: number, t: Vec3) => ({ frame, t, r: node.r });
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
  const camera: CameraSnapshot = { ...base, target: [0, 0, 25], zoom: 1.04 };
  data.cameras = {
    0: camera,
    1: { ...camera, projection: "perspective", yaw: -0.62, pitch: 0.36, fov: 26 },
  };
  return data;
}
