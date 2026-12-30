import { type Sculpt, type Tints, type Atlas, tau } from "./world.ts";

function steps({ box }: Sculpt, c: Tints) {
  // Split thousands of paving stones into regular groups for the mesher.
  box(0, 0, 0, 176, 160, 2, c.buff);
  box(0, 0, 2, 176, 2, 3, c.limestone);
  box(0, 0, 5, 176, 160, 1, c.rust);
  box(0, 0, 6, 176, 160, 1, c.plaster);
  for (let i = 0; i < 22; i++)
    for (let j = 0; j < 20; j++) box(i * 8, j * 8, 7, 8, 8, 1, c.paving[2 + ((i + j) & 1)]);
}

// View a square facade from outside. Each quadrant is an exact quarter turn.
function arcade(s: Sculpt, n: number) {
  return (x: number, y: number, z: number, w: number, d: number, h: number, t: number) => {
    s.box(x, y, z, w, d, h, t);
    s.box(n - x - w, n - y - d, z, w, d, h, t);
    s.box(n - y - d, x, z, d, w, h, t);
    s.box(y, n - x - w, z, d, w, h, t);
  };
}

function bandedWall(s: Sculpt, side: number, courses: number[][]) {
  const front = arcade(s, side);
  let last = courses[0][1];
  for (const [z, inset, h, col] of courses) {
    front(inset, inset, z, side - 2 * inset, 2, h, col);
    const start = Math.min(inset, last);
    front(start, start, z, side - 2 * start, Math.abs(last - inset) + 2, 1, col);
    last = inset;
  }
}
function pavilion(s: Sculpt, c: Tints) {
  const { box, disk } = s;
  const front = arcade(s, 192);
  // A tall ceremonial hall. The enclosing flight of stairs, architrave,
  // recessed openings and galleries all have a footprint in the volume.
  bandedWall(s, 192, [
    [0, 4, 4, c.rust],
    [4, 6, 5, c.limestone],
    [9, 10, 5, c.buff],
    [14, 14, 6, c.white],
    [20, 18, 94, c.limestone],
    [114, 14, 6, c.buff],
    [120, 12, 3, c.bronze],
    [123, 8, 6, c.plaster],
    [129, 14, 3, c.gold],
    [132, 19, 28, c.plaster],
    [160, 15, 4, c.buff],
    [164, 13, 6, c.white],
  ]);
  for (const z of [0, 122]) {
    const inset = z === 0 ? 4 : 12;
    box(inset, inset, z, 192 - 2 * inset, 192 - 2 * inset, 1, c.limestone);
  }
  box(12, 12, 167, 168, 168, 3, c.limestone);
  for (const x of [16, 36, 54, 130, 148, 168]) {
    front(x - 2, 7, 6, 12, 16, 10, c.buff);
    front(x, 10, 16, 8, 12, 90, c.white);
    front(x + 2, 9, 18, 2, 4, 82, c.plaster);
    front(x - 1, 8, 30, 10, 14, 4, c.buff);
    front(x - 2, 9, 97, 12, 12, 4, c.gold);
    front(x - 3, 7, 102, 14, 16, 12, c.plaster);
    front(x - 5, 5, 112, 18, 16, 6, c.limestone);
  }
  for (const x of [25, 44, 137, 156]) {
    front(x, 17, 40, 11, 3, 46, c.glass);
    front(x + 1, 14, 39, 9, 3, 3, c.bronze);
    front(x + 2, 15, 43, 7, 3, 41, c.sky);
    front(x + 4, 14, 44, 2, 2, 42, c.night);
    front(x, 15, 61, 11, 4, 2, c.night);
    front(x, 14, 84, 11, 3, 3, c.gold);
    front(x + 2, 15, 87, 7, 3, 4, c.bronze);
  }
  // Relief around the arch is built using concentric rounded apertures.
  front(62, 10, 16, 68, 3, 98, c.buff);
  front(72, 14, 14, 48, 13, 2, c.plaster);
  for (let x = 60; x < 132; x++) {
    for (const [r, y, col] of [
      [35, 8, c.plaster],
      [31, 6, c.gold],
      [29, 5, c.limestone],
      [25, 8, c.rust],
      [22, 12, c.night],
    ]) {
      const d = Math.abs(x - 95.5);
      if (d > r) continue;
      const h = Math.floor(58 + Math.sqrt(r * r - d * d));
      front(x, y, 18, 1, 2, h, col);
    }
    const radius = 23;
    const f = Math.abs(x - 95.5);
    if (f < radius) {
      const h = 59 + Math.floor(Math.sqrt(radius ** 2 - f ** 2));
      front(x, 3, 16, 1, 22, h, 0);
      front(x, 24, 16, 1, 2, h, x % 7 === 0 ? c.shade : c.deep);
      if (x === 95 || x === 96) front(x, 22, 18, 1, 4, h - 2, c.gold);
      if (x % 7 < 2) for (let k = 0; k < 4; k++) front(x, 21, 26 + k * 16, 1, 4, 2, c.gilt);
    }
  }
  for (let i = 0; i < 8; i++) {
    front(67, 2 * i, 2 * i, 58, 2, 2, c.white);
    front(66, 2 * i, 2 * i + 1, 3, 2, 4, c.gold);
    front(123, 2 * i, 2 * i + 1, 3, 2, 4, c.gold);
  }
  for (let x = 20; x < 168; x += 12) {
    front(x, 14, 132, 7, 7, 24, c.glass);
    front(x + 1, 13, 135, 5, 3, 16, c.sky);
    front(x - 2, 10, 132, 3, 10, 28, c.white);
    front(x - 3, 9, 156, 5, 11, 3, c.gold);
    front(x - 1, 5, 119, 6, 7, 4, c.bronze);
  }
  for (let z = 170; z < 208; z++) {
    const r = z < 176 ? 91 : z >= 201 ? 89 : 85;
    const col =
      z < 175 ? c.teal : z < 178 ? c.gold : z < 198 ? c.limestone : z < 202 ? c.bronze : c.white;
    disk(2, 96, 96, z, r, col, z === 175 ? 80 : r - 5);
  }
  for (let i = 0; i < 32; i++) {
    const a = (tau * i) / 32;
    const x = 96 + Math.cos(a) * 84,
      y = 96 + Math.sin(a) * 84;
    box(x - 2, y - 2, 177, 5, 5, 24, i % 2 === 0 ? c.iron : c.white);
    box(x - 3, y - 3, 197, 7, 7, 4, c.bronze);
  }
  for (const x of [53, 124]) {
    front(x, 3, 69, 15, 3, 48, c.red);
    front(x, 2, 83, 15, 1, 2, c.orange);
    front(x + 3, 2, 97, 9, 1, 9, c.gold);
    front(x + 6, 1, 100, 3, 1, 3, c.red);
    front(x + 2, 3, 66, 11, 3, 3, c.clay);
    front(x + 5, 3, 62, 5, 3, 4, c.red);
  }
  // A gilded rosette above the main gates.
  front(93, 4, 104, 7, 10, 7, c.bronze);
  for (let i = 0; i < 4; i++) {
    const center = 96,
      side = [4, 188][i % 2];
    for (const [r, col] of [
      [9, c.deep],
      [7, c.gold],
      [4, c.patina],
      [2, c.glow],
    ])
      disk(i < 2 ? 1 : 0, i < 2 ? center : side, i < 2 ? side : center, 107, r, col);
  }
}

