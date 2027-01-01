import { hash } from "./noise.ts";
import type { Terrain } from "./terrain.ts";
import { EDGE, tau, type Desert, type Part, type Sculpt, type Tints } from "./world.ts";

const clay = (c: Tints, seed: number) => (x: number, y: number, z: number) => {
  const chip = hash((x + z) >> 2, y >> 2, seed + (z >> 2));
  return z % 11 === 0 ? c.adobe[0] : c.adobe[chip < 0.2 ? 1 : chip > 0.88 ? 3 : 2];
};

function pot({ disk }: Sculpt, c: Tints, x: number, y: number, z: number, r: number) {
  const h = Math.round(r * 2.3);
  for (let k = 0; k < h; k++) {
    const t = k / (h - 1);
    const w =
      t > 0.88 ? r * 0.75 : t > 0.76 ? r * 0.55 : r * (0.55 + 0.45 * Math.sin(t * 1.25 * Math.PI));
    disk(
      2,
      x,
      y,
      z + k,
      w,
      k === Math.round(h * 0.55) ? c.adobe[3] : c.redwall[k % 3 ? 1 : 2],
      k > 1 ? w - 2 : 0,
    );
  }
}
function flower(
  { box, put }: Sculpt,
  c: Tints,
  x: number,
  y: number,
  z: number,
  h: number,
  tint: number,
) {
  box(x, y, z, 1, 1, h, c.green[3]);
  for (const [i, j] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ])
    put(x + i, y + j, z + h, tint);
  put(x, y, z + h, c.bloom[1]);
  put(x + 1, y, z + (h >> 1), c.green[4]);
}

// Dwellings face negative Y. Their backs reach into the cliff.
function dwelling(floors: number, seed: number) {
  return (s: Sculpt, c: Tints) => {
    const { box, put } = s;
    const wall = clay(c, seed);
    let w = 76,
      d = 58,
      z = 0;
    for (let f = 0; f < floors; f++) {
      const h = 30 - f * 2,
        x = 4 + (f ? Math.floor(hash(f, seed) * (76 - w)) : 0),
        y = 78 - d;
      box(x, y, z, w, d, h, wall);
      box(x + 3, y + 3, z + 1, w - 6, d - 3, h - 3, 0);
      box(x - 1, y - 1, z + h, w + 2, d + 1, 2, c.adobe[3]);
      for (let k = x + 4; k < x + w - 3; k += 7) box(k, y - 4, z + h - 5, 2, 5, 2, c.timber[1]);
      const door = x + 10 + Math.floor(hash(f, seed, 2) * (w - 34));
      box(door, y - 1, z, 13, 5, 21, c.adobe[1]);
      box(door + 2, y - 1, z, 9, 5, 18, c.dark);
      box(door + 4, y + 3, z + 13, 4, 1, 3, c.lamp);
      for (let k = x + 5; k < x + w - 9; k += 15) {
        if (Math.abs(k - door - 4) < 13) continue;
        box(k, y - 1, z + 11, 8, 4, 9, c.timber[2]);
        box(k + 1, y - 1, z + 12, 6, 4, 7, hash(k, f, seed) < 0.55 ? c.lamp : c.dark);
        box(k - 1, y - 3, z + 9, 10, 3, 2, c.adobe[3]);
        for (let b = 0; b < 10; b += 2) put(k - 1 + b, y - 3, z + 11, c.bloom[b % 4 ? 0 : 1]);
      }
      if (f + 1 < floors) {
        // Outside steps connect every terrace with the one below it.
        const side = f % 2 ? x + 2 : x + w - 10;
        for (let k = 0; k < h; k += 3)
          box(side, y - 14 + (k >> 1), z + k, 9, 14 - (k >> 1), 3, c.adobe[2 + ((k / 3) & 1)]);
        pot(s, c, x + (f % 2 ? w - 12 : 12), y + 8, z + h + 2, 5);
      }
      z += h + 2;
      d -= 13;
      w -= 14;
    }
    pot(s, c, 12, 11, 0, 7);
    pot(s, c, 25, 7, 0, 4);
    for (let i = 0; i < 9; i++)
      flower(
        s,
        c,
        34 + ((i * 5) % 38),
        4 + ((i * 3) % 9),
        0,
        5 + (i % 4),
        i % 2 ? c.cloth[0] : c.cloth[1],
      );
  };
}

