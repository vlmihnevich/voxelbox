import { hash, noise, smooth } from "../canyon/noise.ts";
import { HEIGHT, type Arctic, type Canvas, type Sculpt, type Tints } from "./world.ts";

type Puff = readonly [x: number, y: number, z: number, r: number];
// Billows are stacked spheres. Light scatters in the outer eight cells;
// the invisible centre stays empty and does not use the tracer's atlas.
function billow(puffs: readonly Puff[]) {
  return ({ oval }: Sculpt, c: Tints) => {
    for (const [x, y, z, r] of puffs)
      oval(x, y, z, r, r * 0.9, r * 0.84, (_x, _y, k) =>
        k < z - r * 0.55 ? 0 : k < z - r * 0.15 ? c.belly : c.cloud,
      );
    for (const [x, y, z, r] of puffs) if (r > 18) oval(x, y, z, r - 8, r * 0.9 - 8, r * 0.84 - 8, 0);
  };
}

type Curtain = {
  from: number;
  to: number;
  y: number;
  sway: number;
  base: number;
  tall: number;
  seed: number;
};
// Rays of different length hang from one folded ribbon.
function aurora(out: Canvas, c: Tints, { from, to, y, sway, base, tall, seed }: Curtain) {
  const seen = new Set<number>();
  for (let t = 0; t <= 1; t += 0.0003) {
    const fold = 26 * Math.sin(t * 31 + seed) * (0.4 + 0.6 * noise(t * 5, seed, 601) ** 2);
    const x = Math.round(from + (to - from) * t + 0.7 * fold),
      v = Math.round(y + sway * Math.sin(t * 6.2 + seed) + fold);
    const key = x + 2048 * v;
    if (seen.has(key)) continue;
    seen.add(key);
    const fade = smooth(0, 0.12, t) * smooth(1, 0.86, t);
    const ray = 0.62 + 0.34 * noise(t * 26, seed, 602) + 0.1 * noise(t * 150, seed, 603);
    const low = base + 34 * noise(t * 8, seed, 604) + 5 * noise(t * 70, seed, 605);
    const high = low + tall * ray * (0.03 + 0.97 * fade);
    for (let z = Math.round(low); z < high && z < HEIGHT; z++) {
      const k = (z - low) / (high - low) + 0.09 * (hash(x + v, z >> 2, 606) - 0.5);
      const band = k < 0.045 ? 0 : k < 0.24 ? 1 : k < 0.46 ? 2 : k < 0.64 ? 3 : k < 0.82 ? 4 : 5;
      for (let d = 0; d < 2; d++) out.put(x, v + d, z, c.aurora[band]);
    }
  }
}

export function sky(world: Arctic) {
  const { part, group, canvas, c } = world;
  const lights = canvas("aurora", "Полярное сияние", "Полярное сияние");
  aurora(lights, c, { from: 250, to: 1690, y: 1390, sway: 74, base: 470, tall: 270, seed: 2 });
  lights.finish();

  const bank = part(
    "bank",
    "Снежная туча",
    [256, 128, 136],
    billow([
      [128, 64, 76, 64],
      [66, 60, 54, 48],
      [196, 66, 52, 48],
      [26, 66, 30, 28],
      [231, 62, 28, 26],
    ]),
  );
  const tuft = part(
    "tuft",
    "Снежное облако",
    [136, 68, 72],
    billow([
      [68, 34, 41, 38],
      [36, 35, 28, 28],
      [102, 32, 28, 28],
      [14, 34, 18, 16],
    ]),
  );
  const cloud = group("clouds", "Облака за хребтом", "Снежные облака");
  // The bank follows the far edges and leaves the ice itself clear.
  for (const [model, x, y, z, turn] of [
    [tuft, 34, 1040, 160, 1],
    [bank, 190, 1190, 232, 0],
    [tuft, 380, 1400, 312, 0],
    [tuft, 1010, 1380, 296, 0],
    [bank, 1230, 1340, 216, 0],
    [tuft, 1450, 1290, 168, 0],
    [tuft, 2014, 1420, 232, 3],
    [tuft, 1240, 2014, 160, 0],
  ] as const)
    cloud(model, x, y, z, turn);
  cloud(tuft, 300, 440, 952, 0, "Самое высокое облако");

  // Single flakes stay inside their storage blocks.
  const flakes = canvas("flakes", "Снежинки", "Снежные облака");
  for (let i = 0; i < 200; i++) {
    const x = 240 + 1470 * hash(i, 1, 611),
      y = 60 + 1200 * hash(i, 2, 611),
      z = 470 + 330 * hash(i, 3, 611),
      s = 1 + Math.floor(3 * hash(i, 4, 611));
    flakes.box((x & ~7) + 2, (y & ~7) + 2, (z & ~7) + 2, s, s, s, c.snow[1][3]);
  }
  flakes.finish();
}
