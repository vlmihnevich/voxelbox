import { EDGE, type Canvas, type Tints } from "./world.ts";
import { clamp, coarseField, curve, hash, inset, nearest, noise, smooth } from "./noise.ts";
import { RIVER_LEVEL, strata } from "./strata.ts";

type Path = readonly (readonly [number, number])[];
// Ellipsoidal hollows cut windows, alcoves and natural arches out of the
// finished rock. A floor turns a hollow into a room.
export type Hollow = {
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
  turn?: number;
  floor?: number;
};
type Butte = { path: Path; radius: number; level: number; slope: number };

const JOINTED = 0.8;
const rock = 0,
  dunes = 1,
  painted = 2,
  salt = 3,
  oasis = 4;

const river = curve([
  [1330, -80],
  [1290, 160],
  [1130, 380],
  [1030, 600],
  [1040, 820],
  [970, 1010],
  [830, 1190],
  [700, 1330],
]);
// Tributary, height of its floor at the mouth and head, half-width, steepness.
const tributaries: { path: Path; from: number; to: number; width: number; slope: number }[] = [
  {
    path: curve([
      [1130, 380],
      [900, 300],
      [700, 410],
      [600, 440],
    ]),
    from: 40,
    to: 300,
    width: 15,
    slope: 1.9,
  },
];
export const RAILWAY = 1052;
// Clean facets cut the slab out of the desert. Everything outside is air,
// which keeps the full scene inside the tracer's existing 64 MiB atlas.
const outline = [
  [960, 0],
  [1560, 0],
  [1896, 378],
  [1896, 720],
  [1440, 1320],
  [1080, 1660],
  [750, 1660],
  [410, 1420],
  [184, 1100],
  [184, 780],
] as const;
export const pools = [{ x: 330, y: 850, radius: 62, level: 318 }] as const;

