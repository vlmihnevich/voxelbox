import { clamp, hash, noise } from "./noise.ts";
import { ground as kinds, type Terrain } from "./terrain.ts";
import { EDGE, tau, type Desert, type Part, type Sculpt, type Tints } from "./world.ts";

function saguaro(height: number, arms: readonly (readonly [side: number, at: number, up: number])[]) {
  return ({ box }: Sculpt, c: Tints) => {
    const flesh = (x: number, y: number, z: number) =>
      hash(x, y, z >> 2) > 0.93 ? c.straw[2] : c.green[(x + y) % 2 ? 1 : 2 + Number(z % 9 === 0)];
    const column = (x: number, y: number, z: number, h: number, w: number) => {
      box(x - w, y - w + 1, z, 2 * w, 2 * w - 2, h, flesh);
      box(x - w + 1, y - w, z, 2 * w - 2, 2 * w, h, flesh);
      box(x - w + 1, y - w + 1, z + h, 2 * w - 2, 2 * w - 2, 1, c.green[3]);
    };
    column(16, 16, 0, height, 4);
    box(14, 14, height + 1, 3, 3, 1, c.bloom[2]);
    for (const [side, at, up] of arms) {
      box(side > 0 ? 19 : 5, 14, at, 8, 5, 5, flesh);
      column(16 + side * 10, 16, at, up, 3);
      box(15 + side * 10, 15, at + up + 1, 2, 2, 1, c.bloom[0]);
    }
  };
}

function shrub(seed: number, tint: "sage" | "straw" | "green") {
  return ({ line, put }: Sculpt, c: Tints) => {
    for (let i = 0; i < 26; i++) {
      const a = tau * hash(i, seed),
        r = 3 + 5 * hash(i, seed, 1),
        h = 3 + 7 * hash(i, seed, 2);
      const x = 8 + r * Math.cos(a),
        y = 8 + r * Math.sin(a);
      line([8, 8, 0], [x, y, h], c[tint][i % 3]);
      if (tint === "green") put(x, y, h + 1, c.bloom[i % 2]);
    }
  };
}

function prickly({ oval, put }: Sculpt, c: Tints) {
  for (let i = 0; i < 11; i++) {
    const x = 6 + 13 * hash(i, 1, 41),
      y = 6 + 12 * hash(i, 2, 41),
      z = 4 + 8 * hash(i, 3, 41);
    oval(x, y, z, 4, 2, 5, (_, k, l) => c.green[2 + ((k + l) & 1)]);
    put(x, y, z + 6, c.bloom[i % 2]);
  }
}

function palm(height: number, seed: number) {
  return ({ box, line, put }: Sculpt, c: Tints) => {
    const lean = 5 * (hash(seed, 1) - 0.5);
    for (let z = 0; z < height; z++) {
      const x = 32 + lean * (z / height) ** 2 * 2;
      box(x - 2, 30, z, 4 - Number(z > height * 0.6), 4, 1, z % 5 < 2 ? c.bark[2] : c.bark[1]);
    }
    const cx = 32 + lean * 2;
    for (let i = 0; i < 15; i++) {
      const a = (tau * i) / 15 + 0.2 * hash(i, seed),
        reach = 20 + 7 * hash(i, seed, 2),
        lift = i % 3 === 0 ? 13 : i % 3 === 1 ? 7 : 1;
      for (let t = 0; t <= 1; t += 0.025) {
        const x = cx + Math.cos(a) * reach * t,
          y = 32 + Math.sin(a) * reach * t,
          z = height + lift * Math.sin(t * 2.4) - 17 * t * t;
        put(x, y, z, c.olive[2]);
        const w = Math.round(4.4 * Math.sin(Math.min(1, t * 1.1 + 0.12) * Math.PI));
        for (let k = 1; k <= w; k++)
          for (const s of [-1, 1])
            put(x - Math.sin(a) * k * s, y + Math.cos(a) * k * s, z - k * 0.8, c.olive[(i + k) % 3]);
      }
    }
    line([cx - 2, 30, height - 2], [cx + 2, 34, height - 2], c.straw[1], 3);
  };
}

function boulders(seed: number, w: number) {
  return ({ box }: Sculpt, c: Tints) => {
    for (let i = 0; i < 6; i++) {
      const s = Math.round(w * (0.24 + 0.3 * hash(i, seed)) * (i ? 0.7 : 1.4)),
        h = Math.max(2, Math.round(s * (0.5 + 0.4 * hash(i, seed, 5))));
      const x = Math.round((w - s) * (i ? hash(i, seed, 3) : 0.4)),
        y = Math.round((w - s) * (i ? hash(i, seed, 4) : 0.5));
      const paint = (a: number, b: number, z: number) =>
        z === h - 1
          ? c.limestone[2 + (hash(a >> 1, b >> 1, seed) > 0.7 ? 1 : 0)]
          : c.gravel[Math.floor(hash(a >> 2, b >> 2, z >> 2) * 2.99)];
      box(x, y + 1, 0, s, s - 2, h, paint);
      box(x + 1, y, 0, s - 2, s, h, paint);
    }
  };
}

