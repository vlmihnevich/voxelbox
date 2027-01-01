import type { VoxelDocument } from "../../model/document.ts";
import { clamp, hash, noise } from "../canyon/noise.ts";
import { plinth, station, type Land } from "./land.ts";
import { ship } from "./sea.ts";
import { SEA, tau, type Arctic, type Sculpt, type Tints } from "./world.ts";

// Empty large solids and settle snow on every surface that faces the sky.
function weather({ doc }: { doc: VoxelDocument }, c: Tints, snow: number, wall = 0) {
  const volume = doc.layers[0].volume,
    solid = volume.clone();
  solid.forEach((x, y, z) => {
    const open = !solid.get(x, y, z + 1);
    const patch = 0.5 + 0.5 * noise(x / 7, y / 7, 401) + 0.15 * (hash(x, y, 403) - 0.5);
    if (open && patch < snow) {
      volume.set(x, y, z, c.snow[hash(x >> 2, y >> 2, 402) > 0.5 ? 1 : 0][2 + ((x + y) & 1)]);
      return;
    }
    if (!wall) return;
    for (const [i, j, k] of [
      [wall, 0, 0],
      [-wall, 0, 0],
      [0, wall, 0],
      [0, -wall, 0],
      [0, 0, wall],
      [0, 0, -wall],
    ])
      if (!solid.get(x + i, y + j, z + k)) return;
    volume.set(x, y, z, 0);
  });
}

export function explorer(tint: number, lantern = false) {
  return ({ box }: Sculpt, c: Tints) => {
    const coat = c.parka[tint];
    for (const x of [5, 9]) {
      box(x, 6, 0, 3, 4, 2, c.dark);
      box(x, 6, 2, 3, 3, 5, c.whale[1]);
    }
    box(4, 5, 7, 9, 5, 8, coat);
    box(4, 5, 7, 9, 5, 1, c.paint[0]);
    box(2, 6, 8, 2, 3, 7, coat);
    box(13, 6, 8, 2, 3, 7, coat);
    box(5, 5, 15, 7, 6, 6, coat);
    box(6, 4, 16, 5, 2, 4, c.face);
    box(5, 4, 20, 7, 2, 1, c.pelt[1]);
    box(5, 10, 8, 7, 3, 6, c.paint[3]);
    if (lantern) {
      box(13, 3, 5, 3, 3, 4, c.lamp);
      box(13, 3, 9, 3, 3, 1, c.iron);
    }
  };
}

