import type { Point } from "../../model/volume.ts";
import { clamp, hash, noise, smooth } from "../canyon/noise.ts";
import { BED, RIGHT, SHALLOW, type Land } from "./land.ts";
import { SEA, tau, type Arctic, type Canvas, type Sculpt, type Tints } from "./world.ts";

export const ship = { x: 1452, y: 336 };
export const arch = { x: 1150, y: 470, radius: 92 };
// Floes that carry animals must exist wherever the noise puts the others.
export const rafts = [
  { x: 1050, y: 236, r: 58 },
  { x: 1266, y: 196, r: 50 },
  { x: 1584, y: 240, r: 44 },
  { x: 1400, y: 470, r: 54 },
] as const;

// Light must cross real water, so its body is solid. Equal boxes share one
// stored model; only the cells along the sea floor are painted one by one.
function water({ part, group, canvas, c }: Arctic, land: Land) {
  const skin = canvas("sea-skin", "Прибрежная вода", "Море");
  const [x0, x1, y1] = [840, RIGHT, 720];
  const full = new Set<number>(),
    thin = new Set<number>();
  const key = (x: number, y: number, z: number) => (x >> 3) + 256 * ((y >> 3) + 256 * (z >> 3));
  for (let y = 0; y < y1; y += 8)
    for (let x = x0; x < x1; x += 8) {
      let highest = 0,
        lowest = SEA;
      for (let j = 0; j < 8; j++)
        for (let i = 0; i < 8; i++) {
          const bed = land.wet(x + i, y + j) ? land.ground(x + i, y + j) : SEA;
          highest = Math.max(highest, bed);
          lowest = Math.min(lowest, bed);
        }
      for (let z = lowest & ~7; z < SEA; z += 8)
        if (z >= highest) full.add(key(x, y, z));
        else if (lowest === SHALLOW && highest === SHALLOW) thin.add(key(x, y, z));
        else
          for (let j = 0; j < 8; j++)
            for (let i = 0; i < 8; i++)
              if (land.wet(x + i, y + j))
                for (let k = Math.max(z, land.ground(x + i, y + j)); k < z + 8; k++)
                  skin.put(x + i, y + j, k, c.water);
    }
  const place = group("sea-body", "Толща моря", "Море");
  for (const [w, d, h, gap] of [
    [64, 64, 32, 0],
    [64, 32, 32, 0],
    [32, 32, 32, 0],
    [32, 32, 16, 0],
    [16, 16, 16, 0],
    [16, 16, 8, 0],
    [32, 8, 8, 0],
    [8, 32, 8, 0],
    [64, 64, 8, 1],
    [32, 32, 8, 1],
    [16, 16, 8, 1],
    [32, 8, 8, 1],
    [8, 32, 8, 1],
  ]) {
    // Shallow water leaves one cell of its block to the rock below.
    const cellsOf = gap ? thin : full;
    const id = "water-" + [w, d, h, gap].join("-");
    const model = part(id, "Вода", [w, d, h], ({ box }) => box(0, 0, gap, w, d, h - gap, c.water));
    for (let z = 0; z < SEA; z += h)
      for (let y = 0; y < y1; y += d)
        for (let x = x0 & -w; x < x1; x += w) {
          const cells: number[] = [];
          for (let k = 0; k < h; k += 8)
            for (let j = 0; j < d; j += 8)
              for (let i = 0; i < w; i += 8) cells.push(key(x + i, y + j, z + k));
          if (!cells.every((n) => cellsOf.has(n))) continue;
          cells.forEach((n) => cellsOf.delete(n));
          place(model, x + w / 2, y + d / 2, z);
        }
  }
  for (const [rest, gap] of [
    [full, 0],
    [thin, 1],
  ] as const)
    for (const n of rest)
      skin.box((n & 255) * 8, ((n >> 8) & 255) * 8, (n >> 16) * 8 + gap, 8, 8, 8 - gap, c.water);
  skin.finish();
}

