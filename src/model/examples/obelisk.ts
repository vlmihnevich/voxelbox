import { kit, type Example, type Paint } from "./kit.ts";
import type { Voxel } from "../volume.ts";

const editingLayer = "Янтарные жилы";

export const obelisk: Example = {
  id: "Obelisk",
  name: "Сердце топи",
  layer: editingLayer,
  color: 1,
  detail: { target: [108, 84, 40], zoom: 1.8, yaw: -1.12, pitch: 0.88 },
  view: { target: [104, 97, 52], zoom: 1.19, yaw: -1.08, pitch: 0.645 },
  create: marsh,
};

function marsh() {
  const W = 208,
    D = 194,
    X = 104,
    Y = 97,
    level = 9;
  const { doc, next, put, box, disk, line, ink, random, oval } = kit(
    [W, D, 166],
    "Каменное ложе",
    420597,
  );
  doc.notes = ["Янтарь, сланец и мох", "Гранит и бронза", "Лес и кора", "Заводи и путник"];
  const fire = ink(0xffa63c, { type: "emit", emission: 3.4 });
  const flame = ink(0xffdc70, { type: "emit", emission: 4 });
  const ember = ink(0xff6e18, { type: "emit", emission: 1.28 });
  const glow = ink(0x80dfcc, { type: "emit", emission: 1.1 });
  const gold = ink(0xdfa24e, { type: "metal", metalness: 0.66, roughness: 0.49 });
  const ramp = (...colors: number[]) => colors.map((c) => ink(c));
  const rock = ramp(0x17202b, 0x202b36, 0x2e3940, 0x3f4c50, 0x546067, 0x7c8482);
  const moss = ramp(0x343133, 0x414337, 0x535b3c, 0x707243, 0x928344, 0xb6914a, 0xe8b158);
  const granite = ramp(0x21282d, 0x383e41, 0x51555b, 0x666969, 0x7b7b70, 0x969181, 0xb8af8f, 0xdac6a2);
  const brass = ramp(0x412c31, 0x875333, 0xb77b40, 0xffcf71);
  const bark = ramp(0x392829, 0x553833, 0x754533, 0x976041);
  const bushes = [
    ramp(0x102c31, 0x17403c, 0x246050, 0x428466, 0x70a271),
    ramp(0x1f3731, 0x2d4c38, 0x486141, 0x82a156, 0xaeb557),
    ramp(0x3e2826, 0x7d3920, 0xa95322, 0xd7792b, 0xf4b945),
    ramp(0x1c3c3e, 0x26534c, 0x2a6c65, 0x42927c, 0x82b694),
  ];
  const pools = [0x0a2533, 0x0f3640, 0x124b52, 0x176b6a, 0x2b9991, 0x58cab4, 0x9cd0a3].map((c) =>
    ink(c, { type: "blend", metalness: 0.12, specular: 0.81, roughness: 0.21 }),
  );
  const { floor, round, min, max, sin, cos, abs, hypot, PI } = Math;
  const tau = 2 * PI,
    choose = (a: number[]) => a[floor(random() * a.length)];
  function hash(x: number, y: number) {
    let h = Math.imul(x, 0x3779b1) ^ Math.imul(y, 0x1e790d);
    h = Math.imul(h ^ (h >>> 15), 0x27d4eb2d);
    return (h ^ (h >>> 13)) / 2147483648;
  }
  // Noise on broad cells sets the drainage pattern. Smaller cells vary
  // the outcrops and weathering independently of the density of the trees.
  function noise(x: number, y: number, w: number) {
    const u = floor(x / w),
      v = floor(y / w),
      dx = x / w - u,
      dy = y / w - v;
    return (
      (hash(u, v) * (1 - dx) + hash(u + 1, v) * dx) * (1 - dy) +
      (hash(u, v + 1) * (1 - dx) + hash(u + 1, v + 1) * dx) * dy
    );
  }
  const heights = new Uint8Array(W * D);
  const ground = (x: number, y: number) =>
    x < 0 || y < 0 || x >= W || y >= D ? 0 : heights[round(y) * W + round(x)];
  for (let y = 2; y < D - 2; y++)
    for (let x = 2; x < W - 2; x++) {
      const r = hypot(x - X, (y - Y) * 1.07),
        edge = noise(x + 32, y, 14) * 4.5 + 2 * noise(x, y + 8, 6);
      if (r > 97 + edge) continue;
      const center = 22 - max(0, r - 23) * 0.85 + edge;
      const shore = 6.5 + (r - 54) * 0.24 + 8 * noise(x + 130, y + 13, 18) + 3 * noise(x, y, 6);
      const ridges = max(0, y - 125) * 0.55 * max(0, 1.1 + noise(x * 0.9, y * 0.6, 11));
      const cut = 12 + min(16, 2 * (97 + edge - r));
      heights[y * W + x] = max(3, round(min(cut, max(center, shore + ridges))));
    }
  for (let y = 1; y < D - 1; y++)
    for (let x = 1; x < W - 1; x++) {
      const z = ground(x, y);
      if (!z) continue;
      const rim = min(ground(x + 1, y), ground(x - 1, y), ground(x, y - 1), ground(x, y + 1));
      const stone = round(1.7 + noise(x, y, 5));
      put(x, y, 0, rock[0]);
      for (let k = max(1, min(z - 2, rim)); k < z; k++)
        put(x, y, k, k < 4 ? rock[0] : k === z - 1 ? moss[0] : rock[stone + Number(k % 4 === 0)]);
      const grass = round(
        2.8 + 1.8 * noise(x + 19, y - 20, 17) + 1.1 * noise(x, y, 5) + 0.4 * hash(x, y),
      );
      put(x, y, z, z > level ? moss[min(6, max(0, grass))] : pools[0]);
    }
  next("Заводи и кувшинки");
  for (let y = 1; y < D - 1; y++)
    for (let x = 1; x < W - 1; x++) {
      const z = ground(x, y);
      if (!z || z > level) continue;
      const light = noise(x + 33, y, 14) + noise(x, 3 * y, 7) * 0.5;
      const color = round((level - z) * 0.35 + 2.7 + light * 1.2);
      put(x, y, level, pools[max(0, min(5, color))]);
      if (z < level - 1) put(x, y, level - 1, pools[1]);
    }
  for (let k = 0; k < 220; k++) {
    const x = round(random() * (W - 20)) + 10,
      y = round(random() * (D - 20)) + 10;
    if (ground(x, y) > level - 1 || ground(x, y) < 3) continue;
    for (let j = 0; j < 5; j++) {
      const u = round(x + random() * 7 - 3),
        v = round(y + random() * 7 - 3);
      if (ground(u, v) >= level) continue;
      disk(2, u, v, level + 1, j === 0 ? 1 : 0.7, choose(bushes[1].slice(2)));
      if (j === 1 && random() < 0.32) put(u, v, level + 2, glow);
    }
  }

  // All luminous inlays share one removable layer. The sockets and
  // fissures beneath them are cut into the unlit stone or ground.
  const energy: Voxel[] = [];
  function vein(x: number, y: number, z: number, c = fire) {
    put(x, y, z, brass[0]);
    energy.push([round(x), round(y), round(z), c]);
  }

  next("Скалы и предгорья");
  function crag(x: number, y: number, r: number, h: number) {
    const z = ground(x, y);
    if (!z) return;
    for (let i = -r; i <= r; i++)
      for (let j = -r; j <= r; j++) {
        const xx = x + i,
          yy = y + j;
        const b = ground(xx, yy);
        if (!b) continue;
        const span = 1 - hypot(i, j) / r + noise(xx, yy, 5) * 0.24;
        if (span < 0) continue;
        const end = round(z + h * min(1, span * 1.5));
        const hue = floor(2.5 + noise(xx + 15, yy, 4) * 1.5);
        box(
          xx,
          yy,
          b,
          1,
          1,
          end - b,
          (_a, _b, k) => rock[k < level + 3 ? 1 : hue + Number(k % 9 === 1)],
        );
        if (end >= b) put(xx, yy, end, noise(xx, yy, 6) > 0.05 ? moss[hue + 1] : rock[hue + 1]);
      }
  }
  for (const [x, y, r, h] of [
    [32, 135, 14, 22],
    [43, 142, 11, 32],
    [61, 155, 12, 19],
    [143, 146, 16, 21],
    [155, 142, 12, 27],
    [177, 125, 11, 18],
    [167, 78, 8, 7],
    [37, 81, 9, 13],
    [52, 64, 7, 8],
    [145, 57, 6, 9],
  ])
    crag(x, y, r, h);
  for (let k = 0; k < 85; k++) {
    const x = round(12 + random() * 184),
      y = round(12 + random() * 164);
    if (hypot(x - X, y - Y) < 44 || (x > 92 && x < 118 && y < Y)) continue;
    crag(x, y, 2 + floor(random() * 4), 3 + round(random() * 6));
  }

  next("Болотный лес");
  function pine(x: number, y: number, h: number, color: number[]) {
    const z = ground(x, y);
    if (z <= level) return;
    const drift = round(4 * random() - 2);
    line([x, y, z], [x + drift, y, z + h], bark[0], 2);
    for (let k = 0; k < 6; k++) {
      const r = (0.173 - k * 0.021) * h,
        t = 0.29 + 0.123 * k;
      const stem = x + t * drift,
        base = z + h * t;
      for (let j = 0; j < 8; j++) {
        const a = (j * tau) / 8 + k * 1.18;
        const dx = cos(a),
          dy = sin(a),
          length = r * (0.66 + random() * 0.49);
        for (let i = 0; i <= length; i++) {
          const height = round((length - i) * 0.55 + 1);
          const c = min(4, max(0, floor(k * 0.44 + (i / length) * 2)));
          const xx = stem + dx * i,
            yy = y + dy * i,
            zz = base - 0.45 * i;
          box(xx - 1, yy - 1, zz, 3, 3, height, color[c]);
          box(xx, yy, zz + height, 1, 1, 1, color[min(c + 1, 4)]);
        }
      }
    }
    box(x + drift, y, z + h - 1, 2, 2, 2, color[3]);
    put(x + drift, y, z + h + 1, color[4]);
  }
  function alder(x: number, y: number, h: number, color: number[]) {
    const z = ground(x, y);
    if (z <= level) return;
    const shift = round(random() * 6 - 3);
    line([x, y, z], [x + shift, y, z + h], bark[1], 3);
    for (let k = 0; k < 8; k++) {
      const a = k * 2.4,
        r = h * (0.19 + random() * 0.12),
        d = (8 - k) * h * 0.044;
      const u = x + shift + d * cos(a),
        v = y + d * sin(a),
        w = z + h * (0.64 + k * 0.055);
      line([x + shift * 0.5, y, z + h * 0.46], [u, v, w], bark[0], 2);
      oval(
        u,
        v,
        w,
        r,
        r * 0.94,
        r * 0.9,
        (i, j, c) =>
          color[max(0, min(4, round(1 + k * 0.32 + ((c - w) / r) * 1.6 + 0.38 * hash(i, j))))],
      );
      for (let j = 0; j < 6; j++) {
        const t = random() * tau;
        const xx = u + r * 0.78 * cos(t),
          yy = v + r * 0.78 * sin(t);
        const drop = r * (0.9 + random() * 1.65),
          shade = 1 + floor(random() * 3);
        line([xx, yy, w], [xx, yy, w - drop], color[shade]);
        if (j % 2 === 0) oval(xx, yy, w - r * 0.5, 1.8, 1.6, r * 0.63, color[shade]);
      }
    }
  }
  for (let k = 0; k < 39; k++) {
    const a = (k * tau) / 39,
      r = 74 + random() * 14;
    const x = round(X + r * cos(a)),
      y = round(Y + (r * sin(a)) / 1.07);
    const far = y > 101;
    if ((x > 83 && x < 130 && y < Y) || (y < 42 && x > 48 && x < 172)) continue;
    const h = round((far ? 21 : 11) + random() * (far ? 24 : 16));
    const tint = far && x < 80 && random() < 0.6 ? 2 : y < 98 ? 3 : floor(random() * 2);
    if (k % 3 === 0 || tint === 2) alder(x, y, h * 0.73, bushes[tint]);
    else pine(x, y, h, bushes[tint]);
  }
  for (const [x, y, h] of [
    [39, 114, 32],
    [66, 154, 39],
    [78, 162, 29],
    [87, 167, 38],
    [102, 168, 30],
    [117, 164, 39],
    [154, 135, 30],
    [172, 117, 40],
    [170, 103, 25],
    [155, 43, 18],
    [47, 51, 18],
  ]) {
    pine(x, y, h, bushes[y < 100 ? 3 : 1]);
  }
  for (let k = 0; k < 1850; k++) {
    const x = round(random() * W),
      y = round(random() * D),
      z = ground(x, y);
    if (z <= level || hypot(x - X, y - Y) <= 23) continue;
    if (k % 10 === 0) {
      const tint = choose(bushes[x < 100 && y > Y ? 2 : 0]);
      oval(x, y, z + 1, 2.6, 2.1, 1.8, tint);
    } else {
      const t = choose(moss.slice(2));
      const length = 1 + round(random() * 2);
      box(x, y, z + 1, 1, 1, k % 18 === 1 ? 3 : length, t);
      if (k % 18 === 1) put(x, y, z + 3, bushes[2][4]);
    }
  }

  // A broken paved road crosses the water on trestles. A human figure
  // and a single lantern give the monolith a scale reference.
  next("Мостки и странник");
  for (let i = 0; i < 51; i++) {
    const y = 9 + i,
      x = X + round(4 * sin(0.071 * i));
    const z = round(17 - 0.08 * i + 0.6 * cos(i * 0.16));
    const dx = i % 7 === 1 ? 1 : 0;
    box(x - 3, y, z, 8 - dx, 1, 1, bark[i % 4 === 1 ? 1 : 2]);
    for (const s of [-1, 1]) {
      box(x + 2 * s, y, z - 1, 1, 1, 1, bark[0]);
      if (i % 9 === 0) {
        box(x + 4 * s, y, 6, 1, 1, z - 1, bark[1]);
        put(x + 4 * s, y, z + 5, moss[5]);
      }
    }
  }
  for (let i = -5; i <= 5; i++)
    for (let j = 0; j < 19; j++) {
      const top = 14 + round(j * 0.82),
        rail = abs(i) === 5;
      box(X + i, 60 + j, 9, 1, 1, top - 9, granite[2]);
      box(X + i, 60 + j, top, 1, 1, rail ? 3 : 1, granite[4 + Number(hash(i, j) > 0.45)]);
      if (rail && j % 5 === 0) vein(X + i, 60 + j, top + 3, ember);
    }
  const scarlet = ink(0xe04024);
  box(106, 34, 16, 3, 2, 6, scarlet);
  box(105, 33, 17, 5, 3, 2, scarlet);
  box(106, 34, 22, 3, 3, 3, scarlet);
  box(106, 36, 22, 3, 1, 2, rock[0]);
  box(110, 35, 16, 1, 1, 10, bark[0]);
  box(110, 35, 25, 3, 1, 1, bark[0]);
  box(112, 35, 22, 1, 1, 3, flame);

  next("Первые камни");
  // Concentric retaining walls, broken at the stair. Independent rounded
  // menhirs mark the nodes of the golden veins at the edge of the island.
  for (const [r, z] of [
    [31, 23],
    [28, 25],
    [23, 27],
  ]) {
    for (let j = 0; j < 16; j++) {
      const a = (tau * j) / 16;
      if (j === 12) continue;
      const h = z + floor(random() * 3) - 1;
      for (let k = 0; k < 38; k++) {
        const t = a + (k - 19) * 0.0095;
        for (let d = 0; d < 4; d++) {
          const x = round(X + (r - d) * cos(t)),
            y = round(Y + (r - d) * sin(t)),
            b = ground(x, y);
          box(x, y, b, 1, 1, h - b, granite[2 + Number(j % 3 === 0)]);
          put(x, y, h, d === 0 ? granite[4] : granite[3]);
          if (d === 0 && (k === 15 || k === 16)) box(x, y, b, 1, 1, h - b, rock[0]);
          if (d === 0 && h > b + 3) put(x, y, h - 3, granite[1]);
          if (d === 0 && k % 13 === 0 && j % 3 === 1) oval(x, y, h, 2, 2, 1, moss[3]);
        }
      }
    }
  }
  const menhirs: [number, number][] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8 + 0.33,
      r = 45 + 4 * sin(i * 17);
    const x = round(X + r * cos(a)),
      y = round(Y + r * sin(a));
    const base = ground(x, y),
      top = max(12, base) + round(7 + random() * 17);
    menhirs.push([x, y]);
    if (i === 6 || i === 4) continue;
    for (let k = max(5, base); k < top; k++) {
      const d = k < 13 ? 6 : k < top - 3 ? 4 : 3;
      const dx = round((top - k) * 0.13 * cos(a)),
        dy = round((top - k) * 0.13 * sin(a));
      disk(2, x + dx, y + dy, k, d, k === top - 4 ? brass[1] : rock[k % 5 === 0 ? 3 : 2]);
      if (k === top - 4 || k === top - 3) {
        for (let j = 0; j < 20; j++) {
          const angle = (tau * j) / 20;
          vein(
            x + dx + (d + 0.08) * cos(angle),
            y + dy + (d + 0.08) * sin(angle),
            k,
            k === top - 4 ? ember : fire,
          );
        }
      }
    }
    oval(x, y, top, 2.6, 2, 1, moss[1]);
  }
  // Branches radiate from the menhirs like cracks in a cooling flow.
  // Follow both sides of every height change so a low view also shows
  // the glowing strand, including the vertical drops at the shore.
  for (const [i, [x, y]] of menhirs.entries()) {
    const start = Math.atan2(y - Y, x - X),
      r0 = hypot(x - X, y - Y);
    for (const branch of [0, 1]) {
      let px = x,
        py = y,
        pz = max(level, ground(x, y));
      for (let k = 1; k <= 138; k++) {
        const u = k / 138,
          t = u * 9 + i * 2.1;
        const r = r0 + (branch ? 35 : 56) * u + u * 6 * cos(2.8 * t);
        const a =
          start + u * (branch ? -0.35 : 0.28) + min(1, u * 5) * (0.12 * sin(t) + 0.038 * sin(2.2 * t));
        const xx = round(X + r * cos(a)),
          yy = round(Y + r * sin(a));
        const z = ground(xx, yy);
        if (!z) break;
        const zz = max(level, z);
        const c = branch === 1 || k % 17 < 4 ? ember : fire;
        for (let dz = min(pz, zz); dz <= max(pz, zz); dz++) {
          const cx = pz > zz ? px : xx,
            cy = pz > zz ? py : yy;
          energy.push([cx, cy, dz, c]);
        }
        if (z > level && k % 12 < 7) energy.push([xx + 1, yy, zz, ember]);
        if (!branch && k % 29 === 17) energy.push([xx, yy, zz + 2, fire]);
        px = xx;
        py = yy;
        pz = zz;
      }
    }
  }

  next("Сердце топи");
  const patina = (x: number, y: number, z: number) => {
    const u = x + y,
      k = noise(u, z, 9) + noise(u, z, 4) * 0.46;
    const course = hash(floor((u + 2 * floor(z / 6)) / 8), floor(z / 6));
    const chisel = k < -0.9 ? -1 : 0;
    if (k > 0.86 && z % 24 < 14) return moss[2 + Number(k > 1)];
    return granite[min(7, max(1, round(4.35 + 1.36 * k + 0.74 * course + 0.34 * hash(z, u) + chisel)))];
  };
  const radius = (z: number) =>
    z <= 29 ? 20 : z < 49 ? 16 : z < 72 ? 15 : z < 107 ? 14 : z < 113 ? 15 : z < 120 ? 13 : 11;
  // A hollow chamfered shaft with staggered joints and a crown split into
  // four weathered slabs. Its darker lower courses anchor it to the site.
  for (let z = 17; z <= 124; z++) {
    const a = radius(z);
    const bevel = 5;
    const ledge = z === 29 || z === 48 || z === 72 || z === 108 || z === 113;
    const crack = z === 46 || z === 70 || z === 104 || z === 116;
    for (let x = -a; x <= a; x++)
      for (let y = -a; y <= a; y++) {
        const edge = max(abs(x), abs(y), abs(x) + abs(y) - a + bevel);
        if (edge > a || (edge < a - 3 && z !== 121 && z !== 29 && !ledge)) continue;
        if (z > 118 && (abs(x) <= 1 || abs(y) <= 1)) continue;
        if (z > 121 && z > 122 + round(2 * noise(x, y, 6))) continue;
        const material = crack ? granite[0] : ledge ? granite[6] : patina(X + x, Y + y, z);
        put(X + x, Y + y, z, material);
      }
  }
  for (const sx of [-1, 1])
    for (const sy of [-1, 1]) {
      const x = X + sx * 14,
        y = Y + sy * 14;
      for (let i = 0; i < 6; i++) {
        const u = x + sx * i,
          v = y + sy * i;
        const h = 65 - i * 7 + round(2 * noise(u, v, 4));
        box(u - 2, v - 2, 20, 5, 5, h - 20, patina);
        box(u - 2, v - 2, h, 5, 5, 1, granite[6]);
        if (i % 2 === 0) box(u - 1, v - 1, h + 1, 3, 3, 1, moss[3]);
      }
    }
  // A stepped diamond rosette and a split vertical channel run down each
  // face. The central stone remains intact when the light layer is hidden.
  for (const side of [-1, 1])
    for (const along of [false, true]) {
      function facet(u: number, v: number, z: number, paint: Paint, bright = 0) {
        const x = X + (along ? u : v * side),
          y = Y + (along ? v * side : u);
        put(x, y, z, typeof paint === "number" ? paint : paint(x, y, z));
        if (bright) energy.push([round(x), round(y), round(z), bright]);
      }
      for (let z = 30; z <= 119; z++) {
        const r = radius(z),
          middle = z - 90;
        for (const s of [-1, 1]) {
          // The external ribs are offset from the block joints.
          const d = r - 5;
          for (let j = -1; j <= 1; j++) {
            const offset = d * s + j;
            for (let k = 0; k <= (z % 29 >= 4 ? 2 : 1); k++)
              facet(offset, r + k, z, j === s ? granite[2] : j === 0 ? granite[6] : patina);
          }
          if (z < 68) {
            const fork = round(max(0, 4 - abs(z - 49) * 0.45));
            const slit = (fork + 1) * s;
            facet(slit - 1, r, z, granite[1]);
            facet(slit, r, z, brass[0], z % 26 < 22 ? fire : ember);
            facet(slit + 1, r, z, granite[1]);
            if (z === 49) facet(slit + s, r, z, brass[2]);
          }
        }
        if (z >= 64 && z < 74)
          for (let u = -6; u <= 6; u++) {
            const v = abs(u);
            if (v <= z - 62) {
              facet(u, r, z, granite[1]);
              if (v === z - 64 || v === z - 67) facet(u, r + 1, z, brass[1], fire);
            }
          }
        if (abs(middle) <= 19)
          for (let u = -10; u <= 10; u++) {
            const q = abs(u) * 1.62 + abs(middle);
            if (q > 19) continue;
            if (q > 16) {
              for (let k = 1; k <= 3; k++) facet(u, r + k, z, k === 3 ? granite[6] : granite[2]);
            } else if (q > 13) facet(u, r + 1, z, brass[1], q < 15 ? fire : 0);
            else if (q > 10) facet(u, r + 1, z, granite[1]);
            else if (q < 5) {
              facet(u, r + 2, z, gold, flame);
              facet(u, r + 1, z, granite[0]);
            } else facet(u, r, z, brass[0], q <= 8 ? fire : ember);
          }
        if (z > 105 && z <= 118) {
          const v = round(min(7, (z - 105) * 0.9));
          for (const s of [-1, 1]) facet(s * v, r, z, brass[1], fire);
          if (z >= 112)
            for (let j = -2; j <= 2; j++) facet(j, r + 1, z, granite[2], j === 0 ? flame : fire);
        }
      }
    }
  // A slim aperture under the upper facets bridges the four cap stones.
  for (let i = -11; i <= 11; i++) {
    vein(X + i, Y, 119, fire);
    vein(X, Y + i, 119, fire);
    put(X + i, Y + 1, 119, brass[1]);
    put(X + 1, Y + i, 119, brass[1]);
  }
  for (const side of [-1, 1]) {
    const x = X + side * 5;
    box(x - 1, Y - 20, 24, 3, 5, 13, granite[5]);
    box(x - 2, Y - 20, 37, 5, 5, 2, granite[6]);
    line([x, Y - 19, 39], [X, Y - 19, 44], granite[6], 2);
    for (let z = 22; z <= 41; z++) vein(x, Y - 21, z, z < 36 ? ember : fire);
  }
  for (let k = -3; k <= 3; k++) {
    const h = 20 - abs(k);
    box(X + k, Y - 17, 23, 1, 2, h, rock[0]);
    for (let z = 0; z < h; z++) if (abs(k) === 3 || z === h - 1) vein(X + k, Y - 18, 23 + z);
  }
  // Tendrils suspended from the exposed ledges, like a half-ruined temple.
  for (let i = 0; i < 115; i++) {
    const z = choose([48, 72, 108, 116]);
    const a = radius(z) - 4,
      s = random() < 0.5 ? -1 : 1,
      t = random() < 0.5 ? -1 : 1;
    const x = X + s * (a + floor(4 * random()));
    const y = Y + t * (a + floor(4 * random()));
    const h = 2 + floor(random() * 10);
    box(x, y, z - h, 1, 1, h, moss[1 + floor(random() * 3)]);
    oval(x, y, z, 2, 2, 1, moss[3 + Number(i % 3 === 0)]);
  }
  next("Разбитый венец");
  // The ring has true depth and is tilted relative to the grid. Its
  // central void frames the capstone, even from a low viewing angle.
  function arc(angle: number, r: number, depth: number): [number, number, number] {
    const u = r * cos(angle),
      v = r * sin(angle);
    return [X - 11 + 0.87 * u + 0.49 * depth, Y + 20 + 0.49 * u - 0.87 * depth, 97 + v];
  }
  for (let segment = 0; segment < 16; segment++) {
    if (segment === 7 || segment === 14) continue;
    const r = 42 + Number(segment % 2 === 0) * 0.7;
    for (let k = -18; k <= 18; k++) {
      const a = ((segment + k / 41) * tau) / 16;
      for (let d = -2; d <= 2; d++)
        for (let j = -3; j <= 3; j++) {
          const [x, y, z] = arc(a, r + j, d);
          const c = abs(j) === 3 ? granite[5] : j === -2 ? rock[1] : rock[d === 2 ? 4 : 3];
          put(x, y, z, c);
          if (abs(d) === 2 && j === 0 && k % 7 !== 0) vein(x, y, z, k % 5 === 0 ? fire : ember);
        }
    }
  }
  for (let j = 0; j < 16; j++) {
    const a = (j * tau) / 16;
    if (j === 7 || j === 14) continue;
    const r = j % 4 === 0 ? 14 : j % 2 === 0 ? 7 : 3;
    line(arc(a, 42, 0), arc(a, 43 + r, 0), granite[4], 4);
    line(arc(a, 41, 2), arc(a, 43 + r, 2), gold, 1);
    line(arc(a, 42 + r, 0), arc(a, 45 + r, 0), granite[6], 2);
    for (let k = 40; k < 45 + r; k++) {
      vein(...arc(a, k, 3), k % 7 === 0 ? ember : fire);
      vein(...arc(a, k, -2), ember);
    }
  }
  next(editingLayer);
  for (const [x, y, z, c] of energy) put(x, y, z, c);
  doc.render = {
    sunYaw: -132,
    sunPitch: 36,
    sunSize: 9,
    sunPower: 1.64,
    sunColor: 0xffc380,
    skyColor: 0x9ac4e2,
    skyPower: 1.27,
    horizon: 0xffe6ca,
    groundColor: 0x40544d,
    exposure: -0.66,
    saturation: 0.94,
    contrast: 0.99,
    bloom: 0.26,
    radius: 9,
    threshold: 0.66,
    vignette: 0.25,
    fog: 0.00043,
    fogColor: 0x96bfc1,
    fogPhase: 0.19,
    denoise: 0.59,
    samples: 64,
  };
  return doc;
}
