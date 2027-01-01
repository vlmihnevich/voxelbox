import { VoxelDocument } from "../../model/document.ts";
import { kit } from "../../model/examples/kit.ts";
import type { Material, Materials } from "../../model/materials.ts";
import { artistPalette } from "../../model/palette.ts";
import { VoxelVolume, type Point, type Vec3 } from "../../model/volume.ts";
import { defaultTimeline } from "../frames.ts";
import { objectNode, type SceneData } from "../graph.ts";
import { rotate } from "../transform.ts";

export const EDGE = 2048;
export const HEIGHT = 1024;
export const SEA = 128;
export const tau = 2 * Math.PI;
const TILE = 256;

export type Sculpt = ReturnType<typeof kit>;
export type Part = { id: string; name: string; size: Point };

function pigments(palette: Uint32Array, materials: Materials) {
  let index = 0;
  function ink(rgb: number, material?: Material) {
    if (++index > 255) throw new RangeError("The arctic palette is full.");
    palette[index] = rgb;
    if (material) materials[index] = material;
    return index;
  }
  const hues = (...rgb: number[]) => rgb.map((n) => ink(n));
  const metal = (rgb: number, metalness = 0.4, roughness = 0.35) =>
    ink(rgb, { type: "metal", metalness, roughness });
  const light = (rgb: number, emission: number) => ink(rgb, { type: "emit", emission });
  const glass = (rgb: number, ior: number, density: number, transmission = 1, roughness = 0) =>
    ink(rgb, { type: "glass", ior, density, transmission, roughness });
  const mist = (rgb: number, density: number) =>
    ink(rgb, { type: "media", medium: "scatter", density, phase: 0.3 });
  const curtain = (rgb: number, emission: number) =>
    ink(rgb, { type: "media", medium: "emit", density: 0.075, emission });
  return {
    // Snow is never plain white: shade, wind and low sun tint every drift.
    snow: [
      hues(0xa9c4e6, 0xbfd6f0, 0xd3e5f8, 0xe8f3fd),
      hues(0xc6d8ea, 0xdce8f4, 0xedf4fa, 0xfcfdff),
      hues(0xbdbbe2, 0xd2cfee, 0xe3e0f6, 0xf3f0fc),
      hues(0xe3c3c4, 0xf0d5cf, 0xf8e4da, 0xfff2e8),
    ],
    // Compressed glacier ice, from the ash partings to the bubbly crust.
    ice: hues(0x17456f, 0x1f639a, 0x2f86bd, 0x4aa6d3, 0x73c2e2, 0xa2dbee, 0xc9ecf6),
    ash: hues(0x3c4c60, 0x5c7187),
    violetIce: hues(0x4c5fa8, 0x7488cb, 0xa3b0e2),
    slate: hues(0x232b3a, 0x323d50, 0x46536a, 0x607089),
    basalt: hues(0x2c2733, 0x3f3746, 0x56495a, 0x716076),
    rust: hues(0x54383a, 0x6f4a48, 0x8c645a, 0xab8573),
    lichen: hues(0x59663f, 0x87904d, 0xc7a13c),
    peat: hues(0x2f241f, 0x473429, 0x634937),
    clay: hues(0x6d6a72, 0x8b8488, 0xa8a09d),
    gravel: hues(0x4b4f5a, 0x6b7078, 0x90928f),
    seabed: hues(0x4b7690, 0x6496a2, 0x8fb5a8, 0xc3cfac),
    deep: hues(0x0d3c63, 0x12527a, 0x1a6b90, 0x2888a6, 0x46abb9),
    kelp: hues(0x3f4d1e, 0x6a6b23, 0x9a8b2c),
    coral: hues(0xd9485b, 0xf0805a, 0xf5c04a, 0x9a59b8),
    // One index fills the whole sea. A second tint would add an interface.
    water: glass(0x6cc3ea, 1.333, 0.0034),
    clearIce: glass(0xc4e8f6, 1.31, 0.006),
    blueIce: glass(0x6fc6ea, 1.31, 0.02, 0.72, 0.08),
    milkIce: glass(0xc3e8f5, 1.31, 0.03, 0.42, 0.2),
    pane: glass(0xe3f6f4, 1.5, 0.01),
    spring: glass(0x4fd8cf, 1.333, 0.05),
    pine: hues(0x16332f, 0x1f473a, 0x2f6048, 0x4a7a55),
    leaf: hues(0x3f8f3b, 0x74b843, 0xb5d957),
    bark: hues(0x3a2a26, 0x5a4032, 0x7c5a42),
    fur: hues(0x3a2418, 0x5a3822, 0x7c5030, 0xa06f42),
    pelt: hues(0xd9cfb6, 0xf0e8d2, 0xfffaec),
    husky: hues(0x3a404c, 0x79818f),
    whale: hues(0x34496a, 0x4a6788, 0x6b8caa, 0xe4eef0),
    seal: hues(0x4d4c55, 0x716e76, 0x8c5f4b),
    ivory: hues(0xd8c79c, 0xf6edcf),
    timber: hues(0x3c2c28, 0x5c4336, 0x80604a, 0xa98463),
    rune: hues(0x39424f, 0x4d5866, 0x67737f, 0x87929a),
    dark: ink(0x12161e),
    rubber: ink(0x22242a),
    iron: metal(0x3a4048),
    steel: metal(0x9aa5b0, 0.65),
    gold: metal(0xe6ad3c, 0.75),
    hull: hues(0xb3201f, 0xd8342a, 0x8a1718),
    paint: hues(0xf4f5f1, 0xd3dade, 0xf07b1d, 0xffc22e, 0x1f6fb5, 0x1e8e86),
    parka: hues(0xe0352f, 0xf39a1f, 0x2478c4, 0x7d3f9b, 0x2f9c63),
    face: ink(0xd99a74),
    mineral: hues(0xc9824a, 0xe8b56b, 0xf5dcae, 0x9d5b3f),
    lamp: light(0xffb45c, 5),
    ember: light(0xff6a22, 7),
    beacon: light(0xff3b30, 6),
    beam: light(0xe8fbff, 6),
    crystal: [light(0x39d5ff, 2.8), light(0x9a5bff, 3.4), light(0x4dffd2, 2.4)],
    geode: hues(0x23508f, 0x4c7fd0, 0x9cc4ff),
    plankton: light(0x4dffe0, 3),
    aurora: [
      curtain(0xc8ffd0, 2.2),
      curtain(0x7dffb0, 3.4),
      curtain(0x35f0a0, 2.6),
      curtain(0x27c9c4, 1.7),
      curtain(0x6b6cf0, 1.2),
      curtain(0xa045d8, 0.8),
    ],
    cloud: mist(0xf6f4ff, 0.07),
    belly: mist(0xd7dcf4, 0.07),
    steam: mist(0xffffff, 0.022),
    drift: mist(0xeef6ff, 0.012),
  };
}
export type Tints = ReturnType<typeof pigments>;