// The bow points towards negative X. The waterline is twelve cells up.
function icebreaker(s: Sculpt, c: Tints) {
  const { box, line, disk } = s;
  const beam = (x: number, z: number) => {
    const t = x / 207;
    const bow = Math.min(1, ((x - Math.max(0, 26 - z) * 0.9) / 56) ** 0.62);
    const stern = t > 0.9 ? Math.sqrt(Math.max(0, 1 - ((t - 0.9) / 0.13) ** 2)) : 1;
    return x < (26 - z) * 0.9 ? 0 : 25 * bow * stern * Math.min(1, 0.7 + z / 60);
  };
  const deck = (x: number) => 34 + Math.round(9 * Math.max(0, 1 - x / 62) ** 1.3);
  for (let x = 0; x < 208; x++)
    for (let z = 0; z < deck(x) + 3; z++) {
      const w = Math.round(beam(x, z));
      if (!w) continue;
      const rail = z >= deck(x);
      const paint =
        z < 14
          ? c.hull[2]
          : z > 18 && z < 21
            ? c.paint[0]
            : hash(x >> 3, z >> 2, 411) > 0.9
              ? c.hull[1]
              : c.hull[0];
      for (const side of [28 - w, 27 + w])
        box(x, side - (side > 28 ? 1 : 0), z, 1, 2, 1, rail ? c.paint[0] : paint);
      const plug = beam(x - 2, z) < 1 || x > 204;
      if (z === deck(x) - 1 || z < 1 || (plug && !rail))
        box(x, 28 - w, z, 1, 2 * w, 1, rail ? c.paint[0] : z > 20 ? c.timber[3] : paint);
    }
  const floors = [
    [92, 60, 34, 14, 42],
    [96, 50, 48, 12, 38],
    [98, 40, 60, 12, 34],
    [96, 28, 72, 13, 44],
  ];
  for (const [x, length, z, h, w] of floors) {
    box(x, 28 - w / 2, z, length, w, h, c.paint[0]);
    box(x + 2, 30 - w / 2, z + 1, length - 4, w - 4, h - 2, 0);
    box(x - 1, 27 - w / 2, z + h - 1, length + 2, w + 2, 1, c.paint[1]);
    for (let i = x + 4; i < x + length - 4; i += 7)
      for (const y of [28 - w / 2, 27 + w / 2])
        box(i, y, z + 5, 4, 1, 4, hash(i, z, 412) > 0.3 ? c.lamp : c.dark);
    for (let y = 31 - w / 2; y < 25 + w / 2; y += 6)
      box(x, y, z + 5, 1, 4, 4, z > 70 ? c.pane : c.lamp);
  }
  // Funnel, radar mast, lifeboats, a deck crane and the helicopter pad.
  box(132, 20, 60, 14, 16, 30, c.paint[2]);
  box(132, 20, 78, 14, 16, 5, c.paint[0]);
  box(134, 22, 86, 10, 12, 5, c.dark);
  line([106, 28, 85], [106, 28, 112], c.steel, 3);
  line([106, 16, 100], [106, 40, 100], c.steel, 2);
  box(103, 20, 105, 7, 16, 2, c.paint[0]);
  box(105, 27, 112, 3, 3, 3, c.beacon);
  for (const y of [4, 45]) {
    box(110, y, 50, 24, 7, 7, c.paint[2]);
    box(112, y + 1, 57, 20, 5, 2, c.paint[0]);
  }
  box(52, 24, 34, 9, 9, 14, c.paint[3]);
  line([56, 28, 47], [26, 22, 76], c.paint[3], 3);
  line([26, 22, 76], [26, 22, 48], c.iron);
  for (const [x, y, tint] of [
    [66, 12, 4],
    [66, 26, 2],
    [66, 38, 5],
    [78, 14, 3],
    [78, 32, 4],
  ])
    box(x, y, 34, 11, 9, 8, (i, _j, k) => (i % 3 === 0 && k > 34 ? c.paint[1] : c.paint[tint]));
  box(158, 6, 40, 44, 44, 2, c.iron);
  disk(2, 180, 28, 42, 18, c.paint[3], 16);
  for (const x of [174, 184]) box(x, 20, 42, 3, 17, 1, c.paint[0]);
  box(175, 27, 42, 11, 3, 1, c.paint[0]);
  for (const x of [162, 196]) for (const y of [10, 44]) line([x, y, 34], [x, y, 40], c.steel, 2);
  for (const x of [16, 30]) box(x, 27, 46, 2, 3, 3, c.beam);
}

function helicopter({ box, oval, line, disk }: Sculpt, c: Tints) {
  oval(20, 24, 13, 15, 8, 8, c.paint[2]);
  oval(11, 24, 13, 9, 7, 7, c.pane);
  oval(13, 24, 13, 6, 5, 5, c.dark);
  line([32, 24, 16], [58, 24, 19], c.paint[2], 4);
  box(54, 23, 18, 5, 2, 10, c.paint[0]);
  disk(1, 57, 21, 21, 5, c.iron, 4);
  box(19, 22, 20, 4, 4, 4, c.iron);
  line([0, 10, 24], [42, 38, 24], c.iron, 2);
  line([7, 45, 24], [35, 3, 24], c.iron, 2);
  for (const y of [15, 32]) line([6, y, 1], [34, y, 1], c.steel, 2);
  for (const x of [12, 28]) for (const y of [16, 31]) box(x, y, 2, 1, 1, 5, c.steel);
}

