import { type Atlas, type Sculpt, type Tints } from "./world.ts";

// Each stream is a continuous ruled sheet. The strands separate beneath
// the lips, coalesce and accelerate towards the plunge pools.
function cataract(s: Sculpt, c: Tints) {
  for (let x = 0; x < 80; x++) {
    const wave = Math.sin(x * 0.23) + Math.sin(x * 0.59) * 0.8;
    const tint = x % 19 < 2 || x < 4 || x >= 76 ? 4 : x % 12 < 2 ? 2 : wave > 0 ? 1 : 0;
    const crest = Math.round(4 + wave * 1.1);
    for (let z = 0; z < 112; z++) {
      const t = z / 112;
      const level = Math.round(
        crest + 2.5 * Math.sin(t * Math.PI * 2) + 0.9 * Math.cos(x * 0.2 + z * 0.088),
      );
      const shimmer = Math.sin(z * 0.102 + x * 0.24) + Math.cos(x * 0.42 + z * 0.047);
      const col = c.spout[Math.min(5, tint + (shimmer > 0.95 ? 2 : shimmer > 0.1 ? 1 : 0))];
      s.box(x, level, z, 1, 11 - level + 1, 1, col);
      if ((x * 11 + z) % 43 === 0 && s.random() > 0.72) s.box(x, level - 1, z, 1, 1, 6, c.ice);
    }
  }
}

function basin(s: Sculpt, c: Tints) {
  const { box, put, random, oval } = s;
  box(0, 0, 0, 144, 200, 1, c.limestone);
  box(0, 0, 6, 144, 200, 2, c.buff);
  for (const x of [0, 139]) box(x, 0, 1, 5, 200, 5, c.limestone);
  box(16, 0, 6, 112, 200, 2, c.pool);
  for (const x of [0, 128]) {
    box(x, 0, 8, 16, 200, 3, c.limestone);
    box(x + 2, 0, 11, 12, 200, 2, c.white);
    for (let y = 0; y < 200; y += 24) {
      box(x + 1, y, 13, 14, 10, 8, c.buff);
      box(x + 3, y, 21, 10, 10, 2, c.gold);
    }
  }
  for (let i = 0; i < 415; i++) {
    const x = 18 + Math.floor(random() * 100),
      y = Math.floor(random() * 193);
    box(x, y, 7, 2, 5 + Math.floor(random() * 21), 1, i % 7 ? c.shallows : c.reef);
  }
  for (let i = 0; i < 64; i++) {
    const x = 30 + random() * 84,
      y = 170 + random() * 21;
    const r = 2 + random() * 6;
    oval(x, y, 9, r, r * 1.35, r, i % 3 ? c.spout[4] : c.foam);
  }
  box(32, 0, 0, 80, 6, 8, c.spout[2]);
  for (let x = 32; x < 112; x++) {
    if (x % 11 === 0) box(x, 0, 0, 1, 5, 8, c.spout[5]);
    if (x % 7 < 3) put(x, 6, 8, c.ice);
  }
}

function spring(s: Sculpt, c: Tints) {
  const { box, disk } = s;
  box(0, 16, 0, 128, 6, 65, c.limestone);
  box(14, 12, 15, 100, 8, 33, c.deep);
  box(24, 8, 24, 80, 12, 12, c.pool);
  box(24, 0, 24, 80, 8, 12, c.spout[3]);
  box(0, 5, 15, 128, 22, 8, c.buff);
  box(0, 1, 13, 128, 25, 4, c.bronze);
  for (const x of [0, 105]) {
    box(x, 2, 0, 23, 14, 65, c.white);
    box(x + 4, 0, 2, 15, 5, 55, c.buff);
    box(x + 2, 1, 18, 19, 4, 6, c.gold);
  }
  box(0, 7, 52, 128, 30, 12, c.buff);
  box(0, 3, 54, 128, 21, 5, c.gilt);
  for (const [r, y, col] of [
    [26, 6, c.rust],
    [24, 5, c.gold],
    [21, 4, c.teal],
    [18, 3, c.deep],
    [13, 2, c.bronze],
    [10, 1, c.gilt],
    [6, 0, c.glow],
  ])
    disk(1, 64, y, 55, r, col);
}

function surf(s: Sculpt, c: Tints) {
  const { box, put, random, oval } = s;
  for (let y = 0; y < 60; y++)
    for (let x = 0; x < 138; x++) {
      const r = Math.hypot(Math.max(0, Math.abs(x - 69) - 38), y - 42);
      const wave = r + Math.sin(x * 0.47) * 2 + Math.cos(y * 0.31) * 2;
      if (wave < 26) put(x, y, 0, wave > 19 ? c.shallows : c.ice);
      else if (wave < 30 || (wave > 33 && wave < 35)) put(x, y, 0, c.reef);
    }
  for (let i = 0; i < 95; i++) {
    const x = 26 + random() * 86,
      y = 34 + random() * 19;
    const r = 2 + random() * 7;
    oval(x, y, 3, r, r * 1.3, r, i % 3 ? c.spout[4] : c.foam);
    if (i % 3 === 0) box(x, 28 + random() * 8, 4 + random() * 13, 2, 2, 4, c.foam);
  }
}

export function cascades({ part, group }: Atlas) {
  const veil = part("fall", "Серебряная струя", [80, 16, 112], cataract);
  const pond = part("cistern", "Садовый бассейн", [144, 200, 32], basin);
  const jet = part("crest", "Солнечный водомёт", [128, 40, 84], spring);
  const foam = part("spray", "Пена и брызги", [144, 64, 24], surf);
  const falls = group("cascade", "Каскад трёх садов", 3);
  falls(pond, 496, 392, 304);
  falls(pond, 496, 228, 112);
  falls(jet, 496, 492, 508);
  for (const z of [312, 424]) falls(veil, 496, 470, z);
  for (const z of [88, 200]) falls(veil, 496, 290, z);
  falls(veil, 496, 126, 8);
  falls(foam, 496, 112, 8);
  for (const x of [176, 832]) {
    const source = group("tributary-" + x, x < 500 ? "Западный исток" : "Восточный исток", 3);
    source(jet, x, 566, 308);
    for (const z of [8, 120, 232]) source(veil, x, 544, z);
    source(foam, x, 530, 8);
  }
}