// The colossus was carved from one bed and has weathered to rough bands.
function colossus({ box, oval, disk, doc }: Sculpt, c: Tints) {
  const stone = (x: number, y: number, z: number) => {
    const band =
      hash(z >> 1, 71) < 0.24 ? 0 : 1 + Math.floor(hash(x >> 2, y >> 2, 72 + (z >> 2)) * 2.3);
    return c.adobe[Math.min(3, band)];
  };
  box(10, 14, 0, 108, 98, 14, stone);
  box(16, 20, 14, 96, 88, 8, stone);
  oval(64, 70, 62, 42, 34, 50, stone);
  for (const s of [-1, 1]) {
    oval(64 + s * 30, 40, 34, 20, 30, 16, stone);
    oval(64 + s * 42, 62, 76, 14, 17, 32, stone);
    oval(64 + s * 37, 36, 72, 11, 20, 11, stone);
    box(64 + s * 34 - 8, 16, 66, 16, 9, 34, stone);
    for (let k = -8; k < 8; k += 4) box(64 + s * 34 + k, 15, 92, 3, 8, 14, stone);
    box(64 + s * 30 - 11, 8, 20, 22, 18, 9, stone);
  }
  oval(64, 62, 128, 33, 31, 33, stone);
  for (let i = 0; i < 26; i++) {
    const a = (tau * i) / 13;
    oval(64 + 28 * Math.cos(a), 62 + 25 * Math.sin(a), i < 13 ? 148 : 156, 8, 8, 8, stone);
  }
  for (let r = 20; r > 4; r -= 5) disk(2, 64, 62, 164 - (r >> 2), r, c.adobe[r % 2 ? 0 : 3], r - 3);
  box(42, 30, 136, 44, 9, 5, stone);
  for (const s of [-1, 1]) {
    disk(1, 64 + s * 14, 31, 127, 9, c.adobe[3], 6);
    disk(1, 64 + s * 14, 32, 127, 6, c.dark);
    disk(1, 64 + s * 14, 31, 127, 3, c.copper);
    oval(64 + s * 34, 60, 124, 6, 9, 14, stone);
  }
  oval(64, 30, 118, 6, 7, 9, stone);
  box(48, 29, 103, 32, 6, 8, c.dark);
  for (let x = 49; x < 79; x += 6) box(x, 28, 105, 5, 5, 6, c.bone[1]);
  for (let x = 40; x < 90; x += 10) box(x, 35, 72 - Math.abs(x - 64) / 4, 6, 5, 6, c.copper);
  // The core is empty. Keep three cells of stone everywhere.
  const volume = doc.layers[0].volume;
  const solid = volume.clone();
  solid.forEach((x, y, z) => {
    for (const [i, j, k] of [
      [3, 0, 0],
      [-3, 0, 0],
      [0, 3, 0],
      [0, -3, 0],
      [0, 0, 3],
      [0, 0, -3],
    ])
      if (!solid.get(x + i, y + j, z + k)) return;
    volume.set(x, y, z, 0);
  });
}