function floes(out: Canvas, land: Land, c: Tints) {
  const seed = (i: number, j: number) => [
    i + 0.15 + 0.7 * hash(i, j, 201),
    j + 0.15 + 0.7 * hash(i, j, 202),
  ];
  for (let y = 0; y < 720; y++)
    for (let x = 880; x < RIGHT; x++) {
      if (!land.wet(x, y)) continue;
      const u = x / 54,
        v = y / 46;
      let first = 9,
        second = 9,
        cell = 0;
      for (let j = Math.floor(v) - 1; j <= Math.floor(v) + 1; j++)
        for (let i = Math.floor(u) - 1; i <= Math.floor(u) + 1; i++) {
          const [a, b] = seed(i, j);
          const d = Math.hypot(a - u, b - v);
          if (d < first) {
            second = first;
            first = d;
            cell = i * 97 + j * 1009;
          } else if (d < second) second = d;
        }
      const rim = (second - first) * 26 + 2.4 * noise(x / 6, y / 6, 203);
      const track = Math.abs(y - ship.y - 10 * noise(x / 70, 2, 204));
      const lead =
        x > ship.x - 90 ? smooth(34, 60, track) : smooth(10, 90, Math.hypot(x - ship.x + 96, track));
      const near = Math.min(land.coast(x) - y, x - land.edge(y));
      const cover = 0.2 + 0.62 * smooth(190, 40, near) + 0.32 * noise(x / 190, y / 150, 205);
      let edgeOf = hash(cell, 3, 206) < cover * lead ? rim - 3 : -1;
      if (Math.hypot(x - 1180, y - 336) < 42) edgeOf = -1;
      if (Math.hypot(x - ship.x, (y - ship.y) * 2.6) < 124) edgeOf = -1;
      for (const raft of rafts) {
        const d = raft.r - Math.hypot(x - raft.x, (y - raft.y) * 1.2) + 7 * noise(x / 17, y / 17, 207);
        if (d > 0) edgeOf = d;
        else if (d > -7) edgeOf = -1;
      }
      if (edgeOf <= 0) continue;
      // Pancake ice: a thin plate with a raised, rubbed rim.
      const thick = 5 + Math.floor(3 * hash(cell, 5, 208));
      const crest = edgeOf < 4 ? 2 : 0;
      const rubble = near < 130 && hash(x >> 3, y >> 3, 209) > 0.9;
      const block = rubble ? 3 + Math.floor(9 * hash(x >> 3, y >> 3, 210)) : 0;
      const crown = SEA + 2 + (thick > 6 ? 1 : 0) + crest + block;
      for (let z = edgeOf < 2.4 ? SEA - thick : crown - 2; z < crown; z++) {
        const core = z < SEA ? c.ice[4 + Number(z > SEA - 3)] : c.ice[5 + (z & 1)];
        out.put(x, y, z, z >= crown - 2 ? land.snow(x, y, z) : core);
      }
    }
}

