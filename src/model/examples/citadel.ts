import { kit, type Example, type Paint } from "./kit.ts";

const editingLayer = "Собор Святой Розы";

// The processional road follows the y axis. Its three arches line up with
// the gate, the market and the high tabernacle at the back of the square.
export const citadel: Example = {
  id: "Citadel",
  name: "Город за стеной",
  layer: editingLayer,
  color: 34,
  detail: { target: [103, 91, 46], zoom: 1.88, yaw: -0.97, pitch: 0.76 },
  view: { target: [105, 94, 39], zoom: 1.06, yaw: -0.86, pitch: 0.68 },
  create: city,
};

function city() {
  const W = 212,
    D = 188;
  const { doc, ink, random, next, box, put, oval, disk, line } = kit(
    [W, D, 148],
    "Долина и река",
    27991,
  );
  doc.notes = [
    "Гербы, витражи, камень",
    "Фахверк и черепица",
    "Сланец и берега",
    "Река и рощи",
    "Осенняя листва",
  ];
  const flag = ink(0xde352a),
    fold = ink(0x9f2530),
    shadow = ink(0x29293b);
  const gold = ink(0xffcd55, { type: "metal", metalness: 0.62, roughness: 0.29 });
  const lamp = ink(0xffbe5d, { type: "emit", emission: 1.18 });
  const glass = ink(0x48c2cc, { type: "blend", specular: 0.7, roughness: 0.21, metalness: 0.25 });
  const ramp = (...colors: number[]) => colors.map((c) => ink(c));
  const stone = ramp(0x555465, 0x777781, 0x92949a, 0xa8a9a5, 0xc6c5bb, 0xe5dcca);
  const marble = ramp(0x997d71, 0xc9b59a, 0xe0cfac, 0xf2e6ce);
  const wood = ramp(0x492e30, 0x7c4834, 0xaa6540, 0xd39355);
  const stucco = ramp(0xf1d5a4, 0xe4a462, 0xcf7753, 0xffebbd, 0x9e5042, 0x93bcb1);
  const tile = ramp(0x853031, 0xac382b, 0xcf4c29, 0xe86832, 0xf69248);
  const slate = ramp(0x182f46, 0x21465a, 0x2d6071, 0x397d89, 0x65a4a0);
  const soil = ramp(0x554439, 0x876044, 0xad8058, 0xc49d71, 0xd4b486, 0xe3c992);
  const pasture = ramp(0x637c3b, 0x81a143, 0x94ad49, 0xaabf52, 0xc9d56a);
  const white = ink(0xfff3da);
  const stream = [0x146079, 0x10778b, 0x1198a5, 0x23b1af, 0x5fccc1, 0xb6eade].map((c) =>
    ink(c, { type: "blend", metalness: 0.18, specular: 0.85, roughness: 0.16 }),
  );
  const leaves = [
    ramp(0x143e38, 0x20583c, 0x287441, 0x429b4e, 0x75b944),
    ramp(0x13423e, 0x12574a, 0x177958, 0x239661, 0x50b772),
    ramp(0x264237, 0x456234, 0x729236, 0x99ad32, 0xc2ca47),
    ramp(0x774332, 0xbb592b, 0xe98024, 0xf7ad28, 0xffd555),
  ];
  const { sin, cos, hypot, PI, floor, abs, round, min, max } = Math;
  const pick = (colors: number[]) => colors[floor(random() * colors.length)];
  // Staggered masonry in courses. Adjacent stones share a value so the
  // façades still read as big planes when the city is seen from afar.
  const ashlar = (x: number, y: number, z: number) => {
    const row = floor(z / 2),
      col = floor((x + y + 2 * (row % 2)) / 5);
    const v = sin(row * 1.73 + col * 16.31 + row * col * 3.34);
    return stone[v < -0.8 ? 2 : v > 0.64 ? 4 : 3];
  };
  function walls(x: number, y: number, z: number, w: number, d: number, h: number, c: Paint) {
    box(x, y, z, w, 1, h, c);
    box(x, y + d - 1, z, w, 1, h, c);
    box(x, y + 1, z, 1, d - 2, h, c);
    box(x + w - 1, y + 1, z, 1, d - 2, h, c);
  }
  function vane(x: number, y: number, z: number, size = 9) {
    box(x, y, z, 1, 1, size + 1, wood[0]);
    put(x, y, z + size + 1, gold);
    for (let i = 0; i < size; i++) {
      const yy = round(y + sin(i * 0.75));
      const h = Math.ceil(size / 2) - (i > size * 0.6 ? 1 : 0);
      for (let j = 0; j < h; j++) {
        if (i > size - 3 && j === 2) continue;
        const edge = round(y + sin((i - 1) * 0.75));
        const c = i === 0 || j === 0 ? gold : i % 6 >= 4 ? fold : flag;
        box(
          x + i + 1,
          min(yy, edge),
          z + size - j - Number(i > size * 0.7),
          1,
          1 + abs(yy - edge),
          1,
          c,
        );
      }
    }
  }

  function spire(x: number, y: number, z: number, r: number, h: number, colors: number[]) {
    for (let k = 0; k < h; k++) {
      const a = max(0.5, r * (1 - k / h) ** 1.35);
      const band = k === 0 ? 0 : k % 5 === 0 ? 3 : k % 5 === 1 ? 1 : 2;
      disk(2, x, y, z + k, a, colors[band], max(0, a - 2));
      if (k > 0 && a > 1)
        for (let s = 0; s < 8; s++) {
          const t = (s * PI) / 4;
          put(x + a * cos(t), y + a * sin(t), z + k, colors[4]);
        }
    }
    box(x, y, z + h, 1, 1, 2, gold);
  }
  // The earth beneath the streets is hollow. The visible landscape
  // uses a base, an outer rim and two courses of sod.
  const river = (x: number) => 23 + 3 * sin(x * 0.042) + 2 * cos(x * 0.084);
  const coast = (x: number, y: number) => abs(y - river(x)) - 13 - 1.5 * sin(x * 0.14 + y * 0.22);
  function terrain(x: number, y: number) {
    const bevel = max(0, abs(x - 105) - 97) + max(0, abs(y - 94) - 85);
    if (x < 3 || y < 3 || x >= W - 3 || y >= D - 3 || bevel > 7) return 0;
    const bank = coast(x, y);
    if (bank < 0) return 8;
    const hills = max(0, 1 - min(x, W - x) / 28, 1 - (D - y) / 31);
    const z =
      y < 20
        ? 11 + 2 * sin(x * 0.13) + cos(x * 0.21)
        : 14 + hills * (5 + 3 * sin(x * 0.18) + 3 * cos(y * 0.14));
    return min(round(z), floor(9 + bank * 1.25));
  }
  for (let x = 3; x < W - 3; x++)
    for (let y = 3; y < D - 3; y++) {
      const z = terrain(x, y);
      if (!z) continue;
      const border = min(terrain(x + 1, y), terrain(x - 1, y), terrain(x, y + 1), terrain(x, y - 1));
      const bank = coast(x, y),
        road =
          (abs(x - 106) < 6 && y > 40 && y < 149) ||
          (abs(x - 106) < 5 && y < 18) ||
          ((abs(y - 91) < 4 || abs(y - 116) < 3) && x > 32 && x < 177);
      const way = road || (x > 88 && x < 124 && y > 79 && y < 114);
      const meadow =
        pasture[
          round(
            2.3 + 0.65 * sin(y * 0.28 + x * 0.19) + 0.6 * cos(x * 0.12 - y * 0.22) + 0.38 * random(),
          )
        ];
      const water =
        stream[
          min(4, max(0, round(3.7 + bank * 0.28 + 0.5 * sin(y * 0.65 + x * 0.14) + random() * 0.3)))
        ];
      const c =
        z === 8 ? water : bank < 2 ? soil[5] : way ? (random() < 0.13 ? soil[4] : soil[5]) : meadow;
      put(x, y, 0, stone[0]);
      for (let k = max(1, min(z - 2, border)); k < z; k++) {
        const rock =
          k < 2
            ? stone[0]
            : k === 2
              ? stone[2]
              : k >= z - 2
                ? soil[2]
                : k < 6 + round(sin(x * 0.3 + y * 0.17))
                  ? soil[0]
                  : soil[1];
        put(x, y, k, z === 8 && k >= 3 ? stream[k < 6 ? 0 : 1] : rock);
      }
      put(x, y, z, c);
      if (z === 8 && random() < 0.011) box(x, y, z, 2, 1, 1, stream[5]);
      if (z > 9 && !way && random() < 0.024) put(x, y, z + 1, random() < 0.18 ? white : pasture[1]);
    }

  next("Мост и пристань");
  // Three shallow arches, a high embankment and cutwaters on both sides.
  for (let y = 4; y < 50; y++) {
    const delta = abs(((y - 4) % 14) - 7);
    const floorZ = y < 13 ? y + 7 : y >= 44 ? 64 - y : 20;
    const opening = delta < 6 && y >= 5 && y < 45;
    const foot = opening ? round(10 + 6 * Math.sqrt(1 - (delta / 6) ** 2)) : 6;
    box(99, y, foot, 15, 1, max(1, floorZ - foot), ashlar);
    box(100, y, floorZ, 13, 1, 1, soil[5]);
    for (const x of [99, 113]) {
      box(x, y, foot, 1, 1, max(1, floorZ + 3 - foot), stone[4]);
      box(x, y, foot + 1, 1, 1, max(1, floorZ - foot - 2), ashlar);
      if (delta >= 6) box(x + (x < 106 ? -1 : 1), y, 6, 1, 1, 8, stone[2]);
    }
  }
  for (const y of [11, 25, 39])
    for (const x of [99, 113]) {
      box(x - 1, y - 1, 20, 3, 3, 4, stone[3]);
      box(x - 1, y - 1, 24, 3, 3, 1, stone[5]);
      box(x, y, 25, 1, 1, 3, wood[0]);
      box(x, y, 28, 1, 1, 2, lamp);
      box(x - 1, y - 1, 30, 3, 3, 1, slate[2]);
    }
  for (let i = 0; i < 20; i++) box(43 + i, 30, 11, 1, 7, 1, wood[i % 5 === 1 ? 2 : 3]);
  for (let j = 0; j < 7; j++) box(50, 37 + j, 11 + floor(j * 0.58), 6, 1, 1, wood[2]);
  for (const x of [43, 52, 62]) for (const y of [30, 36]) box(x, y, 8, 1, 1, 6, wood[1]);
  for (let k = -6; k <= 6; k++) {
    const w = abs(k) > 4 ? 1 : 2;
    box(57 + k, 22 - w, 9, 1, w * 2 + 1, 1, wood[1]);
    for (const s of [-1, 1]) put(57 + k, 22 + s * w, 10, wood[3]);
    if (k % 3 === 0) box(57 + k, 22 - w, 10, 1, w * 2 + 1, 1, wood[2]);
  }

  // A moored river skiff with a half-furled sail.
  box(57, 22, 10, 1, 1, 13, wood[0]);
  for (let k = 0; k < 9; k++) box(58, 22, 12 + k, 8 - floor(0.88 * k), 1, 1, k === 1 ? flag : white);
  line([57, 22, 21], [51, 22, 10], wood[1]);
  for (const x of [45, 47, 49]) box(x, 32, 12, 2, 2, 2, wood[1]);
  next("Стены и ворота");
  function curtain(x: number, y: number, length: number, across: boolean) {
    function run(t: number, offset: number, z: number, w: number, d: number, h: number, c: Paint) {
      if (across) box(x + t, y + offset, z, w, d, h, c);
      else box(x + offset, y + t, z, d, w, h, c);
    }
    run(0, -3, 11, length, 7, 6, stone[1]);
    run(0, -3, 17, length, 7, 1, stone[4]);
    run(0, -2, 18, length, 5, 15, ashlar);
    run(0, -3, 30, length, 7, 2, stone[2]);
    run(0, -3, 32, length, 7, 1, stone[5]);
    run(0, -3, 33, length, 1, 1, ashlar);
    run(0, 3, 33, length, 1, 1, ashlar);
    for (let i = 0; i < length; i += 4)
      for (const side of [-1, 1]) {
        run(i, side < 0 ? -3 : 2, 34, 2, 2, 2, stone[4]);
        if (i % 12 === 0) {
          run(i, -3, 18, 2, 7, 11, stone[3]);
          run(i, -4, 16, 2, 9, 5, stone[2]);
          run(i + 5, 2 * side, 23, 1, 1, 4, shadow);
        }
      }
  }
  for (const x of [27, 183]) curtain(x, 50, 107, false);
  curtain(27, 50, 69, true);
  curtain(117, 50, 67, true);
  curtain(27, 156, 157, true);
  function tower(x: number, y: number, z: number, r: number, tall: number, cap: boolean, roof = slate) {
    const top = z + tall;
    for (let k = 0; k < tall; k++) {
      const a = k < 5 ? r + 1 : k === 5 || k === tall - 5 ? r + 0.5 : k > tall - 4 ? r + 1 : r;
      const band = k === 5 || k === tall - 5 || k === tall - 1 ? stone[5] : k < 4 ? stone[1] : ashlar;
      disk(2, x, y, z + k, a, band, max(0, r - 2));
    }
    disk(2, x, y, top - 1, r, stone[2]);
    for (let i = 0; i < 8; i++) {
      const angle = (i * PI) / 4;
      const dx = round(r * cos(angle)),
        dy = round(r * sin(angle));
      box(x + dx, y + dy, top - 12, 1, 1, 4, shadow);
      box(x + dx, y + dy, top - 9, 1, 1, 1, lamp);
      box(x + dx - 1, y + dy - 1, top - 13, 3, 3, 1, stone[4]);
      if (tall > 34) box(x + dx, y + dy, top - 24, 1, 1, 5, shadow);
      box(x + dx - 1, y + dy - 1, top - 4, 3, 3, 2, stone[3]);
    }
    if (cap) spire(x, y, top, r + 2, round(r * 2.35), roof);
    else
      for (let i = 0; i < 12; i++) {
        const angle = (i * PI) / 6;
        const a = x + (r + 0.2) * cos(angle),
          b = y + (r + 0.2) * sin(angle);
        box(a - 1, b - 1, top, 3, 3, 3, ashlar);
        box(a - 1, b - 1, top + 3, 3, 3, 1, stone[5]);
      }
  }
  for (const x of [27, 183])
    for (const y of [50, 103, 156]) tower(x, y, 11, 7, y === 103 ? 27 : 32, y === 156);
  for (const x of [58, 153]) tower(x, 50, 10, 6, 29, false);
  for (const x of [72, 131]) tower(x, 156, 11, 6, 31, false);
  for (const x of [92, 120]) tower(x, 50, 10, 8, 40, true);
  for (let i = -10; i <= 10; i++) {
    const low = abs(i) > 6 ? 14 : round(23 + Math.sqrt(49 - i * i));
    box(106 + i, 45, low, 1, 11, 43 - low, ashlar);
    box(106 + i, 44, low, 1, 1, 2, stone[5]);
    box(106 + i, 44, 39, 1, 13, 2, stone[4]);
    if (i % 4 === 0) box(106 + i, 44, 43, 2, 2, 3, stone[5]);
    if (abs(i) <= 6 && i % 2 === 0) box(106 + i, 47, low - 3, 1, 1, 4, wood[1]);
  }
  box(103, 43, 32, 7, 1, 6, marble[3]);
  for (let d = -2; d <= 2; d++) box(106 + d, 42, 31 + abs(d), 1, 1, 7 - abs(d), d === 0 ? gold : flag);
  for (const x of [92, 120]) {
    for (let d = -2; d <= 2; d++) box(x + d, 41, 22 + abs(d), 1, 1, 15 - abs(d), d === 0 ? gold : flag);
    box(x - 3, 41, 37, 7, 1, 1, gold);
    box(x - 1, 41, 25, 3, 1, 10, flag);
    for (let i = -2; i <= 2; i++) for (const s of [-1, 1]) put(x + i, 41, 31 + s * (2 - abs(i)), gold);
    box(x, 41, 26, 1, 1, 3, gold);
  }
  vane(183, 50, 43);
  vane(27, 50, 43);

  // A pair of outside slopes with a closed gable at each end. The ridge
  // and contrasting eaves stay visible at the scale of the whole town.
  function gable(
    x: number,
    y: number,
    z: number,
    r: number,
    d: number,
    rise: number,
    front: Paint,
    colors: number[],
    turn = false,
  ) {
    for (let i = -r; i <= r; i++) {
      const u = r - abs(i),
        h = round((u * rise) / r);
      const thickness = Math.ceil(rise / r) + 1;
      const roof: Paint = (a, b, c) => {
        const j = turn ? a - x : b - y;
        if (abs(j) >= d / 2 - 1) return colors[0];
        if (i === 0 || abs(i) === r) return colors[4];
        return colors[(abs(i) % 4 === 0 ? 1 : 2) + Number(sin(floor(j / 3) * 97 + c * 37) > 0.32)];
      };
      for (const s of [-1, 1]) {
        if (turn) box(x + s * (d / 2 - 2), y + i, z, 1, 1, h, front);
        else box(x + i, y + s * (d / 2 - 2), z, 1, 1, h, front);
      }
      if (turn) box(x - d / 2, y + i, z + h, d + 1, 1, thickness, roof);
      else box(x + i, y - d / 2, z + h, 1, d + 1, thickness, roof);
    }
  }
  next("Дома и рынок");
  function cottage(
    x: number,
    y: number,
    r: number,
    d: number,
    floors: number,
    turn = false,
    roof = tile,
  ) {
    const wall = pick(stucco),
      h = 6 * floors + 2;
    // Half-timbered upper storeys project one cell over the stone base.
    const a = turn ? d : r,
      b = turn ? r : d;
    walls(x - a + 1, y - b + 1, 14, 2 * a - 1, 2 * b - 1, 7, ashlar);
    walls(x - a, y - b, 21, 2 * a + 1, 2 * b + 1, h - 6, wall);
    for (let k = 0; k < floors; k++) {
      const z = 15 + 6 * k,
        w = a - Number(k === 0),
        v = b - Number(k === 0);
      walls(x - w, y - v, z, 2 * w + 1, 2 * v + 1, 1, wood[0]);
      walls(x - w, y - v, z + 5, 2 * w + 1, 2 * v + 1, 1, wood[1]);
      for (const s of [-1, 1]) {
        for (let i = -w; i <= w; i++) {
          const u = i + w;
          if (i === w || !u || u % 5 === 0) box(x + i, y + s * v, z, 1, 1, 6, wood[0]);
          else if (k && u % 5 <= 2) box(x + i, y + s * v, z + 2, 1, 1, 2, u % 5 === 1 ? shadow : lamp);
        }
        for (let i = -v; i <= v; i++) {
          const u = i + v;
          if (i === v || !u || u % 5 === 0) box(x + s * w, y + i, z, 1, 1, 6, wood[0]);
          else if (k && u % 5 <= 2) box(x + s * w, y + i, z + 2, 1, 1, 2, u % 5 === 1 ? shadow : lamp);
        }
      }
    }
    box(x - 1, y - b + 1, 15, 3, 1, 5, wood[1]);
    box(x - 1, y - b, 20, 3, 1, 1, wood[2]);
    box(x - a, y - b, 15 + h - 2, 2 * a + 1, 2 * b + 1, 2, wood[1]);
    gable(x, y, 15 + h, r + 1, d * 2 + 4, r + 2, wall, roof, turn);
    const chimney = x + a - 3;
    box(chimney, y + b - 4, 15 + h, 2, 2, r + 2, marble[1]);
    box(chimney - 1, y + b - 5, 15 + h + r + 2, 4, 4, 1, stone[2]);
    for (const s of [-1, 1]) {
      if (turn) box(x + s * d, y - 1, 15 + h + 1, 1, 3, 4, wood[1]);
      else box(x - 1, y + s * d, 15 + h + 1, 3, 1, 4, wood[1]);
    }
  }
  cottage(45, 72, 7, 9, 2);
  cottage(65, 74, 8, 9, 3, true);
  cottage(85, 71, 7, 8, 2);
  cottage(131, 73, 8, 8, 2);
  cottage(154, 72, 7, 10, 2, true);
  cottage(161, 97, 8, 11, 3, true);
  cottage(133, 98, 9, 11, 3, false, slate);
  cottage(102, 138, 8, 8, 3);
  cottage(37, 133, 5, 7, 2);
  for (const x of [91, 120])
    for (const y of [84, 95, 106]) {
      for (let k = -3; k <= 3; k++) {
        const c = k % 2 ? white : x === 91 ? flag : slate[3];
        box(x - 2, y + k, 20, 6, 1, 1, c);
        box(x + 3, y + k, 19, 1, 1, 1, c);
        box(x - 1, y + k, 16, 3, 1, 1, wood[2]);
        if (abs(k) === 3) box(x, y + k, 15, 1, 1, 5, wood[0]);
        else put(x, y + k, 17, random() < 0.5 ? flag : gold);
      }
    }
  disk(2, 106, 94, 15, 7, stone[4]);
  disk(2, 106, 94, 16, 6, stream[3]);
  disk(2, 106, 94, 16, 6.8, marble[3], 5.6);
  box(105, 93, 17, 3, 3, 5, marble[2]);
  disk(2, 106, 94, 22, 3, marble[3]);
  box(106, 94, 23, 1, 1, 4, stream[4]);
  put(106, 94, 27, white);
  for (const side of [-1, 1]) {
    for (let k = 0; k < 6; k++) {
      const z = round(25.5 - k * k * 0.34);
      put(106 + side * k, 94, z, stream[5]);
      put(106, 94 + side * k, z, stream[5]);
    }
  }

  next(editingLayer);
  // Pointed stained glass windows from either side of the nave.
  function lancet(x: number, y: number, z: number, r: number, h: number, side = false) {
    for (let i = -r - 1; i <= r + 1; i++) {
      const n = h - round(abs(i) * 1.35),
        border = abs(i) === r + 1;
      for (let j = 0; j <= n; j++) {
        const light =
          abs(i) % 3 === 2 || j % 6 === 5 ? slate[0] : (j + abs(i)) % 9 === 0 ? gold : glass;
        const c = border || j === n ? marble[3] : j === 0 || i === 0 || j === n - 1 ? stone[0] : light;
        if (side) put(x, y + i, z + j, c);
        else put(x + i, y, z + j, c);
      }
    }
  }
  const nave = 65,
    front = 99;
  walls(nave - 10, front, 14, 21, 49, 44, marble[2]);
  for (const side of [-1, 1]) {
    const x = nave + side * 15;
    walls(x - 5, front + 5, 14, 11, 44, 24, marble[1]);
    gable(x, 126, 38, 6, 48, 5, marble[2], slate);
    for (let j = 0; j < 5; j++) {
      const y = 107 + j * 9;
      box(x + side * 5 - 1, y - 1, 14, 3, 3, 33, marble[2]);
      line([x + side * 5, y, 45], [nave + side * 10, y, 54], marble[3], 2);
      box(nave + side * 10 - 1, y - 1, 36, 3, 3, 25, marble[3]);
      if (j < 4) {
        lancet(x + side * 5, y + 4, 20, 2, 15, true);
        lancet(nave + side * 10, y + 4, 45, 2, 13, true);
      }
      spire(x + side * 5, y, 47, 2, 5, stone);
    }
  }
  gable(nave, 123, 58, 12, 52, 16, marble[1], slate);
  for (const y of [front, front + 48]) {
    const outer = y === front ? y - 1 : y + 1;
    for (let k = -8; k <= 8; k++) {
      const arch = 22 + round(1.35 * (8 - abs(k)));
      box(nave + k, y, 15, 1, 1, arch - 14, abs(k) <= 5 ? wood[1] : stone[0]);
      box(nave + k, outer, arch, 1, 1, 3, marble[3]);
      for (const z of [17, 22, 27]) if (abs(k) < 6) put(nave + k, y, z, wood[0]);
    }
    for (const s of [-1, 1])
      for (const u of [6, 8]) {
        box(nave + s * u, min(y, outer), 15, 1, 2, 22 - u, marble[3]);
      }
    for (const k of [14, 36, 56]) box(nave - 11, y - 1, k, 23, 3, 2, marble[3]);
    for (let x = -9; x <= 9; x++)
      for (let z = -9; z <= 9; z++) {
        const r = hypot(x, z),
          angle = Math.atan2(z, x);
        if (r > 8.5) continue;
        const c =
          r < 1.6
            ? gold
            : r > 7.4
              ? marble[3]
              : r > 6.6 || abs(sin(6 * angle)) < 0.26 || abs(r - 3.8) < 0.5
                ? slate[0]
                : cos(12 * angle) < 0
                  ? glass
                  : lamp;
        put(nave + x, outer, 47 + z, c);
      }
    box(nave - 1, outer, 60, 3, 1, 9, marble[3]);
    box(nave - 3, outer, 65, 7, 1, 2, marble[3]);
  }
  function belfry(x: number, y: number, r: number, base: number, z: number, cap: number) {
    walls(x - r, y - r, base, 2 * r + 1, 2 * r + 1, z - base, marble[2]);
    for (let i = 0; i < 4; i++) {
      const h = round(base + (i * (z - base)) / 4);
      walls(x - r - 1, y - r - 1, h, 2 * r + 3, 2 * r + 3, 2, marble[3]);
      const window = floor((z - base) / 4) - 4;
      for (const s of [-1, 1]) {
        lancet(x, y + s * r, h + 3, r - 3, window);
        lancet(x + s * r, y, h + 3, r - 3, window, true);
      }
    }
    for (const a of [-r, r])
      for (const b of [-r, r]) {
        box(x + a - 1, y + b - 1, base, 3, 3, z - base + 4, marble[3]);
        spire(x + a, y + b, z + 4, 2, 7, slate);
      }
    for (const side of [-1, 1]) {
      for (const k of [base + 3, z - 19, z - 3]) {
        box(x - r, y + side * (r + 1), k, 2 * r + 1, 1, 1, marble[0]);
        box(x + side * (r + 1), y - r, k, 1, 2 * r + 1, 1, marble[0]);
      }
      if (r >= 8) {
        for (let v = -6; v <= 6; v++)
          for (let h = -6; h <= 6; h++) {
            const radius = hypot(v, h);
            if (radius > 6) continue;
            const color =
              radius > 5
                ? gold
                : (h === 0 && v >= 0 && v < 4) || (v === h && v < 0 && v > -4)
                  ? white
                  : slate[0];
            put(x - side * h, y + side * (r + 1), z - 10 + v, color);
            put(x + side * (r + 1), y + side * h, z - 10 + v, color);
          }
      }
    }
    box(x - r - 1, y - r - 1, z - 1, 2 * r + 3, 2 * r + 3, 2, marble[3]);
    spire(x, y, z + 1, r + 1, cap, slate);
    box(x, y, z + cap + 1, 1, 1, 7, gold);
    box(x - 2, y, z + cap + 5, 5, 1, 1, gold);
  }
  belfry(nave - 15, 103, 5, 15, 77, 25);
  belfry(nave + 15, 103, 5, 15, 77, 25);
  belfry(nave, 134, 8, 55, 101, 32);

  next("Княжеский замок");
  for (let z = 15; z <= 25; z++) {
    const r = 30 - floor((z - 15) / 2);
    box(148 - r, 115, z, 2 * r + 1, 36, 1, z === 25 ? marble[1] : ashlar);
  }
  for (let k = 0; k <= 10; k++) {
    box(111 + k, 122, 15, 1, 9, 1 + k, marble[2]);
    for (const y of [121, 131]) box(111 + k, y, 15, 1, 1, 4 + k, marble[1]);
  }
  walls(126, 119, 26, 43, 27, 29, stone[4]);
  for (const z of [27, 40, 51, 55]) walls(125, 118, z, 45, 29, 2, marble[3]);
  for (const x of [139, 147, 155]) {
    for (const y of [119, 145]) for (const h of [30, 42]) lancet(x, y, h, 2, 9);
    box(x - 2, 118, 41, 5, 1, 10, flag);
    box(x, 117, 41, 1, 1, 10, gold);
  }
  for (const y of [125, 132, 139])
    for (const x of [126, 168]) {
      lancet(x, y, 42, 2, 9, true);
      if (x === 168) lancet(x, y, 29, 2, 9, true);
    }
  for (let j = -3; j <= 3; j++) box(126, 128 + j, 26, 1, 1, 12 - abs(j), j === 0 ? shadow : wood[1]);
  for (let k = 0; k < 5; k++) box(111 + k * 2, 122, 15 + k * 2, 2, 9, 1, marble[3]);
  gable(147, 132, 57, 14, 44, 13, marble[2], tile, true);
  for (const x of [126, 168])
    for (const y of [119, 145]) {
      const h = y === 119 ? 40 : 51;
      tower(x, y, 24, 6, h, true, tile);
      vane(x, y, 24 + h + 15);
    }
  tower(147, 138, 54, 10, 37, true, tile);
  vane(147, 138, 115, 13);

  next("Рощи и сады");
  const tree = (x: number, y: number, h: number, pine = false, shade = 0) => {
    const z = terrain(x, y);
    if (z <= 8) return;
    const colors = leaves[shade];
    const bark = wood[0];
    box(x - 1, y - 1, z, 2, 2, h, bark);
    if (pine) {
      for (let k = 0; k < 5; k++) {
        const r = (0.225 - k * 0.029) * h;
        for (let j = 0; j <= r; j++)
          disk(2, x, y, z + h * (0.33 + 0.13 * k) + j, r - j, colors[min(4, k + 1)]);
      }
      return;
    }
    const r = h * 0.33;
    for (let k = 0; k < 9; k++) {
      const theta = k * 2.4,
        d = k === 8 ? 0 : r * (0.62 + random() * 0.4);
      const xx = round(x + d * cos(theta)),
        yy = round(y + d * sin(theta)),
        zz = z + round(h * (0.58 + k * 0.044));
      line([x, y, z + floor(h * 0.3)], [xx, yy, zz], bark);
      const v = r * (0.59 + random() * 0.4);
      oval(
        xx,
        yy,
        zz,
        v,
        v * 0.9,
        v * 0.83,
        (_a, _b, c) => colors[min(4, max(0, floor(1.5 + k * 0.18 + ((c - zz) / v) * 1.9)))],
      );
    }
  };
  for (let x = 12; x < 204; x += 10 + floor(random() * 4)) {
    const y = max(x < 24 || x > 189 ? 157 : 166, round(161 + random() * 14));
    tree(x, y, 14 + floor(15 * random()), random() < 0.4, random() < 0.07 ? 3 : floor(random() * 3));
  }
  for (let y = 45; y < 165; y += 9) {
    for (const x of [14, 198]) {
      const t = floor(10 * random());
      tree(
        x + round(random() * 6 - 3),
        y,
        12 + t,
        random() < 0.3,
        random() < 0.08 ? 3 : floor(random() * 3),
      );
    }
  }
  for (const [x, y, h] of [
    [36, 88, 17],
    [41, 98, 18],
    [42, 151, 14],
    [100, 110, 14],
    [87, 122, 11],
    [119, 58, 12],
    [172, 64, 15],
    [111, 148, 15],
    [23, 12, 12],
    [33, 9, 11],
    [76, 7, 9],
    [85, 5, 8],
    [157, 10, 11],
    [166, 9, 10],
    [183, 10, 12],
    [66, 42, 11],
    [79, 40, 13],
    [29, 38, 16],
    [131, 40, 12],
    [138, 40, 13],
    [165, 39, 13],
    [75, 88, 13],
    [90, 85, 12],
    [50, 87, 12],
    [114, 94, 9],
    [144, 84, 12],
    [157, 109, 13],
    [154, 83, 14],
    [167, 82, 17],
    [176, 116, 14],
    [175, 139, 15],
    [124, 110, 14],
    [103, 151, 15],
  ]) {
    tree(x, y, h, false, floor(random() * 3));
  }
  for (const [x, y] of [
    [52, 91],
    [79, 92],
    [98, 119],
    [100, 128],
    [168, 80],
    [94, 131],
    [37, 116],
    [154, 110],
  ]) {
    tree(x, y, 15, true);
  }
  for (let i = 0; i < 220; i++) {
    const x = round(8 + random() * 196),
      y = round(8 + random() * 172),
      z = terrain(x, y);
    if (z <= 8 || (x > 97 && x < 115) || (x > 24 && x < 186 && y > 42 && y < 160)) continue;
    if (random() < 0.72)
      oval(x, y, z + 1, 2 + random() * 1.4, 2.5, 1.8, leaves[1][floor(random() * 3) + 1]);
    else oval(x, y, z, 2, 2, 1.6, stone[2]);
  }
  // Small swags of ivy bridge the geometric wall and the irregular
  // riverbank. A second undergrowth line wraps the eastern curtain.
  for (const x of [39, 44, 67, 82, 131, 139, 167, 172]) {
    for (let k = -3; k <= 3; k++) {
      const height = 6 + floor(9 * random()) - abs(k);
      line([x + k, 46, 15], [x + k, 46, 15 + height], leaves[0][1]);
      for (let i = 0; i < height; i++)
        if (random() > 0.35) put(x + k, 45, 15 + i, leaves[0][1 + floor(random() * 3)]);
    }
  }
  for (let k = 60; k < 158; k += 7) tree(192, k, 10 + round(7 * random()), true, 1);
  for (let k = 0; k < 58; k++) {
    const y = 34 + floor(8 * random()),
      x = 13 + floor(185 * random());
    if ((x > 91 && x < 121) || (x > 42 && x < 63)) continue;
    const z = terrain(x, y);
    if (z > 8 && z < 14)
      for (let i = 0; i < 3; i++) box(x + i, y, z, 1, 1, round(2 + 3 * random()), leaves[2][2 + i]);
  }

  next("Путники и повозка");
  function person(x: number, y: number, z: number, tunic: number) {
    box(x, y, z, 1, 1, 2, wood[0]);
    box(x, y, z + 2, 1, 1, 2, tunic);
    box(x - 1, y, z + 3, 3, 1, 1, tunic);
    put(x, y, z + 4, soil[4]);
    put(x, y, z + 5, wood[0]);
  }
  for (const x of [101, 111]) person(x, 40, 21, flag);
  for (const [x, y] of [
    [98, 90],
    [113, 88],
    [105, 77],
    [104, 80],
    [114, 106],
    [124, 84],
    [100, 117],
  ])
    person(x, y, 15, pick([slate[3], tile[3], flag, wood[2]]));
  box(102, 18, 23, 6, 8, 1, wood[2]);
  for (let j = -3; j < 3; j++) box(105 + j, 18, 26 + round(Math.sqrt(9 - j * j)), 1, 8, 1, white);
  for (const x of [102, 107]) {
    box(x, 18, 24, 1, 8, 4, wood[1]);
    for (const y of [19, 24]) {
      const wheel = x === 102 ? x - 1 : x + 1;
      disk(0, wheel, y, 23, 2.1, wood[0], 0);
      put(wheel, y, 23, gold);
    }
    line([x, 25, 23], [x, 31, 23], wood[2]);
  }
  box(104, 28, 24, 3, 5, 2, wood[1]);
  box(104, 32, 26, 3, 2, 3, wood[0]);
  for (const x of [104, 106]) for (const y of [28, 32]) box(x, y, 21, 1, 1, 3, wood[0]);
  person(109, 28, 21, slate[3]);
  person(104, 12, 20, flag);
  doc.render = {
    sunYaw: -129,
    sunPitch: 46,
    sunPower: 1.7,
    sunSize: 7,
    sunColor: 0xffe5c6,
    skyPower: 1.16,
    skyColor: 0xa8d5ff,
    horizon: 0xfffadf,
    groundColor: 0x62788a,
    exposure: -0.81,
    saturation: 0.9,
    contrast: 1,
    vignette: 0.19,
    denoise: 0.56,
    samples: 64,
  };
  return doc;
}