// Bonnet faces negative Y.
function jeep({ box, disk, line }: Sculpt, c: Tints) {
  const body = c.olive;
  box(9, 8, 9, 22, 52, 3, c.iron);
  box(8, 9, 12, 24, 20, 8, body[1]);
  box(9, 9, 20, 22, 20, 2, body[2]);
  box(8, 29, 12, 24, 30, 9, body[1]);
  box(8, 33, 13, 24, 14, 6, c.adobe[2]);
  box(11, 30, 14, 18, 27, 8, c.dark);
  for (const x of [12, 22])
    for (const y of [36, 48]) {
      box(x, y, 14, 7, 7, 4, c.bone[1]);
      box(x, y + 6, 17, 7, 2, 8, c.bone[0]);
    }
  for (const x of [8, 31]) {
    line([x, 29, 20], [x, 33, 33], c.iron, 2);
    line([x, 57, 20], [x, 56, 33], c.iron, 2);
    line([x, 33, 33], [x, 56, 33], c.iron, 2);
    line([x, 45, 20], [x, 45, 33], c.iron, 2);
  }
  for (const y of [33, 45, 56]) line([8, y, 33], [31, y, 33], c.iron, 2);
  box(10, 30, 23, 20, 1, 8, c.steel);
  box(9, 8, 13, 22, 1, 7, body[0]);
  for (let x = 13; x < 27; x += 2) box(x, 7, 13, 1, 1, 6, c.dark);
  for (const x of [9, 28]) box(x, 7, 15, 3, 1, 3, c.lamp);
  box(6, 4, 9, 28, 3, 4, c.iron);
  box(15, 58, 14, 10, 5, 10, c.rubber);
  for (const x of [5, 6, 7, 8, 9, 30, 31, 32, 33, 34])
    for (const y of [17, 49]) {
      disk(0, x, y, 8, 8, (_, j, k) => ((j + k) % 3 ? c.rubber : c.iron), 4);
      disk(0, x, y, 8, 4, c.steel);
      disk(0, x, y, 8, 1, c.cloth[1]);
    }
  for (const x of [4, 30]) for (const y of [17, 49]) box(x, y - 9, 17, 6, 18, 2, c.iron);
}

function camel({ box, oval, line }: Sculpt, c: Tints) {
  const coat = (x: number, y: number, z: number) => c.straw[hash(x >> 1, y >> 1, z) > 0.7 ? 1 : 0];
  oval(10, 20, 19, 5, 11, 5, coat);
  oval(10, 20, 25, 3, 5, 4, coat);
  for (const x of [7, 12]) for (const y of [12, 27]) box(x, y, 0, 2, 3, 17, coat);
  line([10, 9, 20], [10, 4, 30], coat, 3);
  box(8, 0, 29, 4, 6, 4, coat);
  box(5, 15, 23, 11, 10, 3, c.cloth[0]);
  for (const x of [3, 15]) box(x, 16, 15, 3, 8, 9, c.cloth[x === 3 ? 2 : 3]);
  oval(10, 20, 33, 3, 3, 5, c.cloth[6]);
  box(8, 18, 37, 4, 4, 4, c.cloth[4]);
}

function tent({ box, line }: Sculpt, c: Tints) {
  for (let z = 0; z < 28; z++) {
    const w = Math.round((28 - z) * 0.8) + 1;
    for (const s of [-1, 1]) box(24 + s * w - 1, 6, z, 2, 36, 1, c.cloth[(z >> 2) & 1 ? 6 : 1]);
    box(24 - w, 41, z, 2 * w, 1, 1, c.cloth[6]);
  }
  line([24, 5, 0], [24, 5, 31], c.timber[1], 2);
  box(18, 20, 0, 12, 14, 3, c.cloth[4]);
  box(23, 12, 10, 3, 3, 3, c.lamp);
}

function serpent({ line, oval, box }: Sculpt, c: Tints) {
  for (let i = 0; i < 150; i++) {
    const t = i / 150,
      x = 20 + 208 * t,
      y = 48 + 20 * Math.sin(t * 5),
      z = 7 + 13 * Math.sin(t * Math.PI);
    box(x, y - 2, z, 2, 5, 4, c.bone[i % 7 ? 1 : 2]);
    if (i % 7 || i < 24 || i > 142) continue;
    const r = 28 * Math.sin(Math.min(1, t * 1.15) * Math.PI) ** 0.7;
    for (const s of [-1, 1])
      for (let a = 0; a < 2.3; a += 0.03)
        box(
          x,
          y + s * r * Math.sin(a),
          z + 3 + r * 0.8 * (Math.cos(a) - 0.1 * a) * 1.1 - r * 0.6,
          2,
          2,
          2,
          c.bone[a > 1.6 ? 0 : 2],
        );
  }
  oval(19, 49, 14, 17, 13, 11, c.bone[1]);
  box(0, 38, 0, 18, 22, 7, c.bone[0]);
  for (const y of [39, 57]) {
    oval(17, y, 19, 5, 4, 4, c.dark);
    for (let x = 1; x < 16; x += 4) line([x, y, 6], [x, y, 11], c.bone[2], 2);
  }
}

