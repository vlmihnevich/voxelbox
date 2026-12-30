import { kit, relief, type Example, type Paint } from "./kit.ts";
import type { Vec3 } from "../volume.ts";

const editingLayer = "Черепица и флюгер";

const size = [218, 207, 206] as const;
const cx = 96,
  cy = 77;
const tau = Math.PI * 2;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const terraces = [
  { x: 172, y: 184, z: 151, width: 13 },
  { x: 160, y: 162, z: 95, width: 19 },
  { x: 149, y: 143, z: 54, width: 24 },
  { x: 142, y: 130, z: 14, width: 31 },
];

const spillway = (y: number) => 142 + 30 * clamp((y - 130) / 54);

function create() {
  const { doc, ink, next, put, get, box, line, oval, disk, random } = kit(size, "Излучина", 991);
  doc.notes = ["Черепица и балки", "Слои каньона", "Быстрины", "Травы и лишайник"];
  const iris = ink(0x6b5896),
    slate = ink(0x4a406b),
    shade = ink(0x322944),
    violet = ink(0x9279b9),
    blue = ink(0xb9a1da);
  const shadow = ink(0x281e28),
    ebony = ink(0x4c3134),
    oak = ink(0x7e4d37),
    heart = ink(0xa86d45),
    cedar = ink(0xd2995d);
  const clay = ink(0xf0c99b),
    linen = ink(0xffe5b6),
    copper = ink(0xb96732, { type: "metal", metalness: 0.6, roughness: 0.42 });
  const brass = ink(0xffbd4a, { type: "metal", metalness: 0.55, roughness: 0.4 });
  const lamp = ink(0xffc478, { type: "emit", emission: 2.1 }),
    scarlet = ink(0xe64834);
  const rock = [
    0x583636, 0x77433e, 0x905348, 0xa56752, 0xb77757, 0xca8863, 0xdba171, 0xe6ad7f, 0xffd298, 0x984936,
    0xad5439, 0xc46243, 0xdf7954, 0xee9261, 0xffac78, 0xffcf8b,
  ].map((c) => ink(c));
  const pool = [0x133344, 0x174a59, 0x1e5a6b, 0x206e83, 0x198999, 0x279fac, 0x44b5b3, 0x73cec2].map(
    (c) => ink(c, { type: "metal", metalness: 0.18, roughness: 0.3 }),
  );
  const flow = [0x2b7094, 0x3593ae, 0x5db0c0, 0x83d0d0, 0xb1e6da, 0xe3fae7, 0xf7fff0].map((c) =>
    ink(c),
  );
  const foam = ink(0xc3f9fb, { type: "emit", emission: 0.9 });
  const bush = [0x23372e, 0x314b35, 0x41643e, 0x558249, 0x76a24b, 0x9eb949, 0xc4ce56, 0xe7de87].map(
    (c) => ink(c),
  );
  const sand = ink(0xf4cb84),
    ash = ink(0x88746c),
    marl = ink(0xb9997b),
    lichen = ink(0xbdc579),
    petal = ink(0xff7f62),
    corn = ink(0xffc32e),
    chalk = ink(0xfff6cd),
    berry = ink(0xe8633b);
  doc.render = {
    sunYaw: -72,
    sunPitch: 52,
    sunPower: 2,
    sunColor: 0xffeecf,
    sunSize: 7,
    skyColor: 0xb8d3ff,
    skyPower: 1.25,
    horizon: 0xffeadf,
    groundColor: 0xcac8ca,
    groundFade: 0.45,
    exposure: -0.9,
    saturation: 0.89,
    denoise: 0.6,
    bloom: 0.13,
    threshold: 1.3,
  };

  // The creek leaves a broad bowl below the third drop and exits through
  // the gorge. Its current runs slightly to the outside of each bend.
  const stream = (y: number) => 155 - 19 * Math.sin((y + 2) / 21);
  const shore = (x: number, y: number) => {
    const channel = Math.abs(x - stream(y)) - 23 - 5 * Math.sin(y / 13);
    const bowl = Math.hypot(x - 105, (y - 131) * 1.62) - 74;
    return Math.min(channel, bowl) + 1.6 * Math.sin(y / 6 + x / 9) + 1.2 * Math.sin(x / 4 - y / 7);
  };
  function island(x: number, y: number) {
    return (
      Math.hypot((x - 81) * 0.97, (y - 67) * 0.88) +
      3 * Math.sin(x / 8 + y / 11) +
      1.7 * Math.sin(x / 3 - y / 9)
    );
  }
  function current(x: number, y: number) {
    const distance = shore(x, y),
      d = Math.abs(x - stream(y) + 6 * Math.sin(y / 11));
    const eddy = 0.64 * Math.sin(0.68 * d + 0.031 * y) + 0.27 * Math.sin(x / 4 + y / 2);
    const reflected =
      y < 110 ? Math.max(0, 3 - d / 4) : 0.8 * Math.sin(Math.hypot(x - 77, y - 127) / 2);
    const level = Math.min(
      7,
      Math.max(1, Math.floor(3.2 + reflected + eddy + 2.9 * clamp((distance + 9) / 10))),
    );
    return pool[level];
  }
  // The bed, rock skin and all walkable ledges fit in a single height map.
  // A stepped groove behind the stream prevents the cliffs piercing the falls.
  const field = relief(
    size,
    (x, y) => {
      if (
        x < 3 ||
        x > 214 ||
        y < 3 ||
        y > 203 ||
        x + y < 17 ||
        x - y > 199 ||
        y - x > 183 ||
        x + y > 397
      )
        return -1;
      const ring = Math.hypot(x - 111, Math.max(0, y - 96));
      const broken =
        3 * Math.sin(0.2 * y + 0.08 * x) + 1.9 * Math.cos(0.22 * x - y / 7) + Math.sin(x / 2 + y / 3);
      const lip = ring + broken - 79;
      const rim =
        22 +
        Math.min(1, y / 160) * (x > 110 ? 118 : 108) +
        7 * Math.sin(x / 16 + y / 18) +
        4 * Math.cos(x / 8 - y / 9);
      const bench =
        clamp(lip / 2.5) * 0.2 +
        clamp((lip - 3) / 4) * 0.26 +
        clamp((lip - 10) / 4) * 0.4 +
        clamp((lip - 16) / 5) * 0.14;
      const cliff = 14 + Math.round((rim * bench) / 2) * 2;
      const bank = shore(x, y);
      const flat = bank <= 0 ? 14 : 16 + clamp(bank / 8) * 3 + broken * 0.35;
      const radius = island(x, y);
      const bluff =
        14 +
        clamp((47 - radius) / 6) * 13 +
        clamp((42 - radius) / 6) * 10 +
        clamp((24 - radius) / 9) * 4;
      const extra = bank < 0 && y > 94 ? Math.min(1, (y - 94) / 12) * bank : 0;
      let level = Math.max(cliff, flat, bluff + extra);
      if (y >= 126) {
        const drop = terraces.find((r) => r.y <= y) ?? terraces[3];
        const xMid = spillway(y);
        const delta = Math.abs(x - xMid) - drop.width / 2;
        if (delta < 17) {
          const terrace = drop.z - 1 + Math.floor(Math.max(delta - 2, 0) / 3) * 3;
          const t = clamp((delta - 4 + broken * 0.4) / 13);
          level = terrace * (1 - t) + level * t;
        }
      }
      return Math.max(14, level);
    },
    (x, y, z, h) => {
      if (h === 14) {
        put(x, y, z, z === 14 ? current(x, y) : pool[Math.max(0, Math.floor(z / 4))]);
        return;
      }
      const band = Math.floor(
        (z + 1.45 * Math.sin(x / 16 + y / 20) + y * 0.028 + Math.cos(x / 9 - y / 15)) / 6,
      );
      const vein = Math.round(
        0.85 * Math.cos(band / 2.3) + 0.6 * Math.sin(y / 10 + x / 16) + 0.55 * Math.cos(x / 3 - y / 6),
      );
      const top = z === h;
      const tint = 4 + vein + (top ? 1 : 0);
      const sunlight = band % 11 === 2 || band % 11 === 3 || band % 11 === 4;
      const bed = rock[sunlight ? 9 + Math.min(6, tint - 1) : Math.min(8, tint)];
      put(x, y, z, top && h < 23 ? sand : bed);
    },
  );

  // An island meadow with a worn path winding around the exposed roots.
  next("Лужайка и тропа");
  const trail = (y: number) => 51 + (y - 8) * 0.55 + 5 * Math.sin(y / 12);
  for (let y = 4; y < 196; y++)
    for (let x = 4; x < 214; x++) {
      const h = field(x, y);
      if (h < 15 || h > 45) continue;
      const radius = island(x, y),
        bank = shore(x, y);
      const path = Math.abs(x - trail(y)) + 1.7 * Math.sin(y / 5 + x / 3);
      const grass =
        0.68 * Math.sin(x / 4 + y / 8) + Math.cos(y / 5 - x / 14) + Math.sin(x / 11 - y / 12);
      if (radius < 40 || (y < 48 && x > 20 && x < 93) || (bank > 4 && h < 25)) {
        if ((path < 5 && y < 75) || h < 17) {
          put(x, y, h, random() < 0.05 ? linen : sand);
        } else {
          const tone = Math.max(2, Math.min(6, Math.floor(4.4 + grass * 0.7 + random() * 0.35)));
          put(x, y, h, grass > 1.8 ? lichen : bush[tone]);
          if (grass < 1.2 && random() < 0.08) put(x, y, h + 1, bush[tone + 1]);
        }
      }
    }

  next("Уступы и осыпи");
  // Vertical fractures break long beds into piers. Broken caps and
  // occasional shadows are offset on the two sides of the canyon.
  const crowns: Vec3[] = [];
  for (let i = 0; i < 58; i++) {
    const a = (i * Math.PI) / 57;
    const r = 80 + 4 * Math.cos(i * 1.4);
    const x = Math.round(111 + Math.cos(a) * r),
      y = Math.round(96 + Math.sin(a) * r);
    if (y > 128 && Math.abs(x - spillway(y)) < 22) continue;
    const outer = field(x + Math.round(Math.cos(a) * 14), y + Math.round(Math.sin(a) * 14));
    const h = Math.max(28, Math.round(outer * (0.54 + random() * 0.39)));
    const w = 3 + Math.floor(6 * random()),
      d = 5 + Math.floor(5 * random());
    const shift = Math.floor(2 * random());
    for (let z = 14; z < h; z++) {
      const taper = z > h - 9 ? 2 : z > h / 2 ? 1 : 0;
      const tint = 3 + shift + (Math.floor((z + x * 0.05) / 14) % 3);
      box(
        x - w / 2 + taper,
        y - d / 2 + taper,
        z,
        w + 2 - taper,
        d + 2 - taper,
        1,
        z === h - 1 ? rock[7] : rock[tint],
      );
    }
    box(x - 1, y - 2, h, 3, 4, 2, rock[7]);
    if (i % 3 === 0 || i % 7 === 2) crowns.push([x, y, h + 1]);
    for (let k = 20; k < h - 3; k += 7) {
      if ((k + i) % 4 === 1) continue;
      const offset = Math.round(Math.sin(x + k / 3) * 2);
      const length = 2 + ((i + k) % 3);
      const edge = Math.round(y - d / 2) + (k > h / 2 ? 1 : 0);
      box(x + offset - 1, edge - 1, k, length, 2, 2, rock[3 + ((i + k) % 4)]);
    }
  }
  for (let i = 0; i < 90; i++) {
    const x = 14 + Math.floor(random() * 193),
      y = 14 + Math.floor(random() * 166),
      z = field(x, y);
    if (z < 14 || z > 31 || (z === 14 && shore(x, y) < -8) || (y > 118 && x > 125 && x < 172)) continue;
    const r = 2 + Math.floor(random() * 4);
    oval(x, y, z, r, r * 0.8, r * 0.7, (_i, _j, k) => (k >= z + 1 ? rock[6] : rock[3]));
    if (random() < 0.48) box(x - 1, y - 1, z + Math.floor(r * 0.7), 3, 3, 1, bush[4]);
  }

  // Each cascade spreads as it falls. Cool, continuous ribbons of deep
  // water alternate with broken white strands and thin wet stone.
  next("Три водопада");
  for (let n = 0; n < terraces.length - 1; n++) {
    const a = terraces[n],
      b = terraces[n + 1];
    const rows = a.z - b.z;
    const reach = (a.y - b.y) * (n === 2 ? 1 : 0.68);
    const lowerX = Math.round(a.x + (b.x - a.x) * 0.69);
    const half = a.width / 2;
    let strand = 0;
    for (let j = -half; j <= half; j++) {
      if (random() < 0.52) strand = Math.floor(random() * 4);
      const curl = Math.round(random() * 2),
        bend = random() * 1.5;
      for (let dz = 0; dz <= rows; dz++) {
        const t = dz / rows;
        const u = Math.round(a.x + (lowerX - a.x) * t + j * (1 + 0.22 * t));
        const v = Math.round(a.y - 1 - Math.sqrt(t) * (reach + 1.6 * Math.sin(j * 0.51)) - bend);
        const z = a.z - dz;
        const froth = Math.min(dz, rows - dz) < 3 + curl;
        const stripe = Math.round(0.68 * Math.sin(j * 0.41 + dz / 8 + curl) + 0.85 * t);
        const tone = froth ? 4 + Math.floor(random() * 2) : Math.max(0, Math.min(5, strand + stripe));
        box(u, v, z, 2, 3, 1, flow[tone]);
        if (froth && random() < 0.35) put(u, v - 1, z, foam);
        if (t > 0.72 && random() < 0.05) put(u, v - 2 - Math.floor(random() * 4), z, flow[5]);
      }
    }
    const back = n === 0 ? 203 : Math.round(terraces[n - 1].y - 2);
    for (let y = a.y - 2; y <= back; y++) {
      const xMid = spillway(y);
      for (let j = -half; j <= half; j++) {
        const x = Math.round(xMid + j);
        const edge = y - a.y < 2;
        put(x, y, a.z, edge ? flow[4 + Math.floor(random() * 3)] : pool[3 + Math.floor(random() * 3)]);
      }
    }
    const v = Math.round(a.y - reach - 2);
    for (let k = 0; k < 40; k++) {
      const x = Math.round(lowerX + (random() - 0.5) * (a.width + 7)),
        y = v + Math.round(random() * 6) - 3;
      const r = 1 + random() * 1.8;
      oval(x, y, b.z + 1, r, r * 0.75, r * 0.84, random() > 0.5 ? flow[5] : foam);
    }
  }
  // The water parts around two outcrops below the second shelf.
  for (const [x, y, w, h] of [
    [165, 147, 4, 14],
    [141, 136, 3, 8],
    [156, 134, 2, 5],
    [140, 127, 4, 5],
    [158, 128, 5, 9],
  ]) {
    const z = field(x, y);
    oval(x, y, z + 2, w, w + 2, h, (_x, _y, k) => (k > z + 2 ? rock[5] : rock[3]));
    disk(2, x, y, z + h + 2, w * 0.72, bush[4]);
    if (z <= 15) for (let i = -3; i <= 3; i++) put(x + i, y - w - 2, 15, flow[4]);
  }
  for (let k = 0; k < 5; k++) {
    const r = 12 + k * 4;
    for (let t = 0; t <= Math.PI; t += 0.018) {
      const x = Math.round(144 + Math.cos(t) * r * 1.25),
        y = Math.round(130 - Math.sin(t) * r * 0.55);
      if (field(x, y) === 14 && Math.cos(5 * t + k) > -0.4) put(x, y, 15, k === 0 ? flow[5] : pool[7]);
    }
  }
  for (let y = 4; y < 126; y++) {
    for (const [distance, c] of [
      [-18, 6],
      [-14, 7],
      [-9, 5],
      [10, 6],
      [17, 7],
    ]) {
      const x = Math.round(stream(y) + distance + 1.5 * Math.sin(y / 6 + distance));
      if (field(x, y) === 14 && Math.cos(y / 5 + distance * 0.5) > -0.3) put(x, y, 14, pool[c]);
    }
  }
  for (let i = 0; i < 150; i++) {
    const x = 22 + Math.floor(random() * 170),
      y = 9 + Math.floor(random() * 146);
    if (field(x, y) === 14)
      box(x, y, 14, 1 + Math.floor(4 * random()), 1, 1, flow[random() > 0.85 ? 5 : 3]);
  }
  // The lookout is cradled by an old tree. Buttress roots meet the actual
  // surface height and the individual runs of bark curl gently around it.
  next("Дерево великанов");
  function radial(a: number, r: number, z: number): Vec3 {
    return [Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), z];
  }
  for (let i = 0; i < 11; i++) {
    const a = (i * tau) / 11,
      length = 15 + Math.round(random() * 9);
    for (let j = 0; j < length; j++) {
      const [x, y] = radial(a + 0.05 * Math.sin(j / 4 + i), j, 0);
      const z = field(x, y);
      const height = Math.round((1 - j / length) ** 2 * 31) + 1;
      const width = Math.round((1 - j / length) * 3) + 2;
      box(x - width / 2, y - width / 2, z - 1, width, width, height + 2, (x, y, k) =>
        k === z + height ? marl : (x * 17 + y * 7) % 7 === 2 ? ebony : oak,
      );
    }
  }
  for (let z = 37; z < 134; z++) {
    const radius = 6.2 + 8 * clamp((63 - z) / 26) ** 2 + 11 * clamp((z - 112) / 22) ** 1.7;
    const drift = Math.round(1.1 * Math.sin((z - 46) / 14));
    disk(2, cx + drift, cy, z, radius, ebony);
    for (let i = 0; i < 17; i++) {
      const a = (tau * i) / 17 + 0.37 * Math.sin((z + i) / 22);
      const [u, v] = radial(a, radius - 0.6, z);
      const c = [oak, ash, heart, oak, marl, oak, ebony, heart][i % 8];
      disk(2, u + drift, v, z, i % 3 === 0 ? 2.1 : 1.4, c);
    }
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8;
    const trunk = radial(a, 6, 107 + Math.round(random() * 10)),
      fork = radial(a + 0.1, 15, 120),
      tip = radial(a, 20, 131);
    line(trunk, fork, oak, 5);
    line(fork, tip, ebony, 4);
    line([fork[0], fork[1], fork[2] + 2], radial(a - 0.4, 16, 128), heart, 2);
  }
  next("Винтовая лестница");
  const steps = 91;
  // Two turns end flush with the front porch. Railings are
  // deliberately low to expose the warmer grain of each stair tread.
  const stairAngle = (i: number) => -Math.PI / 2 - ((steps - i) * tau * 2.12) / steps;
  for (let i = 0; i < steps; i++) {
    const a = stairAngle(i),
      z = 42 + i;
    const r = 15 + 3 * clamp((19 - i) / 20) + 5 * clamp((i - 74) / 17);
    const inner = radial(a, 5, z),
      outer = radial(a, r, z);
    const color = i % 8 === 0 ? cedar : i % 3 === 0 ? heart : oak;
    for (let d = -2; d <= 2; d++) {
      line(radial(a + d * 0.032, 9, z), radial(a + d * 0.032, r, z), color);
    }
    line(inner, radial(a, 10, z), ebony);
    line(radial(a, 9, z - 1), radial(a, r, z - 1), color, 2);
    if (i % 4 === 0) {
      line(radial(a, 7, z - 4), outer, ebony, 2);
      line(outer, radial(a, r, z + 6), ebony);
      put(outer[0], outer[1], z + 6, brass);
    }
    const nextR = 15 + 3 * clamp((18 - i) / 20) + 5 * clamp((i - 73) / 17);
    line(radial(a, r, z + 5), radial(stairAngle(i + 1), nextR, z + 6), cedar, 2);
  }

  for (let j = 0; j < 6; j++) box(cx - 16, cy - 19 + j, 37 + j, 9, 1, 2, j === 5 ? cedar : heart);
  next("Дом и балкон");
  function octagon(z: number, r: number, paint: Paint, opening = 0) {
    for (let y = -r; y <= r; y++) {
      const w = Math.min(r, Math.floor(1.44 * r) - Math.abs(y));
      const inside = Math.min(opening, Math.floor(1.44 * opening) - Math.abs(y));
      if (Math.abs(y) <= opening && inside >= 1) {
        box(cx - w, cy + y, z, w - inside, 1, 1, paint);
        box(cx + inside + 1, cy + y, z, w - inside, 1, 1, paint);
      } else box(cx - w, cy + y, z, w * 2 + 1, 1, 1, paint);
    }
  }
  octagon(128, 18, ebony);
  octagon(129, 20, oak);
  octagon(130, 21, heart);
  octagon(131, 22, ebony);
  octagon(132, 22, (x, y) => (x % 4 === 0 ? heart : y % 9 === 0 ? oak : cedar));
  for (let z = 133; z <= 158; z++) {
    octagon(z, 15, z < 136 ? oak : z % 7 === 0 ? clay : linen, 13);
  }
  for (let i = 0; i < 8; i++) {
    // Braces, door and windows expressed in each wall's local coordinates.
    const face = (u: number, v: number, z: number): Vec3 => {
      const a = (i * tau) / 8;
      return [
        Math.round(cx + Math.cos(a) * u - Math.sin(a) * v),
        Math.round(cy + Math.sin(a) * u + Math.cos(a) * v),
        z,
      ];
    };
    line(face(15, 6, 130), face(15, 6, 160), ebony, 3);
    line(face(15, 6, 150), face(19, 7, 159), heart, 2);
    line(face(15, -6, 150), face(19, -7, 159), heart, 2);
    const entrance = i === 6;
    const bottom = entrance ? 133 : 139;
    for (let z = bottom; z <= 153; z++) {
      line(face(16, -4, z), face(16, 4, z), ebony, 2);
      if (z < 152) line(face(17, -3, z), face(17, 3, z), entrance ? shadow : lamp);
    }
    line(face(17, -5, 154), face(17, 5, 154), heart, 2);
    if (!entrance) {
      line(face(17, -5, 139), face(17, 5, 139), heart, 2);
      for (const z of [143, 148]) line(face(17, -3, z), face(17, 3, z), oak);
      line(face(17, 0, 139), face(17, 0, 153), oak);
    }
    if (entrance) {
      for (let x = cx - 3; x <= cx + 3; x++) box(x, cy - 18, 133, 1, 1, 16, x % 3 ? oak : ebony);
      for (const z of [136, 140, 148]) box(cx - 3, cy - 19, z, 7, 1, 1, heart);
      for (let n = -2; n <= 2; n++) {
        const w = 2 - Math.abs(n);
        box(cx - w, cy - 19, 145 + n, w * 2 + 1, 1, 1, lamp);
      }
      put(cx + 2, cy - 19, 140, brass);
      continue;
    }
    line(face(21, 0, 132), face(21, 0, 138), ebony, 2);
    line(face(21, -8, 137), face(21, 8, 137), oak, 2);
    line(face(21, 0, 126), face(21, 0, 132), ebony);
    line(face(20, 0, 127), face(13, 0, 121), oak, 2);
  }
  for (const x of [cx - 8, cx + 8]) {
    box(x - 1, cy - 19, 144, 3, 3, 2, copper);
    box(x - 1, cy - 19, 146, 3, 3, 4, lamp);
    box(x - 1, cy - 19, 150, 3, 3, 1, ebony);
    line([x, cy - 18, 151], [x, cy - 18, 159], oak);
    box(x - 1, cy - 18, 133, 2, 3, 12, oak);
  }

  // Diminishing slate courses with alternating tile seams. Each ridge
  // climbs to the copper cap and the red pennant above the lookout.
  next(editingLayer);
  octagon(156, 18, ebony);
  octagon(157, 21, heart);
  octagon(158, 24, ebony);
  octagon(159, 25, copper);
  for (let i = 0; i < 26; i++) {
    const r = 25 - Math.floor(i * 0.88);
    const course = i % 3;
    const radius = r + (course === 1 ? 1 : 0);
    octagon(160 + i, radius, (x, y) => {
      const seam = (x + y + i * 3) % 6;
      if (course === 0) return seam === 0 ? shade : slate;
      return seam === 0
        ? slate
        : course === 1
          ? iris
          : ((x >> 2) + (y >> 2) + i) % 5 === 0
            ? blue
            : violet;
    });
    for (let j = 0; j < 8; j++) {
      const p = radial(((j + 0.5) * tau) / 8, radius * 1.06, 160 + i);
      box(p[0] - 1, p[1] - 1, p[2], 3, 3, 2, i < 3 ? copper : blue);
    }
  }
  for (const [z, r, c] of [
    [186, 5, shade],
    [187, 5, copper],
    [188, 4, brass],
    [189, 3, oak],
    [190, 3, brass],
    [191, 2, copper],
  ])
    disk(2, cx, cy, z, r, c);
  box(cx - 1, cy - 1, 190, 2, 2, 11, ebony);
  oval(cx, cy, 201, 2, 2, 2, brass);
  for (let i = 1; i <= 18; i++) {
    const y = cy + Math.round(1.8 * Math.sin(i / 3)),
      z = 192 + Math.round(1.4 * Math.sin(i / 3)) - Math.floor(i / 17);
    box(
      cx - i,
      y,
      z + Math.floor((i - 1) / 6),
      1,
      2,
      Math.max(2, 7 - Math.floor(i / 3)),
      i < 3 ? brass : scarlet,
    );
  }

  next("Плющ и дикий сад");
  function foliage(x: number, y: number, z: number, r: number, c: number) {
    // Off-centre, overlapping clusters are legible as a mass even at icon size.
    for (let i = 0; i < 6; i++) {
      const angle = (tau * i) / 6;
      const ox = x + Math.cos(angle) * r * 0.45,
        oy = y + Math.sin(angle) * r * 0.48;
      const oz = z + random() * r * 0.42;
      oval(
        ox,
        oy,
        oz,
        r * 0.72,
        r * 0.66,
        r * 0.56,
        (x, y, k) =>
          bush[
            Math.max(
              0,
              Math.min(7, c + Math.round(((k - oz) * 2) / r) + Math.round(Math.sin(x / 3 + y / 4))),
            )
          ],
      );
    }
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12,
      z = 119 + Math.floor(random() * 14),
      r = 10 + Math.floor(random() * 9);
    const [x, y] = radial(a, r, z);
    foliage(x, y, z, 3 + Math.floor(random() * 3), 2 + Math.floor(random() * 3));
    const length = 5 + Math.floor(random() * 20);
    for (let k = 0; k < length; k++) box(x + Math.sin(k / 4), y, z - k, 2, 1, 1, bush[2 + (k % 2)]);
  }
  for (let i = 0; i < 11; i++) {
    const a = (i * tau) / 11;
    for (let z = 43; z < 78 + Math.sin(i * 3) * 22; z++) {
      const r = 7 + 6 * clamp((58 - z) / 14);
      const [x, y] = radial(a + Math.sin(z / 14) * 0.38, r, z);
      if (random() < 0.8) box(x, y, z, 2, 2, 3, bush[2 + Math.floor(random() * 2)]);
    }
  }
  function oakTree(x: number, y: number, h: number) {
    const z = field(x, y);
    if (z < 15) return;
    line([x, y, z - 2], [x - 1, y + 1, z + h - 4], ebony, 3);
    line([x - 1, y - 1, z - 2], [x - 2, y - 1, z + h - 9], heart, 1);
    for (let n = 0; n < 7; n++) {
      const a = (n * tau) / 7;
      const xx = x + Math.cos(a) * h * 0.28,
        yy = y + Math.sin(a) * h * 0.29;
      const zz = z + h * (0.62 + 0.19 * random());
      line([x - 1, y + 1, z + h * 0.38], [xx, yy, zz], ebony, 2);
      foliage(xx, yy, zz, h * 0.23, 3 + Math.floor(random() * 3));
    }
    foliage(x - 2, y + 1, z + h - 1, h * 0.25, 5);
  }
  for (const [x, y, h] of [
    [34, 50, 26],
    [48, 69, 17],
    [42, 88, 25],
    [53, 106, 17],
    [174, 47, 15],
    [187, 53, 28],
    [196, 25, 18],
    [176, 33, 11],
    [108, 44, 12],
    [119, 73, 10],
  ])
    oakTree(x, y, h);
  // Vegetation clings to horizontal ledges and traces the stream.
  for (let i = 0; i < 280; i++) {
    const x = 11 + Math.floor(random() * 194),
      y = 27 + Math.floor(random() * 157),
      z = field(x, y);
    if (z <= 21 || (x > 122 && x < 185 && y >= 112) || (x > 50 && x < 127 && y < 97)) continue;
    const r = 2 + Math.floor(random() * 5);
    foliage(x, y, z, r, 2 + Math.floor(random() * 3));
    if (random() < 0.35) {
      const length = Math.floor(random() * 14);
      line([x, y - r, z + 1], [x - 1, y - r, z - length], bush[3], 2);
    }
  }
  for (const [x, y, z] of crowns) {
    const r = 3 + Math.floor(random() * 4);
    foliage(x, y, z, r, 2 + Math.floor(random() * 2));
    // Long strands connect foliage patches to the canyon walls.
    for (let j = -r; j < r; j += 3) {
      const h = 7 + Math.floor(random() * 17);
      for (let k = 0; k < h; k++) {
        const u = x + j + Math.round(Math.sin(j + k / 5) * 1.4);
        box(u, y - r + 1, z - k, 2, 2, 1, bush[Math.floor(random() * 3) + 1]);
        if (k % 4 === 1) box(u - 1, y - r, z - k - 1, 3, 3, 2, bush[Math.floor(random() * 2) + 3]);
      }
    }
  }
  for (let y = 18; y <= 58; y += 21)
    for (const sign of [-1, 1]) {
      const x = Math.round(trail(y) + 6 * sign),
        z = field(x, y);
      box(x - 1, y - 1, z - 1, 3, 3, 3, ash);
      box(x, y, z + 2, 1, 1, 4, ebony);
      box(x - 1, y - 1, z + 6, 3, 3, 1, slate);
      box(x - 1, y - 1, z + 7, 3, 3, 3, lamp);
      box(x - 2, y - 2, z + 10, 5, 5, 1, slate);
      box(x - 1, y - 1, z + 11, 3, 3, 1, iris);
      put(x, y, z + 12, brass);
    }
  for (let i = 0; i < 1000; i++) {
    const x = 14 + Math.floor(random() * 184),
      y = 10 + Math.floor(random() * 157),
      z = field(x, y);
    if (z < 17 || z > 40 || Math.abs(x - trail(y)) < 6 || get(x, y, z + 1)) continue;
    const h = 1 + Math.floor(random() * 2);
    box(x, y, z, 1, 1, h + 1, bush[3]);
    if (random() < 0.6) put(x, y, z + h, [petal, corn, chalk, berry][i % 4]);
  }
  return doc;
}

export const falls: Example = {
  id: "Falls",
  name: "Башня водопада",
  layer: editingLayer,
  color: 1,
  detail: { target: [111, 94, 123], zoom: 1.5, yaw: -1.43, pitch: 0.32 },
  view: { target: [109, 100, 78], zoom: 0.99, yaw: -1.735, pitch: 0.49 },
  create,
};