const tiers = [
  ["Ледник и горы", 0x8fd0ea],
  ["Море", 0x2f8fa8],
  ["Морской лёд", 0xc9ecf6],
  ["Морские обитатели", 0x42586f],
  ["Ледяная пещера", 0x8a6bff],
  ["Полярная станция", 0xf07b1d],
  ["Ледокол", 0xd8342a],
  ["Стойбище", 0xffb45c],
  ["Древний страж", 0x67737f],
  ["Леса и источники", 0x2f6048],
  ["Полярное сияние", 0x35f0a0],
  ["Снежные облака", 0xe3e0f6],
] as const;
export type Tier = (typeof tiers)[number][0];

// The world uses 0..2047 on the ground and 0..1023 above it. Its origin is
// centred under the slab like in the other world examples.
export function buildWorld() {
  const data: SceneData = {
    palette: artistPalette(),
    materials: {},
    cameras: {},
    render: {},
    timeline: defaultTimeline(),
    models: new Map<string, VoxelDocument>(),
    nodes: [],
    layers: tiers.map(([name, color], id) => ({ id, name, color, visible: true, locked: false })),
    notes: [
      "Снег и ледник",
      "Горные породы",
      "Вода и стекло",
      "Звери, дерево и металл",
      "Свет и сияние",
    ],
  };
  const c = pigments(data.palette, data.materials);
  const solids = new Map<string, Part>();
  let serial = 0;

  function part(id: string, name: string, size: Point, sculpt: (s: Sculpt, c: Tints) => void): Part {
    if (data.models.has(id)) throw Error("Duplicate model " + id);
    const s = kit(size, name, 1 + data.models.size * 97);
    s.doc.palette = data.palette;
    s.doc.materials = data.materials;
    sculpt(s, c);
    data.models.set(id, s.doc);
    return { id, name, size };
  }

  // Place models by the centre of their footprint and their lowest plane.
  function group(id: string, name: string, tier: Tier) {
    const layer = tiers.findIndex(([title]) => title === tier);
    const origin: Vec3 = [-EDGE / 2, -EDGE / 2, 0];
    const parent = objectNode(id, null, layer, name, origin);
    data.nodes.push(parent);
    return (model: Part, x: number, y: number, z: number, turn = 0, tag = model.name) => {
      const odd = turn % 2 !== 0;
      for (const [axis, center] of [x, y].entries()) {
        const half = model.size[odd ? 1 - axis : axis] / 2;
        if (center - half < 0 || center + half > EDGE)
          throw new RangeError(tag + " is outside the scene.");
      }
      const at: Vec3 = [Math.round(x), Math.round(y), Math.round(z) + Math.floor(model.size[2] / 2)];
      const node = objectNode("ar-" + ++serial, model.id, layer, tag, at, parent.id);
      node.r = rotate(2, turn);
      data.nodes.push(node);
      return node;
    };
  }

  // Solid glass and water repeat endlessly. Uniform blocks move from the
  // painted tiles into a few shared boxes, so the file stores them once.
  const boxes = [
    [64, 64, 32],
    [32, 32, 32],
    [32, 32, 16],
    [16, 16, 16],
    [16, 16, 8],
  ] as const;
  function share(tiles: Map<number, VoxelVolume>, name: string, place: ReturnType<typeof group>) {
    const uniform = new Map<number, number>();
    const blocks = new Map<number, { index: number; count: number }>();
    for (const [key, tile] of tiles) {
      const [x, y, z] = [(key & 7) * TILE, ((key >> 3) & 7) * TILE, (key >> 6) * TILE];
      tile.forEach((i, j, k, index) => {
        const at = ((x + i) >> 3) + 256 * (((y + j) >> 3) + 256 * ((z + k) >> 3));
        const block = blocks.get(at);
        if (!block) blocks.set(at, { index, count: 1 });
        else if (block.index === index) block.count++;
        else block.count = -1024;
      });
    }
    for (const [at, { index, count }] of blocks) if (count === 512) uniform.set(at, index);
    const order = [...uniform.keys()].sort((a, b) => a - b);
    for (const [w, d, h] of boxes)
      for (const at of order) {
        const index = uniform.get(at);
        const [x, y, z] = [at & 255, (at >> 8) & 255, at >> 16];
        if (!index || x % (w / 8) || y % (d / 8) || z % (h / 8)) continue;
        const cells: number[] = [];
        for (let k = 0; k < h / 8; k++)
          for (let j = 0; j < d / 8; j++)
            for (let i = 0; i < w / 8; i++) cells.push(at + i + 256 * (j + 256 * k));
        if (!cells.every((n) => uniform.get(n) === index)) continue;
        for (const n of cells) {
          uniform.delete(n);
          const [u, v, t] = [(n & 255) * 8, ((n >> 8) & 255) * 8, (n >> 16) * 8];
          const tile = tiles.get((u >> 8) + 8 * (v >> 8) + 64 * (t >> 8));
          if (tile)
            for (let i = 0; i < 512; i++)
              tile.set((u & 255) + (i & 7), (v & 255) + ((i >> 3) & 7), (t & 255) + (i >> 6), 0);
        }
        const id = ["solid", index, w, d, h].join("-");
        let model = solids.get(id);
        if (!model) {
          model = part(id, name, [w, d, h], ({ box }) => box(0, 0, 0, w, d, h, index));
          solids.set(id, model);
        }
        place(model, x * 8 + w / 2, y * 8 + d / 2, z * 8);
      }
  }

  // Long features cross the 256³ model limit. They are painted in world
  // space and split into aligned tiles, which the tracer copies whole.
  function canvas(id: string, name: string, tier: Tier) {
    const tiles = new Map<number, VoxelVolume>();
    function put(x: number, y: number, z: number, index: number) {
      x = Math.round(x);
      y = Math.round(y);
      z = Math.round(z);
      if (x < 0 || y < 0 || z < 0 || x >= EDGE || y >= EDGE || z >= HEIGHT) return;
      const key = (x >> 8) + 8 * (y >> 8) + 64 * (z >> 8);
      let tile = tiles.get(key);
      if (!tile) tiles.set(key, (tile = new VoxelVolume([TILE, TILE, TILE])));
      tile.set(x & 255, y & 255, z & 255, index);
    }
    function box(x: number, y: number, z: number, w: number, d: number, h: number, index: number) {
      for (let k = 0; k < h; k++)
        for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) put(x + i, y + j, z + k, index);
    }
    function finish(solid = "") {
      const place = group(id, name, tier);
      if (solid) share(tiles, solid, place);
      for (const [key, volume] of [...tiles].sort(([a], [b]) => a - b)) {
        if (!volume.count) continue;
        const i = key & 7,
          j = (key >> 3) & 7,
          k = key >> 6;
        const doc = new VoxelDocument(volume, data.palette);
        doc.materials = data.materials;
        const label = name + " " + (i + 1) + "·" + (j + 1) + "·" + (k + 1);
        doc.layers[0].name = name;
        const model = { id: id + "-" + key, name: label, size: volume.size };
        data.models.set(model.id, doc);
        place(model, i * TILE + TILE / 2, j * TILE + TILE / 2, k * TILE);
      }
    }
    return { put, box, finish };
  }
  return { data, c, part, group, canvas };
}
export type Arctic = ReturnType<typeof buildWorld>;
export type Canvas = ReturnType<Arctic["canvas"]>;
