import { hash, noise } from "./noise.ts";
import type { Terrain } from "./terrain.ts";
import { tau, type Desert, type Sculpt, type Tints } from "./world.ts";

// The front-right facet of the slab opens into a buried, glowing garden.
export const cavern = { x: 1672, y: 298, turn: 0.844, floor: 58 };
const cos = Math.cos(cavern.turn),
  sin = Math.sin(cavern.turn);
// Local U runs along the opening; positive V goes into the rock.
export const place = (u: number, v: number) =>
  [cavern.x + u * cos - v * sin, cavern.y + u * sin + v * cos] as const;

export function openCavern(land: Terrain) {
  const { floor, turn } = cavern;
  for (const [u, v, rx, ry, top] of [
    [-100, -10, 140, 165, 242],
    [105, -10, 135, 160, 234],
    [0, 50, 180, 125, 228],
  ]) {
    const [x, y] = place(u, v);
    land.carve({ x, y, z: 120, rx, ry, rz: top - 120, turn, floor });
  }
  // A shaft in the salt pan lets sunlight and a thin fall into the garden.
  const [x, y] = place(-85, 95);
  land.carve({ x, y, z: 270, rx: 40, ry: 34, rz: 150 });
}

function tower(height: number, seed: number) {
  return ({ box, put, line }: Sculpt, c: Tints) => {
    let z = 0,
      w = 44;
    const paint = (x: number, y: number, k: number) =>
      k % 12 === 0 || (x + ((k / 12) | 0) * 7) % 15 === 0
        ? c.ruin[0]
        : c.ruin[1 + Math.floor(hash(x >> 3, y >> 3, k >> 3) * 2.99)];
    for (let step = 0; z < height; step++) {
      const h = 26 + Math.floor(hash(step, seed) * 26),
        a = (48 - w) / 2;
      box(a, a, z, w, w, h, paint);
      box(a + 3, a + 3, z, w - 6, w - 6, h - 3, 0);
      box(a - 1, a - 1, z + h - 3, w + 2, w + 2, 3, c.ruin[3]);
      for (let i = a; i < a + w; i++)
        for (let j = a; j < a + w; j++)
          if (hash(i >> 1, j >> 1, seed) < 0.45)
            put(i, j, z + h, c.fern[1 + Math.floor(hash(i, j) * 2.99)]);
      for (const x of [a + 7, a + w - 13]) {
        box(x, a - 1, z + 8, 6, 2, 11, c.dark);
        box(a + w - 1, x, z + 8, 2, 6, 11, hash(step, x) < 0.4 ? c.glow[0] : c.dark);
      }
      z += h;
      w -= 6 + Math.floor(hash(step, seed + 1) * 6);
      if (w < 16) break;
    }
    for (const [x, y] of [
      [24, 24],
      [18, 28],
      [29, 20],
    ])
      line([x, y, z], [x, y, z + 20 + ((x * 7) % 19)], c.ruin[2]);
  };
}

function tree(seed: number) {
  return ({ box, oval, put, get }: Sculpt, c: Tints) => {
    box(22, 22, 0, 4, 4, 34, c.bark[1]);
    for (let i = 0; i < 9; i++) {
      const a = (tau * i) / 8 + seed,
        r = i === 8 ? 0 : 12;
      oval(24 + r * Math.cos(a), 24 + r * Math.sin(a), 32 + 13 * hash(i, seed), 10, 10, 7, (x, y, z) =>
        hash(x, y, z) < 0.42
          ? 0
          : c.fern[Math.floor(hash(x >> 1, y >> 1, z) * 2.4 + (z > 38 ? 1.4 : 0))],
      );
    }
    for (let i = 0; i < 260; i++) {
      const x = Math.floor(hash(i, seed, 1) * 48),
        y = Math.floor(hash(i, seed, 2) * 48),
        z = 26 + Math.floor(hash(i, seed, 3) * 28);
      if (i % 5 === 0 && get(x, y, z)) put(x, y, z, c.firefly);
    }
  };
}

