import { type Atlas, type Sculpt, type Tints } from "./world.ts";

function band(value: number, n: number) {
  return Math.max(0, Math.min(n - 1, Math.floor(value)));
}

// Rotate a single cut corner four ways. The continuous teal surface and
// each of the five shallower banks below it span the full working area.
function sea(corner: boolean, seed: number) {
  return ({ put, random }: Sculpt, c: Tints) => {
    const glints = [c.pool, c.shallows, c.lagoon, c.lagoon, c.reef];
    for (let x = 0; x < 128; x++)
      for (let y = 0; y < 128; y++) {
        const depth = corner ? Math.min(8, x + y - 90) : 8;
        for (let z = 0; z < depth; z++) {
          const value = Math.sin(x * 0.093 + seed + y * 0.07) + Math.sin(y * 0.35 + x * 0.015 + seed);
          const top =
            z === 7 ? (value > 1.8 ? c.pool : c.lagoon) : z < 2 ? c.abyss : z < 4 ? c.marine : c.bay;
          put(x, y, z, top);
        }
      }
    for (let i = 0; i < 84; i++) {
      const x = 4 + Math.floor(random() * 108),
        y = 1 + Math.floor(random() * 125);
      if (corner && x + y < 106) continue;
      const w = 1 + Math.floor(random() * 11),
        tint = glints[i % glints.length];
      for (let j = 0; j < w; j++) put(x + j, y + (j >> 3), 7, tint);
    }
  };
}

// Each joint in a columnar cliff stays in a single stack of 8³ pages.
// The inside of the massif is hollow so smaller buildings can occupy it.
function cliff(width: number, height: number) {
  return ({ box, random }: Sculpt, { rock, moss }: Tints) => {
    const cells = width / 8;
    function inside(i: number, j: number) {
      return (
        Math.min(i, j) >= 0 &&
        Math.max(i, j) < cells &&
        Math.abs(i - (cells - 1) / 2) + Math.abs(j - (cells - 1) / 2) < cells * 0.74
      );
    }
    for (let j = 0; j < cells; j++)
      for (let i = 0; i < cells; i++) {
        if (!inside(i, j)) continue;
        const east = Number(!inside(i + 1, j)),
          west = Number(!inside(i - 1, j));
        const south = Number(!inside(i, j - 1)),
          north = Number(!inside(i, j + 1));
        if (!east && !west && !south && !north) continue;
        const vein = random() * 5;
        for (let z = 0; z < height;) {
          const h = Math.min(height - z, 10 + Math.floor(random() * 66));
          const size = Math.floor(random() * 3 + 1);
          const color = rock[band(vein * 0.62 + random() * 1.3 + 1, 6)];
          const x = i * 8,
            y = j * 8;
          box(
            x + west * size,
            y + south * size,
            z,
            8 - size * (west + east),
            8 - size * (north + south),
            h,
            color,
          );
          if (h > 3) {
            const edgeColor = random() < 0.23 ? moss[1] : rock[4];
            box(x, y, z + h - 3, 8, 8, 3, edgeColor);
          }
          z += h;
        }
      }
  };
}

function pinnacle(width: number, height: number) {
  return ({ box }: Sculpt, { rock, moss }: Tints) => {
    const n = width / 4;
    const profile = (i: number, j: number) => {
      const a = ((i + 0.5) * 2) / n - 1,
        b = ((j + 0.5) * 2) / n - 1;
      const r = Math.hypot(a, b);
      if (r > 0.98) return 0;
      const ridge = 0.05 * Math.sin(i * 1.3 + j * 0.2) + 0.048 * Math.sin(j * 1.6 - i * 0.72);
      return Math.floor(Math.max(0.04, Math.min(1, 1.16 - r * 0.98 - ridge)) * height);
    };
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const h = profile(i, j);
        if (!h) continue;
        const x = i * 4,
          y = j * 4;
        const bottom = Math.max(
          0,
          Math.min(h - 6, profile(i - 1, j), profile(i + 1, j), profile(i, j - 1), profile(i, j + 1)) -
            2,
        );
        box(
          x,
          y,
          bottom,
          4,
          4,
          h - bottom,
          rock[band((h / height) * 3.6 + Math.sin(j * 0.79 + i * 0.32) + 1.8, 7)],
        );
        box(
          x,
          y,
          h - 3,
          4,
          4,
          3,
          h / height > 0.85 ? rock[5] : moss[band((h / height) * 2 + Math.cos(i * 0.3), 4)],
        );
        box(x, y, 0, 4, 4, 2, rock[1]);
      }
  };
}