function dome(r: number, garden: boolean) {
  return ({ put, box, oval, line, disk, get }: Sculpt, c: Tints) => {
    const mid = r + 6;
    disk(2, mid, mid, 0, r + 5, c.paint[1]);
    for (let z = 1; z < 7; z++) disk(2, mid, mid, z, r + 2, z === 5 ? c.paint[2] : c.paint[0], r - 2);
    disk(2, mid, mid, 1, r - 2, garden ? c.peat[2] : c.timber[3]);
    if (garden) {
      // Beds of vegetables, fruit trees and warm grow lamps.
      for (let i = 0; i < 90; i++) {
        const a = tau * hash(i, 1, 421),
          d = (r - 7) * Math.sqrt(hash(i, 2, 421));
        const x = Math.round(mid + d * Math.cos(a)),
          y = Math.round(mid + d * Math.sin(a));
        const h = 3 + Math.floor(6 * hash(i, 3, 421));
        box(x, y, 2, 1, 1, h, c.leaf[0]);
        box(x - 1, y - 1, h, 3, 3, 2, c.leaf[i % 3]);
        if (i % 3 === 0) put(x, y, h + 2, c.coral[i % 4]);
      }
      for (const [dx, dy, h] of [
        [-10, 4, 20],
        [12, -6, 16],
        [4, 15, 18],
      ]) {
        box(mid + dx, mid + dy, 2, 2, 2, h, c.bark[1]);
        oval(mid + dx, mid + dy, h + 3, 7, 7, 6, (x, y, z) =>
          hash(x, y, z) > 0.94 ? c.coral[2] : c.leaf[Math.floor(hash(x >> 1, y >> 1, z) * 2.9)],
        );
      }
      for (const x of [-14, 0, 14]) box(mid + x - 2, mid - 5, r * 0.72, 5, 10, 1, c.lamp);
    } else {
      box(mid - 12, mid - 6, 2, 8, 12, 5, c.paint[4]);
      box(mid + 4, mid - 10, 2, 7, 7, 12, c.steel);
      line([mid, mid, 2], [mid, mid, 16], c.steel, 5);
      line([mid - 5, mid - 5, 17], [mid + 7, mid + 7, 27], c.paint[0], 7);
      box(mid - 14, mid + 8, 2, 28, 5, 6, c.lamp);
    }
    // One cell of glass between slim steel ribs keeps the interior visible.
    const n = Math.ceil(r);
    for (let k = 0; k <= n; k++)
      for (let j = -n; j <= n; j++)
        for (let i = -n; i <= n; i++) {
          const d = Math.hypot(i, j, k);
          if (d > r || d < r - 1.7) continue;
          const lat = Math.asin(k / d) / (Math.PI / 2),
            lon = ((Math.atan2(j, i) + Math.PI) / tau) * 10;
          const row = lat * 4;
          const rib =
            Math.abs(lon - Math.round(lon)) * Math.cos(lat * 1.5) < 0.05 ||
            Math.abs(row - Math.round(row)) < 0.055;
          if (!get(mid + i, mid + j, 7 + k)) put(mid + i, mid + j, 7 + k, rib ? c.steel : c.pane);
        }
    disk(2, mid, mid, 7 + r, 4, c.paint[2]);
  };
}

function cabin(tint: number) {
  return (s: Sculpt, c: Tints) => {
    const { box } = s;
    for (const x of [6, 32, 58]) for (const y of [6, 24]) box(x, y, 0, 4, 4, 9, c.iron);
    box(1, 2, 8, 70, 30, 22, (x, _y, z) =>
      z < 11 || z > 27 ? c.paint[1] : x % 8 ? c.paint[tint] : c.paint[0],
    );
    box(3, 4, 10, 66, 26, 18, 0);
    for (let x = 8; x < 60; x += 13) {
      box(x, 1, 15, 8, 2, 8, c.dark);
      box(x + 1, 1, 16, 6, 2, 6, c.lamp);
    }
    box(60, 1, 11, 8, 2, 14, c.dark);
    box(71, 11, 11, 1, 10, 13, c.lamp);
    for (let k = 0; k < 9; k += 2) box(60, 0, k, 8, 1, 2, c.steel);
    box(14, 14, 30, 8, 8, 6, c.steel);
    box(40, 10, 30, 14, 12, 3, c.paint[1]);
    weather(s, c, 0.72);
  };
}

