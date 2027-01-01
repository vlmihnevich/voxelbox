import { clamp, hash, noise, smooth } from "../canyon/noise.ts";
import { lake, plinth, station, type Land } from "./land.ts";
import { rafts } from "./sea.ts";
import { tau, type Arctic, type Sculpt, type Tints } from "./world.ts";

const spring = { x: 1336, y: 1010 };

function pine(height: number, seed: number) {
  return ({ box, put }: Sculpt, c: Tints) => {
    box(14, 14, 0, 4, 4, height * 0.4, c.bark[1]);
    for (let z = Math.round(height * 0.16); z < height; z++) {
      const t = (z - height * 0.16) / (height * 0.84);
      const tier = (z * 0.12) % 1;
      const r = (1 - t) * 14 * (1.05 - 0.55 * tier) + 0.8;
      for (let y = -15; y < 16; y++)
        for (let x = -15; x < 16; x++) {
          const d = Math.hypot(x, y) + 1.8 * hash(x, y, seed + (z >> 1));
          if (d > r || d < r - 5) continue;
          // Snow lies on the outer edge of every tier of branches.
          const laden = tier > 0.45 && hash(x >> 1, y >> 1, seed) < 0.72;
          put(
            16 + x,
            16 + y,
            z,
            laden
              ? c.snow[y > 0 ? 0 : 1][2 + (x & 1)]
              : c.pine[clamp(Math.floor(3.4 * hash(x, y, z) + t), 0, 3)],
          );
        }
    }
  };
}

function boulder(seed: number) {
  return ({ oval }: Sculpt, c: Tints) => {
    for (let i = 0; i < 5; i++) {
      const r = 6 + 7 * hash(i, 1, seed),
        x = 14 + 12 * hash(i, 3, seed),
        y = 14 + 12 * hash(i, 4, seed),
        z = 2 + 3 * hash(i, 5, seed);
      oval(x, y, z, r, r * 0.9, r * 0.9, (u, v, k) => {
        const cap = k > z + r * (0.2 + 0.25 * hash(u >> 2, v >> 2, seed));
        return cap
          ? c.snow[1][2 + ((u + v) & 1)]
          : c.slate[Math.floor(hash(u >> 2, v >> 2, k >> 2) * 3.9)];
      });
    }
  };
}

// Wind has carved the oldest ice into leaning glass blades.
function blades(seed: number) {
  return ({ box }: Sculpt, c: Tints) => {
    for (let i = 0; i < 7; i++) {
      const x = 8 + 26 * hash(i, 1, seed),
        y = 8 + 26 * hash(i, 2, seed),
        h = 18 + 42 * hash(i, 3, seed) ** 1.5,
        w = 6 + 6 * hash(i, 4, seed);
      const lean = 0.28 * (hash(i, 5, seed) - 0.3);
      for (let z = 0; z < h; z++) {
        const t = 1 - z / h;
        box(
          x + lean * z,
          y - lean * z * 0.6,
          z,
          w * t + 1,
          w * t * 0.7 + 1,
          1,
          i % 3 ? c.blueIce : c.ice[3 + ((z >> 3) & 1)],
        );
      }
    }
  };
}