export function terrain(c: Tints) {
  const rocks = strata(c);
  const { profiles, capAt, reach, levels } = rocks;
  const [low, middle, high] = [levels[8], levels[10], levels[12]];
  const buttes: Butte[] = [
    // Towers standing in the canyon itself.
    {
      path: [
        [1345, 545],
        [1360, 580],
      ],
      radius: 22,
      level: levels[8],
      slope: 2.8,
    },
    {
      path: [
        [790, 860],
        [765, 875],
      ],
      radius: 18,
      level: levels[6],
      slope: 3,
    },
    // Cathedral mesas and thin fins on the high desert.
    {
      path: [
        [590, 1470],
        [660, 1520],
      ],
      radius: 40,
      level: rocks.height,
      slope: 1.7,
    },
    {
      path: [
        [930, 1600],
        [955, 1595],
      ],
      radius: 24,
      level: rocks.height,
      slope: 2.4,
    },
    {
      path: [
        [1500, 1060],
        [1590, 960],
      ],
      radius: 9,
      level: levels[14],
      slope: 4.5,
    },
    // A rock bridge over the first tributary.
    {
      path: [
        [690, 300],
        [715, 530],
      ],
      radius: 11,
      level: middle,
      slope: 4.5,
    },
  ].map((b) => ({ ...b, path: b.path.map(([x, y]) => [x, y] as const) }));

  const wander = (x: number, y: number) =>
    46 * noise(x / 310, y / 310, 11) + 22 * noise(x / 118, y / 118, 12) + 8 * noise(x / 47, y / 47, 13);
  const levelAt = (z: number) => capAt(Math.round(z));
  const cuts = tributaries.map((t) => ({ ...t, start: levelAt(t.from), end: levelAt(t.to) }));
  const rail = (y: number) => 1 - smooth(26, 110, Math.abs(y - RAILWAY));

  const depth = coarseField(EDGE, (x, y) => {
    const main = nearest(river, x, y);
    const broad = smooth(20, 170, main.distance);
    // The mouth opens towards the viewer. The far gorge closes in.
    const gorge = 1.12 - 0.3 * smooth(0.42, 0, main.along) + 0.35 * smooth(0.7, 0.95, main.along);
    let d = main.distance * (1 + (gorge - 1) * broad) + wander(x, y) * broad;
    for (const cut of cuts) {
      const side = nearest(cut.path, x, y);
      const floor = cut.start + (cut.end - cut.start) * side.along;
      const bend = 8 * noise(x / 60, y / 60, 21) + 14 * noise(x / 150, y / 150, 22);
      d = Math.min(d, floor + Math.max(0, side.distance + bend - cut.width) * cut.slope);
    }
    for (const pool of pools) {
      const from = Math.hypot(x - pool.x, y - pool.y) + 9 * noise(x / 50, y / 50, 23);
      d = Math.min(d, levelAt(pool.level) + Math.max(0, from - pool.radius) * 1.7);
    }
    return d;
  });
  // Four plateaus at different beds rise away from the camera.
  const [capLow, capMiddle, capHigh] = [levelAt(low), levelAt(middle), levelAt(high)];
  const plateau = coarseField(EDGE, (x, y) => {
    const u = x + 70 * noise(x / 260, y / 260, 31) + 20 * noise(x / 70, y / 70, 32),
      v = y + 70 * noise(x / 260, y / 260, 33) + 20 * noise(x / 70, y / 70, 34);
    const back = smooth(1230, 1300, v);
    const front = smooth(1360, 1420, u) * (1 - smooth(720, 790, v));
    const relief = 24 * Math.max(0, noise(x / 230, y / 230, 35) - 0.15);
    const natural = capMiddle + (capHigh - capMiddle + relief) * back - (capMiddle - capLow) * front;
    return natural + (capMiddle - natural) * rail(y);
  });
  const mesa = coarseField(EDGE, (x, y) => {
    let best = -1000;
    for (const { path, radius, level, slope } of buttes) {
      const from = nearest(path, x, y).distance;
      const v = levelAt(level) + (radius - from) * slope;
      best = Math.max(best, Math.min(v, levelAt(level) + 24));
    }
    return best;
  });
  const summit = (x: number, y: number) => {
    let best = -1000,
      level = 0;
    for (const b of buttes) {
      const v = (b.radius - nearest(b.path, x, y).distance) * b.slope + levelAt(b.level);
      if (v > best) {
        best = v;
        level = levelAt(b.level);
      }
    }
    return level;
  };
  const summits = coarseField(EDGE, summit);

  const distance = new Int16Array(EDGE * EDGE),
    tilt = new Int8Array(EDGE * EDGE),
    cover = new Uint8Array(EDGE * EDGE),
    biome = new Uint8Array(EDGE * EDGE),
    water = new Int16Array(EDGE * EDGE);

  function dune(x: number, y: number) {
    const p =
      (x * 0.82 + y * 0.57) / 124 +
      0.95 * noise(x / 170, y / 170, 41) +
      0.2 * noise(x / 52, y / 52, 42);
    const f = p - Math.floor(p);
    const wave = f < 0.72 ? f / 0.72 : (1 - f) / 0.28;
    return wave * wave * (3 - 2 * wave) * (0.62 + 0.38 * noise(x / 210, y / 210, 43));
  }
  function hills(x: number, y: number) {
    const u = x + 26 * noise(x / 85, y / 85, 51);
    const ridge = 1 - Math.abs(noise(u / 128, y / 150, 52));
    const gully = Math.abs(noise(u / 23, y / 31, 53));
    return Math.max(0, 118 * ridge * ridge - 15 * gully - 14);
  }

  const within = coarseField(EDGE, (x, y) => inset(outline, x, y));
  for (let y = 0, at = 0; y < EDGE; y++)
    for (let x = 0; x < EDGE; x++, at++) {
      // Rock breaks along vertical joints eight cells apart. The joints
      // coincide with storage blocks, so a tall wall occupies one file of
      // them, while fine erosion chips the faces between the joints.
      const bx = (x & ~7) + 4,
        by = (y & ~7) + 4;
      if (within(bx, by) <= 0) {
        distance[at] = -1;
        continue;
      }
      const base = depth(x, y);
      const rough = smooth(46, 100, base);
      const joint = hash(x >> 3, y >> 3, 63) + 0.8 * hash(x >> 4, y >> 4, 62) - 0.9;
      const erosion =
        rough * (9 * noise(bx / 33, by / 33, 64) + 4.5 * joint + 1.6 * noise(x / 5, y / 5, 65));
      const cap = plateau(x, y);
      const face = base + (depth(bx, by) - base) * JOINTED * rough + erosion;
      const stack = mesa(x, y);
      const tower = stack + (mesa(bx, by) - stack) * JOINTED + erosion * 0.8;
      const top = Math.min(tower, summits(x, y));
      const flat = Math.min(face, cap);
      const d = Math.max(flat, top);
      distance[at] = clamp(Math.round(d), 0, reach);
      const calm = 1 - rail(y);
      const nearPool = pools.reduce(
        (n, p) => Math.min(n, smooth(p.radius - 20, p.radius + 160, Math.hypot(x - p.x, y - p.y))),
        1,
      );
      tilt[at] = Math.round(
        smooth(55, 150, base) *
          calm *
          nearPool *
          (3.4 * noise(x / 540, y / 540, 71) + 1.6 * noise(x / 190, y / 190, 72)),
      );
      if (base < 46) water[at] = RIVER_LEVEL;
      for (const p of pools) {
        const from = Math.hypot(x - p.x, y - p.y);
        if (from < p.radius + 30) {
          const shore = p.radius - 24 + 9 * noise(x / 21, y / 21, 73);
          if (from < shore) water[at] = p.level + 6;
          else if (d <= levelAt(p.level) + 6) biome[at] = oasis;
        }
      }
      // Loose material only settles on flat ground behind the rim.
      const inland = smooth(2, 60, face - cap) * smooth(4, 34, cap - top);
      if (inland <= 0 || top > cap) continue;
      const open = inland * calm;
      const field = smooth(1.05, 0.72, Math.hypot((x - 380) / 360, (y - 1060) / 420));
      const stripes = smooth(1.08, 0.7, Math.hypot((x - 1300) / 290, (y - 1270) / 215));
      const flats = smooth(1.1, 0.9, Math.hypot((x - 1750) / 420, (y - 330) / 380));
      const drift = 3 + 2 * (1 + noise(x / 74, y / 74, 74)) * (1 - flats);
      const h = open * (drift + 38 * field * dune(x, y) + stripes * hills(x, y));
      cover[at] = clamp(Math.round(Math.max(2, h)), 0, 250);
      biome[at] = stripes * hills(x, y) > 9 && open > 0.2 ? painted : flats > 0.5 ? salt : dunes;
    }

  const bins = new Map<number, Hollow[]>();
  function carve(hollow: Hollow) {
    const r = Math.max(hollow.rx, hollow.ry) * 1.1;
    for (let j = (hollow.y - r) >> 6; j <= (hollow.y + r) >> 6; j++)
      for (let i = (hollow.x - r) >> 6; i <= (hollow.x + r) >> 6; i++) {
        const key = i + 64 * j;
        const list = bins.get(key);
        if (list) list.push(hollow);
        else bins.set(key, [hollow]);
      }
  }

  // Write half-open solid spans to a reusable buffer; return their length.
  function spans(x: number, y: number, out: Int16Array) {
    const at = y * EDGE + x;
    if (distance[at] < 0) return 0;
    const source = profiles[distance[at]],
      shift = tilt[at];
    let n = source.length;
    for (let i = 0; i < n; i++) out[i] = source[i] ? source[i] + shift : 0;
    out[n - 1] += cover[at];
    for (const h of bins.get((x >> 6) + 64 * (y >> 6)) ?? []) {
      const cos = Math.cos(h.turn ?? 0),
        sin = Math.sin(h.turn ?? 0);
      const dx = x - h.x,
        dy = y - h.y;
      const q =
        1 -
        ((dx * cos + dy * sin) / h.rx) ** 2 -
        ((dy * cos - dx * sin) / h.ry) ** 2 +
        0.09 * noise(x / 13, y / 13, 81);
      if (q <= 0) continue;
      const half = h.rz * Math.sqrt(q);
      const from = Math.round(Math.max(h.floor ?? -1, h.z - half)),
        to = Math.round(h.z + half);
      for (let i = 0; i < n; i += 2) {
        const a = out[i],
          b = out[i + 1];
        if (b <= from || a >= to) continue;
        if (a < from && b > to) {
          out.copyWithin(i + 2, i, n);
          n += 2;
          out[i + 1] = from;
          out[i + 2] = to;
          i += 2;
        } else if (a < from) out[i + 1] = from;
        else if (b > to) out[i] = to;
        else {
          out.copyWithin(i, i + 2, n);
          n -= 2;
          i -= 2;
        }
      }
    }
    if (water[at] > out[n - 1]) out[n - 1] = water[at];
    return n;
  }

  const buffer = new Int16Array(64);
  const inside = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < EDGE && y < EDGE && distance[y * EDGE + x] >= 0;
  function solid(x: number, y: number, z: number) {
    x = Math.round(x);
    y = Math.round(y);
    if (!inside(x, y)) return false;
    const n = spans(x, y, buffer);
    for (let i = 0; i < n; i += 2) if (z >= buffer[i] && z < buffer[i + 1]) return true;
    return false;
  }
  // The first free cell above the ground, or above a ledge below a roof.
  function ground(x: number, y: number, below = 2000) {
    x = Math.round(x);
    y = Math.round(y);
    if (!inside(x, y)) return -1;
    const n = spans(x, y, buffer);
    let top = 0;
    for (let i = 0; i < n; i += 2) if (buffer[i + 1] <= below) top = buffer[i + 1];
    return top;
  }
  const wet = (x: number, y: number) =>
    !inside(Math.round(x), Math.round(y)) || water[Math.round(y) * EDGE + Math.round(x)] > 0;
  const kind = (x: number, y: number) => biome[Math.round(y) * EDGE + Math.round(x)];
  // Walk out from open air until the rock face at the requested height.
  function wall(x: number, y: number, dx: number, dy: number, z: number) {
    const n = Math.hypot(dx, dy);
    for (let i = 0; i < 700; i++) {
      const u = x + (dx / n) * i,
        v = y + (dy / n) * i;
      if (!inside(Math.round(u), Math.round(v))) break;
      if (solid(u, v, z)) return { x: Math.round(u), y: Math.round(v) };
    }
    throw new Error("No canyon wall at this height.");
  }

  function sand(x: number, y: number, z: number) {
    const mix =
      1.5 * noise(x / 420, y / 420, 91) +
      0.62 * noise(x / 90, y / 90, 92) +
      0.55 * (hash(x >> 1, y >> 1, 93) - 0.5) +
      0.3 * (hash(x, y, 94) - 0.5);
    const zone = clamp(Math.floor((mix + 1.45) * 2.45), 0, 6);
    const ripple = Math.sin((x * 0.8 + y * 0.5) / 2.3 + 3.4 * noise(x / 27, y / 27, 95));
    const grain = hash(x, y, 96 + (z & 3));
    const tone = 1.55 + 0.85 * ripple + (grain < 0.12 ? -1.2 : grain > 0.9 ? 1.3 : 0);
    return c.sands[zone][clamp(Math.round(tone), 0, 3)];
  }

  function surface(x: number, y: number, z: number, kindOf: number, roof: boolean) {
    if (kindOf === painted) {
      const skew = 0.2 * x - 0.13 * y + 17 * noise(x / 95, y / 95, 97) + 1.6 * hash(x >> 1, y >> 1, 98);
      const band = Math.floor((z + skew + 400) / 8.5);
      const grain = hash(x, y, z);
      return c.rainbow[(band + Number(grain > 0.93)) % 10];
    }
    if (kindOf === salt) {
      // Nearest and second-nearest seeds outline drying polygons.
      const u = x / 27,
        v = y / 27;
      let first = 9,
        second = 9;
      for (let j = Math.floor(v) - 1; j <= Math.floor(v) + 1; j++)
        for (let i = Math.floor(u) - 1; i <= Math.floor(u) + 1; i++) {
          const d = Math.hypot(i + hash(i, j, 99) - u, j + hash(i, j, 100) - v);
          if (d < first) {
            second = first;
            first = d;
          } else if (d < second) second = d;
        }
      const blend = noise(x / 80, y / 80, 101) + 0.7 * (hash(x >> 1, y >> 1, 102) - 0.5);
      if (blend < -0.28) return sand(x, y, z);
      if (second - first < 0.075) return c.salt[2];
      return c.salt[Number(hash(x >> 1, y, 103) > 0.3)];
    }
    if (kindOf === oasis && roof)
      return c.green[clamp(Math.floor(2.4 + 1.6 * noise(x / 9, y / 9, 104) + hash(x, y, 105)), 0, 4)];
    return sand(x, y, z);
  }

  function paint(out: Canvas) {
    const rows = [0, 1, 2].map(() => ({
      spans: new Int16Array(EDGE * 24),
      count: new Uint8Array(EDGE),
    }));
    function load(row: (typeof rows)[number], y: number) {
      if (y < 0 || y >= EDGE) {
        row.count.fill(0);
        return;
      }
      for (let x = 0; x < EDGE; x++) {
        const n = spans(x, y, buffer);
        if (n > 24) throw new RangeError("The canyon wall outline is too complex.");
        for (let i = 0; i < n; i++) row.spans[x * 24 + i] = buffer[i];
        row.count[x] = n;
      }
    }
    let [previous, row, next] = rows;
    load(previous, -1);
    load(row, 0);
    const span = new Uint8Array(1100);
    for (let y = 0; y < EDGE; y++) {
      load(next, y + 1);
      for (let x = 0; x < EDGE; x++) {
        const at = y * EDGE + x,
          first = x * 24,
          n = row.count[x];
        if (!n) continue;
        const shift = tilt[at],
          liquid = water[at],
          crown = row.spans[first + n - 1],
          loose = crown - cover[at];
        const bed = liquid ? profiles[distance[at]][1] + shift : 9999;
        let streak = 9;
        function color(z: number, roof: boolean) {
          if (liquid && z >= Math.min(bed, liquid - 2)) {
            if (liquid !== RIVER_LEVEL)
              return c.pool[clamp(Math.floor(1.4 + noise(x / 17, y / 17, 111)), 0, 2)];
            const flow = noise(x / 11, y / 26, 112) + 0.6 * noise(x / 4, y / 9, 113);
            const rapid = noise(x / 90, y / 90, 114) > 0.25;
            if (rapid && flow > 0.55) return c.foam;
            return c.river[
              clamp(
                Math.floor(4.2 - distance[at] / 14 + flow * 0.9 - 2.4 * Number(distance[at] < 18)),
                0,
                4,
              )
            ];
          }
          if (cover[at] && z >= loose) return surface(x, y, z, biome[at], roof);
          const level = clamp(z - shift, 0, rocks.height - 1);
          if (level < 36) {
            if (level < RIVER_LEVEL - 6) return c.schist[rocks.lamina[level]];
            return roof && distance[at] > 50 && noise(x / 22, y / 22, 115) > 0.1
              ? c.sage[Math.floor(hash(x >> 1, y >> 1, 116) * 2.99)]
              : c.gravel[Math.floor(hash(x >> 1, y >> 1, z >> 1) * 2.99)];
          }
          if (roof && biome[at] === oasis) return surface(x, y, z, oasis, true);
          const layer = rocks.bedAt[level];
          const [, , type, tones] = rocks.beds[layer];
          // Windblown sand collects on every exposed tread.
          if (
            roof &&
            type === "slope" &&
            hash(x >> 1, y >> 1, 117) < 0.42 + 0.4 * noise(x / 31, y / 31, 118)
          )
            return sand(x, y, z);
          if (type === "cliff") {
            if (streak === 9)
              streak = 0.62 * noise(x / 10, y / 10, 119) + 0.38 * noise(x / 3.7, y / 3.7, 120);
            const down =
              (rocks.levels[layer + 1] - level) / (rocks.levels[layer + 1] - rocks.levels[layer]);
            if (streak > 0.12 + down * 0.62)
              return c.varnish[streak > 0.4 + down * 0.6 ? 0 : 1 + (level & 1)];
          }
          const grain = hash(x >> 1, y >> 1, z);
          // Clusters of pale quartz stand out in the warm sandstone.
          if (
            hash(x >> 5, y >> 5, 121 + (level >> 5)) > 0.93 &&
            hash(x >> 2, y >> 2, 122 + (level >> 2)) > 0.62
          )
            return c.white[2 + (z & 1)];
          const tone =
            rocks.lamina[level] +
            Number(roof) +
            (grain < 0.05 ? -1 : grain > 0.94 ? 1 : 0) +
            Number(noise(x / 60, y / 60, layer) > 0.45);
          return tones[clamp(tone, 0, 3)];
        }
        // Compare spans with the four neighbours. Only faces touching air
        // are stored. The inside of the massif stays empty.
        const sides: [Int16Array, number, number][] = [
          [row.spans, x ? (x - 1) * 24 : 0, x ? row.count[x - 1] : 0],
          [row.spans, (x + 1) * 24, x + 1 < EDGE ? row.count[x + 1] : 0],
          [previous.spans, first, previous.count[x]],
          [next.spans, first, next.count[x]],
        ];
        for (let i = 0; i < n; i += 2) {
          const a = row.spans[first + i],
            b = row.spans[first + i + 1];
          if (b <= a) continue;
          span.fill(0, a, b);
          span[b - 1] = 2;
          if (a > 0) span[a] |= 1;
          for (const [other, from, count] of sides) {
            let z = a;
            for (let k = 0; k < count && z < b; k += 2) {
              const p = other[from + k],
                q = other[from + k + 1];
              if (q <= z) continue;
              for (; z < Math.min(p, b); z++) span[z] |= 1;
              z = Math.max(z, q);
            }
            for (; z < b; z++) span[z] |= 1;
          }
          for (let z = a; z < b; z++) if (span[z]) out.put(x, y, z, color(z, (span[z] & 2) > 0));
        }
      }
      [previous, row, next] = [row, next, previous];
    }
  }
  return {
    paint,
    carve,
    solid,
    inside,
    ground,
    wet,
    kind,
    wall,
    levels,
    low,
    middle,
    high,
    river,
    sand,
    pools,
    railway: RAILWAY,
  };
}
export type Terrain = ReturnType<typeof terrain>;
export const ground = { rock, dunes, painted, salt, oasis };
