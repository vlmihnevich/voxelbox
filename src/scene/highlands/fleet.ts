import type { Atlas, Sculpt, Tints } from "./world.ts";

// Elliptical fabric panels form a hollow hull. The poles and tail vanes
// stay on the same layer as the envelope; the passenger car is removable.
function airship({ next, put, box, line, disk, oval }: Sculpt, c: Tints) {
  const cy = 54,
    cz = 107;
  const radius = (x: number) => {
    const a = (x - 128) / 108;
    return Math.max(2, Math.sqrt(Math.max(0, 1 - a * a)) * 46 * (1 + a * 0.1));
  };
  const halfWidth = (x: number, z: number) => {
    const r = radius(x);
    return Math.abs(z) > r ? -1 : Math.round(Math.sqrt(Math.max(0, r * r - z * z)));
  };
  for (let x = 20; x < 236; x++) {
    const axis = (x - 128) / 108;
    const r = radius(x);
    for (let z = -Math.floor(r); z <= Math.floor(r); z++) {
      const span = halfWidth(x, z);
      const y = cy - span;
      const u = z / r;
      const fold = Math.abs(u + 0.13 * Math.cos(7 * axis));
      const wide = Math.abs(x - 134) < 36;
      const tape = Math.abs(x - 196) < 2 || Math.abs(x - 68) < 2;
      const panel = fold > 0.85 || (fold > 0.46 && fold < 0.63);
      const fabric = panel ? c.canvas : u > 0.15 ? c.scarlet : u > -0.15 ? c.red : c.clay;
      const color = tape ? c.bronze : fabric;
      const inside = Math.min(
        span - 1,
        halfWidth(x - 1, z),
        halfWidth(x + 1, z),
        halfWidth(x, z - 1),
        halfWidth(x, z + 1),
      );
      const thickness = span - Math.max(0, inside) + 1;
      box(x, y, cz + z, 1, Math.min(2 * span + 1, thickness), 1, color);
      box(
        x,
        cy + Math.max(0, span - thickness + 1),
        cz + z,
        1,
        Math.min(thickness, span + 1),
        1,
        color,
      );
      if (wide) {
        const d = Math.abs(x - 134) + Math.abs(z);
        if (d < 24) {
          const mark = d > 20 ? c.gold : d > 15 ? c.plaster : d > 8 ? c.brick : c.gilt;
          for (const side of [-1, 1]) put(x, cy + side * (span + 1), cz + z, mark);
        }
      }
    }
    const y = Math.round(r);
    for (const sign of [-1, 1]) box(x, cy + y * sign - 1, cz - 2, 1, 3, 5, c.bronze);
  }
  for (const x of [19, 235]) {
    disk(0, x, cy, cz, 10, c.bronze);
    disk(0, x - 1, cy, cz, 6, c.gold);
  }
  box(0, cy - 2, cz - 2, 254, 5, 5, c.gold);
  // Tall rudder above and below the tail and paired stabilizers.
  for (let i = 0; i < 46; i++) {
    const w = 42 - Math.floor(0.39 * i),
      x = 20 - Math.floor(i * 0.35);
    const tint =
      i < 5 ? c.bronze : i === 35 || i === 36 || i === 37 ? c.gold : i > 39 ? c.burgundy : c.red;
    for (const side of [-1, 1]) {
      box(x, cy - 2, cz + i * side, w, 4, 1, tint);
      box(x, cy + i * side, cz - 2, w, 1, 4, tint);
    }
  }
  next("Подвеска и тросы");
  for (const sign of [-1, 1]) {
    const near = cy + sign * 17;
    for (const x of [67, 197]) {
      const anchor = x < 100 ? 93 : 169;
      const far = x < 100 ? 161 : 101;
      line([x, cy + sign * 38, 102], [anchor, near, 17], c.wood, 2);
      line([x, cy + sign * 38, 102], [far, near, 17], c.wood, 2);
      line([x, cy + sign * 38, 102], [128, near, 17], c.gilt, 2);
      box(x - 3, cy + sign * 38 - 3, 92, 7, 7, 17, c.gold);
    }
    line([25, cy, 108], [80, near, 17], c.wood, 2);
    line([231, cy, 108], [180, near, 17], c.wood, 2);
  }
  next("Пассажирская гондола");
  for (let z = 0; z < 16; z++) {
    const w = Math.floor(3 + Math.sqrt(z / 15) * 14);
    const a = 94 - z;
    box(a, cy - w, z, 256 - 2 * a, 2 * w + 1, 1, z === 14 ? c.gold : z > 12 ? c.oak : c.wood);
  }
  box(75, cy - 18, 16, 108, 37, 3, c.bronze);
  box(92, cy - 15, 19, 71, 31, 13, c.limestone);
  box(89, cy - 17, 32, 77, 35, 4, c.iron);
  for (const side of [-1, 1])
    for (let x = 95; x < 161; x += 10) {
      box(x, cy + side * 15 - 1, 21, 7, 3, 9, c.glass);
      box(x + 1, cy + side * 16, 22, 5, 1, 5, c.amber);
    }
  for (const x of [84, 172]) {
    box(x - 1, cy - 21, 7, 4, 43, 13, c.bronze);
    for (const side of [-1, 1]) oval(x, cy + side * 22, 12, 11, 6, 6, c.gold);
  }
  box(43, cy - 2, 11, 34, 5, 5, c.elm);
  line([47, cy - 11, 1], [47, cy + 11, 31], c.teal, 4);
  line([47, cy + 11, 1], [47, cy - 11, 31], c.teal, 4);
  for (let x = 45; x <= 49; x++) disk(0, x, cy, 17, 17, c.gilt, 15);
}