// Heads point towards negative X in all animal models.
function bear(size: number) {
  return ({ oval, box }: Sculpt, c: Tints) => {
    const k = size;
    const coat = (x: number, y: number, z: number) =>
      c.pelt[hash(x >> 1, y >> 1, z >> 1) > 0.55 ? 2 : 1];
    oval(26 * k, 12 * k, 15 * k, 15 * k, 8 * k, 8 * k, coat);
    oval(16 * k, 12 * k, 17 * k, 8 * k, 7 * k, 7 * k, coat);
    oval(7 * k, 12 * k, 19 * k, 6 * k, 5 * k, 5 * k, coat);
    box(0, 10 * k, 16 * k, 4 * k, 4 * k, 4 * k, c.pelt[0]);
    box(0, 11 * k, 18 * k, 1, 2, 2, c.dark);
    for (const y of [8, 15]) {
      box(8 * k, y * k, 23 * k, 2, 2, 2, c.pelt[0]);
      box(3 * k, y * k, 20 * k, 1, 1, 1, c.dark);
      for (const x of [14, 33]) box(x * k, (y - 1) * k, 0, 6 * k, 5 * k, 12 * k, coat);
    }
  };
}
function seal({ oval, box }: Sculpt, c: Tints) {
  oval(17, 8, 5, 12, 5, 5, (x, y, z) => (hash(x >> 1, y >> 1, z >> 1) > 0.8 ? c.seal[1] : c.seal[0]));
  oval(7, 8, 9, 5, 4, 5, c.seal[1]);
  box(1, 7, 8, 3, 3, 2, c.seal[2]);
  for (const y of [5, 11]) box(4, y, 11, 1, 1, 1, c.dark);
  for (const s of [-1, 1]) {
    box(11, 7 + s * 6, 0, 6, 3, 1, c.seal[0]);
    box(27, 7 + s * 3, 1, 5, 2, 2, c.seal[0]);
  }
}
function walrus({ oval, box }: Sculpt, c: Tints) {
  oval(25, 13, 9, 17, 9, 9, (x, y, z) => c.fur[hash(x >> 1, y >> 1, z >> 1) > 0.7 ? 3 : 2]);
  oval(11, 13, 17, 8, 7, 9, c.fur[2]);
  oval(5, 13, 16, 4, 6, 4, c.pelt[0]);
  for (const y of [9, 16]) box(3, y, 3, 2, 2, 11, c.ivory[1]);
  for (const y of [8, 18]) box(6, y, 21, 1, 1, 2, c.dark);
  for (const s of [-1, 1]) box(12, 12 + s * 10, 0, 9, 4, 2, c.fur[1]);
}
function reindeer({ box, line }: Sculpt, c: Tints) {
  box(9, 7, 12, 17, 7, 8, c.fur[2]);
  box(24, 8, 14, 3, 5, 6, c.pelt[2]);
  box(5, 8, 16, 6, 5, 8, c.pelt[1]);
  box(1, 8, 22, 7, 5, 5, c.fur[1]);
  for (const x of [10, 22]) for (const y of [7, 12]) box(x, y, 0, 2, 2, 12, c.fur[1]);
  for (const s of [-1, 1]) {
    line([6, 10 + s * 2, 27], [11, 10 + s * 7, 35], c.ivory[0], 2);
    line([11, 10 + s * 7, 35], [6, 10 + s * 9, 42], c.ivory[0], 2);
    line([9, 10 + s * 5, 31], [3, 10 + s * 6, 35], c.ivory[0]);
  }
}
function bird({ box, line }: Sculpt, c: Tints) {
  box(5, 11, 2, 9, 3, 3, c.pelt[2]);
  box(2, 11, 3, 3, 3, 3, c.pelt[2]);
  box(0, 12, 4, 2, 1, 1, c.paint[2]);
  for (const s of [-1, 1]) {
    line([8, 12 + s * 2, 4], [9, 12 + s * 7, 7], c.pelt[1], 2);
    line([9, 12 + s * 7, 7], [12, 12 + s * 11, 5], c.husky[1], 2);
  }
}

// Water froze while it was falling from the glacier into the lake.
function icefall({ canvas, c }: Arctic, land: Land) {
  const out = canvas("icefall", "Замёрзший водопад", "Леса и источники");
  for (let y = lake.y - 62; y <= lake.y + 46; y++) {
    let x = lake.x;
    while (x > 850 && land.ground(x, y) < lake.level + 60) x--;
    const lip = land.ground(x, y);
    const fray = smooth(0, 16, Math.min(y - lake.y + 62, lake.y + 46 - y));
    const strand = noise(y / 6, 1, 501),
      wide = noise(y / 19, 2, 501);
    const stop = lip - (1 - fray) * 70 * hash(y >> 2, 3, 501);
    for (let z = lake.level - 8; z < stop + 2; z++) {
      const t = (stop - z) / (stop - lake.level);
      const bulge = 4 + 4 * strand + 4 * wide + 11 * t ** 2.2 + 3 * noise(y / 7, z / 23, 502);
      for (let k = 0; k <= bulge * fray + 1; k++) {
        const face = k > bulge * fray - 1;
        const white = face && noise(y / 3, z / 30, 503) > 0.34;
        out.put(x + 1 + k, y, z, white ? c.snow[1][3] : strand > 0.15 ? c.blueIce : c.milkIce);
      }
    }
    for (let k = 0; k < 26; k++)
      if (hash(y >> 1, k, 504) > 0.3) out.put(x - k, y, land.ground(x - k, y), c.ice[5]);
  }
  // The lake itself is a clear lens with white fracture lines.
  for (let y = lake.y - lake.ry - 12; y < lake.y + lake.ry + 12; y++)
    for (let x = lake.x - lake.rx - 12; x < lake.x + lake.rx + 12; x++) {
      if (land.ground(x, y) !== lake.level - 8) continue;
      const crack =
        Math.abs(noise(x / 44, y / 38, 505)) < 0.025 || Math.abs(noise(x / 23, y / 29, 506)) < 0.018;
      for (let z = lake.level - 8; z < lake.level; z++)
        out.put(x, y, z, crack && z === lake.level - 1 ? c.ice[6] : c.clearIce);
      if (noise(x / 31, y / 17, 507) > 0.42) out.put(x, y, lake.level, land.snow(x, y, 0));
    }
  out.finish("Ледяной блок");
}