function mast({ box, line }: Sculpt, c: Tints) {
  for (let z = 0; z < 184; z++) {
    const w = Math.round(10 - (z / 184) * 8);
    const tint = (z >> 4) & 1 ? c.paint[0] : c.hull[1];
    for (const x of [16 - w, 15 + w]) for (const y of [16 - w, 15 + w]) box(x, y, z, 2, 2, 1, tint);
    if (z % 16 === 0) box(16 - w, 16 - w, z, 2 * w, 2 * w, 1, tint);
    else {
      const t = ((z % 16) / 16) * 2 * w;
      for (const y of [16 - w, 15 + w]) box(16 - w + t, y, z, 1, 1, 1, tint);
      for (const x of [16 - w, 15 + w]) box(x, 16 + w - t, z, 1, 1, 1, tint);
    }
  }
  line([16, 16, 184], [16, 16, 195], c.steel);
  box(15, 15, 196, 3, 3, 3, c.beacon);
  for (const z of [78, 132]) box(14, 14, z, 5, 5, 4, c.beacon);
  for (const z of [104, 150]) {
    box(6, 14, z, 4, 6, 9, c.paint[0]);
    box(24, 12, z + 6, 4, 6, 9, c.paint[1]);
  }
}

function dish({ box, disk, line }: Sculpt, c: Tints) {
  box(14, 14, 0, 20, 20, 10, c.paint[1]);
  box(20, 20, 10, 8, 8, 12, c.steel);
  for (let k = 0; k < 12; k++)
    disk(
      1,
      24,
      12 - k * 0.7 + 8,
      34 + k * 0.5,
      6 + 13 * Math.sqrt(1 - k / 12),
      c.paint[k ? 0 : 1],
      k > 9 ? 0 : 4 + 13 * Math.sqrt(1 - k / 12),
    );
  line([24, 20, 34], [24, 2, 38], c.steel, 2);
  box(22, 0, 37, 5, 4, 4, c.beacon);
}

function snowcat({ box, disk }: Sculpt, c: Tints) {
  for (const y of [2, 22]) {
    box(3, y, 2, 40, 8, 7, c.rubber);
    for (const x of [8, 18, 28, 38]) disk(1, x, y === 2 ? 1 : 30, 5, 3, c.steel);
    for (let x = 3; x < 43; x += 3) box(x, y, 9, 1, 8, 1, c.iron);
  }
  box(5, 6, 9, 36, 20, 8, c.paint[3]);
  box(6, 7, 17, 22, 18, 11, c.paint[3]);
  box(5, 9, 19, 24, 14, 7, c.dark);
  box(8, 6, 19, 17, 20, 7, c.dark);
  box(6, 7, 28, 22, 18, 1, c.snow[1][3]);
  for (const y of [8, 21]) box(4, y, 12, 1, 3, 3, c.beam);
  box(0, 0, 3, 3, 32, 9, c.paint[2]);
  box(31, 8, 17, 9, 16, 5, c.timber[2]);
}

function igloo({ put, box }: Sculpt, c: Tints) {
  const r = 20;
  for (let z = 0; z <= r; z++)
    for (let y = -r; y <= r; y++)
      for (let x = -r; x <= r; x++) {
        const d = Math.hypot(x, y, z * 1.06);
        if (d > r || d < r - 3) continue;
        const row = z >> 2;
        const seam =
          z % 4 === 0 || (((Math.atan2(y, x) * 16) / Math.PI + (row & 1) * 0.5 + 40) % 1) * r < 1.4;
        put(
          24 + x,
          28 + y,
          z,
          seam
            ? c.ice[4]
            : c.snow[row % 3 === 0 ? 2 : 1][2 + (hash(x >> 2, y >> 2, row) > 0.5 ? 1 : 0)],
        );
      }
  for (let y = 0; y < 14; y++)
    for (let x = -8; x <= 8; x++)
      for (let z = 0; z < 13; z++) {
        const d = Math.hypot(x, z * 0.72);
        if (d < 8.6 && d > 5.4) put(24 + x, y, z, c.snow[1][y % 5 ? 3 : 0]);
        else if (d <= 5.4) put(24 + x, y, z, y > 9 && z < 7 ? c.lamp : 0);
      }
  box(23, 27, 20, 3, 3, 3, c.snow[1][2]);
}

