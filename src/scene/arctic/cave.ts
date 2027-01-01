import { hash, noise } from "../canyon/noise.ts";
import { CAVE_FLOOR, shaft, showcase, type Land } from "./land.ts";
import { explorer } from "./people.ts";
import { tau, type Arctic, type Sculpt, type Tints } from "./world.ts";

function crystals(seed: number, tall: number) {
  return ({ line, put }: Sculpt, c: Tints) => {
    for (let i = 0; i < 11; i++) {
      const a = tau * hash(i, seed),
        lean = 17 * hash(i, seed, 1),
        h = tall * (0.35 + 0.65 * hash(i, seed, 2)) * (1 - lean / 40);
      const foot = [24 + lean * 0.45 * Math.cos(a), 24 + lean * 0.45 * Math.sin(a)] as const;
      const tip = [24 + lean * Math.cos(a), 24 + lean * Math.sin(a), h] as const;
      const tint = i % 3 === 0 ? c.crystal[(i / 3 + seed) % 3] : c.geode[i % 3];
      line([...foot, 0], tip, tint, 3 + (i % 3));
      // A slim point finishes every prism.
      for (let k = 1; k < 5; k++) put(tip[0], tip[1], tip[2] + 1 + k, tint);
    }
  };
}

// The mammoth walks towards negative X and faces the cut wall in profile.
function mammoth({ box, oval, line }: Sculpt, c: Tints) {
  const coat = (x: number, y: number, z: number) => {
    const lock = noise(x / 3, y / 3, z >> 4) + 0.9 * (hash(x, y >> 1, z >> 2) - 0.5);
    return c.fur[Math.max(0, Math.min(3, Math.round(1.4 + 1.3 * lock + (z > 82 ? 0.7 : 0))))];
  };
  oval(90, 32, 62, 40, 20, 26, coat);
  oval(72, 32, 80, 19, 15, 16, coat);
  oval(48, 32, 78, 18, 15, 21, coat);
  oval(48, 32, 98, 10, 10, 8, coat);
  for (const [x, y] of [
    [66, 19],
    [66, 45],
    [112, 20],
    [112, 44],
  ]) {
    for (let z = 12; z < 56; z++)
      oval(x + (x < 80 && y < 32 ? (z - 50) * 0.22 : 0), y, z, 8.5, 7, 1, coat);
    box(x - 7 - (x < 80 && y < 32 ? 8 : 0), y - 5, 10, 14, 11, 3, c.fur[0]);
  }
  // Long belly hair hangs in uneven locks.
  for (let x = 58; x < 124; x++)
    for (const y of [15, 16, 48, 49]) {
      const h = 14 + 15 * hash(x >> 1, y, 5);
      for (let k = 0; k < h; k++) if (hash(x, k >> 3, y) > 0.12) box(x, y, 52 - k, 1, 1, 1, coat);
    }
  for (const y of [15, 48]) oval(58, y, 80, 9, 2, 12, coat);
  for (let i = 0; i <= 60; i++) {
    const t = i / 60;
    const x = 34 - 12 * Math.sin(t * 2.4),
      z = 70 - 54 * t;
    oval(x, 32, z, 6 - 3 * t, 6 - 3 * t, 2, coat);
    for (const s of [-1, 1]) {
      const a = t * 3.5;
      box(
        36 - 27 * Math.sin(a) - 2,
        32 + s * (9 + 8 * Math.sin(t * Math.PI)) - 2,
        58 - 27 * (1 - Math.cos(a)) + 24 * t,
        5 - 2 * t,
        5 - 2 * t,
        4,
        c.ivory[Number(t > 0.4)],
      );
    }
  }
  for (const y of [20, 44]) box(37, y, 84, 3, 2, 3, c.dark);
  line([128, 32, 66], [136, 32, 40], c.fur[0], 3);
}