type Berg = { x: number; y: number; r: number; h: number; depth: number; seed: number; clear: boolean };
// Tilted planes cut an iceberg above the sea. Most of it hangs below.
function berg(out: Canvas, land: Land, c: Tints, { x, y, r, h, depth, seed, clear }: Berg) {
  const planes = Array.from({ length: 9 }, (_, i) => {
    const a = tau * ((i + hash(i, seed, 221)) / 9);
    const flat = i % 3 === 0;
    const steep = flat ? 0.35 : 1.6 + 2.6 * hash(i, seed, 222);
    const level = h * (flat ? 0.75 + 0.3 * hash(i, seed, 223) : 1.1) + steep * r * 0.36;
    return [Math.cos(a) * steep, Math.sin(a) * steep, level];
  });
  const reach = Math.ceil(r * 1.3);
  const roof = (i: number, j: number) => {
    let top = h;
    for (const [a, b, d] of planes) top = Math.min(top, d - a * i - b * j);
    return top - 3 * hash((x + i) >> 3, (y + j) >> 3, seed) + 2 * noise(i / 9, j / 9, seed);
  };
  const keel = (i: number, j: number) => {
    const q = 1 - (i * i + j * j) / (r * r * 1.5) + 0.2 * noise((x + i) / 25, (y + j) / 25, seed + 1);
    return q > 0 ? depth * Math.sqrt(q) * (0.85 + 0.2 * hash((x + i) >> 3, (y + j) >> 3, seed + 2)) : 0;
  };
  for (let j = -reach; j <= reach; j++)
    for (let i = -reach; i <= reach; i++) {
      if (y + j < 0 || x + i >= RIGHT || !land.wet(x + i, y + j)) continue;
      const top = Math.round(roof(i, j)),
        below = Math.round(keel(i, j));
      if (below < 2) continue;
      const around = [roof(i - 1, j), roof(i + 1, j), roof(i, j - 1), roof(i, j + 1)];
      const slope = Math.max(...around.map((n) => Math.abs(n - top)));
      for (let z = 0; z < top; z++) {
        const cap = top - z < 5 && slope < 2.6;
        const shell = top - z < 4 || z < 3 || around.some((n) => n <= z + 2);
        if (cap) out.put(x + i, y + j, SEA + z, land.snow(x + i, y + j, z));
        else if (clear) out.put(x + i, y + j, SEA + z, z < 40 ? c.blueIce : c.milkIce);
        else if (shell) out.put(x + i, y + j, SEA + z, strata(x + i, y + j, z, h, c));
      }
      const deep = [keel(i - 2, j), keel(i + 2, j), keel(i, j - 2), keel(i, j + 2)];
      const atCut = y + j < 3 || x + i > RIGHT - 4;
      for (let z = 1; z <= below; z++) {
        if (SEA - z < land.ground(x + i, y + j)) break;
        if (z < below - 2 && z > 3 && !atCut && deep.every((n) => n > z)) continue;
        const tone = 5.6 - (3.2 * z) / depth + 1.2 * noise((x + i) / 9, (y + j) / 9, z >> 3);
        out.put(x + i, y + j, SEA - z, c.ice[clamp(Math.round(tone), 1, 6)]);
      }
    }
}
function strata(x: number, y: number, z: number, h: number, c: Tints) {
  const band = Math.floor((z + 0.2 * x + 5 * noise(x / 20, y / 20, 231)) / 5);
  if (hash(band, 1, 232) > 0.88) return c.ice[1];
  const tone = 3.2 + (2.6 * z) / h + 1.4 * (hash(x >> 1, y >> 1, z >> 1) - 0.5);
  return c.ice[clamp(Math.round(tone), 2, 6)];
}

// A bridge of blue ice, thick at its feet and thin at the crown.
function bridge(out: Canvas, land: Land, c: Tints) {
  const { x, y, radius } = arch;
  for (let i = -170; i <= 170; i++)
    for (let k = -6; k < radius + 70; k++) {
      const rough = 7 * noise(i / 21, k / 19, 241) + 4 * (hash((x + i) >> 3, k >> 3, 242) - 0.5);
      const d = Math.hypot(i, Math.max(0, k) * 0.94);
      const inner = radius - 6 * smooth(40, 0, k) + rough;
      const outer = radius + 32 + 26 * smooth(60, 0, k) + 10 * smooth(0, 80, i) + rough;
      if (d < inner || d > outer) continue;
      const half = 18 + 12 * smooth(80, 0, k) + 5 * noise(i / 26, k / 26, 243);
      for (let j = Math.round(-half); j <= half; j++) {
        if (land.ground(x + i, y + j) > SEA + k) continue;
        const cap = k > 40 && outer - d < 6 + 2 * noise(i / 8, j / 8, 244);
        const seam = Math.abs(j) > half - 4 && Math.abs(noise((i + k) / 34, (k - i) / 90, 245)) < 0.05;
        const core = seam ? c.ice[6] : k < 24 ? c.milkIce : c.blueIce;
        out.put(x + i, y + j, SEA + k, cap ? land.snow(x + i, y + j, k) : core);
      }
      // Icicles hang from the crown.
      if (d - inner < 1.2 && k > 56 && hash(i, k, 246) > 0.62) {
        const at = Math.round((hash(i, 3, 247) - 0.5) * 40);
        for (let n = 1; n < 8 + 20 * hash(i, 4, 248); n++)
          out.put(x + i, y + at, SEA + k - n, c.clearIce);
      }
    }
}