function chum({ line, put, box }: Sculpt, c: Tints) {
  for (let z = 0; z < 44; z++) {
    const r = 19 * (1 - z / 50);
    for (let a = 0; a < tau; a += 0.6 / r) {
      if (z < 19 && Math.abs(a - 1.5 * Math.PI) < 0.3) continue;
      const stripe = z > 25 && z < 31 ? (Math.floor(a * 8) & 1 ? c.hull[1] : c.pelt[2]) : null;
      for (const k of [0, 1])
        put(
          24 + (r - k) * Math.cos(a),
          24 + (r - k) * Math.sin(a),
          z,
          stripe ?? c.fur[1 + Math.floor(hash(Math.floor(a * 5), z >> 3, 431) * 2.9)],
        );
    }
  }
  for (let i = 0; i < 7; i++) {
    const a = (tau * i) / 7;
    line(
      [24 + 4 * Math.cos(a), 24 + 4 * Math.sin(a), 40],
      [24 - 6 * Math.cos(a), 24 - 6 * Math.sin(a), 54],
      c.bark[2],
      2,
    );
  }
  box(22, 15, 0, 4, 4, 5, c.lamp);
}

// Six huskies pull towards negative X.
function sled({ box, line, oval }: Sculpt, c: Tints) {
  for (let i = 0; i < 6; i++) {
    const x = 4 + (i >> 1) * 18,
      y = i & 1 ? 4 : 15;
    const coat = c.husky[i % 2];
    box(x + 2, y, 5, 10, 4, 4, coat);
    box(x + 2, y, 4, 10, 4, 1, c.pelt[2]);
    box(x, y, 8, 4, 4, 4, coat);
    box(x - 2, y + 1, 8, 2, 2, 2, c.pelt[2]);
    for (const j of [0, 3]) box(x + 1, y + j, 12, 1, 1, 2, coat);
    for (const k of [2, 10]) for (const j of [0, 3]) box(x + k, y + j, 0, 1, 1, 5, c.pelt[1]);
    box(x + 12, y + 1, 8, 2, 2, 4, c.pelt[2]);
    line([x + 8, y + 2, 9], [62, 11, 7], c.hull[0]);
  }
  for (const y of [6, 16]) {
    box(60, y, 0, 34, 2, 1, c.timber[3]);
    line([60, y, 0], [56, y, 6], c.timber[3]);
  }
  box(62, 6, 4, 28, 12, 2, c.timber[2]);
  box(64, 7, 6, 14, 10, 6, c.fur[2]);
  box(68, 7, 12, 5, 10, 2, c.parka[3]);
  line([90, 6, 4], [94, 6, 15], c.timber[3]);
  line([90, 17, 4], [94, 17, 15], c.timber[3]);
  box(84, 9, 6, 5, 6, 11, c.parka[0]);
  oval(86, 12, 19, 3, 3, 3, c.pelt[1]);
  box(83, 11, 18, 2, 3, 3, c.face);
}

function campfire({ box, line }: Sculpt, c: Tints) {
  for (let i = 0; i < 9; i++)
    box(
      11 + 8 * Math.cos((tau * i) / 9),
      11 + 8 * Math.sin((tau * i) / 9),
      0,
      3,
      3,
      3,
      c.slate[1 + (i % 3)],
    );
  line([7, 8, 1], [17, 16, 4], c.bark[1], 3);
  line([16, 7, 1], [8, 17, 4], c.bark[0], 3);
  for (let i = 0; i < 12; i++)
    box(
      8 + 7 * hash(i, 1, 441),
      8 + 7 * hash(i, 2, 441),
      4,
      2,
      2,
      3 + 9 * hash(i, 3, 441),
      i % 3 ? c.ember : c.lamp,
    );
}