// Warm terraces spill down the slope; steam rises from the upper pools.
function terraces({ canvas, c }: Arctic, land: Land) {
  const out = canvas("terraces", "Тёплые террасы", "Леса и источники");
  const basins = [
    [0, 34, 40, 26],
    [-34, 2, 30, 18],
    [30, -4, 32, 14],
    [-6, -30, 30, 8],
    [-48, -40, 24, 4],
    [34, -48, 26, 3],
  ];
  const base = land.ground(spring.x, spring.y) - 6;
  for (let j = -90; j <= 90; j++)
    for (let i = -90; i <= 90; i++) {
      const x = spring.x + i,
        y = spring.y + j;
      let level = 0,
        rim = 0;
      for (const [u, v, r, h] of basins) {
        const d = r - Math.hypot(i - u, j - v) + 4 * noise(x / 9, y / 9, 511);
        if (d > 0 && h > level) {
          level = h;
          rim = d;
        }
      }
      if (!level) continue;
      const top = base + level;
      const lowest = Math.min(land.ground(x, y), top - 10);
      for (let z = lowest; z <= top; z++) {
        const wet = rim > 3.4 && z > top - 6;
        if (wet) {
          if (z < top) out.put(x, y, z, z === top - 5 ? c.mineral[2] : c.spring);
        } else if (rim < 3.4 || z > top - 8)
          out.put(
            x,
            y,
            z,
            c.mineral[
              clamp(Math.floor(1.6 + 1.8 * noise(x / 6, y / 6, z >> 1) + (z > top - 2 ? 0.8 : 0)), 0, 3)
            ],
          );
      }
    }
  out.finish();
}