// Heads point towards positive X.
function humpback({ box, oval, put }: Sculpt, c: Tints) {
  const spine = (t: number) => 34 + 9 * Math.sin(t * 3.4) - 18 * Math.max(0, 0.35 - t);
  for (let x = 22; x < 184; x++) {
    const t = (x - 22) / 162;
    const blunt = t > 0.86 ? Math.sqrt((1.02 - t) / 0.16) : 1;
    const r = 24 * Math.sin(Math.min(1, t * 0.78 + 0.05) * Math.PI) ** 0.85 * blunt;
    for (let j = -30; j <= 30; j++)
      for (let k = -30; k <= 30; k++) {
        const d = Math.hypot(j, k * 1.08);
        if (d > r || (d < r - 3 && t > 0.05 && t < 0.95)) continue;
        const back = clamp(Math.round(0.7 + k / r + hash(x >> 2, j >> 2, k >> 2) * 0.9), 0, 2);
        // Pale throat grooves run along the front of the belly.
        const belly = k < -r * 0.28 && t > 0.42;
        put(x, 40 + j, spine(t) + k, c.whale[belly ? (j & 3 ? 3 : 1) : back]);
      }
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 38; i++)
      box(
        128 - i * 0.9,
        38 + s * (17 + i * 0.5),
        24 - i * 0.42,
        13 - i * 0.2,
        4,
        3,
        c.whale[i % 9 < 2 ? 3 : 1],
      );
    for (let i = 0; i < 34; i++)
      box(
        24 - i * 0.36 - 6 * Math.sin(i / 11),
        39 + s * i,
        27 + i * 0.16,
        15 - i * 0.32,
        3,
        3,
        c.whale[i > 27 ? 3 : 0],
      );
    oval(150, 40 + s * 17, 40, 2, 2, 2, c.dark);
  }
  box(88, 38, 62, 12, 4, 4, c.whale[0]);
  box(86, 39, 66, 7, 2, 4, c.whale[0]);
}
function narwhal({ oval, box, line }: Sculpt, c: Tints) {
  oval(26, 12, 11, 21, 7, 7, (x, y, z) =>
    z < 9 ? c.whale[3] : c.whale[hash(x >> 1, y >> 1, z) > 0.6 ? 1 : 2],
  );
  oval(45, 12, 11, 5, 5, 5, c.whale[2]);
  line([49, 12, 12], [71, 12, 17], c.ivory[1], 2);
  for (const s of [-1, 1]) {
    box(30, 10 + s * 8, 6, 7, 4, 2, c.whale[1]);
    line([6, 12, 11], [1, 12 + s * 8, 12], c.whale[1], 3);
  }
}
function fluke({ box, put }: Sculpt, c: Tints) {
  for (let z = 0; z < 46; z++)
    box(27 + z * 0.05, 7 + z * 0.1, z, 10 - z * 0.1, 12 - z * 0.2, 1, c.whale[z % 7 ? 1 : 0]);
  for (let i = -31; i < 32; i++) {
    const d = Math.abs(i) / 31;
    const root = 40 + 16 * d ** 0.8,
      h = 14 * (1 - d) ** 0.7 + 3;
    for (let k = d < 0.06 ? 3 : 0; k < h; k++)
      for (let j = 0; j < 4; j++) {
        const pale = j === 0 && k > 1 && hash(i >> 1, k >> 1) > 0.5;
        put(32 + i, 11 + j, root + k, c.whale[pale ? 3 : k < 2 ? 0 : 1]);
      }
  }
}