function sloop({ box, put, line, next }: Sculpt, c: Tints) {
  for (let x = 0; x < 96; x++) {
    const u = (x - 46) / 49;
    const w = Math.round(Math.max(1, Math.sqrt(Math.max(0, 1 - u * u)) * 16));
    for (let h = 0; h < 11; h++) {
      const b = Math.max(1, w - 6 + Math.floor(0.6 * h));
      box(x, 24 - b, h, 1, b * 2, 1, h < 2 ? c.wood : h === 8 ? c.gold : h < 10 ? c.elm : c.deck);
    }
    for (const k of [-1, 1]) box(x, 24 + k * w, 10, 1, 1, 3, c.wood);
    if (x > 4 && x < 92) {
      for (const sign of [-1, 1]) {
        const d = w + Math.round(6 * (1 - x / 96));
        box(x, 24 + d * sign, 0, 1, 2, 1, x % 6 < 3 ? c.reef : c.ice);
      }
    }
    if (x > 75) put(x - 2, 24, 13, c.gold);
  }
  box(8, 12, 9, 19, 24, 9, c.plaster);
  box(6, 11, 18, 23, 26, 3, c.cyan);
  box(46, 22, 10, 4, 4, 82, c.bronze);
  next("Реевый парус");
  for (let z = 0; z < 61; z++) {
    const t = z / 60;
    const half = Math.round(11 + 18 * (1 - t));
    for (let i = -half; i <= half; i++) {
      const d = i / half;
      const col =
        Math.abs(d) > 0.82 || (z > 50 && z < 56) ? c.canvas : z % 13 === 1 ? c.burgundy : c.scarlet;
      box(47 + i, 24 - Math.round(7 * (1 - d * d)), z + 22, 1, 2, 1, col);
    }
    if (z % 15 === 0) box(47 - half - 3, 23, z + 22, half * 2 + 7, 2, 2, c.oak);
  }
  line([5, 24, 10], [48, 24, 83], c.wood, 2);
  line([91, 24, 10], [48, 24, 83], c.wood, 2);
  box(48, 23, 87, 17, 2, 6, c.gold);
}

function gull({ line, oval }: Sculpt, c: Tints) {
  oval(18, 4, 5, 4, 5, 3, c.cloud);
  for (const k of [-1, 1]) {
    line([18, 4, 5], [18 + k * 10, 3, 12], c.cloud, 3);
    line([18 + k * 10, 3, 12], [18 + k * 17, 6, 9], c.cloud, 2);
  }
}

// A continuous bank of mist. The broad side faces the mountain and
// the underside is sheared away by the stratification of the valley air.
function cumulus({ oval, box }: Sculpt, c: Tints) {
  const lobes = [
    [103, 32, 17, 78, 30, 17],
    [40, 30, 14, 39, 15, 8],
    [70, 31, 21, 36, 22, 23],
    [116, 33, 26, 46, 28, 29],
    [150, 32, 25, 21, 16, 20],
    [172, 29, 18, 22, 15, 11],
    [195, 32, 12, 27, 12, 5],
    [117, 12, 16, 26, 12, 11],
    [64, 18, 16, 18, 12, 10],
  ];
  for (const [x, y, z, rx, ry, rz] of lobes) oval(x, y, z, rx, ry, rz, c.vapour);
  box(0, 0, 0, 224, 64, 10, 0);
}

export function fleet({ part, group }: Atlas) {
  const cloud = part("cloud", "Гребень облака", [224, 64, 56], cumulus);
  const mist = group("mist", "Полоса облачности", 9);
  mist(cloud, 848, 808, 584, 2);
  mist(cloud, 140, 744, 840);
  const cruiser = part("airship", "Почтовый дирижабль", [256, 112, 160], airship);
  const sail = part("sail", "Парусник", [96, 48, 96], sloop);
  const bird = part("bird", "Крачка", [36, 12, 16], gull);
  const air = group("air", "Воздушная почта", 8);
  const boats = group("boats", "Гавань", 7);
  air(cruiser, 196, 363, 705);
  for (const [x, y, z] of [
    [880, 502, 824],
    [909, 542, 867],
    [964, 547, 804],
    [488, 126, 468],
    [554, 172, 486],
    [615, 133, 457],
  ])
    air(bird, x, y, z);
  boats(sail, 300, 84, 8);
  return boats(sail, 746, 96, 8, 2);
}