function rack({ box, line }: Sculpt, c: Tints) {
  for (const x of [3, 43]) {
    line([x, 1, 0], [x, 8, 22], c.bark[2], 2);
    line([x, 15, 0], [x, 8, 22], c.bark[2], 2);
  }
  line([1, 8, 21], [47, 8, 21], c.bark[2], 2);
  for (let x = 7; x < 41; x += 5) {
    box(x, 8, 10, 3, 1, 10, c.coral[1]);
    box(x, 8, 8, 3, 1, 2, c.steel);
  }
}

// A hooded watcher sits against the mountain and warms a lamp in its hands.
function guardian(s: Sculpt, c: Tints) {
  const { box, oval, line, disk } = s;
  const stone = (x: number, y: number, z: number) => {
    const course = hash(z >> 3, 451) < 0.2 ? -1 : 0;
    return c.rune[clamp(Math.floor(1 + course + 2.3 * hash(x >> 2, y >> 2, z >> 2)), 0, 3)];
  };
  box(8, 24, 0, 144, 112, 18, stone);
  box(20, 34, 18, 120, 98, 12, stone);
  box(34, 96, 30, 92, 34, 150, stone);
  // The robe widens over the knees and breaks into deep folds.
  for (let z = 30; z < 100; z++) {
    const t = (z - 30) / 70;
    for (let x = 30; x < 130; x++) {
      const fold = 5 * Math.sin((x - 80) / 5.5) * (1 - t);
      const front = 34 + 20 * Math.max(0, t - 0.55) + fold + 0.006 * (x - 80) ** 2;
      box(x, front, z, 1, 100 - front, 1, stone);
    }
  }
  oval(80, 86, 128, 46, 32, 58, stone);
  for (const side of [-1, 1]) {
    oval(80 + side * 42, 82, 152, 20, 24, 24, stone);
    line([80 + side * 48, 76, 146], [80 + side * 44, 46, 108], stone, 24);
    line([80 + side * 44, 46, 108], [80 + side * 16, 32, 104], stone, 19);
    oval(80 + side * 13, 28, 104, 11, 10, 8, stone);
    box(80 + side * 24 - 12, 18, 18, 24, 22, 13, stone);
  }
  // Hood, shadowed face, eyes of cold light and a beard of real ice.
  for (let z = 158; z < 232; z++) {
    const t = (z - 158) / 74;
    const r = 34 * Math.sqrt(1 - t ** 2.2) + 2;
    disk(2, 80, 76 + 14 * t, z, r, stone);
  }
  oval(80, 50, 188, 20, 20, 24, 0);
  oval(80, 62, 186, 19, 9, 23, c.dark);
  oval(80, 54, 180, 5, 6, 9, stone);
  box(64, 50, 196, 33, 6, 4, stone);
  for (const x of [-10, 10]) oval(80 + x, 53, 190, 4, 2, 2, c.crystal[0]);
  for (let x = -17; x <= 17; x++) {
    const length = 52 - Math.abs(x) * 1.7 + 9 * hash(x >> 1, 452);
    for (let k = 0; k < length; k++)
      box(
        80 + x,
        48 - 5 * Math.sin((k / length) * 2.6),
        172 - k,
        1,
        7 - (5 * k) / length,
        1,
        hash(x >> 1, 453) > 0.55 ? c.clearIce : c.snow[0][1 + (x & 1)],
      );
  }
  for (let z = 112; z < 118; z++) disk(2, 80, 24, z, 14, c.gold, z < 114 ? 0 : 11);
  oval(80, 24, 121, 8, 8, 9, c.ember);
  for (let i = 0; i < 6; i++) box(30 + i * 18, 23, 6, 9, 2, 3 + (i % 3) * 3, c.crystal[i % 3]);
  weather(s, c, 0.7, 2);
}