export function nature(world: Arctic, land: Land) {
  const { part, group, c } = world;
  icefall(world, land);
  terraces(world, land);
  const vapour = group("steam", "Пар над источниками", "Леса и источники");
  const puff = part("steam", "Клуб пара", [48, 48, 96], ({ oval }) => {
    for (const [x, y, z, r] of [
      [24, 24, 14, 13],
      [20, 26, 32, 15],
      [27, 22, 54, 17],
      [22, 25, 76, 14],
    ])
      oval(x, y, z, r, r, r, c.steam);
  });
  for (const [x, y, z] of [
    [2, 34, 24],
    [32, -4, 14],
  ])
    vapour(puff, spring.x + x, spring.y + y, land.ground(spring.x, spring.y) + z - 4);

  const wood = group("forest", "Заснеженный лес", "Леса и источники");
  const pines = [44, 58, 72].map((h, i) =>
    part("pine-" + i, "Заснеженная сосна", [32, 32, h + 4], pine(h, 7 + i)),
  );
  let trees = 0;
  for (let i = 0; i < 2600 && trees < 80; i++) {
    const x = 8 * Math.round((1010 + 700 * hash(i, 1, 521)) / 8),
      y = 8 * Math.round((640 + 640 * hash(i, 2, 521)) / 8);
    const h = land.ground(x, y);
    if (h < 168 || land.tilt(x, y, 10) > 22 || noise(x / 100, y / 100, 522) < -0.12) continue;
    if (((x - lake.x) / (lake.rx + 34)) ** 2 + ((y - lake.y) / (lake.ry + 30)) ** 2 < 1) continue;
    if (Math.hypot((x - station.x) / 230, (y - station.y) / 145) < 1) continue;
    if (Math.hypot(x - spring.x, y - spring.y) < 98) continue;
    wood(pines[i % 3], x, y, h - 3, i % 4);
    trees++;
  }

  const stones = group("boulders", "Валуны под снегом", "Леса и источники");
  const rocks = [3, 9].map((n) => part("boulder-" + n, "Валун", [40, 40, 24], boulder(n)));
  let count = 0;
  for (let i = 0; i < 700 && count < 24; i++) {
    const x = Math.round(270 + 1420 * hash(i, 1, 531)),
      y = Math.round(330 + 860 * hash(i, 2, 531));
    if (land.wet(x, y) || land.ground(x, y) < 140 || land.tilt(x, y, 16) > 9) continue;
    // Bare rock only shows beyond the ice cliff.
    if (x < land.edge(y) + 20) continue;
    if (
      Math.max(Math.abs(x - plinth.x), Math.abs(y - plinth.y)) < 130 ||
      Math.hypot(x - station.x, y - station.y) < 215
    )
      continue;
    if (Math.hypot(x - 420, y - 430) < 170 || Math.hypot(x - spring.x, y - spring.y) < 110) continue;
    if (land.ground(x, y) < lake.level && Math.hypot(x - lake.x, y - lake.y) < lake.rx) continue;
    stones(rocks[i % 2], x, y, land.ground(x, y) - 5, i % 4);
    count++;
  }

  const garden = group("blades", "Сад ледяных клинков", "Ледник и горы");
  const shards = [2, 6].map((n) => part("blades-" + n, "Ледяные клинки", [48, 48, 64], blades(n)));
  for (const [i, [x, y]] of [
    [796, 652],
    [840, 700],
    [792, 740],
    [452, 730],
    [404, 768],
    [470, 790],
    [848, 800],
    [560, 700],
  ].entries())
    garden(shards[i % 2], x, y, land.ground(x, y) - 3, i % 4);

  const fauna = group("fauna", "Звери на льдинах", "Морские обитатели");
  const deck = (x: number, y: number) => {
    // Rafts lie three cells above the sea.
    for (const raft of rafts) if (Math.hypot(x - raft.x, y - raft.y) < raft.r) return 130;
    return land.ground(x, y);
  };
  const [mother, cub] = [
    part("bear", "Белая медведица", [44, 25, 26], bear(1)),
    part("cub", "Медвежонок", [24, 14, 14], bear(0.5)),
  ];
  const [pup, tusker] = [
    part("seal", "Тюлень", [32, 16, 14], seal),
    part("walrus", "Морж", [44, 26, 27], walrus),
  ];
  for (const [model, x, y, turn] of [
    [mother, 1262, 194, 0],
    [cub, 1292, 206, 0],
    [cub, 1288, 184, 1],
    [tusker, 1050, 210, 0],
    [tusker, 1080, 246, 3],
    [tusker, 1026, 254, 1],
    [pup, 1576, 230, 1],
    [pup, 1594, 250, 0],
    [pup, 1562, 254, 2],
    [mother, 1392, 468, 2],
    [pup, 1424, 484, 0],
  ] as const)
    fauna(model, x, y, deck(x, y), turn);

  const herd = group("herd", "Олени и птицы", "Леса и источники");
  const deer = part("reindeer", "Северный олень", [28, 20, 44], reindeer);
  for (const [i, [x, y]] of [
    [676, 640],
    [708, 664],
    [668, 690],
    [1290, 790],
    [1322, 812],
    [1254, 772],
  ].entries())
    herd(deer, x, y, land.ground(x, y) - 1, i % 4);
  const gull = part("gull", "Полярная чайка", [16, 24, 10], bird);
  for (let i = 0; i < 9; i++) {
    const a = (tau * i) / 9;
    herd(
      gull,
      8 * Math.round((1230 + 190 * Math.cos(a)) / 8),
      8 * Math.round((330 + 110 * Math.sin(a)) / 8),
      288 + 8 * ((i * 5) % 7),
      i % 4,
    );
  }
}