// Wind has worn these pillars at a different rate in every bed.
function hoodoo(height: number, seed: number) {
  return ({ box }: Sculpt, c: Tints) => {
    const beds = [c.redwall, c.ledges, c.cream, c.coral, c.white];
    for (let z = 0; z < height; z++) {
      const bed = Math.floor(z / 11 + hash(seed, 8) * 5),
        hard = hash(bed, seed) > 0.45;
      const r =
        (hard ? 9.5 : 6.5) * (1.15 - (0.35 * z) / height) +
        1.2 * noise(z / 5, seed, 31) +
        (z < 7 ? 5 - z * 0.6 : 0);
      const cap = z > height - 10 ? 6 - Math.abs(z - height + 5) * 0.6 : 0;
      for (let y = -17; y < 17; y++)
        for (let x = -17; x < 17; x++) {
          const d = Math.hypot(x + 0.5, y + 0.5) + hash(x >> 2, y >> 2, seed) * 2;
          if (d < r + cap && (d > r + cap - 4 || z > height - 3 || cap > 0 || z % 11 < 2))
            box(
              17 + x,
              17 + y,
              z,
              1,
              1,
              1,
              cap > 1
                ? c.caprock[Math.floor(hash(x, y, z >> 1) * 2.99)]
                : beds[bed % 5][Math.floor(hash(z >> 1, seed) * 3.2)],
            );
        }
    }
  };
}

export function nature({ part, group }: Desert, land: Terrain) {
  const cacti: Part[] = [
    part(
      "saguaro-1",
      "Сагуаро",
      [32, 32, 56],
      saguaro(50, [
        [1, 20, 20],
        [-1, 14, 24],
      ]),
    ),
    part("saguaro-2", "Сагуаро с одной рукой", [32, 32, 44], saguaro(38, [[-1, 13, 14]])),
    part("saguaro-3", "Молодой сагуаро", [32, 32, 32], saguaro(25, [])),
    part("prickly", "Опунция", [26, 26, 20], prickly),
  ];
  const shrubs = [
    part("sage", "Полынь", [17, 17, 14], shrub(1, "sage")),
    part("dry", "Сухой куст", [17, 17, 14], shrub(2, "straw")),
    part("bloom", "Цветущий креозот", [17, 17, 14], shrub(3, "green")),
  ];
  const palms = [
    part("palm-1", "Высокая пальма", [64, 64, 72], palm(54, 1)),
    part("palm-2", "Пальма", [64, 64, 56], palm(38, 2)),
  ];
  const stones = [
    part("stones-1", "Глыбы", [30, 30, 24], boulders(1, 30)),
    part("stones-2", "Камни", [20, 20, 16], boulders(2, 20)),
    part("stones-3", "Обломки", [12, 12, 10], boulders(5, 12)),
  ];
  const pillars = [1, 2, 3].map((n) =>
    part("hoodoo-" + n, "Худу " + n, [34, 34, 60 + n * 24], hoodoo(60 + n * 24, n)),
  );

  const plant = group("flora", "Кактусы и кустарники", "Растения");
  const grove = group("palms", "Пальмовые рощи", "Растения");
  const rubble = group("rubble", "Осыпи и валуны", "Камни");
  const spires = group("hoodoos", "Каменные столбы", "Камни");

  // Take the lowest corner so that nothing floats on a slope.
  function footing(x: number, y: number, r: number, drop: number) {
    let min = 9999,
      max = 0;
    for (const i of [-r, 0, r])
      for (const j of [-r, 0, r]) {
        if (land.wet(x + i, y + j)) return -1;
        const z = land.ground(x + i, y + j);
        min = Math.min(min, z);
        max = Math.max(max, z);
      }
    return max - min <= drop ? min : -1;
  }
  const taken = new Set<number>();
  function scatter(
    n: number,
    seed: number,
    r: number,
    drop: number,
    use: (x: number, y: number, z: number, i: number) => boolean,
  ) {
    let done = 0;
    for (let i = 0; i < n * 30 && done < n; i++) {
      const x = Math.floor(hash(i, seed, 501) * EDGE),
        y = Math.floor(hash(i, seed, 502) * EDGE);
      const cell = (x >> 4) + 128 * (y >> 4);
      if (!land.inside(x, y) || taken.has(cell) || Math.abs(y - land.railway) < 24) continue;
      const z = footing(x, y, r, drop);
      if (z < 0 || !use(x, y, z, i)) continue;
      taken.add(cell);
      done++;
    }
  }
  const open = (x: number, y: number) => land.kind(x, y) !== kinds.painted;
  scatter(16, 1, 10, 9, (x, y, z, i) => {
    // Columns gather in two weathered groves on the open desert.
    const d = Math.min(Math.hypot(x - 560, y - 600), Math.hypot(x - 1120, y - 1340));
    if (d > 170 || !open(x, y)) return false;
    spires(pillars[i % 3], x, y, z - 1, i % 4);
    return true;
  });
  scatter(26, 2, 6, 14, (x, y, z, i) => {
    const pool = Math.min(...land.pools.map((p) => Math.hypot(x - p.x, y - p.y)));
    if (pool > 125 && !(z < 60)) return false;
    grove(palms[i % 2], x, y, z - 1, i % 4);
    return true;
  });
  scatter(160, 3, 4, 5, (x, y, z, i) => {
    if (z < 60 || !open(x, y) || land.kind(x, y) === kinds.salt || noise(x / 130, y / 130, 511) < -0.2)
      return false;
    plant(cacti[i % 4], x, y, z - 1, (i >> 2) % 4);
    return true;
  });
  scatter(260, 4, 4, 6, (x, y, z, i) => {
    if (land.kind(x, y) === kinds.salt && hash(i, 7) < 0.7) return false;
    plant(shrubs[i % 3], x, y, z - 1, (i >> 2) % 4);
    return true;
  });
  scatter(210, 5, 5, 16, (x, y, z, i) => {
    rubble(stones[clamp(Math.floor(hash(i, 9) * 3.6), 0, 2)], x, y, z - 1, i % 4);
    return true;
  });
}