// A bulbous copper cupola. Only the rim of each step is emitted; ribs
// follow a great-circle profile rather than standing out as flat stripes.
function cupola(s: Sculpt, c: Tints, x: number, y: number, z: number, r: number, h: number) {
  let last = r;
  for (let k = 0; k < h; k++) {
    const t = k / h;
    const radius = Math.max(
      2,
      Math.round(r * Math.pow(1 - t ** 1.63, 0.69) * (1 + 0.079 * Math.sin(t * Math.PI * 1.4))),
    );
    const col = k < 3 ? c.gold : k % 12 === 0 || k % 12 === 1 ? c.patina : t < 0.3 ? c.teal : c.cyan;
    s.disk(2, x, y, z + k, radius, col, Math.min(radius, last) - 2.6);
    if (radius < last - 1) s.disk(2, x, y, z + k - 1, last, c.teal, radius - 2);
    const ribs = r > 40 ? 24 : 12;
    for (let j = 0; j < ribs; j++) {
      const a = (tau * j) / ribs;
      const side = r > 40 ? 3 : 2;
      const px = x + Math.cos(a) * radius,
        py = y + Math.sin(a) * radius;
      s.box(px - 1, py - 1, z + k, side, side, 1, j % 3 === 0 ? c.gold : c.shade);
    }
    last = radius;
  }
}

function drum(s: Sculpt, c: Tints) {
  cupola(s, c, 96, 96, 0, 90, 116);
  for (let z = 103; z < 118; z++)
    s.disk(2, 96, 96, z, 24 + (z - 103) * 0.25, z < 108 ? c.bronze : c.gold, 18);
}

