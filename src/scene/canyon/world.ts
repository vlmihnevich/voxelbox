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
const TILE = 256;

export type Sculpt = ReturnType<typeof kit>;
export type Part = { id: string; name: string; size: Point };

function pigments(palette: Uint32Array, materials: Materials) {
  let index = 0;
  function ink(rgb: number, material?: Material) {
    if (++index > 255) throw new RangeError("Палитра заполнена.");
    palette[index] = rgb;
    if (material) materials[index] = material;
    return index;
  }
  const hues = (...rgb: number[]) => rgb.map((n) => ink(n));
  const metal = (rgb: number, metalness = 0.4, roughness = 0.35) =>
    ink(rgb, { type: "metal", metalness, roughness });
  const wet = (...rgb: number[]) => rgb.map((n) => metal(n, 0.08, 0.16));
  const light = (rgb: number, emission: number) => ink(rgb, { type: "emit", emission });
  const dust = (rgb: number, density: number) =>
    ink(rgb, { type: "media", medium: "scatter", density, phase: 0.25 });
  return {
    // Four tones per bed, from the shaded parting to the bleached ledge.
    schist: hues(0x35241f, 0x49312a, 0x604136, 0x7a5545),
    maroon: hues(0x64291d, 0x823825, 0x9c4a2f, 0xb5613d),
    shale: hues(0x6f6547, 0x897c57, 0xa3946a, 0xbdad80),
    redwall: hues(0x8d3f20, 0xa95028, 0xc26433, 0xd87d45),
    ledges: hues(0xa65a29, 0xc27234, 0xd98c45, 0xeba65e),
    cream: hues(0xc39c6d, 0xdbb988, 0xecd2a2, 0xf8e6c1),
    purple: hues(0x6f4038, 0x8a5244, 0xa56a55, 0xc08669),
    coral: hues(0xae5529, 0xca6c35, 0xe08748, 0xf0a563),
    pink: hues(0xb9774f, 0xd29262, 0xe6ad7c, 0xf3c797),
    white: hues(0xc9b391, 0xe0cfae, 0xf0e4c8, 0xfcf5e2),
    ochre: hues(0xa87328, 0xc68e36, 0xdda94b, 0xefc46c),
    limestone: hues(0x9f8a68, 0xbda582, 0xd5bf9b, 0xe8d8b8),
    mauve: hues(0x8a5b4c, 0xa67460, 0xc08f77, 0xd8ab91),
    vermilion: hues(0x98281b, 0xbc3820, 0xd84e2a, 0xec6e3e),
    apricot: hues(0xc06a34, 0xdb8746, 0xefa55e, 0xfbc583),
    caprock: hues(0x33272a, 0x4a3633, 0x654a40, 0x84624f),
    varnish: hues(0x4e2a1e, 0x673824, 0x7f482d),
    // Mineral sands. Neighbouring zones are dithered into each other.
    sands: [
      hues(0xc88a35, 0xdca247, 0xecba61, 0xf7d385),
      hues(0xc4702c, 0xda8638, 0xeb9f4e, 0xf6b96c),
      hues(0xb4552f, 0xcb6a3a, 0xde824d, 0xed9d68),
      hues(0xa75a4c, 0xc0705c, 0xd58a73, 0xe6a78e),
      hues(0x85596a, 0x9d6f7e, 0xb58996, 0xcca5ae),
      hues(0xd0b07c, 0xe2c696, 0xf0dbb3, 0xfaedd1),
      hues(0x8f8a5e, 0xa7a274, 0xbfba8d, 0xd6d1a8),
    ],
    rainbow: hues(
      0x7c3324,
      0xa64528,
      0xcb6230,
      0xe58a3e,
      0xf3b555,
      0xf8dfa8,
      0xd9b48c,
      0xb57d6e,
      0x8f5a62,
      0x5f7f78,
    ),
    salt: hues(0xdcd9d2, 0xf2f0ea, 0xb9a99d),
    gravel: hues(0x6f5a50, 0x937a69, 0xb79c84),
    river: wet(0x0c4f5e, 0x12707a, 0x1c928f, 0x3cb3a3, 0x7fd3bb),
    foam: ink(0xf3fffa),
    pool: wet(0x0b6e86, 0x15a0ac, 0x57d3c6),
    green: hues(0x24452c, 0x35633a, 0x4d8246, 0x75a252, 0xa6c065),
    sage: hues(0x5b6b4c, 0x7f8d63, 0xa8b083),
    straw: hues(0x9a7a3c, 0xc4a255, 0xe2c87c),
    bark: hues(0x3b2a24, 0x5b3f30, 0x7d5a40),
    bloom: hues(0xf0407c, 0xffd23f, 0xffffff),
    bone: hues(0xb7a88c, 0xdcd0b4, 0xf5eed9),
    adobe: hues(0x9c6440, 0xbc8050, 0xd79c67, 0xecba86),
    dark: ink(0x1c1518),
    timber: hues(0x4a2f22, 0x6d4530, 0x936043),
    iron: metal(0x34363c),
    steel: metal(0x8a8f96, 0.6),
    brass: metal(0xe2a336, 0.65),
    copper: metal(0x1f8a83, 0.35),
    cloth: hues(0xd8322f, 0xf08a24, 0xffcf3d, 0x1f9d97, 0x2b5fa8, 0x7c3f98, 0xfff3da),
    lamp: light(0xffb347, 5),
    ember: light(0xff5a1f, 7),
    crystal: [light(0x35e6d2, 1.6), light(0xb45cff, 1.6), light(0xff4fa3, 1.4)],
    geode: hues(0x3c2a5c, 0x7a55b0, 0xcfb2ff),
    glow: [light(0x2fffa0, 2.2), light(0x9dffd0, 4.5)],
    firefly: light(0xc8ff5a, 9),
    lagoon: wet(0x0b5a3c, 0x138a58, 0x2fc07e),
    fern: hues(0x1f3a26, 0x2f5630, 0x4c7a3a, 0x7ba44a),
    ruin: hues(0x7a4a3e, 0x9a6454, 0xb98270, 0xd6a592),
    olive: hues(0x3c4a2a, 0x56683a, 0x73864d),
    rubber: ink(0x211e1d),
    mist: dust(0x9dffcf, 0.012),
    lilac: dust(0xf3dbe4, 0.07),
    storm: dust(0xe8a06a, 0.03),
    haze: dust(0xf3c795, 0.017),
    cloud: dust(0xfff3e4, 0.07),
  };
}
export type Tints = ReturnType<typeof pigments>;

