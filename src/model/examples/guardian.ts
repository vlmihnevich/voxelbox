import { kit, relief, type Example, type Paint } from "./kit.ts";

const editingLayer = "Лик стража";

const cx = 122;
const sides = [-1, 1];
const stoneSize = [245, 184, 222] as const;

// Two processional paths approach a stepped gateway in a limestone cirque.
// The 5×5 sun and the square spiral repeat at four scales in its masonry.
function create() {
  const { doc, ink, next, put, box, line, disk, random } = kit(stoneSize, "Лагуна", 103);
  doc.notes = ["Известняк и бронза", "Вода и нефрит", "Мхи и кроны"];
  const pale = ink(0xf6d79d),
    ivory = ink(0xffefbc),
    sand = ink(0xdaba80),
    ocher = ink(0xbf8957);
  const umber = ink(0x946044),
    rust = ink(0x6a4033),
    cocoa = ink(0x452e2b),
    deep = ink(0x221d21);
  const cliff = [0x826552, 0x9d7857, 0xb38e66, 0xc9a272, 0xdbb77f, 0xe5c28d].map((c) => ink(c));
  const bronze = ink(0xa36138, { type: "metal", roughness: 0.52, metalness: 0.48 });
  const gold = ink(0xf2b95a, { type: "metal", roughness: 0.42, metalness: 0.54 });
  const sea = [0x183338, 0x20525a, 0x296668, 0x2e7e79, 0x46968a, 0x67b4a3, 0x94d1b1, 0xcaead1].map(
    (c) => ink(c, { type: "metal", metalness: 0.23, roughness: 0.27 }),
  );
  const jade = ink(0x0f3f40),
    teal = ink(0x217a6c),
    turquoise = ink(0x46c7a9);
  const glow = ink(0x76eedf, { type: "emit", emission: 1.9 }),
    fire = ink(0xffc445, { type: "emit", emission: 3.6 });
  const beach = ink(0xf2ce8b),
    straw = ink(0xffdf86),
    flower = ink(0xe97736);
  const leaves = [
    0x243f2e, 0x3c5629, 0x57672a, 0x6b812d, 0x869b3c, 0x9eb74f, 0xb5c954, 0xcdda64, 0xe5ec8a,
  ].map((c) => ink(c));
  doc.render = {
    sunColor: 0xffedce,
    sunPower: 1.94,
    sunYaw: -118,
    sunPitch: 42,
    sunSize: 7,
    skyColor: 0xb9dafa,
    skyPower: 1,
    horizon: 0xffead8,
    groundColor: 0x29383b,

    exposure: -0.78,
    contrast: 0.99,
    saturation: 0.9,
    denoise: 0.58,
    bloom: 0.16,
    threshold: 1.5,
    radius: 12,
  };

  // Cut the cove out of the mountains. The steep, blocky cliff faces have
  // wide beds of sediment and a few darker recesses between vertical slabs.
  const shelf = (x: number) =>
    101 - Math.abs(x - cx) * 0.47 + 3 * Math.cos(x / 7) + 6 * Math.sin(x / 13);
  const wall = (x: number) =>
    130 - Math.max(0, Math.abs(x - cx) - 52) * 0.92 + 5 * Math.sin(x / 8) + 4 * Math.cos(x / 5);
  const field = relief(
    stoneSize,
    (x, y) => {
      const lateral = Math.abs(x - cx),
        far = 183 - y;
      if (lateral > 119 || y < 3 || far < 3 || lateral > 89 + Math.min(y * 1.6, far * 1.5)) return -1;
      const h = y - shelf(x),
        d = y - wall(x);
      if (h < 0) return 5;
      const wave = 2 * Math.sin(x / 7 + y / 14) + 1.2 * Math.cos(x / 3 + y / 8);
      const coast = 7 + Math.max(0, Math.min(10, h * 0.5 + wave));
      const escarpment = Math.max(0, d + wave - 2);
      const summit =
        (1 - 0.51 * (lateral / 119) ** 2) * (177 + 7 * Math.cos(x / 17) - 5 * Math.sin(x / 23));
      const ramp =
        0.55 * Math.min(1, escarpment / 8) +
        0.34 * Math.min(1, escarpment / 26) +
        0.11 * Math.max(0, Math.min(1, (escarpment - 14) / 24));
      // The sides erode in steps. The skyline leans down towards the sea,
      // leaving space for the wing tips against the sky.
      const edge = Math.max(0, lateral - 98 + Math.sin(y / 8) * 4 + Math.sin(y / 3));
      const flank = Math.min(1, Math.max(0.1, 1 - Math.floor(edge / 4) * (x > cx ? 0.14 : 0.095)));
      return Math.min(191, coast + Math.floor(summit * ramp * flank * 0.5) * 2);
    },
    (x, y, z, h) => {
      if (h === 5) {
        const distance = shelf(x) - y;
        const roll =
          0.45 * Math.sin(x / 9 + y / 3) +
          0.36 * Math.sin(x / 4 + y / 2) +
          0.24 * Math.sin(x / 3 - y / 5);
        const c =
          distance < 2
            ? 6
            : distance < 8
              ? 5
              : Math.max(1, Math.min(5, Math.floor(2.8 + roll + y / 95)));
        put(x, y, z, sea[z < 5 ? Math.max(0, z - 2) : random() < 0.008 ? 7 : c]);
      } else {
        const bed = Math.floor((z + Math.sin((y + x) / 7) * 1.2 + 2 * Math.sin(y / 25)) / 6);
        const split = Math.sin(x / 12 + y / 7 + bed * 0.7);
        const cut = 2 + Math.round(Math.cos(1.8 * bed) + 0.8 * split + z / 110);
        put(x, y, z, z === h && h < 17 ? beach : cliff[Math.max(0, Math.min(5, cut))]);
      }
    },
  );
  for (let i = 0; i < 210; i++) {
    const x = 12 + Math.floor(random() * 211),
      y = 10 + Math.floor(random() * 77);
    for (let j = 0; j < 1 + random() * 5; j++)
      if (field(x + j, y) === 5) put(x + j, y, 5, sea[random() < 0.4 ? 7 : 5]);
  }
  next("Осыпь и утёсы");
  for (let x = 7; x < 240;) {
    const w = 7 + Math.floor(random() * 12),
      y = Math.round(wall(x) - 4 - random() * 9);
    const h = Math.floor((86 + random() * 52) * (1 - 0.4 * (Math.abs(x - cx) / 119) ** 2));
    const depth = 7 + Math.floor(random() * 15);
    const color = 2 + Math.floor(random() * 3);
    for (let z = 6; z < h; z++) {
      const bevel = z > h - 3 ? 3 : z > h - 9 ? 1 : 0;
      const shift = Math.round(Math.sin(z / 12 + x / 7) * 1.1);
      const face = y + shift + bevel;
      box(x + bevel, face, z, w - 2 * bevel, depth - bevel, 1, z === h - 1 ? cliff[5] : cliff[color]);
      if (z % 4 === 0)
        box(x + 3, face - 1, z, Math.floor(2 + random() * (w - 5)), 1, 2, cliff[color - 1]);
    }
    x += w - 1;
  }
  // Massive stratified rock ledges throw deep shadows down the sides.
  for (const s of sides) {
    for (const [x, y, z, w, h] of [
      [89, 84, 10, 20, 38],
      [95, 81, 45, 14, 15],
      [104, 67, 7, 12, 30],
      [80, 94, 21, 12, 57],
      [97, 89, 59, 12, 40],
      [69, 102, 56, 16, 23],
    ]) {
      const left = cx + s * x - Math.floor(w / 2);
      box(left, y, z, w, 15, h, cliff[3]);
      box(left + 2, y - 2, z + 2, w - 4, 4, h - 4, cliff[4]);
      box(left - 2, y - 4, z + h - 2, w + 4, 21, 3, cliff[5]);
      box(left, y - 1, z + h + 1, w, 12, 2, cliff[4]);
      for (let j = 0; j < h; j += 5) box(left + 3 + (j % 3), y - 3, z + j, 3, 3, 2, cliff[3]);
    }
  }
  for (const [x, y, r] of [
    [22, 39, 4],
    [44, 32, 6],
    [29, 24, 3],
    [53, 45, 3],
    [203, 24, 5],
    [213, 46, 10],
    [224, 43, 5],
    [70, 67, 6],
    [151, 32, 3],
    [190, 57, 8],
    [13, 57, 7],
  ]) {
    box(x - r, y - r, 5, r * 2 + 1, r * 2 + 1, 3, cliff[2]);
    box(x - r, y - r, 8, r * 2 + 1, r * 2 + 1, 1, cliff[5]);
    box(x - r + 2, y - r + 1, 9, r * 1.5, r * 1.6, Math.ceil(r / 3), sand);
    box(x - r + 1, y - r + 2, 9 + Math.ceil(r / 3), r, r, 1, pale);
  }
  // Square reliefs and positive/negative terraces on the forest canopy.
  next("Мох и рощи");
  function grove(x: number, y: number, z: number, r: number, tone: number) {
    const low = Math.max(7, z - r - 6);
    box(x - r + 2, y - r + 3, low, r * 2 - 3, r * 2 - 2, z - low + 2, leaves[tone - 2]);
    const tilt = ((x + y) % 3) - 1;
    for (let n = 0; n < 4; n++) {
      const h = z + n * 3;
      const a = r - Math.abs(n - 1) * 2;
      const offset = tilt * (n - 1);
      const color = leaves[tone + Math.min(n, 2) - 1];
      box(x - a + offset, y - a, h, a * 2 + 1, a * 2 + 1, 3, color);
      if ((x + z) % 4) box(x - a - 1 + offset, y - a + 4, h, a * 2 + 3, a * 2 - 7, 2, color);
      if ((z + y) % 3) box(x - a + 4, y - a - 2, h + 1, a * 2 - 7, 3, 2, leaves[tone + Math.min(n, 2)]);
    }
    const d = r - 6;
    if (d > 1) {
      const gap = random() < 0.48;
      box(x - d, y - d, z + 12, 2 * d + 1, 2 * d + 1, 2, leaves[tone + 2]);
      if (gap) box(x - d + 2, y - d + 2, z + 12, 2 * d - 3, 2 * d - 3, 2, leaves[tone]);
    }
    if (random() < 0.56) {
      box(x - 4, y - r - 1, z + 1, 9, 3, 9, leaves[tone + 2]);
      box(x - 2, y - r - 1, z + 3, 5, 1, 5, leaves[tone]);
    }
  }
  for (let y = 62; y < 178; y += 12)
    for (let x = 11; x < 236; x += 13) {
      const u = x + Math.round(random() * 6) - 3,
        v = y + Math.round(random() * 6) - 3;
      const z = field(u, v);
      if (z < 25 || (Math.abs(u - cx) < 81 && v < 134)) continue;
      const r = 8 + Math.floor(random() * 6);
      grove(u, v, z, r, 3 + Math.floor(random() * 4));
      if (random() < 0.36) grove(u - 7, v - 8, z - 6, 7, 3 + Math.floor(random() * 3));
    }
  for (const s of sides) {
    for (const [x, y, z, r] of [
      [102, 72, 38, 11],
      [95, 84, 55, 9],
      [93, 79, 16, 8],
      [86, 89, 25, 10],
      [110, 62, 15, 10],
      [104, 67, 22, 10],
      [81, 92, 81, 12],
      [95, 89, 98, 11],
    ]) {
      grove(cx + s * x, y, z, r, 4 + Math.floor(random() * 2));
      for (let i = -r; i <= r; i += 4) {
        const height = Math.round(random() * r * 3) + 7;
        box(
          cx + s * x + i,
          y - r - 1,
          Math.max(7, z - height),
          2,
          2,
          Math.min(z - 7, height) + 5,
          leaves[3 + (i % 2)],
        );
      }
    }
  }

  // A dense crown bridges gaps between the exposed peaks.
  for (let i = 0; i < 25; i++) {
    const x = 49 + Math.round(random() * 149),
      y = 148 + Math.round(random() * 23);
    const z = field(x, y);
    grove(
      x,
      y,
      Math.min(203, z + Math.floor(random() * 13)),
      10 + Math.floor(random() * 6),
      4 + Math.floor(random() * 3),
    );
  }
  for (const s of sides) {
    for (let y = 89; y <= 156; y += 8) {
      const x = cx + s * 116,
        z = field(x, y);
      if (z < 20) continue;
      grove(x, y, z - 2, 7 + Math.floor(random() * 3), 3 + Math.floor(random() * 3));
      for (let n = -3; n <= 3; n += 3) {
        const len = 4 + Math.floor(random() * 19);
        box(cx + s * 121, y + n, z - len, 1, 2, len + 4, leaves[1 + Math.floor(random() * 3)]);
      }
    }
  }

  next("Дорога к святилищу");
  // Mirrored blocks use the distance from the axis to the nearer edge.
  function twin(x: number, y: number, z: number, w: number, d: number, h: number, c: Paint) {
    box(cx + x, y, z, w, d, h, c);
    box(cx - x - w + 1, y, z, w, d, h, c);
  }
  function span(r: number, y: number, z: number, d: number, h: number, c: Paint) {
    box(cx - r, y, z, 2 * r + 1, d, h, c);
  }
  span(66, 76, 6, 46, 11, ocher);
  span(68, 74, 15, 45, 3, sand);
  span(66, 74, 18, 45, 1, pale);
  for (let i = 0; i < 13; i++) {
    span(24, 49 + i * 2, 6, 2, i + 1, sand);
    span(21, 49 + i * 2, 6 + i, 2, 1, pale);
    twin(20, 48 + i * 2, 7 + i, 4, 3, 3, ocher);
    twin(21, 48 + i * 2, 10 + i, 2, 3, 1, ivory);
  }
  for (let i = 0; i < 7; i++) {
    const y = 7 + i * 6;
    twin(4, y, 5, 17, 6, 2, sand);
    twin(4, y, 7, 17, 5, 1, i % 3 === 0 ? pale : beach);
    twin(5, y, 7, 1, 6, 1, ivory);
    twin(18, y, 7, 1, 6, 1, ocher);
    twin(10, y + 2, 7, 5, 1, 1, sand);
  }
  for (const x of [34, 60]) {
    twin(x - 4, 68, 5, 9, 8, 8, ocher);
    twin(x - 5, 67, 13, 11, 9, 2, sand);
    twin(x - 4, 68, 15, 9, 8, 1, pale);
  }
  for (const y of [14, 31, 48, 64]) {
    const base = y === 64 ? 14 : 7;
    twin(22, y, 4, 5, 6, base - 1, umber);
    twin(21, y - 1, base + 3, 7, 8, 2, pale);
    twin(23, y + 1, base + 5, 3, 4, 2, jade);
    twin(23, y + 1, base + 7, 3, 4, 1, glow);
  }
  // The doorway and its fluted pilasters leave an actual alcove behind the lintel.
  next("Врата солнца");
  span(60, 99, 19, 25, 31, umber);
  span(14, 89, 19, 10, 39, deep);
  for (let i = 0; i < 5; i++) {
    span(9, 74 + i * 3, 19 + i, 3, 1, sand);
    twin(9 + i, 74 + i * 3, 19 + i, 3, 3, 4, pale);
  }
  twin(7, 89, 23, 2, 1, 23, teal);
  twin(6, 88, 24, 1, 1, 21, glow);
  for (let i = 0; i < 4; i++) span(5 - i, 88, 45 + i, 1, 1, glow);
  for (let i = 0; i < 5; i++) {
    twin(10 + i * 2, 75 + i, 19, 2, 26, 36, i % 2 ? pale : sand);
    twin(10 + i * 2, 72 + i, 20, 1, 4, 34, i % 2 ? ivory : ocher);
  }
  for (const [z, w, c] of [
    [49, 14, sand],
    [51, 18, pale],
    [53, 21, ocher],
    [55, 23, ivory],
    [57, 20, sand],
    [59, 16, pale],
  ]) {
    span(w, 72, z, 37, 2, c);
  }
  span(7, 70, 45, 4, 11, ocher);
  span(5, 68, 46, 3, 10, pale);
  span(3, 67, 48, 2, 6, jade);
  span(1, 66, 50, 1, 2, glow);
  // Inset shrines on either side of the main entrance.
  for (let n = 0; n < 3; n++) {
    const x = 21 + n * 13,
      y = 81 + n * 3,
      h = 37 - n * 5;
    twin(x, y, 18, 13, 30, h, sand);
    twin(x + 2, y - 1, 20, 9, 2, h - 5, umber);
    twin(x + 4, y - 2, 20, 5, 2, h - 11, ocher);
    twin(x, y - 2, 17 + h, 13, 24, 2, pale);
    twin(x + 2, y, 19 + h, 9, 12, 3, sand);
    for (let k = 0; k < 5; k++) {
      const r = 3 - Math.abs(2 - k);
      twin(x + 6 - r, y - 3, 9 + h + k, 2 * r + 1, 2, 1, k % 2 ? pale : ivory);
    }
    twin(x + 6, y - 4, 11 + h, 1, 1, 1, jade);
  }
  // Two tiny sentries give a human sense of scale below the fists.
  for (const [z, x, y, w, d, h, c] of [
    [6, 44, 61, 15, 15, 5, ocher],
    [11, 43, 60, 17, 17, 2, pale],
    [13, 46, 63, 11, 12, 3, sand],
    [16, 47, 65, 9, 8, 12, umber],
    [18, 48, 64, 7, 2, 10, pale],
    [18, 50, 63, 3, 1, 11, bronze],
    [28, 44, 61, 15, 14, 3, sand],
    [31, 45, 62, 13, 12, 1, pale],
    [32, 47, 64, 9, 9, 3, umber],
    [35, 46, 62, 11, 10, 9, pale],
    [36, 48, 61, 7, 2, 6, deep],
    [38, 49, 60, 5, 2, 2, glow],
    [44, 45, 61, 13, 12, 2, ocher],
    [46, 47, 62, 9, 8, 2, pale],
    [48, 50, 65, 3, 3, 4, gold],
  ])
    twin(x, y, z, w, d, h, c);

  // Slender wings ascend towards the rim of the canyon. Recesses in the
  // vanes become deeper as they approach the trailing tips.
  next("Крылья и перья");
  for (const [base, last] of [
    [106, 69],
    [133, 86],
    [160, 99],
  ]) {
    for (let x = 20; x <= last; x++) {
      const a = x - 20,
        tip = last - x,
        y = 95 + Math.floor(a / 5),
        rise = Math.floor(a / 6);
      const h = base + rise;
      const cap = Math.min(29, 5 + Math.floor(tip / 4) * 4);
      const low = h + 29 - cap;
      twin(x, y, low, 1, 13, cap, sand);
      twin(x, y - 1, h + 26, 1, 14, 3, ivory);
      twin(x, y - 2, h + 24, 1, 4, 2, ocher);
      if (cap > 9) twin(x, y - 2, h + 20, 1, 7, 3, pale);
      if (cap > 13) twin(x, y - 1, h + 16, 1, 5, 3, umber);
      if (cap > 17) twin(x, y - 1, h + 11, 1, 6, 4, pale);
      if (cap > 21) twin(x, y - 2, h + 7, 1, 7, 2, ocher);
      if (cap > 25) twin(x, y - 1, h + 3, 1, 7, 2, ivory);
      if (x > 44)
        for (let k = 0; k < 4; k++) {
          const lip = 5 * k + 4;
          if (lip >= cap) continue;
          const width = 5 + ((k + 1) % 3) * 3;
          twin(x, y - 1, h + 28 - lip, 1, 7, 1, umber);
          if (tip < lip && tip >= lip - width) twin(x, y - 2, h + 27 - lip, 1, 10, 2, gold);
        }
    }
  }
  function frame(x: number, y: number, z: number, r: number, w: number, c: number) {
    const x0 = x - r;
    for (const t of [0, 2 * r + 1 - w]) {
      twin(x0 + t, y, z - r, w, 2, r * 2 + 1, c);
      twin(x0, y, z - r + t, 2 * r + 1, 2, w, c);
    }
  }
  function spiral(x: number, y: number, z: number, r: number, c: number) {
    // Local X always runs outwards, making the left carving a mirror.
    for (let n = r; n >= 4; n -= 4) {
      twin(x - n, y, z - n, 2 * n + 1, 3, 2, c);
      twin(x + n - 1, y, z - n, 2, 3, n * 2 + 1, c);
      twin(x - n, y, z + n - 1, n * 2 + 1, 3, 2, c);
      twin(x - n, y, z - n + 4, 2, 3, n * 2 - 3, c);
      twin(x - n, y, z - n + 4, 5, 3, 2, c);
    }
  }
  for (const z of [122, 149, 176]) {
    twin(22, 91, z - 13, 27, 15, 27, umber);
    frame(35, 89, z, 13, 2, pale);
    frame(35, 88, z, 11, 1, bronze);
    twin(25, 90, z - 10, 21, 3, 21, cocoa);
    spiral(35, 87, z, 9, pale);
    twin(34, 86, z - 1, 3, 2, 3, turquoise);
  }
  // The breastplate is built in receding steps behind the sceptre.
  next("Нагрудник");
  span(18, 81, 61, 35, 25, sand);
  for (let x = -16; x <= 16; x += 4) box(cx + x, 79, 61, 2, 3, 24, pale);
  span(21, 76, 81, 43, 4, umber);
  span(23, 75, 85, 46, 3, pale);
  span(25, 74, 88, 45, 34, ocher);
  span(26, 72, 111, 47, 13, rust);
  span(24, 70, 120, 43, 5, pale);
  span(19, 75, 125, 32, 7, cocoa);
  for (const z of [90, 96, 102, 108, 114, 119]) {
    span(17, 71, z, 12, 3, z === 114 ? bronze : sand);
    twin(14, 69, z, 4, 3, 4, ivory);
    twin(5, 68, z + 1, 4, 4, 3, pale);
  }
  twin(19, 65, 105, 10, 25, 22, umber);
  twin(20, 63, 107, 8, 12, 21, pale);
  twin(22, 62, 109, 4, 4, 19, cocoa);
  twin(23, 61, 110, 2, 2, 18, bronze);
  span(4, 62, 85, 9, 23, rust);
  span(2, 60, 86, 4, 19, bronze);
  span(8, 60, 101, 7, 16, cocoa);
  span(7, 59, 102, 4, 14, gold);
  span(5, 58, 104, 4, 10, jade);
  for (let i = -4; i <= 4; i++)
    span(4 - Math.abs(i), 57, 109 + i, 2, 1, Math.abs(i) < 2 ? glow : turquoise);

  next("Плечи и ладони");
  twin(30, 73, 85, 21, 31, 41, umber);
  twin(33, 62, 81, 16, 38, 19, sand);
  twin(35, 70, 96, 12, 11, 18, pale);
  // Segmented shoulder armour with a foreshortened scalloped edge.
  for (let i = 0; i < 5; i++) {
    const x = 28 + i * 6,
      k = 4 - i;
    twin(x, 62 + i, 109, 6, 41, 18 + k * 3, bronze);
    twin(x, 62 + i, 127 + k * 3, 6, 39, 2, ocher);
    twin(x, 62 + i, 127 + k * 3, 1, 39, 3, cocoa);
    twin(x, 61 + i, 110, 2, 3, 17 + k * 3, rust);
    twin(x, 60 + i, 128 + k * 3, 6, 5, 2, sand);
    twin(x, 62 + i, 109, 6, 6, 2, pale);
    twin(x, 67 + i, 105, 4, 4, 4, ivory);
  }
  twin(28, 60, 110, 2, 7, 28, pale);
  twin(56, 65, 109, 2, 7, 20, pale);
  twin(30, 58, 115, 19, 7, 12, ocher);
  twin(32, 57, 114, 2, 3, 16, pale);
  twin(50, 58, 115, 2, 4, 12, pale);
  twin(33, 57, 115, 17, 3, 2, pale);
  twin(37, 57, 120, 10, 2, 5, bronze);
  twin(40, 56, 121, 4, 2, 3, gold);
  for (const y of [74, 83, 92, 101]) {
    twin(57, y, 111, 2, 3, 15, rust);
    twin(58, y, 112, 2, 3, 14, pale);
  }
  twin(57, 69, 109, 3, 37, 2, sand);
  twin(57, 68, 126, 3, 39, 2, sand);
  twin(29, 48, 82, 22, 27, 18, umber);
  twin(29, 48, 98, 22, 20, 3, ocher);
  twin(30, 48, 99, 20, 15, 2, sand);
  twin(29, 47, 95, 22, 3, 4, pale);
  for (let i = 0; i < 4; i++) {
    const x = 30 + i * 5;
    twin(x, 45, 80, 4, 6, 17, pale);
    twin(x, 44, 80, 4, 4, 4, sand);
    twin(x, 44, 94, 4, 2, 3, ivory);
    twin(x, 44, 85, 4, 2, 2, sand);
  }
  twin(28, 64, 81, 24, 4, 19, ocher);
  twin(28, 65, 81, 24, 2, 20, ivory);
  twin(50, 49, 82, 1, 15, 3, sand);
  twin(50, 48, 97, 1, 15, 2, pale);
  twin(24, 52, 87, 6, 12, 8, sand);
  twin(23, 49, 88, 7, 6, 7, pale);
  twin(28, 71, 81, 24, 4, 21, rust);
  twin(28, 69, 82, 24, 2, 19, gold);

  // A broad mask with a broken lintel and deep turquoise eye sockets.
  next(editingLayer);
  span(22, 69, 133, 36, 36, sand);
  span(19, 68, 129, 33, 6, ocher);
  span(21, 67, 131, 36, 3, pale);
  span(23, 67, 142, 37, 21, pale);
  span(24, 66, 162, 40, 3, ivory);
  span(21, 69, 165, 34, 6, sand);
  span(17, 71, 171, 27, 4, pale);
  span(14, 77, 175, 19, 2, umber);
  span(13, 76, 177, 18, 2, sand);
  span(10, 79, 179, 14, 1, pale);
  span(6, 82, 180, 8, 1, gold);
  // Ear spools and square turquoise pendants.
  for (const s of sides) {
    for (let i = 0; i < 5; i++)
      disk(0, cx + s * (22 + i), 83, 151, 11 - i * 0.5, [ocher, umber, pale, gold, ocher][i]);
    disk(0, cx + s * 27, 83, 151, 6, pale);
    disk(0, cx + s * 28, 83, 151, 4, jade);
    disk(0, cx + s * 29, 83, 151, 2.5, teal);
  }
  twin(23, 73, 137, 4, 6, 15, umber);
  twin(23, 71, 136, 5, 6, 6, pale);
  twin(24, 70, 137, 3, 2, 4, turquoise);
  // Stepped crown with a central fork and enclosed line.
  span(15, 65, 164, 9, 11, rust);
  span(16, 63, 175, 18, 3, pale);
  twin(13, 63, 164, 3, 6, 12, ivory);
  span(10, 63, 171, 5, 2, sand);
  twin(9, 63, 165, 2, 4, 6, pale);
  span(6, 63, 167, 4, 2, pale);
  span(2, 62, 163, 5, 5, gold);
  // Long brows, narrow pupils and broad angular cheek plates.
  twin(4, 64, 148, 17, 6, 12, cocoa);
  twin(6, 63, 150, 13, 2, 6, deep);
  twin(7, 62, 151, 10, 2, 3, glow);
  twin(10, 61, 151, 3, 2, 3, jade);
  twin(5, 61, 157, 17, 8, 4, pale);
  twin(9, 60, 160, 14, 9, 2, ivory);
  twin(18, 62, 149, 4, 7, 9, ocher);
  twin(6, 63, 146, 16, 6, 3, pale);
  for (let k = 0; k < 5; k++) twin(2 + k, 61 - (k % 2), 152 + k, 4, 4, 3, ivory);
  span(4, 59, 146, 11, 10, pale);
  span(3, 56, 145, 12, 6, ivory);
  span(5, 55, 143, 10, 3, sand);
  twin(2, 54, 143, 3, 4, 1, umber);
  twin(7, 64, 132, 14, 7, 14, rust);
  frame(14, 62, 139, 7, 1, ivory);
  spiral(14, 61, 139, 5, pale);
  span(6, 64, 135, 7, 7, cocoa);
  span(6, 62, 140, 4, 2, pale);
  span(4, 62, 134, 4, 2, sand);
  for (let x = -1; x <= 1; x++) box(cx + 3 * x - 1, 61, 138, 2, 3, 2, ivory);

  next("Подношения");
  for (const s of sides) {
    for (const x of [34, 60])
      for (const z of [18, 23]) {
        const px = cx + s * x;
        disk(2, px, 72, z, 2.5, bronze);
        disk(2, px, 72, z + 1, 2.5, gold);
        box(px - 1, 71, z - 4, 3, 3, 5, umber);
      }
    for (const x of [34, 60]) {
      const px = cx + s * x;
      disk(2, px, 72, 25, 1.9, fire);
      line([px, 72, 26], [px + s, 72, 28], straw);
      put(px, 72, 27, fire);
      put(px + s, 72, 27, fire);
    }
  }
  for (let i = 0; i < 260; i++) {
    const x = 7 + Math.floor(random() * 231),
      y = 36 + Math.floor(random() * 70);
    if (Math.abs(cx - x) < 68) continue;
    const z = field(x, y) + 1;
    if (z < 8 || z > 27) continue;
    const stem = 1 + Math.floor(random() * 2);
    box(x, y, z, 2, 2, stem, leaves[3]);
    put(x, y, z + stem, random() < 0.6 ? flower : straw);
  }

  return doc;
}

export const guardian: Example = {
  id: "Guardian",
  name: "Крылатый страж",
  layer: editingLayer,
  color: 1,
  detail: { target: [126, 89, 131], zoom: 1.58, yaw: -1.09, pitch: 0.3 },
  view: { target: [122, 97, 96], zoom: 0.975, yaw: -1.16, pitch: 0.43 },
  create,
};