// An old whaler lies on its keel with an open, broken side.
function hulk({ box, line, disk }: Sculpt, c: Tints) {
  for (let x = 6; x < 150; x++) {
    const t = (x - 6) / 143;
    const beam = 21 * Math.sin(Math.min(1, t * 0.8 + 0.22) * Math.PI) ** 0.6;
    const deck = 34 + 16 * (2 * t - 1) ** 2;
    const rib = x % 9 < 2;
    for (let z = 0; z < deck; z++) {
      const w = beam * Math.min(1, 0.32 + (z / 22) ** 0.7);
      for (const s of [-1, 1]) {
        const hole = Math.hypot((x - 68) / 30, (z - 20) / 15) < 0.8 + 0.4 * hash(x >> 2, z >> 2, 5);
        if (s < 0 && hole && !rib) continue;
        const plank = hash(x >> 3, z >> 2, s + 9) > 0.86 ? c.kelp[0] : c.timber[1 + Number(rib)];
        box(x, 25 + s * w, z, 1, 3, 1, z % 5 === 0 ? c.timber[0] : plank);
      }
      if (z < 3 || (z > deck - 9 && z < deck - 6))
        box(x, 26 - w, z, 1, 2 * w, 1, c.timber[1 + ((x >> 2) & 1)]);
    }
  }
  for (const [x, h, lean] of [
    [48, 74, -9],
    [104, 48, 10],
  ]) {
    line([x, 26, 24], [x + lean, 26, h], c.timber[2], 3);
    line([x + lean * 0.6 - 2, 8, h - 18], [x + lean * 0.6 - 2, 44, h - 14], c.timber[1], 2);
  }
  for (let i = 0; i < 26; i++)
    box(30 + i, 12 + ((i * 7) % 26), 58 - Math.abs(i - 13) * 0.5, 2, 2, 2, c.kelp[1]);
  box(60, 16, 4, 13, 9, 8, c.timber[2]);
  box(61, 17, 11, 11, 7, 3, c.gold);
  box(82, 14, 12, 4, 4, 5, c.crystal[2]);
  box(34, 14, 14, 3, 3, 4, c.crystal[2]);
  disk(1, 20, 22, 34, 6, c.steel, 4);
}

// The lamp and the glass nose face positive X.
function submersible({ oval, box, disk, line }: Sculpt, c: Tints) {
  oval(27, 14, 16, 19, 11, 11, c.paint[3]);
  oval(27, 14, 16, 16, 8, 8, 0);
  oval(40, 14, 16, 10, 9, 9, c.pane);
  oval(39, 14, 16, 8, 7, 7, 0);
  box(35, 12, 10, 4, 4, 9, c.parka[0]);
  box(35, 12, 19, 4, 4, 4, c.face);
  box(18, 9, 26, 16, 10, 5, c.paint[2]);
  for (const y of [3, 22]) {
    box(8, y, 3, 36, 4, 5, c.iron);
    box(43, y, 4, 3, 4, 3, c.beam);
  }
  disk(0, 6, 14, 16, 8, c.steel, 6);
  line([44, 6, 8], [54, 8, 3], c.steel, 2);
}

function shoal(tints: readonly number[], seed: number) {
  return ({ box, put }: Sculpt) => {
    for (let i = 0; i < 26; i++) {
      const x = Math.round(4 + 50 * hash(i, 1, seed)),
        y = Math.round(3 + 24 * hash(i, 2, seed)),
        z = Math.round(3 + 24 * hash(i, 3, seed));
      box(x, y, z, 5, 1, 2, tints[i % tints.length]);
      put(x - 1, y, z + 2, tints[0]);
      put(x - 1, y, z - 1, tints[0]);
    }
  };
}