const tiers = [
  ["Каньон", 0xc7532f],
  ["Водопады и осыпи", 0x35b5b0],
  ["Подземный мир", 0x2fdc93],
  ["Растения", 0x6c9a4c],
  ["Камни", 0x9b7a63],
  ["Жилища в скалах", 0xe8bd80],
  ["Железная дорога", 0x6a4635],
  ["Караван и экспедиция", 0xffcf3d],
  ["Колосс и находки", 0xd79c67],
  ["Воздушные шары", 0xd8322f],
  ["Парящий песок", 0xf3c795],
  ["Пыльные облака", 0xd9b6dc],
] as const;
export type Tier = (typeof tiers)[number][0];

// World coordinates run from 0 to 2047 on the ground and to 1023 above it.
// The scene origin is centred under the canyon like the other examples.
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
    notes: ["Пласты каньона", "Минеральные пески", "Вода и зелень", "Дерево, ткань и металл", "Пыль"],
  };
  const c = pigments(data.palette, data.materials);
  const layerOf = (tier: Tier) => tiers.findIndex(([name]) => name === tier);
  let serial = 0;

  function part(id: string, name: string, size: Point, sculpt: (s: Sculpt, c: Tints) => void): Part {
    if (data.models.has(id)) throw Error("Повтор модели " + id);
    const s = kit(size, name, 1 + data.models.size * 97);
    s.doc.palette = data.palette;
    s.doc.materials = data.materials;
    sculpt(s, c);
    data.models.set(id, s.doc);
    return { id, name, size };
  }

  // Place models by the centre of their footprint and their lowest plane.
  function group(id: string, name: string, tier: Tier) {
    const layer = layerOf(tier);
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
      const node = objectNode("ca-" + ++serial, model.id, layer, tag, at, parent.id);
      node.r = rotate(2, turn);
      data.nodes.push(node);
      return node;
    };
  }

  // Long features cross the 256³ model limit. Paint them in world space
  // and split the result into aligned tiles, which the tracer copies whole.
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
    function line(a: Point, b: Point, index: number, thickness = 1) {
      const steps = Math.max(1, ...a.map((n, i) => Math.ceil(Math.abs(b[i] - n))));
      const r = (thickness - 1) / 2;
      for (let i = 0; i <= steps; i++) {
        const [x, y, z] = a.map((n, axis) => n + ((b[axis] - n) * i) / steps);
        if (thickness === 1) put(x, y, z, index);
        else box(x - r, y - r, z - r, thickness, thickness, thickness, index);
      }
    }
    function finish() {
      const place = group(id, name, tier);
      for (const [key, volume] of [...tiles].sort(([a], [b]) => a - b)) {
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
    return { put, box, line, finish };
  }
  return { data, c, part, group, canvas };
}
export type Desert = ReturnType<typeof buildWorld>;
export type Canvas = ReturnType<Desert["canvas"]>;
export const tau = 2 * Math.PI;
