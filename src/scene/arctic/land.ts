import { clamp, coarseField, hash, inset, noise, smooth } from "../canyon/noise.ts";
import { EDGE, SEA, type Canvas, type Tints } from "./world.ts";

// The slab is cut along block boundaries. Its two near faces open the sea.
export const RIGHT = 1704;
export const GLACIER_FRONT = 120;
const outline = [
  [224, 0],
  [RIGHT, 0],
  [RIGHT, 856],
  [1448, 1200],
  [1040, 1296],
  [576, 1296],
  [224, 1032],
] as const;

export const BED = 24;
export const CAVE_FLOOR = 40;
export const SHALLOW = SEA - 7;
// A box of clear ice in the glacier's cut face, with a mammoth inside.
export const showcase = { x: 712, y: GLACIER_FRONT, z: 72, w: 192, d: 64, h: 128 };
export const lake = { x: 1158, y: 890, rx: 118, ry: 88, level: 208 };
export const station = { x: 1500, y: 730, level: 200 };
export const plinth = { x: 656, y: 860, level: 336 };

const caves = [
  { x: 464, y: 118, z: 96, rx: 200, ry: 208, rz: 116 },
  { x: 370, y: 262, z: 88, rx: 112, ry: 116, rz: 94 },
  { x: 575, y: 244, z: 90, rx: 100, ry: 118, rz: 84 },
] as const;
// Sunlight falls into the cave through this break in the roof.
export const shaft = { x: 452, y: 262, r: 34 };

const peaks = [
  [330, 1030, 610, 1.6],
  [596, 1180, 790, 1.75],
  [712, 1172, 650, 1.7],
  [904, 1136, 620, 1.7],
  [1118, 1140, 450, 1.5],
] as const;

const kinds = { snow: 0, glacier: 1, mountain: 2, tundra: 3, bed: 4 };