function crystals({ line }: Sculpt, c: Tints) {
  for (let i = 0; i < 13; i++) {
    const a = tau * hash(i, 81),
      r = 14 * hash(i, 82),
      h = 14 + 28 * hash(i, 83);
    const x = 20 + r * Math.cos(a),
      y = 20 + r * Math.sin(a);
    line(
      [20 + (x - 20) * 0.4, 20 + (y - 20) * 0.4, 0],
      [x, y, h],
      i % 4 ? c.geode[i % 3] : c.crystal[i % 3],
      3 + (i % 3),
    );
  }
}

function engine({ box, disk, oval }: Sculpt, c: Tints) {
  box(2, 5, 6, 58, 14, 3, c.iron);
  for (let x = 4; x < 40; x++)
    disk(0, x, 12, 16, 7, x % 9 === 0 ? c.brass : c.copper, x > 5 && x < 39 ? 5 : 0);
  box(40, 3, 9, 19, 18, 17, c.cloth[0]);
  box(38, 2, 26, 23, 20, 2, c.iron);
  for (const y of [3, 20]) box(45, y, 16, 9, 1, 7, c.lamp);
  box(10, 10, 22, 5, 5, 10, c.iron);
  box(8, 8, 31, 9, 9, 3, c.brass);
  oval(28, 12, 24, 4, 4, 5, c.brass);
  box(1, 10, 18, 2, 5, 5, c.lamp);
  for (const x of [10, 23, 36, 51]) for (const y of [4, 20]) disk(1, x, y, 6, 6, c.cloth[0], 3);
}
const wagon =
  (tint: number) =>
  ({ box, disk }: Sculpt, c: Tints) => {
    box(1, 3, 7, 54, 18, 3, c.iron);
    box(2, 3, 10, 52, 18, 16, c.cloth[tint]);
    box(1, 2, 26, 54, 20, 2, c.bone[1]);
    box(4, 5, 28, 48, 14, 2, c.timber[1]);
    for (let x = 6; x < 50; x += 9) for (const y of [2, 20]) box(x, y, 15, 6, 2, 7, c.lamp);
    for (const x of [10, 45]) for (const y of [4, 20]) disk(1, x, y, 6, 5, c.steel, 2);
  };