function gate({ box, line }: Sculpt, c: Tints) {
  for (const x of [2, 38]) line([x + 2, 6, 0], [x + (x < 20 ? 6 : -2), 6, 58], c.ivory[0], 5);
  line([8, 6, 57], [24, 6, 63], c.ivory[1], 5);
  line([24, 6, 63], [38, 6, 57], c.ivory[1], 5);
  box(21, 4, 48, 6, 5, 8, c.lamp);
  box(20, 3, 56, 8, 7, 2, c.iron);
}

// A longship was caught by the ice; only its upper strakes rise above it.
function longship({ box, line, disk }: Sculpt, c: Tints) {
  for (let x = 4; x < 124; x++) {
    const t = (2 * (x - 64)) / 120;
    const beam = 15 * Math.sqrt(Math.max(0, 1 - t ** 2)) + 1,
      sheer = 14 + 22 * Math.abs(t) ** 3;
    for (let z = Math.round(24 * Math.abs(t) ** 5); z < sheer; z++)
      for (const s of [-1, 1])
        box(x, 23 + s * beam * Math.min(1, 0.6 + z / 26), z, 1, 2, 1, c.timber[z % 4 ? 2 : 0]);
    box(x, 24 - beam * 0.7, 6 + 18 * Math.abs(t) ** 4, 1, beam * 1.4, 1, c.timber[3]);
  }
  for (const s of [-1, 1])
    for (let i = 0; i < 9; i++) {
      disk(1, 28 + i * 9, 23.5 + s * 17, 13, 4, c.parka[(i + s + 5) % 5]);
      disk(1, 28 + i * 9, 23.5 + s * 18, 13, 1, c.gold);
    }
  line([6, 24, 34], [0, 24, 46], c.timber[3], 4);
  box(0, 22, 46, 8, 5, 5, c.gold);
  line([122, 24, 34], [126, 24, 44], c.timber[3], 3);
  line([64, 24, 4], [64, 24, 86], c.timber[2], 3);
  line([64, 0, 76], [64, 47, 76], c.timber[3], 2);
  // The torn sail still holds the wind.
  for (let y = 2; y < 46; y++) {
    const torn = 26 + 7 * hash(y >> 2, 461);
    for (let z = 76; z > torn; z--) {
      const belly = 9 * Math.sin(((76 - z) / 50) * Math.PI) * Math.sin((y / 47) * Math.PI);
      box(62 - belly, y, z, 2, 1, 1, c[(y >> 3) & 1 ? "hull" : "paint"][(y >> 3) & 1 ? 1 : 0]);
    }
  }
}

function beaconPost({ box }: Sculpt, c: Tints) {
  box(3, 3, 0, 2, 2, 22, c.bark[1]);
  box(2, 2, 17, 4, 4, 5, c.lamp);
  box(1, 1, 22, 6, 6, 1, c.snow[1][3]);
  box(5, 3, 11, 3, 1, 5, c.hull[1]);
}