export function terrain(c: Tints) {
  const size = EDGE * EDGE;
  const top = new Int16Array(size).fill(-1),
    low = new Int16Array(size),
    high = new Int16Array(size),
    kind = new Uint8Array(size),
    sea = new Uint8Array(size);

  const edge = (y: number) =>
    904 + 150 * smooth(180, 640, y) - 30 * smooth(700, 1000, y) + 30 * noise(y / 110, 3, 11);
  const coast = (x: number) =>
    610 - 0.17 * (x - 1200) + 34 * noise(x / 120, 5, 12) + 12 * noise(x / 40, 9, 13);
  const within = coarseField(EDGE, (x, y) => inset(outline, x, y));

  const plateau = coarseField(EDGE, (x, y) => {
    const rise = 256 + 44 * smooth(GLACIER_FRONT, 700, y) + 76 * smooth(640, 960, y);
    return rise + 13 * noise(x / 210, y / 160, 21) - 20 * smooth(560, 900, x) * smooth(760, 300, y);
  });
  const shore = coarseField(EDGE, (x, y) => {
    const d = y - coast(x);
    const natural =
      SEA + 9 + 26 * smooth(18, 74, d) + 44 * smooth(90, 170, d) + 40 * smooth(330, 600, d);
    return natural + 7 * noise(x / 120, y / 120, 22) * smooth(20, 120, d);
  });
  const massif = coarseField(EDGE, (x, y) => {
    let best = 0;
    for (const [px, py, h, slope] of peaks) {
      const d = Math.hypot(x - px, (y - py) * 1.1);
      best = Math.max(best, h - slope * d);
    }
    if (best <= 60) return best;
    const ridge = 1 - Math.abs(noise(x / 120 + y / 300, y / 130, 23));
    const spur = 1 - Math.abs(noise(x / 52, y / 58, 24));
    return best - 170 + 150 * ridge * ridge + 60 * spur * spur;
  });

  // Small ripples never cross a storage block, which would double the snow.
  const ripple = (level: number, wave: number) => {
    const floor = (Math.ceil(level / 8) - 1) * 8;
    return clamp(level + wave, floor + 1, floor + 8);
  };
  for (let y = 0; y < EDGE; y++)
    for (let x = 0; x < EDGE; x++) {
      // Cut faces and ice cliffs break along the eight-cell storage grid.
      const bx = (x & ~7) + 4,
        by = (y & ~7) + 4;
      if (within(bx, by) <= 0) continue;
      const at = y * EDGE + x;
      const window = by < showcase.y + showcase.d + 32;
      const jag = 22 * (hash(bx >> 4, by >> 5, 31) - 0.5);
      const lip = window ? Math.max(926, edge(by) + jag) : edge(by) + jag;
      const inIce = lip - bx;
      if (
        inIce > 0 &&
        by < GLACIER_FRONT + 8 * Math.floor(2.6 * Math.max(0, noise(bx / 46, 4, 32) - 0.12))
      )
        if (by < GLACIER_FRONT || bx < showcase.x - 40) continue;
      const inland = by - coast(bx);
      let h: number,
        type = kinds.snow;
      if (inIce > 0) {
        type = kinds.glacier;
        h = ripple(plateau(x, y), 2.2 * noise(x / 23, y / 14, 33));
        // Seracs lean away from the calving front and split along joints.
        const loose = (window ? 0.3 : 1) * smooth(96, 0, inIce) * smooth(1100, 900, y);
        const column = hash((bx + 40) >> 5, by >> 5, 34);
        h -= loose * (8 + 58 * column);
        const bend = inIce + 22 * noise(bx / 80, by / 80, 36);
        const split = bend / 60 - Math.floor(bend / 60);
        if (
          !window &&
          inIce > 14 &&
          inIce < 130 &&
          split < 0.17 &&
          noise(bx / 70, by / 90, 37) > 0.1 &&
          y > 150
        )
          h -= 40 + 32 * hash(by >> 5, 7, 38);
        // Long transverse crevasses farther up the glacier.
        const flow = (y + 0.32 * x + 34 * noise(x / 130, y / 130, 39)) / 118;
        const open = Math.abs(noise(x / 180, Math.floor(flow), 40));
        if (y > 440 && y < 800 && bx > 270 && flow - Math.floor(flow) < 0.2 * (open - 0.16)) h -= 60;
      } else if (inland > 0) h = ripple(shore(x, y), 1.4 * noise(x / 19, y / 12, 41));
      else {
        // The shelf rises from the deep cut to a thin sheet over dark rock.
        const e = Math.min(by, RIGHT - bx);
        const bank = SHALLOW - 0.8 * Math.max(0, -inland - 20);
        const shelf = BED + (SHALLOW - BED) * smooth(60, 146, e + 20 * noise(bx / 70, by / 70, 42));
        h = Math.max(shelf, bank) + 8 * noise(bx / 58, by / 58, 43);
        // Whole blocks of water above whole blocks of rock share one model.
        h = h > SHALLOW - 12 ? SHALLOW : Math.max(16, Math.round(h / 8) * 8);
        type = kinds.bed;
        sea[at] = 1;
      }
      if (!sea[at]) {
        // The ice thins towards its hidden edges, as on a real ice dome.
        const brink = 0.45 + 0.55 * smooth(-60, 230, x - outline[6][0]);
        const rear = smooth(-30, 110, by > 900 ? within(bx, by) : 200);
        h = 150 + (h - 150) * Math.min(type === kinds.glacier ? brink : 1, rear);
        const m = 150 + (massif(x, y) - 150) * rear;
        if (m > h - 30) {
          const stone =
            m +
            (150 + (massif(bx, by) - 150) * rear - m) * 0.55 +
            7 * (hash(bx >> 3, by >> 3, 44) - 0.5);
          if (stone > h) {
            h = stone;
            type = kinds.mountain;
          }
        }
        const onLake =
          ((x - lake.x) / lake.rx) ** 2 +
          ((y - lake.y) / lake.ry) ** 2 +
          0.12 * noise(x / 26, y / 26, 45);
        if (inIce <= 0 && onLake < 1.5) {
          h = onLake < 1 ? lake.level - 8 : lake.level + (h - lake.level) * smooth(1, 1.5, onLake);
          if (onLake < 1) type = kinds.bed;
        }
        const camp = Math.hypot((x - station.x) / 210, (y - station.y) / 130);
        if (inIce <= 0 && inland > 60)
          h = station.level + (h - station.level) * smooth(0.8, 1.25, camp);
        const seat = Math.hypot(x - plinth.x, y - plinth.y) * 0.9;
        h = plinth.level + (h - plinth.level) * smooth(92, 200, seat);
        if (type === kinds.snow && by > 560) type = kinds.tundra;
      }
      const height = Math.round(h);
      top[at] = height;
      kind[at] = type;
      if (type !== kinds.glacier || x > 720 || y > 460) continue;
      let ceiling = 0;
      for (const cave of caves) {
        const q =
          1 -
          ((bx - cave.x) / cave.rx) ** 2 -
          ((by - cave.y) / cave.ry) ** 2 +
          0.1 * noise(bx / 24, by / 24, 46);
        if (q <= 0) continue;
        // Scalloped melt hollows catch the light of the crystals.
        const scallop = 5 * Math.abs(noise(x / 17, y / 17, 47));
        ceiling = Math.max(ceiling, cave.z + cave.rz * Math.sqrt(q) - scallop);
      }
      if (ceiling <= CAVE_FLOOR + 12) continue;
      const pond = pool(x, y) > 0;
      low[at] = CAVE_FLOOR - (pond ? 8 : 0);
      high[at] = Math.round(ceiling);
      if (Math.hypot(x - shaft.x, y - shaft.y) + 9 * noise(x / 15, y / 15, 49) < shaft.r) {
        top[at] = low[at];
        low[at] = high[at] = 0;
        sea[at] = 2;
      }
    }
  // Remove the exact box that the clear ice will fill.
  for (let y = showcase.y; y < showcase.y + showcase.d; y++)
    for (let x = showcase.x; x < showcase.x + showcase.w; x++) {
      const at = y * EDGE + x;
      if (top[at] <= showcase.z + showcase.h) continue;
      low[at] = showcase.z;
      high[at] = showcase.z + showcase.h;
    }

  const behind = (x: number, y: number, z: number) =>
    y >= showcase.y &&
    y < showcase.y + showcase.d + 2 &&
    x > showcase.x - 3 &&
    x < showcase.x + showcase.w + 2 &&
    z > showcase.z - 2 &&
    z < showcase.z + showcase.h + 2;
  function pool(x: number, y: number) {
    return 1 - ((x - 462) / 132) ** 2 - ((y - 214) / 66) ** 2 + 0.3 * noise(x / 40, y / 40, 50);
  }
  const inside = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < EDGE && y < EDGE && top[y * EDGE + x] >= 0;
  const ground = (x: number, y: number) => {
    x = Math.round(x);
    y = Math.round(y);
    return inside(x, y) ? top[y * EDGE + x] : -1;
  };
  const wet = (x: number, y: number) => inside(x, y) && sea[y * EDGE + x] === 1;
  // Roof height above a cave floor cell, or zero outside the cave.
  const cave = (x: number, y: number) => {
    x = Math.round(x);
    y = Math.round(y);
    if (!inside(x, y) || y >= 470 || x > 710) return 0;
    const at = y * EDGE + x;
    return sea[at] === 2 ? top[at] + 200 : low[at] ? high[at] : 0;
  };
  // The largest height difference over a footprint keeps props level.
  const tilt = (x: number, y: number, r: number) => {
    const h = [-r, 0, r].flatMap((i) => [-r, 0, r].map((j) => ground(x + i, y + j)));
    return Math.max(...h) - Math.min(...h);
  };

  function snow(x: number, y: number, z: number) {
    const mix =
      1.25 * noise(x / 330, y / 330, 61) +
      0.6 * noise(x / 76, y / 76, 62) +
      0.7 * (hash(x >> 1, y >> 1, 63) - 0.5);
    const zone = mix < -0.42 ? 0 : mix < 0.34 ? 1 : mix < 0.8 ? 2 : 3;
    // Sastrugi: long wind-cut ridges, broken by finer crossing ripples.
    const ridge = Math.sin((x * 0.42 + y * 0.9) / 4.6 + 4.5 * noise(x / 60, y / 34, 64));
    const cross = noise(x / 9, y / 4, 65);
    const grain = hash(x, y, 66 + (z & 3));
    const tone = 1.9 + 0.75 * ridge + 0.6 * cross + (grain < 0.07 ? -1 : grain > 0.92 ? 1 : 0);
    return c.snow[zone][clamp(Math.round(tone), 0, 3)];
  }

  function glacier(x: number, y: number, z: number, crown: number) {
    const depth = crown - z;
    const grain = hash(x >> 1, y >> 1, z);
    const skew = 0.05 * x - 0.08 * y + 15 * noise(x / 120, y / 120, 71) + 5 * noise(x / 31, y / 31, 72);
    if (depth < 9 + 5 * noise(x / 14, y / 14, 73)) return c.snow[grain < 0.3 ? 0 : 1][1 + (z & 1)];
    if (z < 58 + 5 * noise(x / 40, y / 40, 74)) return stone(x, y, z);
    const bed = z + skew;
    const lamina = hash(Math.floor(bed / 5), 5, 75);
    if (lamina < 0.09) return c.ash[Number(grain > 0.4)];
    if (lamina > 0.93) return c.violetIce[Math.floor(grain * 2.99)];
    const crack = noise(x / 9, y / 9, 76) + 0.35 * noise(x / 3, y / 3, z >> 4);
    if (crack > 0.72) return c.ice[6];
    const old = smooth(8, 215, depth);
    const tone = 5.6 - 3.9 * old + 1.5 * (lamina - 0.5) + (grain < 0.08 ? -1 : grain > 0.9 ? 1 : 0);
    return c.ice[clamp(Math.round(tone), 0, 6)];
  }

  function stone(x: number, y: number, z: number) {
    const skew = 0.18 * x + 0.1 * y + 22 * noise(x / 110, y / 110, 81);
    const bed = Math.floor((z + skew + 900) / 9);
    const grain = hash(x >> 1, y >> 1, z >> 1);
    const kindOf = hash(bed, 8, 82);
    const tones = kindOf < 0.44 ? c.slate : kindOf < 0.76 ? c.basalt : kindOf < 0.9 ? c.rust : c.gravel;
    const tone = 1 + hash(bed, z, 83) * 1.5 + (grain < 0.12 ? -1 : grain > 0.86 ? 1 : 0);
    return tones[clamp(Math.round(tone), 0, tones.length - 1)];
  }

  // Permafrost: peat, frozen clay, gravel and blue wedges of ground ice.
  function frost(x: number, y: number, z: number, crown: number) {
    const depth = crown - z;
    const along = x + y;
    const grain = hash(x >> 1, y >> 1, z);
    if (depth < 8 + 3 * noise(along / 16, 1, 91)) return c.snow[1][1 + (z & 1)];
    const cell = along / 58 + 0.3 * noise(along / 60, 2, 92);
    const nearest = Math.abs(cell - Math.floor(cell) - 0.5) * 58;
    if (nearest < 10 - depth / 8.5) return c.ice[nearest < 2 ? 6 : 4 + (z & 1)];
    if (depth < 20) return c.peat[Math.floor(grain * 2.99)];
    const bed = z + 6 * noise(along / 44, 3, 93);
    if (bed > 92) {
      if (hash(along >> 3, z >> 2, 94) > 0.94) return c.ivory[0];
      return (Math.floor(bed / 6) & 3) === 1 ? c.mineral[3] : c.clay[Math.floor(grain * 2.99)];
    }
    if (bed > 72) return c.gravel[Math.floor(hash(x >> 1, y >> 1, z >> 1) * 2.99)];
    return stone(x, y, z);
  }

  function bottom(x: number, y: number, z: number) {
    const n =
      noise(x / 34, y / 34, 101) + 0.5 * noise(x / 9, y / 9, 102) + 0.4 * (hash(x, y, 103) - 0.5);
    if (sea[y * EDGE + x] !== 1) return c.deep[clamp(Math.round(2.6 + 1.4 * n), 0, 4)];
    // Thin water over dark rock reads as depth where the shelf is hidden.
    const hidden = smooth(SHALLOW - 34, SHALLOW - 3, z);
    if (hidden > hash(x >> 1, y >> 1, 104)) {
      const flour = smooth(200, 20, edge(y) - x < 0 ? x - edge(y) : 0);
      return c.deep[clamp(Math.round(0.9 + 1.1 * n + 2.2 * flour), 0, 4)];
    }
    return c.seabed[clamp(Math.round(1.5 + 1.4 * n), 0, 3)];
  }

  function paint(out: Canvas) {
    const sides = [-1, 1, -EDGE, EDGE];
    for (let y = 0; y < EDGE; y++)
      for (let x = 0; x < EDGE; x++) {
        const at = y * EDGE + x,
          crown = top[at],
          type = kind[at];
        if (crown < 0) continue;
        let steep = 0;
        if (type === kinds.mountain)
          for (const k of [-3, 3, -3 * EDGE, 3 * EDGE])
            if (top[at + k] >= 0) steep = Math.max(steep, Math.abs(top[at + k] - crown) / 3);
        const color = (z: number, roof: boolean) => {
          if (type === kinds.bed) {
            if (roof) return bottom(x, y, z);
            // Only the outer cut shows bedrock; the slope below water is lit.
            const cut = y < 8 || x >= RIGHT - 8;
            const pale = 1.6 + 1.6 * noise(x / 40 + y / 40, z / 11, 115) + hash(x >> 1, y >> 1, z >> 1);
            return cut || z < BED - 4 ? stone(x, y, z) : c.deep[clamp(Math.round(pale), 1, 4)];
          }
          if (behind(x, y, z)) return c.ice[5 + Number(hash(x >> 2, y >> 2, z >> 2) > 0.4)];
          if (low[at] && z >= low[at] - 1 && z < high[at] + 2) {
            if (z < low[at])
              return pool(x, y) > 0
                ? bottom(x, y, z)
                : c.ice[5 + Number(hash(x >> 1, y >> 1, 111) > 0.6)];
            const tone =
              3.4 + 1.9 * noise(x / 13, y / 13, z >> 4) + 1.1 * (hash(x >> 1, y >> 1, z >> 1) - 0.5);
            return c.ice[clamp(Math.round(tone), 1, 6)];
          }
          if (type === kinds.mountain) {
            const bare =
              steep > 2.15 + 1.2 * noise(x / 26, y / 26, 112) + 0.4 * noise(x / 6, y / 6, 113);
            const drip = crown - z < 5 + 6 * hash(x >> 1, y >> 1, 114);
            return bare || !(roof || drip) ? stone(x, y, z) : snow(x, y, z);
          }
          if (roof) return snow(x, y, z);
          return type === kinds.glacier ? glacier(x, y, z, crown) : frost(x, y, z, crown);
        };
        const spans = low[at] ? [0, low[at], high[at], crown] : [0, crown];
        for (let i = 0; i < spans.length; i += 2) {
          const a = spans[i],
            b = spans[i + 1];
          let from = b - 1;
          let mixed = false;
          for (const k of sides) {
            const other = at + k;
            const edgeOf =
              other < 0 || other >= size || (k === -1 && !x) || (k === 1 && x === EDGE - 1);
            const h = edgeOf ? 0 : Math.max(0, top[other]);
            if (!edgeOf && low[other]) mixed = true;
            from = Math.min(from, h);
          }
          if (a > 0) out.put(x, y, a, color(a, false));
          if (!mixed) {
            for (let z = Math.max(a, from); z < b; z++) out.put(x, y, z, color(z, z === b - 1));
            continue;
          }
          for (let z = a; z < b; z++) {
            let open = z === b - 1;
            for (const k of sides) {
              const o = at + k;
              if (z >= top[o] || (low[o] && z >= low[o] && z < high[o])) open = true;
            }
            if (open) out.put(x, y, z, color(z, z === b - 1));
          }
        }
      }
  }
  return { paint, top, inside, ground, wet, cave, pool, tilt, edge, coast, snow, glacier, stone };
}
export type Land = ReturnType<typeof terrain>;