export function people(world: Desert, land: Terrain) {
  const { part, group, canvas, c } = world;

  // Trestle, sleepers and rails. Posts follow the ground, whatever its depth.
  const rail = land.railway;
  const line = canvas("railway", "Эстакада", "Железная дорога");
  const deck = land.middle + 3;
  for (let x = 0; x < EDGE; x++) {
    if (!land.inside(x, rail - 10) || !land.inside(x, rail + 10)) continue;
    if (x % 5 < 2) line.box(x, rail - 9, deck, 1, 19, 2, c.timber[1]);
    for (const y of [-6, 5]) line.box(x, rail + y, deck + 2, 1, 2, 2, c.steel);
    const g = land.ground(x, rail);
    if (deck - g <= 3) continue;
    for (const y of [-8, 6]) line.box(x, rail + y, deck - 4, 1, 3, 4, c.timber[2]);
    if (x % 40 === 0)
      for (const s of [-1, 1]) {
        const spread = (z: number) => rail + s * (7 + (deck - z) * 0.05);
        const foot = Math.min(land.ground(x, spread(g)), g);
        for (let z = foot; z < deck; z++)
          line.box(x, Math.round(spread(z)) - 1, z, 3, 3, 1, c.timber[z % 7 ? 1 : 0]);
        for (let z = foot + 24; z < deck - 12; z += 24) {
          if (s > 0)
            line.line(
              [x + 1, spread(z), z],
              [x + 1, 2 * rail - spread(z + 22), z + 22],
              c.timber[2],
              2,
            );
          if (z % 72 < 24) line.box(x, rail - 8, z, 2, 17, 2, c.iron);
        }
      }
    if (x % 20 === 10)
      line.line([x - 10, rail - 8, deck - 18], [x + 10, rail - 8, deck - 3], c.timber[1], 2);
  }
  line.finish();
  const train = group("train", "Медный экспресс", "Железная дорога");
  train(part("engine", "Паровоз", [62, 25, 36], engine), 900, rail, deck + 4);
  const cars = [2, 0, 4].map((n, i) => part("wagon-" + i, "Вагон " + (i + 1), [56, 25, 30], wagon(n)));
  for (const [i, car] of cars.entries()) train(car, 962 + i * 60, rail, deck + 4);

  // Search along the banks for benches deep enough for a terraced house.
  const homes = [
    part("home-low", "Одноэтажное жилище", [84, 80, 44], dwelling(1, 3)),
    part("home-two", "Жилище с террасой", [84, 80, 76], dwelling(2, 5)),
    part("home-three", "Трёхъярусное жилище", [84, 80, 104], dwelling(3, 9)),
  ];
  const village = group("village", "Скальный город", "Жилища в скалах");
  const sites: { x: number; y: number }[] = [];
  function settle(x: number, y: number, dx: number, dy: number, bed: number, model: Part) {
    const z = land.levels[bed] + 8;
    let hit: { x: number; y: number };
    try {
      hit = land.wall(x, y, dx, dy, z);
    } catch {
      return;
    }
    if (sites.some((s) => Math.hypot(s.x - hit.x, s.y - hit.y) < 78)) return;
    // Stand on the tread just in front of the face and reach into the rock.
    const u = hit.x - dx * 14,
      v = hit.y - dy * 14;
    const floor = land.ground(u, v, z + 3);
    if (floor < z - 26 || land.wet(u, v)) return;
    sites.push(hit);
    const turn = dy > 0 ? 0 : dx < 0 ? 1 : dy < 0 ? 2 : 3;
    village(model, hit.x + dx * 14, hit.y + dy * 14, floor, turn);
  }
  for (const [y, bed, n] of [
    [230, 3, 1],
    [560, 5, 2],
    [660, 3, 1],
    [740, 5, 2],
    [780, 3, 0],
    [880, 5, 1],
    [900, 7, 0],
    [1130, 5, 1],
    [1180, 3, 2],
  ]) {
    const at = land.river.reduce((a, b) => (Math.abs(b[1] - y) < Math.abs(a[1] - y) ? b : a));
    settle(at[0], y, -1, 0, bed, homes[n]);
  }
  for (const [x, bed, n] of [
    [690, 3, 2],
    [760, 5, 1],
    [640, 5, 0],
  ])
    settle(x, 1300, 0, 1, bed, homes[n]);

  const finds = group("finds", "Колосс и находки", "Колосс и находки");
  const giant = part("colossus", "Каменный колосс", [128, 128, 176], colossus);
  finds(giant, 900, 1450, land.ground(900, 1450) - 6, 0);
  const bones = part("serpent", "Скелет песчаного змея", [240, 104, 48], serpent);
  finds(bones, 1700, 700, land.ground(1700, 700) - 5, 1);
  const cluster = part("crystals", "Аметистовая друза", [42, 42, 46], crystals);
  for (const [x, y] of [
    [1400, 1090],
    [1420, 1010],
    [470, 1370],
    [1210, 330],
    [770, 1400],
  ])
    finds(cluster, x, y, land.ground(x, y) - 3, (x >> 2) % 4);

  const camp = group("camp", "Экспедиция", "Караван и экспедиция");
  const car = part("jeep", "Экспедиционный джип", [40, 66, 38], jeep);
  const shelter = part("tent", "Полосатый шатёр", [50, 46, 34], tent);
  const beast = part("camel", "Верблюд", [22, 36, 44], camel);
  for (const [x, y, turn] of [
    [1650, 320, 0],
    [1610, 850, 3],
  ])
    camp(car, x, y, land.ground(x, y), turn);
  for (const [x, y, turn] of [
    [1710, 400, 0],
    [1630, 410, 1],
    [1650, 790, 0],
  ])
    camp(shelter, x, y, land.ground(x, y) - 1, turn);
  for (let i = 0; i < 9; i++) {
    const x = 330 + i * 44,
      y = 760 - i * 11 + 9 * Math.sin(i);
    camp(beast, x, y, land.ground(x, y) - 1, 3);
  }
}
