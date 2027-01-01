import { hash } from "./noise.ts";
import type { Terrain } from "./terrain.ts";
import { tau, type Desert, type Sculpt, type Tints } from "./world.ts";

type Puff = readonly [x: number, y: number, z: number, r: number];
// Billows are stacked spheres. Light scatters in the outer ten cells;
// the invisible centre stays empty and does not use the tracer's atlas.
function billow(puffs: readonly Puff[]) {
  return ({ oval }: Sculpt, c: Tints) => {
    for (const [x, y, z, r] of puffs)
      oval(x, y, z, r, r * 0.9, r * 0.84, (_x, _y, k) =>
        k < z - r * 0.55 ? 0 : k < z - r * 0.2 ? c.lilac : c.cloud,
      );
    for (const [x, y, z, r] of puffs) if (r > 18) oval(x, y, z, r - 10, r * 0.9 - 10, r * 0.84 - 10, 0);
  };
}

function devil({ put }: Sculpt, c: Tints) {
  for (let z = 0; z < 176; z++) {
    const r = 4 + 24 * (z / 176) ** 1.6,
      x = 36 + 6 * Math.sin(z / 26),
      y = 36 + 6 * Math.cos(z / 31);
    for (let a = 0; a < tau; a += 0.7 / r) {
      const lane = Math.sin(a * 2 - z * 0.13);
      if (lane < -0.1) continue;
      for (let k = 0; k < 5; k++) put(x + Math.cos(a) * (r - k), y + Math.sin(a) * (r - k), z, c.storm);
    }
  }
}

function balloon(tints: readonly number[]) {
  return (s: Sculpt, c: Tints) => {
    const { box, line, put } = s;
    const [a, b] = tints.map((n) => c.cloth[n]);
    const radius = (z: number) =>
      z > 34
        ? Math.sqrt(Math.max(0, 1 - ((z - 34) / 30) ** 2)) * 28
        : 7 + 21 * Math.sin(((z + 1) / 35) * (Math.PI / 2));
    for (let z = 0; z < 64; z++) {
      const r = radius(z),
        inner = Math.min(r - 2, radius(Math.min(63, z + 1)) - 1.5);
      for (let y = -29; y < 29; y++)
        for (let x = -29; x < 29; x++) {
          const d = Math.hypot(x + 0.5, y + 0.5);
          if (d > r || d < inner) continue;
          const gore = Math.floor(((Math.atan2(y, x) + Math.PI) / tau) * 16);
          const band = z > 30 && z < 38;
          put(
            32 + x,
            32 + y,
            z + 26,
            band ? ((gore + (z >> 1)) & 1 ? c.cloth[6] : b) : gore & 1 ? a : z > 54 ? b : c.cloth[6],
          );
        }
    }
    box(27, 27, 0, 10, 10, 8, (x, y, z) => (z === 7 ? c.brass : c.timber[1 + ((x + y + z) & 1)]));
    box(28, 28, 2, 8, 8, 6, 0);
    box(31, 31, 12, 3, 3, 2, c.ember);
    for (const x of [27, 36])
      for (const y of [27, 36]) line([x, y, 8], [32 + (x - 32) * 1.4, 32 + (y - 32) * 1.4, 27], c.dark);
  };
}

export function sky(world: Desert, land: Terrain) {
  const { part, group, canvas, c } = world;
  const bank = part(
    "bank-1",
    "Кучевой вал",
    [256, 128, 152],
    billow([
      [128, 64, 84, 72],
      [62, 60, 56, 52],
      [200, 66, 54, 50],
      [22, 66, 28, 28],
      [233, 62, 26, 26],
      [96, 70, 112, 40],
    ]),
  );
  const tuft = part(
    "bank-2",
    "Облако",
    [136, 68, 72],
    billow([
      [68, 34, 41, 38],
      [36, 35, 28, 28],
      [102, 32, 28, 28],
      [14, 34, 18, 16],
    ]),
  );
  const cloud = group("clouds", "Подсвеченные облака", "Пыльные облака");
  // The bank follows the far edges and leaves the canyon itself clear.
  for (const [x, y, z, big, turn] of [
    [34, 1290, 224, 0, 1],
    [270, 1590, 280, 1, 0],
    [590, 1850, 368, 1, 0],
    [860, 2014, 456, 0, 0],
    [1240, 1760, 256, 0, 2],
    [1560, 1440, 200, 0, 0],
    [2014, 1010, 152, 0, 1],
  ] as const)
    cloud(big ? bank : tuft, x, y, z, turn);
  cloud(tuft, 420, 1500, 952, 0, "Самое высокое облако");

  const whirl = group("devils", "Пыльные смерчи", "Пыльные облака");
  const vortex = part("devil", "Пыльный смерч", [80, 80, 176], devil);
  for (const [x, y] of [
    [420, 1180],
    [1700, 960],
  ])
    whirl(vortex, x, y, land.ground(x, y));

  const breath = group("haze", "Пыль в глубине каньона", "Пыльные облака");
  const drift = part("drift", "Полоса пыли", [176, 96, 40], ({ oval }, c) => {
    for (const [x, y, z, r] of [
      [44, 48, 16, 36],
      [88, 44, 20, 40],
      [132, 52, 14, 34],
    ])
      oval(x, y, z, r, r * 0.9, r * 0.48, c.haze);
  });
  for (const [x, y, z, turn] of [
    [1250, 210, 56, 1],
    [1040, 640, 70, 1],
    [930, 1050, 64, 0],
    [740, 1260, 60, 0],
  ] as const)
    breath(drift, x, y, z, turn);

  // Individual grains hang in the sunbeam above the river.
  const motes = canvas("motes", "Песчинки в луче", "Парящий песок");
  for (let i = 0; i < 330; i++) {
    const [x, y] = land.river[2 + Math.floor(hash(i, 1, 601) * (land.river.length - 3))];
    const u = Math.round(x + 300 * (hash(i, 2, 601) - 0.5)),
      v = Math.round(y + 260 * (hash(i, 3, 601) - 0.5)),
      z = Math.round(70 + 420 * hash(i, 4, 601) ** 1.2),
      s = 1 + Math.floor(hash(i, 5, 601) * 3.4);
    if (!land.inside(u, v) || land.ground(u, v) > z - 8) continue;
    // Keep every grain inside one storage block.
    motes.box(
      (u & ~7) + 2,
      (v & ~7) + 2,
      (z & ~7) + 2,
      s,
      s,
      s,
      i % 6 ? c.sands[i % 2][2 + (i % 2)] : c.gravel[0],
    );
  }
  motes.finish();

  const flight = group("balloons", "Воздушная экспедиция", "Воздушные шары");
  for (const [i, [x, y, z, tints]] of (
    [
      [1010, 520, 600, [0, 2]],
      [1420, 880, 640, [3, 1]],
      [560, 980, 690, [1, 0]],
      [1240, 1300, 760, [5, 2]],
      [1560, 330, 560, [2, 4]],
    ] as const
  ).entries())
    flight(
      part("balloon-" + i, "Воздушный шар " + (i + 1), [64, 64, 92], balloon(tints)),
      x,
      y,
      z,
      i % 4,
    );
}
