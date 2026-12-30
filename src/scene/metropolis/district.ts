import { kit } from "../../model/examples/kit.ts";
import { artistPalette } from "../../model/palette.ts";
import type { Material, Materials } from "../../model/materials.ts";
import type { VoxelDocument } from "../../model/document.ts";
import type { Point, Vec3 } from "../../model/volume.ts";
import { objectNode, type SceneData } from "../graph.ts";
import { add, linear, pivot, rotate, sub } from "../transform.ts";

export type Builder = ReturnType<typeof kit>;
export type District = ReturnType<typeof district>;
type Site = { key: string; layer: number; at: Vec3 };
type Part = { id: string; name: string; size: Point };

// Coordinates are measured from the south-west quay. The scene origin is
// at the centre of the map, on the bottom of the locks.
const origin: Point = [512, 512, 0];
const zones = [
  ["Каналы и причалы", 0x00a6c0],
  ["Жилые кварталы", 0xa691e1],
  ["Деловой центр", 0x7788bd],
  ["Башня «Меридиан»", 0xffb958],
  ["Виадуки и мосты", 0x46d4ce],
  ["Неон и вывески", 0xff4b78],
  ["Движение", 0xff7938],
] as const;

export function district() {
  const palette = artistPalette();
  const materials: Materials = {};
  let index = 0;
  function ink(rgb: number, material?: Material) {
    if (++index > 255) throw Error("Слишком много цветов города.");
    palette[index] = rgb;
    if (material) materials[index] = material;
    return index;
  }
  const steel = (rgb: number, m = 0.42) =>
    ink(rgb, { type: "metal", metalness: m, roughness: 0.39, specular: 0.36 });
  const lamp = (rgb: number, emission: number) => ink(rgb, { type: "emit", emission });
  const c = {
    red: steel(0xf54d37, 0.18),
    flame: ink(0xff8442),
    rust: ink(0xb53835),
    maroon: ink(0x64293f),
    amber: lamp(0xffa343, 2.8),
    cream: lamp(0xffe2a5, 2.1),
    cyan: lamp(0x4edcee, 3.15),
    rose: lamp(0xff4266, 3.2),
    blue: lamp(0x467dff, 3.5),
    pearl: lamp(0xd8faff, 3.8),
    violet: lamp(0xa16aff, 2.9),
    signal: lamp(0xff3e35, 7.5),
    gold: steel(0xf3b353),
    oldGold: steel(0x975244),
    chalk: steel(0xffefd9, 0.09),
    bone: steel(0xaabfd0, 0.19),
    shell: steel(0x718ba6, 0.34),
    zinc: steel(0x486587, 0.5),
    gun: steel(0x2c3f63, 0.42),
    navy: ink(0x192944),
    black: ink(0x0d172f),
    seal: ink(0x445678),
    copper: steel(0xd87238),
    mall: ink(0x6563a4),
    lilac: ink(0x9988c7),
    indigo: ink(0x393371),
    plum: ink(0x281e47),
    marine: steel(0x0e5665, 0.4),
    teal: steel(0x1f8594, 0.35),
    jade: ink(0x44b6ab),
    mint: ink(0x80e0cf),
    petrol: steel(0x10324e, 0.61),
    water: ink(0x136f94, { type: "metal", metalness: 0.1, roughness: 0.12, specular: 0.54 }),
    wave: steel(0x217b93, 0.14),
    wake: ink(0x63bac1),
    river: steel(0x134661, 0.1),
    darkPane: steel(0x17254f, 0.57),
    midPane: steel(0x223968, 0.46),
    skyPane: steel(0x365482, 0.5),
    litGold: lamp(0xffbd68, 1.45),
    litTint: lamp(0x4dc8ff, 1.22),
    litPink: lamp(0xf374b2, 1.5),
    litWhite: lamp(0xf9edbb, 1.65),
    asphalt: ink(0x242c49),
    road: ink(0x3e4666),
    concrete: ink(0x76799c),
    pavement: ink(0x535b7c),
    graphite: ink(0x1d2440),
    leaf: ink(0x146c6f),
    shade: ink(0x184656),
    bud: ink(0x42a182),
    magenta: ink(0xe64075),
    poppy: ink(0xff7e87),
  };
  const scene: SceneData = {
    palette,
    materials,
    cameras: {},
    notes: ["Огни и эмаль", "Сталь и патина", "Каналы и стекло", "Парковые аллеи"],
    nodes: [],
    models: new Map<string, VoxelDocument>(),
    layers: zones.map(([name, color], id) => ({ id, name, color, visible: true, locked: false })),
    timeline: { start: 0, end: 239, fps: 24, interpolate: true, loop: true },
    render: {
      sunColor: 0xffd4b0,
      sunYaw: -135,
      sunPitch: 39,
      sunPower: 2.7,
      sunSize: 7,
      skyColor: 0x9ab1fa,
      horizon: 0xe59dba,
      skyPower: 1.27,
      exposure: -0.63,
      contrast: 1.02,
      saturation: 0.96,
      groundColor: 0x273246,
      groundGloss: 0.2,
      groundRoughness: 0.24,
      fog: 0.000085,
      fogColor: 0x839bda,
      fogPhase: 0.32,
      vignette: 0.2,
      denoise: 0.83,
      bloom: 0.2,
      threshold: 1.13,
      radius: 9,
      samples: 48,
      bounces: 5,
      scale: 0.75,
    },
  };
  function model(id: string, name: string, size: Point, build: (parts: Builder) => void): Part {
    if (scene.models.has(id)) throw Error("Повтор модели " + name);
    const builder = kit(size, name, 11 + scene.models.size);
    builder.doc.palette = palette;
    build(builder);
    scene.models.set(id, builder.doc);
    return { id, name, size };
  }
  function zone(key: string, name: string, layer: number, at: Vec3): Site {
    scene.nodes.push(objectNode(key, null, layer, name, sub(at, origin)));
    return { key, layer, at };
  }
  let serial = 0;
  function place(
    site: Site,
    part: Part,
    x: number,
    y: number,
    z: number,
    facing = 0,
    title = part.name,
  ) {
    const t = sub([x, y, z + (part.size[2] >> 1)], site.at);
    const node = objectNode("city-" + ++serial, part.id, site.layer, title, t, site.key);
    node.r = rotate(2, facing);
    scene.nodes.push(node);
    return node;
  }
  // Repetition about the corner, never a reflection, so the handedness
  // of staircases, diagonal braces and the continuous ring is preserved.
  function quadrant(site: Site, part: Part, x: number, y: number, z: number) {
    for (let i = 0; i < 4; i++) {
      const [a, b] = add([x, y, z], linear(rotate(2, i), pivot(part.size)));
      place(site, part, a, b, z, i);
    }
  }
  return { c, scene, model, place, zone, quadrant };
}

// Run the same detail along the four façades of a square building.
// u measures a distance along each side, v measures recess depth.
export function facade(b: Builder, w: number) {
  return (u: number, v: number, z: number, length: number, depth: number, h: number, color: number) => {
    b.box(u, v, z, length, depth, h, color);
    b.box(w - v - depth, u, z, depth, length, h, color);
    b.box(w - u - length, w - v - depth, z, length, depth, h, color);
    b.box(v, w - u - length, z, depth, length, h, color);
  };
}