function lantern(s: Sculpt, c: Tints) {
  for (let z = 0; z < 39; z++) {
    const r = z < 4 || z > 34 ? 30 : 24;
    s.disk(2, 32, 32, z, r, z < 4 || z > 34 ? c.gold : c.glass, r - 5);
  }
  for (let j = 0; j < 12; j++) {
    const x = 32 + Math.cos((tau * j) / 12) * 25,
      y = 32 + Math.sin((tau * j) / 12) * 25;
    s.box(x - 2, y - 2, 2, 5, 5, 33, c.white);
    s.box(x, y, 31, 4, 4, 5, c.bronze);
  }
  cupola(s, c, 32, 32, 39, 29, 30);
  s.box(30, 30, 62, 5, 5, 48, c.gold);
  s.disk(1, 32, 32, 88, 16, c.gilt, 12);
  s.disk(1, 32, 31, 88, 6, c.gold);
  s.box(11, 31, 87, 43, 3, 3, c.gold);
  s.box(31, 31, 104, 3, 3, 18, c.gilt);
}

function tower(s: Sculpt, c: Tints) {
  const front = arcade(s, 64);
  bandedWall(s, 64, [
    [0, 5, 8, c.buff],
    [8, 7, 28, c.limestone],
    [36, 5, 6, c.bronze],
    [42, 9, 68, c.plaster],
    [110, 6, 6, c.buff],
    [116, 1, 6, c.white],
    [122, 3, 4, c.gold],
    [126, 10, 31, c.glass],
    [157, 4, 5, c.limestone],
    [162, 2, 4, c.patina],
  ]);
  for (const x of [8, 25, 49]) {
    front(x, 6, 42, 7, 6, 68, c.white);
    front(x - 1, 4, 102, 9, 8, 8, c.buff);
  }
  for (const x of [17, 34]) {
    front(x, 7, 52, 10, 4, 44, c.glass);
    front(x + 2, 6, 54, 6, 4, 41, c.sky);
    front(x - 1, 5, 89, 12, 3, 2, c.gold);
  }
  for (const x of [7, 20, 32, 45]) {
    front(x, 6, 126, 6, 12, 32, c.white);
    front(x - 1, 5, 152, 8, 9, 6, c.bronze);
  }
  s.box(1, 1, 117, 62, 62, 1, c.limestone);
  s.box(4, 4, 157, 56, 56, 1, c.white);
  cupola(s, c, 32, 32, 166, 29, 45);
  s.box(30, 30, 206, 5, 5, 23, c.gold);
  s.oval(32, 32, 225, 5, 5, 5, c.gilt);
  s.box(31, 31, 230, 3, 3, 8, c.bronze);
}

function cornice(s: Sculpt, c: Tints) {
  s.box(0, 9, 0, 176, 3, 60, c.buff);
  s.box(0, 18, 0, 176, 3, 60, c.buff);
  for (let x = 0; x < 176; x += 22) {
    s.box(x + 2, 4, 0, 18, 3, 55, c.rust);
    for (let i = 0; i < 9; i++) {
      const h = 30 + Math.floor(Math.sqrt(81 - (i - 8) ** 2));
      s.box(x + 3 + i, 3, 3, 1, 2, h, c.shade);
      s.box(x + 18 - i, 3, 3, 1, 2, h, c.shade);
    }
    s.box(x, 0, 0, 5, 10, 48, c.white);
    s.box(x - 2, 0, 44, 9, 10, 5, c.gold);
  }
  s.box(0, 0, 49, 176, 6, 6, c.limestone);
  s.box(0, 0, 55, 176, 8, 5, c.white);
}

export function palace(world: Atlas) {
  const { part, group } = world;
  const plinth = part("quad", "Мраморный двор", [176, 160, 8], steps);
  const hall = part("hall", "Зал небесных врат", [192, 192, 208], pavilion);
  const dome = part("dome", "Медный купол", [192, 192, 118], drum);
  const sundial = part("sun", "Золотая астролябия", [64, 64, 122], lantern);
  const bell = part("bell", "Дозорная башня", [64, 64, 238], tower);
  const ring = part("ring", "Тенистая аркада", [176, 24, 60], cornice);
  const citadel = group("citadel", "Цитадель облаков", 6);
  for (const x of [408, 584]) for (const y of [576, 736]) citadel(plinth, x, y, 568);
  citadel(hall, 496, 656, 576);
  citadel(dome, 496, 656, 784);
  const crown = citadel(sundial, 496, 656, 902);
  for (const x of [352, 640]) for (const y of [528, 784]) citadel(bell, x, y, 576);
  for (const x of [408, 584]) {
    citadel(ring, x, 496, 516);
    citadel(ring, x, 816, 516, 2);
  }
  for (const y of [576, 736]) {
    citadel(ring, 336, y, 516, 3);
    citadel(ring, 656, y, 516, 1);
  }
  return crown;
}