// Boulders, kelp, soft corals and starfish share the open floor.
function floor(out: Canvas, land: Land, c: Tints) {
  const spot = (i: number, s: number) => {
    const front = i % 3 > 0;
    const x = Math.round(front ? 930 + 830 * hash(i, 1, s) : RIGHT - 6 - 90 * hash(i, 2, s));
    const y = Math.round(front ? 4 + 90 * hash(i, 2, s) ** 1.3 : 20 + 440 * hash(i, 1, s));
    return land.wet(x, y) && land.ground(x, y) < 84 ? ([x, y, land.ground(x, y)] as const) : null;
  };
  for (let i = 0; i < 90; i++) {
    const at = spot(i, 261);
    if (!at) continue;
    const [x, y, z] = at;
    if (i % 5 === 0) {
      const w = 7 + Math.floor(hash(i, 262) * 12);
      for (let k = 0; k < w * 0.7; k++)
        out.box(x, y, z - 1 + k, w - k * 0.5, w - k * 0.6, 1, land.stone(x + (k >> 1), y, z + k * 4));
      out.box(x + 2, y + 2, z + Math.floor(w * 0.7) - 1, 3, 3, 2, c.coral[i % 4]);
    } else if (i % 5 < 3) {
      const h = 18 + 46 * hash(i, 263);
      for (let k = 0; k < h; k++) {
        const u = x + 3 * Math.sin(k / 8 + i);
        out.box(u, y, z + k, 2, 2, 1, c.kelp[(k >> 2) % 3]);
        if (k % 6 === 0) out.box(u + (k % 12 ? 2 : -4), y, z + k, 4, 2, 3, c.kelp[1 + (k & 1)]);
      }
    } else
      for (let a = 0; a < 7; a++) {
        const h = 5 + 12 * hash(i, a, 264);
        const star = i % 5 === 4;
        for (let k = 0; k < (star ? 7 : h); k++) {
          const u = x + Math.cos((a * tau) / 7) * k * 0.7,
            v = y + Math.sin((a * tau) / 7) * k * 0.7;
          if (star) out.put(u, v, z, c.coral[i % 4]);
          else out.box(u, v, z + k, 2, 2, 1, c.coral[(i + Number(k > h - 3)) % 4]);
        }
      }
  }
  for (let i = 0; i < 130; i++) {
    const at = spot(i, 265);
    if (at) out.put(at[0], at[1] + 2, at[2] + 8 + hash(i, 266) * (SEA - 30 - at[2]), c.plankton);
  }
}

export function sea(world: Arctic, land: Land) {
  const { part, group, canvas, c } = world;
  water(world, land);
  const life = canvas("sea-floor", "Морское дно", "Морские обитатели");
  floor(life, land, c);
  life.finish();
  const pack = canvas("pack", "Паковый лёд", "Морской лёд");
  floes(pack, land, c);
  pack.finish();
  const bergs = canvas("bergs", "Айсберги", "Морской лёд");
  for (const one of [
    { x: 1606, y: 88, r: 68, h: 112, depth: 84, seed: 7, clear: true },
    { x: 1310, y: 540, r: 40, h: 58, depth: 30, seed: 12, clear: false },
    { x: 1010, y: 130, r: 30, h: 40, depth: 52, seed: 21, clear: false },
    { x: 1644, y: 430, r: 36, h: 60, depth: 40, seed: 31, clear: false },
  ])
    berg(bergs, land, c, one);
  bergs.finish("Ледяной блок");
  const span = canvas("arch", "Ледяная арка", "Морской лёд");
  bridge(span, land, c);
  span.finish("Ледяной блок");

  const deep = group("deep", "Подводный мир", "Морские обитатели");
  const size = (x: number, y: number, z: number): Point => [x, y, z];
  deep(part("humpback", "Горбатый кит", size(192, 80, 80), humpback), 1144, 44, 38);
  deep(part("hulk", "Затонувший китобой", size(156, 52, 80), hulk), 1410, 42, BED);
  deep(part("submersible", "Батискаф", size(56, 28, 32), submersible), 1296, 40, 82);
  const tusk = part("narwhal", "Нарвал", size(72, 24, 24), narwhal);
  for (const [x, y, z, turn] of [
    [1530, 36, 92, 2],
    [1668, 226, 66, 1],
    [1680, 320, 88, 1],
  ])
    deep(tusk, x, y, z, turn);
  const [red, silver] = [
    part("shoal-red", "Стайка рыб", size(60, 30, 32), shoal([c.coral[1], c.coral[2]], 5)),
    part("shoal-silver", "Серебристая стайка", size(60, 30, 32), shoal([c.steel, c.whale[3]], 8)),
  ];
  deep(red, 1300, 24, 40);
  deep(silver, 1470, 24, 98);
  deep(red, 1682, 160, 40, 1);
  deep(silver, 1000, 30, 64);
  const tail = part("fluke", "Хвост кита", size(64, 28, 64), fluke);
  deep(tail, 1180, 336, SEA - 14);
}