function meadow({ box, put, random }: Sculpt, { rock, moss }: Tints) {
  const w = 160;
  for (let y = 0; y < w; y++)
    for (let x = 0; x < w; x++) {
      const a = Math.abs(x - 79.5),
        b = Math.abs(y - 79.5),
        rim = Math.min(79.5 - Math.max(a, b), 131 - a - b);
      if (rim < 0) continue;
      const ledge = Math.round(Math.sin(x * 0.2 + y * 0.22) * 3 + Math.cos(y * 0.1 + x * 0.055) * 5);
      const shade = band(
        3.3 +
          0.65 * Math.sin(x * 0.067 + y * 0.014) +
          0.68 * Math.cos(y * 0.056 - x * 0.025) +
          0.46 * Math.sin(x * 0.135 + y * 0.172) +
          random() * 0.2,
        6,
      );
      box(x, y, 35, 1, 1, 5, moss[shade]);
      if (rim < 5) {
        const bottom = Math.max(0, 30 - Math.floor(rim * 7) + ledge);
        for (let z = bottom; z < 35; z++)
          put(x, y, z, z > 29 + ledge ? moss[shade >> 1] : rock[band(4 + ledge * 0.2, 6)]);
      } else if (rim < 9) {
        box(x, y, 0, 1, 1, 35, rock[band(4 + ledge * 0.2, 6)]);
      } else if (rim < 16) {
        box(x, y, 0, 1, 1, 5, rock[2]);
      }
    }
}

export function geology(world: Atlas) {
  const { group, part } = world;
  const waves = part("bay", "Озеро", [128, 128, 8], sea(false, 0));
  const cape = part("cape", "Мыс", [128, 128, 8], sea(true, 2));
  const water = group("lake", "Горное озеро", 0);
  for (let y = 0; y < 8; y++)
    for (let x = 0; x < 8; x++) {
      const corner = (x === 0 || x === 7) && (y === 0 || y === 7);
      const turn = corner ? (y === 0 ? (x ? 1 : 0) : x ? 2 : 3) : (x + y * 3) % 4;
      water(corner ? cape : waves, 64 + x * 128, 64 + y * 128, 0, turn);
    }
  const basalt = part("wall", "Столбчатый базальт", [144, 144, 128], cliff(144, 128));
  const short = part("talus", "Осыпь", [144, 144, 64], cliff(144, 64));
  const lawn = part("lawn", "Скальный луг", [160, 160, 40], meadow);
  const rockGroup = group("massif", "Скалы под цитаделью", 1);
  const hills = group("parks", "Верхние луга", 2);
  function terrace(x: number, y: number, top: number) {
    let z = 8;
    const turn = (x / 8 + y / 16) & 3;
    while (z + 128 <= top - 40) {
      rockGroup(basalt, x, y, z, (turn + z / 128) | 0);
      z += 128;
    }
    if (z < top - 40) rockGroup(short, x, y, z, turn);
    if (top !== 560) hills(lawn, x, y, top - 40, turn);
  }
  for (const x of [416, 576]) for (const y of [576, 736]) terrace(x, y, 560);
  for (const x of [336, 496, 656]) terrace(x, 384, 304);
  for (const x of [168, 824]) terrace(x, 400, 240);
  for (const x of [176, 832]) terrace(x, 632, 368);
  for (const x of [296, 496, 696]) terrace(x, 224, 112);
  for (const x of [104, 888]) terrace(x, 208, 48);

  const outcrop = part("tor", "Утёс", [80, 80, 144], pinnacle(80, 144));
  const crag = part("crag", "Каменный шпиль", [96, 96, 224], pinnacle(96, 224));
  const stump = part("flute", "Складка породы", [80, 80, 152], cliff(80, 152));
  const rocks = group("spires", "Каменный лес", 1);
  function stack(x: number, y: number, z: number, base: number, top = crag) {
    const turn = (x / 8 + y / 16) & 3;
    for (let k = 0; k < base; k++) rocks(stump, x, y, z + k * 144, turn + k);
    rocks(top, x, y, z + base * 144, turn);
  }
  for (const [x, y, n] of [
    [120, 832, 1],
    [268, 776, 2],
    [732, 800, 2],
    [896, 816, 1],
    [72, 536, 1],
    [248, 536, 1],
    [744, 544, 1],
    [944, 504, 1],
  ])
    stack(x, y, 8, n);
  for (const [x, y, n] of [
    [72, 720, 0],
    [224, 896, 1],
    [800, 912, 1],
    [936, 832, 0],
  ])
    stack(x, y, 8, n, outcrop);
}