export function people(world: Arctic, land: Land) {
  const { part, group } = world;
  const stand = (x: number, y: number, r: number) => {
    const h = [-r, 0, r].flatMap((i) => [-r, 0, r].map((j) => land.ground(x + i, y + j)));
    return Math.min(...h.filter((n) => n > 0));
  };

  const voyage = group("ship", "Ледокольный поход", "Ледокол");
  voyage(part("icebreaker", "Ледокол", [208, 56, 120], icebreaker), ship.x, ship.y, SEA - 12);
  const heli = part("helicopter", "Вертолёт", [64, 48, 32], helicopter);
  voyage(heli, ship.x + 76, ship.y, SEA + 31);

  const watch = group("guardian", "Хранитель перевала", "Древний страж");
  watch(
    part("guardian", "Каменный хранитель", [160, 144, 240], guardian),
    plinth.x,
    plinth.y,
    plinth.level - 6,
  );
  const portal = part("gate", "Врата из бивней", [48, 12, 68], gate);
  for (const y of [500, 600, 700]) watch(portal, 614, y, stand(614, y, 18) - 2);

  const base = group("station", "Станция «Северный свет»", "Полярная станция");
  const at = (dx: number, dy: number) => [station.x + dx, station.y + dy] as const;
  const [bigDome, smallDome] = [
    part("greenhouse", "Оранжерея под куполом", [104, 104, 64], dome(46, true)),
    part("observatory", "Обсерватория под куполом", [72, 72, 48], dome(30, false)),
  ];
  const cabins = [2, 4, 5].map((n, i) => part("cabin-" + i, "Жилой модуль", [72, 34, 40], cabin(n)));
  const put = (model: Parameters<typeof base>[0], dx: number, dy: number, turn = 0, sink = 1) => {
    const [x, y] = at(dx, dy);
    base(model, x, y, stand(x, y, Math.min(model.size[0], model.size[1]) / 2) - sink, turn);
  };
  put(bigDome, -26, -4);
  put(smallDome, 78, 14);
  put(cabins[0], -124, 34);
  put(cabins[1], -130, -44);
  put(cabins[2], 64, 92);
  put(part("mast", "Радиомачта", [32, 32, 200], mast), 154, 60);
  put(part("dish", "Спутниковая антенна", [48, 40, 56], dish), -36, 92);
  const cat = part("snowcat", "Вездеход", [44, 32, 30], snowcat);
  put(cat, 60, -52, 0, 0);
  put(cat, -196, -20, 1, 0);

  const camp = group("camp", "Стойбище на леднике", "Стойбище");
  const [hut, tent] = [
    part("igloo", "Иглу", [48, 52, 26], igloo),
    part("chum", "Чум", [48, 48, 56], chum),
  ];
  const settle = (model: Parameters<typeof camp>[0], x: number, y: number, turn = 0) =>
    camp(model, x, y, stand(x, y, model.size[1] / 3) - 1, turn);
  settle(hut, 396, 400);
  settle(hut, 470, 420);
  settle(hut, 372, 476);
  settle(hut, 560, 508);
  settle(tent, 536, 400);
  settle(tent, 440, 512);
  settle(tent, 500, 580);
  settle(part("campfire", "Костёр", [26, 26, 20], campfire), 468, 356);
  settle(part("rack", "Сушилка для рыбы", [48, 18, 26], rack), 590, 440);
  const team = part("sled", "Собачья упряжка", [98, 24, 24], sled);
  settle(team, 660, 330);
  settle(team, 730, 452);
  camp(
    part("longship", "Драккар во льдах", [128, 48, 90], longship),
    744,
    536,
    land.ground(744, 536) - 7,
    1,
  );
  const post = part("post", "Фонарь на тропе", [8, 8, 24], beaconPost);
  // Lanterns lead from the camp through the ivory gates to the guardian.
  for (let i = 0; i < 12; i++)
    for (const side of [-1, 1]) {
      const x = 604 + 34 * Math.sin(i / 3.2) * (1 - i / 12) + side * (30 - i * 0.4),
        y = 420 + i * 28;
      camp(post, 8 * Math.round(x / 8) + 4, 8 * Math.round(y / 8) + 4, land.ground(x, y) - 2);
    }

  const crew = group("crew", "Полярники", "Полярная станция");
  const folk = [0, 1, 2, 3].map((n) =>
    part("walker-" + n, "Полярник", [16, 16, 24], explorer(n, n === 1)),
  );
  for (const [i, [x, y]] of [
    [446, 342],
    [492, 344],
    [490, 372],
    [420, 440],
    [604, 540],
    [1424, 660],
    [1446, 668],
    [1530, 660],
    [1590, 690],
    [1340, 700],
    [1600, 800],
    [1160, 880],
    [1186, 868],
    [1120, 900],
  ].entries())
    crew(folk[i % 4], x, y, stand(x, y, 3), i % 4);
}
