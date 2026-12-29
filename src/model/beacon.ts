import { VoxelDocument, layer } from "./document.ts";
import { VoxelVolume, type Vec3, type VoxelWriter } from "./volume.ts";
import { artistPalette } from "./palette.ts";

// The top of the lantern and its selection box clear the tool strip.
export const beaconColor = 25;
export function beaconView(): { target: Vec3; zoom: number } {
  return { target: [36, 36, 28], zoom: 0.9 };
}

// An original editable project built with the same integer cells as a drawing.
// All noise is deterministic so undo, visual tests and exported examples agree.
export function beacon() {
  const size: Vec3 = [72, 72, 66],
    doc = new VoxelDocument(new VoxelVolume(size), artistPalette());
  const C = (row: number, col: number) => row * 16 + col + 1;
  const white = C(0, 1),
    trim = C(0, 0),
    stone = C(15, 9),
    slate = C(15, 12),
    iron = C(15, 14);
  const red = beaconColor,
    darkRed = C(1, 11),
    coral = C(1, 6),
    gold = C(3, 5),
    light = C(3, 2);
  const wood = C(14, 9),
    bark = C(14, 12),
    pine = C(6, 12),
    sea = C(8, 8);
  let seed = 241;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const jitter = () => (random() < 0.22 ? 1 : 0);
  let grid = doc.layers[0].volume;
  doc.layers[0].name = "Вода";
  function begin(name: string) {
    grid = new VoxelVolume(size);
    doc.layers.push(layer(name, grid));
  }
  const put: VoxelWriter = (x, y, z, c) => grid.set(x, y, z, c);
  function block(
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    h: number,
    color: number | ((x: number, y: number, z: number) => number),
  ) {
    for (let k = z; k < z + h; k++)
      for (let j = y; j < y + d; j++)
        for (let i = x; i < x + w; i++)
          put(i, j, k, typeof color === "function" ? color(i, j, k) : color);
  }
  function disc(x: number, y: number, z: number, r: number, c: number, inner = -1) {
    const b = Math.ceil(r);
    for (let j = -b; j <= b; j++)
      for (let i = -b; i <= b; i++) {
        const d = i * i + j * j;
        if (d <= r * r && (inner < 0 || d >= inner * inner)) put(x + i, y + j, z, c);
      }
  }

  for (let y = 6; y <= 63; y++)
    for (let x = 4; x <= 67; x++) {
      const a = Math.abs(x - 35.5),
        b = Math.abs(y - 34.5);
      if (a + b > 52) continue;
      const coast = Math.hypot((x - 33) / 26, (y - 37) / 22);
      const wave = Math.sin(0.49 * y + 0.11 * x) + Math.cos(0.28 * x + 0.61 * y);
      const band = Math.max(
        0,
        Math.min(4, Math.floor((coast - 1) * 6 + wave * 0.62 + random() * 0.65)),
      );
      for (let z = 0; z <= 4; z++) put(x, y, z, z === 4 ? sea - 3 + band : sea + 5 - z);
      if (random() < 0.024 && a < 29 && b < 26)
        block(x, y, 4, 2 + Math.floor(random() * 2), 1, 1, C(8, 2 + jitter()));
    }

  begin("Скалы");
  // The shoreline is a perturbed ellipse with distinct, stepped rock strata.
  const coast = new Map<number, number>();
  for (let y = 9; y <= 63; y++)
    for (let x = 5; x <= 65; x++) {
      const dx = (x - 33) / 25,
        dy = (y - 38) / 20;
      const patch =
        Math.sin(x * 0.46 + y * 0.07) * 1.3 +
        Math.cos(y * 0.52 - x * 0.16) +
        Math.sin((x + y) * 0.81) * 0.42;
      const dist = Math.hypot(dx, dy) * 20 + patch;
      const h = Math.min(13, Math.floor(5 + (21.2 - dist) * 1.65));
      if (h < 5) {
        if (dist < 22.7 && random() < 0.74 && doc.layers[0].volume.get(x, y, 4))
          put(x, y, 5, C(8, random() < 0.5 ? 0 : 2));
        continue;
      }
      coast.set(x + y * 72, h);
      for (let z = 4; z <= h; z++) {
        const vein = Math.sin((x >> 1) * 2 + (y >> 1) * 0.8 + Math.floor(z / 4));
        const c =
          z === h && h >= 12
            ? C(5, 4 + Math.floor(random() * 3))
            : z === h
              ? C(15, 5 + jitter())
              : z > h - 3 && h >= 12
                ? C(14, 9 + jitter())
                : C(15, Math.round(10 - (z - 5) * 0.43 + vein * 1.45) + jitter());
        put(x, y, z, c);
      }
    }
  for (const [x, y, r] of [
    [12, 14, 2],
    [8, 21, 1],
    [55, 18, 2],
    [61, 26, 3],
    [63, 32, 1],
    [25, 12, 1],
    [12, 49, 3],
  ]) {
    disc(x, y, 5, r + 0.6, stone);
    disc(x, y, 6, r, stone - 2);
    disc(x + 1, y, 7, r - 0.85, stone - 3);
  }

  begin("Тропа и сосны");
  for (let y = 19; y <= 41; y++) {
    const center = Math.round(36 + 4 * Math.sin((y - 19) * 0.23));
    for (let x = center - 2; x <= center + 2; x++) {
      const h = coast.get(x + y * 72);
      if (h !== undefined && h >= 9) put(x, y, h, C(14, 2 + Math.floor(random() * 3)));
    }
  }
  for (let x = 23; x < 44; x++)
    for (let y = 32; y < 36; y++) put(x, y, 13, C(14, 2 + Math.floor(random() * 3)));
  function spruce(x: number, y: number, h: number, t: number) {
    const ground = coast.get(x + 72 * y);
    if (ground === undefined) throw new RangeError("Дерево вне берега.");
    const z = ground + 1;
    block(x, y, z, 1, 1, h, bark);
    for (let k = 0; k < 4; k++) {
      const f = k / 4;
      const base = Math.floor(z + 2 + f * (h - 2));
      const r = h * 0.23 * (1 - 0.6 * f);
      for (let l = 0; l < Math.ceil(r + 1); l++) {
        const level = r - l * 0.78;
        if (level < 0) continue;
        const color = t + 2 - Math.min(l, 2) - Math.floor(k * 0.7);
        disc(x, y, base + l, level + 0.22, color);
      }
    }
    put(x, y, z + h, t - 2);
  }
  for (const [x, y, height, tint] of [
    [14, 35, 12, pine],
    [16, 42, 17, pine - 1],
    [19, 49, 12, pine],
    [33, 50, 15, pine],
    [36, 48, 11, pine - 1],
    [49, 46, 14, pine],
    [52, 40, 9, pine - 2],
    [23, 26, 8, pine - 2],
    [17, 29, 10, pine - 1],
    [48, 27, 6, pine],
  ])
    spruce(x, y, height, tint);
  for (let i = 0; i < 225; i++) {
    const x = 10 + Math.floor(random() * 48),
      y = 19 + Math.floor(random() * 38);
    if (coast.get(x + 72 * y) !== 13 || grid.get(x, y, 13) || grid.get(x, y, 14)) continue;
    put(
      x,
      y,
      14,
      random() < 0.16 ? (random() < 0.5 ? gold : trim) : C(5, 5 + Math.floor(random() * 4)),
    );
  }

  begin("Дом смотрителя");
  block(38, 33, 14, 14, 11, 2, stone);
  block(39, 34, 16, 12, 9, 7, white);
  for (let x = 39; x <= 50; x += 11) for (let y = 34; y <= 42; y += 8) block(x, y, 16, 1, 1, 7, bark);
  for (let i = 0; i < 7; i++) {
    const z = 22 + i;
    if (i < 5) block(39, 34 + i, z, 12, 9 - i * 2, 1, white);
    for (const y of [32 + i, 44 - i]) {
      block(37, y, z, 16, 1, 2, () => (random() < 0.16 ? coral : red));
      put(37, y, z, darkRed);
      put(52, y, z, darkRed);
    }
  }
  block(37, 38, 29, 16, 1, 1, darkRed);
  block(47, 39, 25, 2, 2, 7, stone);
  block(47, 39, 31, 2, 2, 1, iron);
  block(42, 33, 16, 3, 1, 5, wood);
  put(44, 33, 18, gold);
  for (const x of [40, 47]) {
    block(x, 33, 18, 2, 1, 2, light);
    block(x - 1, 33, 17, 4, 1, 1, bark);
  }
  block(51, 36, 17, 1, 5, 4, bark);
  block(51, 37, 18, 1, 3, 2, light);
  block(51, 38, 18, 1, 1, 2, bark);
  block(52, 36, 17, 1, 5, 1, iron);
  block(38, 31, 14, 9, 2, 1, wood);
  block(40, 32, 15, 6, 1, 1, wood);

  begin("Причал и лодка");
  for (let y = 12; y <= 26; y++) {
    const z = Math.min(13, 8 + Math.max(0, y - 20));
    block(33, y, z, 7, 1, 1, C(14, 5 + Math.floor(random() * 3)));
    if (y % 4 === 0)
      for (const x of [33, 39]) {
        block(x, y, 4, 1, 1, z - 1, bark);
        put(x, y, z + 2, wood);
      }
  }
  for (let j = -5; j <= 5; j++) {
    const r = Math.min(2, 5 - Math.abs(j));
    block(47 - r, 13 + j, 5, r * 2 + 1, 1, 1, darkRed);
    for (const x of [47 - r, 47 + r]) {
      put(x, 13 + j, 6, red);
      put(x, 13 + j, 7, trim);
    }
    if (j === -2 || j === 2) block(46, 13 + j, 6, 3, 1, 1, wood - 3);
  }
  block(46, 12, 6, 1, 1, 11, bark);
  for (let j = 0; j < 7; j++) block(46, 13, 8 + j, 1, Math.ceil((7 - j) * 0.58), 1, white);
  block(46, 10, 16, 1, 2, 1, red);

  begin("Башня маяка");
  const cx = 26,
    cy = 40;
  for (let z = 14; z <= 46; z++) {
    const r = z < 17 ? 8.5 : z < 19 ? 7.7 : z < 27 ? 7.2 : z < 35 ? 6.6 : z < 42 ? 6 : 5.6;
    const tint =
      z < 17
        ? stone
        : z === 17 || z === 18
          ? slate
          : (z >= 26 && z <= 31) || (z >= 39 && z <= 43)
            ? red
            : white;
    disc(cx, cy, z, r, tint);
  }
  for (let z = 14; z <= 20; z++) block(cx - 2, cy - 8, z, 5, 2, 1, slate);
  block(cx - 1, cy - 8, 14, 3, 1, 6, bark);
  put(cx + 1, cy - 8, 16, gold);
  block(cx - 3, cy - 9, 14, 7, 1, 1, C(15, 5));
  for (const [z, r] of [
    [21, 7],
    [27, 6],
    [34, 6],
    [40, 6],
  ]) {
    block(cx + r, cy - 1, z, 2, 3, 4, iron);
    block(cx + r + 1, cy, z + 1, 1, 1, 2, light);
    block(cx - 1, cy - r - 1, z, 3, 2, 4, iron);
    block(cx, cy - r - 1, z + 1, 1, 1, 2, light);
  }

  begin("Огонь и галерея");
  for (const [z, r, c] of [
    [45, 6, slate],
    [46, 7, slate],
    [47, 8, iron],
    [48, 8, stone],
    [49, 5, iron],
    [50, 4.7, gold],
    [51, 4.7, light],
    [52, 4.7, light],
    [53, 4.7, light],
    [54, 4.7, gold],
    [55, 5, iron],
    [56, 6, darkRed],
    [57, 6, red],
    [58, 5, red],
    [59, 4, red],
    [60, 3, coral],
    [61, 2, darkRed],
    [62, 1, iron],
  ])
    disc(cx, cy, z, r, c);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    block(cx + Math.round(4.65 * Math.cos(a)), cy + Math.round(4.65 * Math.sin(a)), 49, 1, 1, 7, iron);
    block(cx + Math.round(7.6 * Math.cos(a)), cy + Math.round(7.6 * Math.sin(a)), 48, 1, 1, 4, iron);
  }
  disc(cx, cy, 51, 8.15, iron, 7.1);
  block(cx, cy, 62, 1, 1, 4, iron);
  block(cx + 1, cy, 64, 4, 1, 2, red);
  doc.materials[light] = { type: "emit", emission: 2.8 };
  doc.materials[iron] = { type: "metal", metalness: 0.7, roughness: 0.35, specular: 0.5 };
  doc.render = { sunYaw: -124, sunPitch: 48, skyPower: 0.85, groundColor: 0x46505e, exposure: -0.7 };
  return doc;
}
