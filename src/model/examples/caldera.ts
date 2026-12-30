import type { Point } from "../volume.ts";
import { kit, type Example } from "./kit.ts";

const editingLayer = "Башня реактора";

// A fractured cone, seen across the hot spring under the pipe bridge.
// Interpolate hashed knots so neighbouring rock faces share a stratum.
function basalt(x: number, y: number, period: number) {
  const i = Math.floor(x / period);
  const j = Math.floor(y / period);
  const u = x / period - i;
  const v = y / period - j;
  const sample = (a: number, b: number) => {
    let n = Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ 25998451;
    n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
    return ((n ^ (n >>> 16)) >>> 0) / 2147483648 - 1;
  };
  return (
    (1 - v) * ((1 - u) * sample(i, j) + u * sample(i + 1, j)) +
    v * ((1 - u) * sample(i, j + 1) + u * sample(i + 1, j + 1))
  );
}

function create() {
  const width = 248,
    depth = 232;
  const { doc, ink, next, put, box, disk, line, oval, random } = kit(
    [width, depth, 176],
    "Застывшая лава",
    781,
  );
  const metal = (rgb: number, metalness = 0.5, roughness = 0.38) =>
    ink(rgb, { type: "metal", metalness, roughness, specular: 0.46 });
  const lamp = (rgb: number, emission: number) => ink(rgb, { type: "emit", emission });
  const orange = metal(0xe26727, 0.17);
  const rust = metal(0x9b4128, 0.43);
  const graphite = metal(0x202b39);
  const gun = metal(0x394960);
  const steel = metal(0x617992);
  const trim = metal(0x8da4b8);
  const white = metal(0xc7d7dc, 0.18);
  const silver = metal(0xa9bdcb, 0.29);
  const chalk = metal(0xe4e8de, 0.16);
  const joint = metal(0x42596b, 0.61);
  const glass = metal(0x1b4157, 0.74, 0.16);
  const black = ink(0x111b27);
  const amber = lamp(0xff7826, 5.6);
  const heat = lamp(0xffb955, 6);
  const warning = lamp(0xff3924, 6);
  const ice = lamp(0x8cdeff, 2.2);
  const rock = [0x181c28, 0x252c39, 0x313b4a, 0x414c5c, 0x526070, 0x697887, 0x7e8b94].map((rgb) =>
    ink(rgb),
  );
  const crust = ink(0x562e30);
  const molten = lamp(0xf95817, 2.1);
  const magma = lamp(0xff9824, 3.5);
  const vapour = ink(0xe7edf3, { type: "media", medium: "scatter", density: 0.05, phase: 0.25 });
  const height = new Uint8Array(width * depth);
  const floor = (x: number, y: number) =>
    x < 0 || y < 0 || x >= width || y >= depth ? 0 : height[x + width * y];
  const fault = (x: number, y: number) =>
    Math.abs(x - 111 - Math.sin(y * 0.092) * 10 - 7 * basalt(x, y, 15));
  const spires = [
    [26, 130, 78, 28],
    [36, 154, 87, 35],
    [55, 183, 105, 38],
    [81, 200, 74, 39],
    [105, 167, 46, 22],
    [126, 184, 72, 35],
    [144, 186, 107, 32],
    [157, 165, 90, 20],
    [173, 176, 94, 42],
    [191, 162, 96, 30],
    [204, 144, 71, 27],
    [216, 135, 42, 20],
    [216, 97, 34, 22],
    [191, 57, 26, 28],
    [168, 29, 23, 22],
    [25, 81, 54, 32],
    [32, 59, 22, 24],
    [46, 32, 19, 20],
    [83, 26, 15, 13],
    [140, 24, 20, 12],
  ];
  for (let y = 0; y < depth; y++)
    for (let x = 0; x < width; x++) {
      const a = basalt(x, y, 18),
        b = basalt(x, y, 7),
        c = basalt(x, y, 3);
      const edge =
        (((x - 123) / 116) ** 4 + ((y - 113) / 106) ** 4) ** 0.25 + 0.042 * a + 0.028 * b + 0.017 * c;
      if (edge > 1 || x < 2 || y < 2 || x >= width - 2 || y >= depth - 2) continue;
      let peak = 0;
      for (const [cx, cy, h, r] of spires) {
        const dx = x - cx + 6 * a,
          dy = y - cy + 4 * b;
        const range = Math.max(
          Math.abs(dx),
          Math.abs(dy),
          Math.abs(dx + dy) * 0.8,
          Math.abs(dx - dy) * 0.7,
        );
        peak = Math.max(peak, h * (1 - range / r) + 0.12 * h * (b + 0.42 * c));
      }
      let z =
        15 +
        peak +
        (x < 42 || x > 181 || y < 50 || y > 145 || peak > 8
          ? 10 * a + 7 * b + 4 * c
          : 3 * a + 2 * b + c);
      z = Math.min(z, 5 + Math.max(0, (1 - edge) * 490));
      if (y > 144) z = Math.min(z, 19 + Math.max(0, y - 144) * 4);
      if (y < 46) z = Math.min(z, 20 + 0.53 * z);
      if (y < 83 && x >= 98 && x < 160) z = Math.min(z, 9 + 0.6 * z);
      if (y < 95) z = Math.min(z, 4 + Math.max(0, (fault(x, y) - 4 + a * 4 + b) * 1.7));
      height[y * width + x] = Math.round(Math.max(4, z));
    }

  // Close the visible vertical faces and underside without filling the entire mountain.
  for (let y = 1; y < depth - 1; y++)
    for (let x = 1; x < width - 1; x++) {
      const h = floor(x, y);
      if (!h) continue;
      if (!floor(x - 1, y) && !floor(x + 1, y) && !floor(x, y - 1) && !floor(x, y + 1)) {
        height[x + width * y] = 0;
        continue;
      }
      const min = Math.min(h - 1, floor(x - 1, y), floor(x + 1, y), floor(x, y - 1), floor(x, y + 1));
      put(x, y, 0, rock[0]);
      const fracture = basalt(x, y, 4) + 0.65 * basalt(x, y, 9);
      const seam = fault(x, y);
      for (let z = Math.max(1, min); z <= h; z++) {
        const ash = Math.floor(
          1.7 +
            fracture +
            z / 28 +
            (z === h ? 0.72 : 0) +
            Math.sin(0.74 * z + 0.06 * x + 0.14 * y) * 0.58,
        );
        put(x, y, z, y < 94 && seam < 8 && z < 8 ? crust : rock[Math.max(0, Math.min(6, ash))]);
      }
    }
  next("Геотермальный разлом");
  for (let y = 1; y < 95; y++)
    for (let x = 88; x < 132; x++) {
      if (!floor(x, y) || floor(x, y) > 5) continue;
      const vein = fault(x, y) + 2.4 * basalt(x, y, 3) + 1.8 * basalt(x + 25, y, 8);
      if (vein < 6) put(x, y, 5, vein < 1.3 ? magma : vein < 3.6 ? molten : crust);
    }

  // Hairline fissures cross the basalt shelves either side of the vent.
  for (const [start, y0, length] of [
    [89, 16, 31],
    [116, 20, 53],
    [167, 18, 38],
    [54, 30, 24],
  ]) {
    for (let i = 0; i < length; i++) {
      const x = start + i;
      const y = Math.round(y0 + 0.17 * i + 5 * basalt(x, y0, 9) + 3 * basalt(x, y0, 4));
      const z = floor(x, y);
      if (z && z < 30) {
        put(x, y, z, i % 6 === 1 ? molten : crust);
        put(x, y + 1, z, crust);
      }
    }
  }
  // Folded metal skins, maintenance decks and insulated pipe runs.
  function casing(
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    h: number,
    face: number,
    lid: number,
  ) {
    for (const i of [0, h - 1]) box(x, y, z + i, w, d, 1, lid);
    for (const i of [0, w - 1]) box(x + i, y, z + 1, 1, d, h - 2, face);
    for (const i of [0, d - 1]) box(x, y + i, z + 1, w, 1, h - 2, face);
  }
  function deck(x: number, y: number, z: number, w: number, d: number, piers = true) {
    box(x, y, z, w, d, 2, gun);
    box(x + 1, y + 1, z + 2, w - 2, d - 2, 1, steel);
    for (let i = x + 3; i < x + w - 3; i += 7) box(i, y - 1, z - 2, 2, 1, 4, joint);
    for (let i = y + 2; i < y + d - 2; i += 7) box(x + w, i, z - 2, 1, 2, 4, joint);
    if (!piers) return;
    for (const a of [x + 2, x + w - 6])
      for (const b of [y + 2, y + d - 6]) {
        box(a, b, 3, 4, 4, z - 3, graphite);
        box(a - 1, b - 1, z - 4, 6, 6, 3, gun);
      }
  }
  function rail(x: number, y: number, z: number, n: number, alongY = false) {
    box(x, y, z + 2, alongY ? 1 : n, alongY ? n : 1, 1, trim);
    for (let i = 0; i < n; i += 5) box(x + (alongY ? 0 : i), y + (alongY ? i : 0), z, 1, 1, 2, steel);
  }
  function pipe(points: Point[], gauge: number, shade: number) {
    for (let i = 1; i < points.length; i++) {
      const p = points[i - 1],
        q = points[i];
      line(p, q, shade, gauge);
      if (i < points.length - 1) line(q, q, steel, gauge + 1);
    }
  }
  function fan(x: number, y: number, z: number, r: number) {
    disk(2, x, y, z, r + 1, steel);
    disk(2, x, y, z + 1, r, black);
    disk(2, x, y, z + 2, r + 0.5, trim, r - 1);
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * i) / 4;
      line([x, y, z + 1], [x + Math.cos(a) * (r - 1), y + Math.sin(a) * (r - 1), z + 1], gun);
    }
    disk(2, x, y, z + 2, 2, silver);
  }
  function mast(x: number, y: number, z: number, h: number) {
    box(x - 1, y - 1, z, 3, 3, 5, steel);
    box(x, y, z + 4, 1, 1, h - 4, white);
    box(x - 2, y, z + 6, 5, 1, 1, graphite);
    box(x, y, z + h - 2, 1, 1, 2, warning);
  }

  next(editingLayer);
  deck(77, 90, 26, 63, 58);
  casing(81, 94, 29, 55, 50, 32, steel, trim);
  // Footings carry the weight into the mountain.
  for (let x = 82; x < 135; x += 7) {
    box(x, 91, 29, 4, 3, 32, gun);
    box(x + 1, 90, 32, 2, 2, 24, silver);
    box(x + 1, 90, 56, 2, 2, 2, heat);
  }
  casing(87, 99, 61, 44, 40, 61, gun, silver);
  for (let x = 88; x <= 117; x++) {
    const shade = x % 5 === 0 ? trim : x % 5 === 1 ? silver : white;
    box(x, 96, 61, 1, 3, 58, shade);
    if (x % 5 === 0) box(x, 95, 84, 1, 1, 29, silver);
  }
  // The orange loop of the lift shaft and the bracing in front of it.
  for (let x = 118; x <= 128; x += 10) {
    box(x, 94, 60, 2, 5, 59, silver);
    box(x + 1, 93, 60, 1, 1, 58, white);
  }
  box(120, 97, 60, 8, 2, 59, black);
  for (const x of [120, 126]) box(x, 96, 61, 2, 1, 57, amber);
  for (let z = 62; z < 117; z += 8) {
    line([120, 95, z], [127, 95, z + 7], steel);
    line([120, 95, z + 7], [127, 95, z], steel);
    box(120, 95, z, 8, 1, 1, graphite);
  }
  for (let y = 99; y < 139; y++) {
    const f = (y - 99) % 7;
    box(131, y, 59, f < 2 ? 2 : 3, 1, 61, f === 0 ? steel : f === 1 ? trim : silver);
    if (f === 3) box(134, y, 67, 1, 1, 47, white);
  }
  for (let z = 65; z < 118; z += 20) {
    box(88, 95, z, 30, 2, 2, steel);
    box(89, 94, z, 28, 1, 1, silver);
    box(131, 98, z, 4, 42, 2, trim);
  }
  for (let x = 88; x < 132; x += 6) box(x, 139, 61, 3, 3, 57, silver);
  for (let y = 101; y < 138; y += 4) box(85, y, 61, 2, 2, 58, trim);
  // Exterior identification is built right into the facing.
  box(94, 94, 88, 18, 2, 15, white);
  for (const [i, row] of ["1110111", "1010001", "1010010", "1010010", "1110010"].entries()) {
    for (let j = 0; j < row.length; j++)
      if (row[j] === "1") box(96 + j * 2, 93, 91 + (4 - i) * 2, 2, 1, 2, joint);
  }
  box(96, 93, 89, 14, 1, 1, orange);
  deck(79, 91, 116, 59, 55, false);
  // Narrow walkways and a fire stair indicate the height of each storey.
  for (const z of [38, 53, 79, 105]) {
    const steps = z < 60 ? 54 : 30;
    const fy = z < 60 ? 87 : 92;
    box(87, fy, z, steps, 4, 1, joint);
    rail(87, fy, z + 1, steps);
    box(134, fy, z, 6, 54, 1, steel);
    rail(139, fy, z + 1, 54, true);
    for (let j = 4; j < steps; j += 6) line([87 + j, fy, z], [87 + j, fy + 5, z - 4], gun);
    for (let j = 4; j < 54; j += 6) line([139, fy + j, z], [134, fy + j, z - 4], joint);
    box(135, 132, z + 2, 5, 3, 1, orange);
  }
  for (let z = 29; z < 116; z += 9) {
    box(139, 127, z, 3, 13, 1, silver);
    for (let j = 0; j < 10; j++) box(141, z % 2 ? 127 + j : 136 - j, z + j, 3, 1, 1, steel);
    line([144, z % 2 ? 127 : 136, z + 2], [144, z % 2 ? 136 : 127, z + 11], orange);
  }
  for (const y of [127, 139]) box(143, y, 26, 1, 1, 93, gun);
  for (let x = 83; x <= 132; x += 6) line([x, 98, 111], [x, 91, 116], silver, 2);
  for (let y = 97; y <= 142; y += 6) line([131, y, 111], [137, y, 116], silver, 2);
  rail(80, 91, 119, 56);
  rail(137, 92, 119, 51, true);

  next("Диспетчерская и мачты");
  casing(82, 95, 119, 53, 47, 17, graphite, white);
  for (let i = 0; i < 2; i++) {
    const z = 121 + i * 7;
    for (const y of [94, 142]) {
      box(83, y, z, 51, 1, 4, glass);
      box(84, y, z + 2, 49, 1, 1, amber);
      for (let x = 84; x < 135; x += 4) box(x, y - 1, z - 1, 1, 3, 6, steel);
      box(82, y - 2, z + 4, 53, 4, 1, white);
    }
    for (const x of [81, 135]) {
      box(x, 96, z, 1, 45, 4, glass);
      box(x, 98, z + 2, 1, 42, 1, i ? ice : amber);
      for (let y = 95; y < 142; y += 4) box(x - 1, y, z - 1, 3, 1, 6, trim);
      box(x - 1, 95, z + 4, 3, 47, 1, silver);
    }
  }
  box(79, 91, 135, 59, 55, 2, white);
  for (let i = 0; i < 3; i++) {
    const k = i * 2;
    for (const side of [0, 1]) {
      box(80, 91 + side * 55, 131 + k, 57, 1, 1, i === 1 ? steel : silver);
      box(79 + side * 59, 91, 131 + k, 1, 55, 1, i === 1 ? steel : silver);
    }
  }
  for (let y = 95; y < 145; y += 8) box(135, y, 130, 4, 1, 6, steel);
  box(81, 93, 137, 55, 51, 1, trim);
  for (const x of [82, 131])
    for (const y of [94, 138]) {
      box(x, y, 118, 4, 4, 19, white);
      box(x, y, 134, 4, 4, 4, chalk);
    }
  casing(88, 111, 138, 33, 25, 7, white, chalk);
  for (let y = 114; y < 135; y += 4) box(88, y, 145, 33, 2, 1, silver);
  for (const y of [99, 108, 117, 126]) {
    box(124, y, 138, 8, 7, 2, steel);
    for (let j = 1; j < 7; j += 2) box(124, y + j, 140, 8, 1, 1, chalk);
  }
  for (let x = 90; x < 118; x += 9) {
    box(x, 100, 138, 7, 7, 3, white);
    box(x, 99, 139, 7, 1, 1, heat);
    box(x, 100, 141, 7, 2, 1, orange);
  }
  mast(86, 99, 138, 31);
  mast(134, 139, 138, 24);
  mast(124, 134, 138, 14);

  next("Сепараторы пара");
  deck(34, 96, 30, 46, 47);
  casing(37, 101, 33, 41, 33, 16, joint, steel);
  for (const [cx, cy, h] of [
    [44, 122, 85],
    [59, 122, 88],
    [74, 122, 91],
  ]) {
    for (let z = 43; z <= h; z++) {
      const band = (h - z) % 14;
      const radius = band <= 2 ? 7.3 : 6.3;
      disk(
        2,
        cx,
        cy,
        z,
        radius,
        band === 0 ? graphite : band === 1 ? white : band === 2 ? steel : band === 3 ? amber : silver,
        5.3,
      );
    }
    disk(2, cx, cy, h + 1, 5.6, black);
    disk(2, cx, cy, h + 1, 5, amber, 4);
    for (let a = -3; a < 4; a += 2) box(cx - 4, cy + a, h + 2, 9, 1, 1, joint);
    box(cx - 3, cy - 6, 49, 1, 1, h - 51, white);
    box(cx + 3, cy - 6, 49, 1, 1, h - 51, steel);
    pipe(
      [
        [cx, 116, 65],
        [cx, 109, 65],
        [cx, 105, 61],
        [cx, 105, 51],
      ],
      4,
      trim,
    );
  }
  box(39, 97, 42, 40, 2, 2, amber);
  rail(36, 96, 33, 43);
  for (let x = 42; x < 78; x += 8) {
    box(x, 98, 34, 3, 4, 15, gun);
    box(x + 1, 97, 44, 1, 1, 5, silver);
  }

  next("Турбинный зал");
  deck(42, 50, 23, 62, 46);
  casing(45, 53, 26, 56, 40, 19, gun, steel);
  for (let x = 46; x < 101; x += 9) {
    box(x, 52, 27, 7, 1, 16, graphite);
    box(x, 51, 40, 7, 1, 2, amber);
    for (let z = 30; z < 39; z += 3) box(x, 51, z, 7, 1, 1, steel);
    box(x - 1, 50, 26, 1, 3, 19, silver);
  }
  for (let i = 0; i < 3; i++) {
    const cx = 54 + 18 * i;
    for (let y = 53; y <= 87; y++) {
      const band = (y - 53) % 8;
      disk(1, cx, y, 50, band < 2 ? 8.8 : 7.6, band === 0 ? steel : band === 1 ? white : silver, 6.5);
    }
    disk(1, cx, 52, 50, 8.2, gun);
    disk(1, cx, 51, 50, 6.9, black);
    disk(1, cx, 50, 50, 6.2, trim, 5);
    disk(1, cx, 51, 50, 4.8, amber, 3.7);
    disk(1, cx, 50, 50, 3.6, steel);
    disk(1, cx, 49, 50, 2.3, silver);
    for (let k = -2; k <= 2; k += 2) box(cx + k, 57, 58, 1, 26, 1, gun);
    for (let k = 0; k < 4; k++) box(cx - 4, 56 + k * 8, 58, 9, 1, 1, trim);
    pipe(
      [
        [cx, 47, 9],
        [cx, 47, 46],
        [cx, 50, 50],
      ],
      4,
      trim,
    );
    for (let z = 21; z <= 42; z += 7) box(cx - 2, 45, z, 5, 5, 2, orange);
    pipe(
      [
        [cx, 85, 51],
        [cx, 90, 51],
        [cx, 94, 55],
        [cx, 109, 55],
      ],
      6,
      white,
    );
  }
  rail(43, 50, 26, 56);
  rail(102, 51, 26, 43, true);
  for (let y = 58; y < 89; y += 5) box(101, y, 29, 2, 3, 12, trim);
  // An isolated monitoring post triangulates the near bank.
  deck(67, 27, 22, 21, 16);
  casing(68, 28, 25, 19, 14, 13, trim, white);
  box(68, 27, 32, 19, 1, 4, glass);
  box(69, 26, 34, 17, 1, 1, ice);
  box(87, 28, 32, 1, 14, 4, glass);
  for (let x = 70; x < 86; x += 4) box(x, 26, 31, 1, 1, 6, joint);
  fan(77, 34, 38, 5);
  mast(69, 39, 38, 12);
  for (let z = 28; z < 34; z += 2) box(75, 41, z, 2, 6, 1, orange);

  next("Конденсаторы");
  deck(140, 85, 24, 51, 54);
  casing(142, 89, 27, 46, 46, 28, joint, silver);
  for (let z = 29; z <= 51; z += 7) {
    box(188, 90, z, 1, 44, 3, glass);
    box(189, 90, z + 2, 1, 44, 1, z === 43 ? amber : trim);
    box(142, 88, z, 46, 1, 2, graphite);
    box(142, 87, z, 46, 1, 1, z === 50 ? amber : steel);
  }
  for (let k = 0; k < 7; k++) {
    box(188, 90 + k * 7, 28, 3, 2, 25, silver);
    box(143 + k * 7, 85, 29, 2, 3, 26, trim);
  }
  casing(147, 99, 55, 33, 34, 14, steel, trim);
  for (let x = 148; x < 179; x += 3) box(x, 98, 55, 1, 2, 12, silver);
  box(146, 97, 64, 35, 1, 1, amber);
  box(180, 99, 61, 1, 32, 3, glass);
  for (let x = 151; x <= 168; x += 15) for (let y = 107; y < 128; y += 15) fan(x + 4, y, 69, 6);
  rail(189, 88, 55, 49, true);
  rail(141, 87, 55, 49);
  // Walkways climb over each other at the ends of the heat exchanger.
  deck(141, 41, 18, 44, 39);
  casing(145, 44, 21, 36, 34, 18, gun, trim);
  box(145, 43, 27, 36, 1, 5, glass);
  box(145, 42, 29, 36, 1, 1, amber);
  for (let x = 146; x < 181; x += 5) box(x, 41, 23, 2, 3, 15, silver);
  box(144, 42, 36, 38, 3, 2, white);
  casing(151, 60, 39, 26, 15, 9, steel, silver);
  for (let j = 0; j < 4; j++) box(155 + 4 * j, 58, 40, 2, 2, 7, joint);
  for (let x = 152; x <= 174; x += 11) fan(x, 51, 39, 5);
  rail(143, 42, 21, 41);
  rail(184, 42, 21, 37, true);
  mast(177, 74, 39, 25);

  next("Мост и теплотрассы");
  // Lit truss bridge across the fissure.
  box(101, 59, 37, 46, 13, 3, graphite);
  for (const y of [59, 71]) {
    for (let x = 102; x < 144; x += 7) {
      line([x, y, 30], [x + 7, y, 37], steel);
      line([x, y, 37], [x + 7, y, 30], steel);
    }
    box(101, y, 30, 45, 1, 2, gun);
    box(101, y, 36, 45, 1, 1, trim);
    rail(102, y, 40, 43);
  }
  for (const y of [62, 66, 69]) {
    box(102, y, 40, 45, 2, 2, orange);
    box(103, y, 42, 43, 1, 1, y === 62 ? amber : rust);
    for (let x = 108; x < 145; x += 6) box(x, y, 42, 1, 2, 1, steel);
  }
  for (const x of [108, 136]) {
    box(x, 60, 5, 3, 11, 31, gun);
    box(x + 1, 59, 8, 1, 1, 24, steel);
    box(x, 59, 35, 3, 1, 6, orange);
  }
  // Parallel elbows leading to the pressure vessel.
  for (let k = 0; k < 3; k++) {
    const y = 104 + k * 10;
    pipe(
      [
        [131, y, 90 - k * 4],
        [139, y, 90 - k * 4],
        [146, y, 83 - k * 4],
        [146, y, 59],
      ],
      6,
      k === 0 ? white : silver,
    );
    for (let z = 62; z < 80 - k * 3; z += 8) box(143, y - 3, z, 8, 8, 2, z === 62 ? orange : trim);
    box(135, y - 3, 86 - k * 4, 2, 8, 8, steel);
  }
  for (let k = 0; k < 3; k++) {
    const x = 159 + k * 8;
    pipe(
      [
        [x, 83, 46],
        [x, 87, 50],
        [x, 99, 50],
      ],
      5,
      white,
    );
    pipe(
      [
        [x, 69, 43],
        [x, 81, 43],
        [x, 83, 46],
      ],
      5,
      silver,
    );
    box(x - 3, 78, 40, 7, 2, 7, steel);
    box(x - 3, 82, 43, 7, 2, 7, orange);
    const sx = 93 + 7 * k;
    pipe(
      [
        [sx, 84, 45],
        [sx, 84, 65],
        [sx, 90, 71],
        [sx, 97, 71],
      ],
      5,
      silver,
    );
    for (let z = 49; z <= 64; z += 8) box(sx - 3, 81, z, 7, 7, 2, steel);
    box(sx - 3, 88, 67, 7, 2, 7, orange);
  }
  for (let k = 0; k < 3; k++) {
    const x = 95 + k * 4;
    pipe(
      [
        [x, 50, 34],
        [x, 39, 34],
        [x, 34, 29],
        [x, 34, 10],
      ],
      3,
      trim,
    );
  }
  next("Галереи и связь");
  // Lower, grated service ways pass below the orange heating mains.
  function gallery(x: number, y: number, z: number, length: number, alongY = false) {
    const xyz = (u: number, v: number, h: number): Point =>
      alongY ? [x + v, y + u, z + h] : [x + u, y + v, z + h];
    for (const v of [0, 4]) {
      line(xyz(0, v, -4), xyz(length, v, -4), gun);
      line(xyz(0, v, 0), xyz(length, v, 0), trim);
      line(xyz(0, v, 2), xyz(length, v, 2), silver);
      for (let u = 0; u <= length - 5; u += 5) {
        line(xyz(u, v, -4), xyz(u + 5, v, 0), steel);
        line(xyz(u, v, 2), xyz(u, v, -4), gun);
      }
    }
    for (const v of [1, 2, 3]) line(xyz(0, v, 0), xyz(length, v, 0), graphite);
    line(xyz(0, 2, -1), xyz(length, 2, -1), amber);
    for (let u = 4; u < length - 3; u += 14) {
      for (const v of [0, 4]) line(xyz(u, v, -4), xyz(u, v, 3 - z), joint);
      line(xyz(u, 0, -4), xyz(u, 4, -4), orange);
      put(...xyz(u, 0, 2), heat);
    }
  }
  gallery(45, 39, 31, 53);
  gallery(86, 41, 24, 62);
  gallery(125, 41, 24, 49, true);
  gallery(187, 103, 40, 24);
  gallery(45, 78, 51, 35, true);
  gallery(137, 80, 29, 47);

  function station(x: number, y: number, z: number) {
    deck(x - 11, y - 8, z, 23, 17);
    rail(x - 10, y - 8, z + 3, 20);
    rail(x + 11, y - 8, z + 3, 16, true);
    casing(x - 9, y - 6, z + 3, 19, 13, 10, gun, trim);
    for (let i = -8; i < 9; i += 3) {
      box(x + i, y - 7, z + 4, 1, 1, 8, white);
      box(x + i + 1, y - 7, z + 8, 2, 1, 2, ice);
    }
    box(x + 10, y - 5, z + 7, 1, 12, 2, amber);
    for (const j of [0, 4, 8, 12]) box(x + 11, y - 6 + j, z + 4, 1, 1, 8, trim);
    for (let f = 0; f < 2; f++) box(x - 10, y - 7, z + 11 + 2 * f, 21, 15, 1, white);
    for (const a of [-8, 8]) for (const b of [-5, 5]) box(x + a, y + b, z + 14, 1, 1, 11, gun);
    for (const h of [19, 24])
      for (const a of [-8, 8]) line([x + a, y - 5, z + h], [x + a, y + 5, z + h], trim);
    for (const h of [19, 24])
      for (const b of [-5, 5]) line([x - 8, y + b, z + h], [x + 8, y + b, z + h], trim);
    disk(2, x, y, z + 14, 5, graphite);
    for (let k = 0; k < 6; k++)
      disk(2, x, y, z + 15 + k, Math.sqrt(25 - k * k), k === 0 ? orange : silver);
    mast(x - 8, y + 5, z + 24, 12);
  }
  station(44, 44, 31);
  station(208, 108, 40);
  // An exposed bank of throttles and the controls on the auxiliary roof.
  for (let i = 0; i < 5; i++) {
    const x = 153 + i * 5;
    box(x, 61, 48, 4, 9, 1, graphite);
    box(x, 63, 49, 4, 1, 1, silver);
    box(x, 66, 49, 4, 1, 1, silver);
    box(x, 58, 40, 3, 1, 2, i === 2 ? amber : orange);
  }
  for (const z of [32, 39]) {
    box(180, 45, z, 3, 31, 1, steel);
    rail(182, 45, z + 1, 31, true);
  }
  gallery(182, 64, 34, 38, true);
  for (let i = 0; i < 3; i++) {
    const y = 70 + i * 4;
    const z = 47 + i * 3;
    pipe(
      [
        [180, y, 32],
        [185, y, z],
        [198, y, z],
        [202, y, z - 4],
        [202, y, 24],
      ],
      2,
      trim,
    );
    box(192, y - 1, z - 1, 2, 4, 4, gun);
    box(200, y - 1, z - 6, 4, 4, 2, orange);
  }
  // A ring of exchanger banks and small navigation markers on the roof.
  for (let i = 0; i < 6; i++) {
    const x = 91 + 5 * i;
    box(x, 129, 145, 3, 4, 3, steel);
    box(x, 129, 148, 3, 1, 1, white);
    box(x, 132, 148, 3, 1, 1, white);
    box(x, 110, 143, 4, 1, 1, joint);
  }
  rail(80, 92, 137, 56);
  rail(137, 92, 137, 54, true);
  for (const x of [80, 137])
    for (const y of [92, 145]) {
      box(x, y, 137, 1, 1, 3, steel);
      put(x, y, 140, warning);
    }
  for (let i = 0; i < 3; i++) {
    const z = 70 + i * 11;
    box(134, 100, z, 2, 34, 1, gun);
    for (let y = 105; y <= 131; y += 7) box(135, y, z + 1, 1, 4, 1, ice);
  }
  // A narrow inspection bridge spanning the three cylindrical generator covers.
  gallery(47, 65, 63, 53);
  for (const x of [49, 67, 85]) {
    box(x, 49, 57, 1, 33, 1, silver);
    box(x, 65, 57, 1, 5, 7, steel);
  }

  // Field sensors on the crest connect to the plant by suspended wires.
  function span(x: number, y: number, b: number, f: number, g: number, h: number) {
    for (const side of [-1, 1])
      for (let i = 0; i < 34; i++) {
        const c = (u: number): Point => [
          x + (f - x) * u,
          y + (g - y) * u + 2 * side,
          b + (h - b) * u - 39 * u * (1 - u),
        ];
        line(c(i / 34), c((i + 1) / 34), graphite);
      }
  }
  for (const [x, y] of [
    [20, 91],
    [31, 124],
    [54, 169],
    [199, 157],
    [216, 132],
    [208, 62],
  ]) {
    const z = floor(x, y);
    box(x - 2, y - 2, z - 3, 5, 5, 5, joint);
    box(x, y, z + 2, 1, 1, 12, silver);
    box(x, y - 2, z + 11, 1, 5, 1, orange);
    put(x, y, z + 14, warning);
  }
  span(20, 91, floor(20, 91) + 11, 31, 124, floor(31, 124) + 11);
  span(31, 124, floor(31, 124) + 11, 54, 169, floor(54, 169) + 11);
  span(199, 157, floor(199, 157) + 11, 216, 132, floor(216, 132) + 11);
  span(216, 132, floor(216, 132) + 11, 208, 62, floor(208, 62) + 11);
  // Plumes share one scattering medium. Their silhouettes are opaque in
  // the editor and translucent in the path tracer.
  next("Пар");
  function steam(x: number, y: number, z: number, n: number, rise: number, wind = -2.8, spread = 1) {
    for (let j = 0; j < n; j++) {
      const r = (2.8 + j * 0.93) * spread;
      const cx = x + j * wind + Math.sin(j * 1.2) * 2,
        cy = y + 1.52 * j + Math.sin(j * 0.83),
        cz = z + j * rise - 0.048 * j * j;
      oval(cx, cy, cz, r * 1.15, r, r * 0.89, vapour);
      for (let i = 0; i < 7; i++) {
        const a = random() * Math.PI * 2;
        const f = r * (0.31 + random() * 0.48);
        oval(
          cx + Math.cos(a) * r * 1.22,
          cy + Math.sin(a) * r,
          cz + (random() - 0.5) * r * 1.22,
          f,
          f,
          f * 1.12,
          vapour,
        );
      }
    }
  }
  steam(44, 122, 88, 11, 4.1, -2.25);
  steam(59, 122, 91, 6, 4.3);
  steam(170, 122, 73, 10, 3.8, 2.85);
  steam(210, 57, floor(210, 57), 8, 2.35, 2.4, 0.8);
  steam(22, 87, floor(22, 87), 6, 2.9, -1.1, 0.87);
  steam(117, 48, 7, 5, 2.9, -2, 0.71);
  steam(89, 164, floor(89, 164), 13, 5.7, -1.6, 1.28);
  doc.notes = ["Обшивка и огни станции", "Базальт, магма и пар"];
  doc.render = {
    // Oblique rays can cross several overlapping wisps of steam before
    // reaching the sky. A short path produces dark rings at the silhouettes.
    bounces: 22,
    specularDepth: 24,
    scatterDepth: 15,
    groundColor: 0x39475a,
    groundGloss: 0.05,
    groundRoughness: 0.6,
    sunYaw: -117,
    sunPitch: 45,
    sunColor: 0xffdead,
    sunPower: 2.4,
    sunSize: 8,
    skyColor: 0x92b3ec,
    horizon: 0xcee6ff,
    skyPower: 1.25,
    fog: 0.00044,
    fogColor: 0xa0bbdb,
    denoise: 0.79,
    exposure: -0.57,
    saturation: 1.1,
    bloom: 0.22,
    threshold: 1.25,
    radius: 13,
    contrast: 1.04,
    vignette: 0.28,
  };
  return doc;
}

export const caldera: Example = {
  id: "Caldera",
  name: "Геотермальная станция",
  layer: editingLayer,
  color: 1,
  detail: { target: [108, 105, 91], zoom: 1.94, yaw: -0.98, pitch: 0.43 },
  view: { target: [117, 113, 63], zoom: 1.16, yaw: -0.975, pitch: 0.445 },
  create,
};