export function cave({ part, group, canvas, c }: Arctic, land: Land) {
  const out = canvas("icicles", "Сталактиты и лагуна", "Ледяная пещера");
  const roofed = (x: number, y: number) => land.cave(x, y) > 0;
  for (let y = 120; y < 340; y++)
    for (let x = 230; x < 700; x++) {
      if (!roofed(x, y)) continue;
      if (land.pool(x, y) > 0) {
        for (let z = CAVE_FLOOR - 8; z < CAVE_FLOOR; z++) out.put(x, y, z, c.water);
        if (hash(x, y, 301) > 0.988) out.put(x, y, CAVE_FLOOR - 8, c.plankton);
      }
    }
  for (let i = 0; i < 170; i++) {
    const x = Math.round(250 + 430 * hash(i, 1, 302)),
      y = Math.round(128 + 220 * hash(i, 2, 302));
    if (!roofed(x, y) || !roofed(x + 4, y + 4) || Math.hypot(x - shaft.x, y - shaft.y) < 52) continue;
    const roof = land.cave(x, y),
      room = roof - CAVE_FLOOR;
    const pillar = i % 23 === 0 && land.pool(x, y) < -0.4;
    const length = pillar ? room : Math.min(room * 0.7, 14 + 54 * hash(i, 3, 302) ** 2);
    const wide = pillar ? 9 : 1.6 + length / 17;
    for (let k = -3; k < length; k++) {
      const t = k / length;
      const r = pillar ? wide * (0.55 + 1.5 * (t - 0.5) ** 2) : wide * (1 - t) + 0.6;
      for (let b = Math.ceil(-r); b <= r; b++)
        for (let a = Math.ceil(-r); a <= r; a++)
          if (a * a + b * b <= r * r + 0.3)
            out.put(x + a, y + b, roof - k, i % 4 ? c.clearIce : c.blueIce);
    }
  }
  out.finish("Ледяной блок");

  const veins = group("crystals", "Светящиеся кристаллы", "Ледяная пещера");
  const kindsOf = [
    part("crystal-1", "Друза кристаллов", [48, 48, 56], crystals(3, 44)),
    part("crystal-2", "Высокая друза", [48, 48, 80], crystals(7, 68)),
    part("crystal-3", "Исполинская друза", [48, 48, 120], crystals(13, 104)),
  ];
  for (const [i, [x, y, n]] of [
    [318, 176, 0],
    [310, 262, 1],
    [362, 322, 2],
    [426, 312, 1],
    [548, 312, 2],
    [612, 256, 1],
    [624, 180, 0],
    [492, 306, 0],
  ].entries())
    if (roofed(x, y)) veins(kindsOf[n], x, y, CAVE_FLOOR - 2, i % 4);

  const block = group("showcase", "Мамонт во льду", "Ледяная пещера");
  const cube = part("clear-ice", "Прозрачный лёд", [64, 32, 32], ({ box }, c) =>
    box(0, 0, 0, 64, 32, 32, c.clearIce),
  );
  for (let x = 32; x < showcase.w; x += 64)
    for (const y of [16, 48])
      for (let z = 0; z < showcase.h; z += 32)
        block(cube, showcase.x + x, showcase.y + y, showcase.z + z);
  const beast = part("mammoth", "Мамонт", [144, 64, 112], mammoth);
  block(beast, showcase.x + 94, showcase.y + 32, showcase.z - 8);
  // Air bubbles and cracks show how clear the old ice is.
  const flaws = canvas("flaws", "Пузырьки воздуха", "Ледяная пещера");
  for (let i = 0; i < 240; i++) {
    const x = showcase.x + 4 + 184 * hash(i, 1, 303),
      y = showcase.y + 2 + 58 * hash(i, 2, 303),
      z = showcase.z + 4 + 120 * hash(i, 3, 303);
    for (let k = 0; k < 1 + (i % 4); k++) flaws.put(x, y, z + k * 2, c.snow[1][3]);
  }
  flaws.finish();

  const crew = group("cavers", "Исследователи пещеры", "Ледяная пещера");
  const lantern = [0, 1].map((n) =>
    part("caver-" + n, "Исследователь", [16, 16, 24], explorer(n, true)),
  );
  for (const [i, [x, y]] of [
    [404, 148],
    [424, 140],
    [560, 158],
  ].entries())
    crew(lantern[i % 2], x, y, CAVE_FLOOR, i);
  const glow = group("beam", "Луч в пещере", "Ледяная пещера");
  const ray = part("beam", "Снежная пыль", [64, 64, 128], ({ oval }, c) => {
    for (let z = 0; z < 128; z++) oval(32, 32, z, 15, 15, 0.9, c.drift);
  });
  glow(ray, shaft.x, shaft.y, CAVE_FLOOR + 6);
}