export function garden({ part, group, canvas, c }: Desert, land: Terrain) {
  const { floor } = cavern;
  const out = canvas("garden", "Светящаяся лагуна", "Подземный мир");
  const lagoon = (u: number, v: number) =>
    1 - (u / 165) ** 2 - ((v + 15) / 100) ** 2 + 0.34 * noise(u / 42, v / 42, 301);
  for (let u = -330; u <= 330; u++)
    for (let v = -260; v <= 230; v++) {
      const [x, y] = place(u, v).map(Math.round);
      if (!land.inside(x, y) || land.solid(x, y, floor) || !land.solid(x, y, floor - 1)) continue;
      const deep = lagoon(u, v);
      let color = 0;
      if (deep > 0.06) {
        const ripple = noise(u / 7, v / 15, 302) + 0.5 * noise(u / 3, v / 5, 303);
        const lit = hash(x, y, 304) < 0.05 + 0.14 * Math.max(0, deep);
        color = lit ? c.glow[Number(ripple > 0.35)] : c.lagoon[ripple > 0.45 ? 2 : deep > 0.45 ? 1 : 0];
      } else if (deep > 0) color = c.sands[6][2];
      else color = c.fern[Math.floor(1.7 + 1.2 * noise(u / 12, v / 12, 305) + hash(x, y, 306))];
      out.put(x, y, floor - 1, color);
      // Glowing roots and strings of moss hang below the desert.
      if (hash(x, y, 307) > 0.9965) {
        for (let z = 170; z < 280; z++)
          if (land.solid(x, y, z)) {
            const n = 10 + Math.floor(hash(x, y, 308) * 46);
            for (let k = 1; k <= n; k++) out.put(x, y, z - k, k === n ? c.firefly : c.fern[k % 3]);
            break;
          }
      }
      if (hash(x, y, 309) > 0.9982) out.put(x, y, floor + 14 + hash(y, x, 310) * 110, c.firefly);
    }
  // The rock pillar between the two mouths.
  for (let z = floor - 1; z < 246; z++) {
    const r = 21 + 13 * Math.abs((z - 160) / 110) ** 2;
    for (let i = -48; i <= 48; i++)
      for (let j = -48; j <= 48; j++) {
        const [x, y] = place(18, -78);
        const d = Math.hypot(i, j) - r - 5 * (hash((x + i) >> 3, (y + j) >> 3, z >> 4) - 0.5);
        if (d > 0 || d < -4) continue;
        const px = Math.round(x + i),
          py = Math.round(y + j);
        if (land.inside(px, py) && !land.solid(px, py, z))
          out.put(px, py, z, c.redwall[Math.floor(hash(z >> 2, px >> 4, py >> 4) * 3.99)]);
      }
  }
  out.finish();

  const ruins = group("ruins", "Затопленный город", "Подземный мир");
  const models = [
    part("ruin-tall", "Башня под песком", [48, 48, 176], tower(105, 3)),
    part("ruin-mid", "Дом под песком", [48, 48, 128], tower(66, 7)),
  ];
  const forest = group("glowwood", "Светлячковый лес", "Подземный мир");
  const trees = [1, 2].map((n) => part("glow-tree-" + n, "Дерево светлячков", [48, 48, 56], tree(n)));
  // A roof tells the garden from the open canyon at the same height.
  const fits = (x: number, y: number, h: number) =>
    land.ground(x, y) > 200 &&
    [-14, 0, 14].every((i) =>
      [-14, 0, 14].every((j) => land.inside(x + i, y + j) && !land.solid(x + i, y + j, floor + h)),
    );
  for (const [i, [u, v, n]] of [
    [-135, 70, 1],
    [-92, 100, 0],
    [-42, 118, 0],
    [8, 112, 1],
    [58, 122, 0],
    [104, 96, 1],
    [146, 66, 1],
  ].entries()) {
    const [x, y] = place(u, v).map(Math.round);
    if (fits(x, y, 50)) ruins(models[n], x, y, floor, i % 4);
  }
  let count = 0;
  for (let i = 0; i < 700 && count < 22; i++) {
    const u = -290 + 580 * hash(i, 1, 320),
      v = -170 + 330 * hash(i, 2, 320);
    const [x, y] = place(u, v).map(Math.round);
    if (lagoon(u, v) > -0.12 || !fits(x, y, 40)) continue;
    forest(trees[i % 2], x, y, floor, i % 4);
    count++;
  }
  const vapour = group("green-mist", "Туман лагуны", "Подземный мир");
  const mist = part("mist", "Изумрудный туман", [112, 80, 40], ({ oval }, c) => {
    for (const [x, y, z, r] of [
      [32, 40, 16, 26],
      [60, 34, 20, 30],
      [84, 46, 14, 24],
    ])
      oval(x, y, z, r, r * 0.9, r * 0.62, c.mist);
  });
  for (const [u, v, z] of [
    [-90, 20, 8],
    [70, 30, 16],
    [0, -60, 4],
  ]) {
    const [x, y] = place(u, v);
    vapour(mist, Math.round(x), Math.round(y), floor + z);
  }
}
