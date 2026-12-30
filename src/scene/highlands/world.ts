import type { VoxelDocument } from "../../model/document.ts";
import { kit } from "../../model/examples/kit.ts";
import type { Point } from "../../model/volume.ts";
import { artistPalette } from "../../model/palette.ts";
import type { Material, Materials } from "../../model/materials.ts";
import { defaultTimeline } from "../frames.ts";
import { objectNode, type SceneData } from "../graph.ts";
import { rotate } from "../transform.ts";

export type Sculpt = ReturnType<typeof kit>;
export type Part = { id: string; name: string; size: Point };

function pigments(palette: Uint32Array, materials: Materials) {
  let index = 0;
  function ink(rgb: number, material?: Material) {
    palette[++index] = rgb;
    if (material) materials[index] = material;
    return index;
  }
  const metal = (rgb: number, metalness = 0.38, roughness = 0.35) =>
    ink(rgb, { type: "metal", metalness, roughness });
  const sheen = (rgb: number) => metal(rgb, 0.07, 0.29);
  const light = (rgb: number, power: number) => ink(rgb, { type: "emit", emission: power });
  const hues = (...rgb: number[]) => rgb.map((n) => ink(n));
  return {
    // Facades in warm limestone, deep turquoise glazed tiles and gilding.
    limestone: ink(0xf5deae),
    white: ink(0xfff5d5),
    plaster: ink(0xffebc4),
    buff: ink(0xd8b77f),
    rust: ink(0xad8353),
    ochre: ink(0x906342),
    iron: metal(0x353640),
    night: ink(0x172e38),
    cyan: metal(0x66cec1),
    teal: metal(0x279f9a),
    patina: metal(0x207878),
    shade: metal(0x195362),
    deep: metal(0x123844),
    gold: metal(0xffba35, 0.66),
    bronze: metal(0xce731d, 0.5),
    gilt: metal(0xffe68a, 0.52),
    // Roofs, wood, pennants and windows.
    orange: ink(0xe95d2a),
    clay: ink(0xc24423),
    brick: ink(0x963527),
    apricot: ink(0xff8a36),
    red: ink(0xd62829),
    scarlet: ink(0xff4a26),
    burgundy: ink(0x852832),
    canvas: ink(0xffefbc),
    oak: ink(0xac6140),
    elm: ink(0x7d4030),
    wood: ink(0x452c2b),
    deck: ink(0xcf8860),
    amber: light(0xffab30, 2.7),
    glow: light(0xffe5a8, 2.0),
    glass: metal(0x21485b, 0.48, 0.19),
    sky: ink(0x5096a1),
    // Rock and foliage. Neighbouring tints are intentional for ramps.
    rock: hues(0x1e2d38, 0x2d414b, 0x3d535d, 0x516774, 0x677e86, 0x8b9c9a, 0xbdbaa7, 0xe5d8b1),
    moss: hues(0x164638, 0x236249, 0x438243, 0x68a747, 0x94bf51, 0xbcd656, 0xdfeb80, 0x78997a),
    forest: hues(0x0e3933, 0x155449, 0x1c7654, 0x22995a, 0x43ac58, 0x7bc561),
    autumn: hues(0x9c3f1c, 0xc95816, 0xe2821d, 0xf8ad24, 0xffdd4b),
    paving: hues(0x9c8b72, 0xbeb198, 0xddd0ae, 0xf2e0b7, 0xffefc9),
    // Tidal flats, falls, spray, painted wakes.
    abyss: ink(0x072942),
    marine: sheen(0x0e526f),
    bay: sheen(0x126d81),
    lagoon: sheen(0x15858e),
    pool: sheen(0x1fa19e),
    shallows: sheen(0x42b7a5),
    reef: sheen(0x8cdab9),
    ice: sheen(0xc3ede1),
    spout: hues(0x2086a3, 0x2eacc5, 0x52cfda, 0x85e2e5, 0xb6faf2, 0xe9ffff),
    foam: ink(0xf7fffd),
    cloud: ink(0xeffbff),
    vapour: ink(0xfff2d0, { type: "media", medium: "scatter", density: 0.037, phase: 0.15 }),
  };
}

export type Tints = ReturnType<typeof pigments>;
const tiers = [
  ["Лазурное море", 0x16879a],
  ["Базальт", 0x677e86],
  ["Сады и тропы", 0x75ab4d],
  ["Водопады", 0x58dce2],
  ["Предместья", 0xd65b32],
  ["Мосты", 0xe9c591],
  ["Акрополь", 0x29aca4],
  ["Нижний порт", 0xffc26a],
  ["Воздушный флот", 0xf04d37],
  ["Облака", 0xffefd1],
] as const;

// Local coordinates for modelling are measured from the middle of the
// footprint and the underside of a part. The world origin is at sea level.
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
      "Известняк, бирюза и золото",
      "Кровля, дерево и фонари",
      "Камень и мох",
      "Кроны и мощение",
      "Залив и каскады",
      "Облака",
    ],
  };
  const c = pigments(data.palette, data.materials);
  function part(id: string, name: string, size: Point, sculpt: (s: Sculpt, c: Tints) => void): Part {
    if (data.models.has(id)) throw Error("Повтор модели " + id);
    const s = kit(size, name, 1 + data.models.size * 97);
    s.doc.palette = data.palette;
    s.doc.materials = data.materials;
    sculpt(s, c);
    data.models.set(id, s.doc);
    return { id, name, size };
  }
  function group(id: string, name: string, layer: number) {
    const parent = objectNode(id, null, layer, name, [-512, -512, 0]);
    data.nodes.push(parent);
    return (model: Part, x: number, y: number, z: number, turn = 0, tag = model.name) => {
      const node = objectNode(
        "hi-" + data.nodes.length,
        model.id,
        layer,
        tag,
        [x, y, z + Math.floor(model.size[2] / 2)],
        parent.id,
      );
      node.r = rotate(2, turn);
      data.nodes.push(node);
      return node;
    };
  }
  return { data, c, part, group };
}
export type Atlas = ReturnType<typeof buildWorld>;
export const tau = 2 * Math.PI;
