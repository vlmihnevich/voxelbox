import { type Atlas, type Sculpt, type Tints } from "./world.ts";

function villa(tall: boolean) {
  return ({ box, put }: Sculpt, c: Tints) => {
    const h = tall ? 52 : 34;
    const body = tall ? c.plaster : c.limestone;
    // The long walls carry balconies. Gabled facades face the lanes.
    box(4, 4, 0, 40, 32, 3, c.rust);
    for (const y of [4, 33]) {
      box(5, y, 3, 38, 3, h - 3, body);
      for (const x of [4, 22, 40]) box(x, y - 1, 0, 4, 5, h, c.white);
      for (let z = 6; z < h; z += 17) {
        box(4, y - 1, z - 3, 40, 5, 2, c.buff);
        for (const x of [11, 28]) {
          const col = x === 11 && z === 6 ? c.elm : tall ? c.glass : c.deep;
          box(x - 2, y - 1, z - 1, 12, 5, 14, c.white);
          box(x, y - 2, z, 8, 7, 12, col);
          box(x + 3, y - 3, z, 2, 9, 13, c.bronze);
          if (z > 10) {
            box(x - 3, y - 4, z - 1, 14, 10, 2, c.oak);
            for (const f of [0, 6]) box(x - 3, y - 4 + f, z, 14, 2, 3, c.elm);
          }
        }
      }
    }
    for (const x of [4, 41]) {
      box(x, 4, 2, 3, 32, h - 2, c.buff);
      for (let z = 8; z < h; z += 18) {
        for (const y of [10, 22]) box(x - 1, y, z - 1, 5, 8, 11, c.wood);
      }
    }
    // Terracotta slates above deep timber eaves.
    box(3, 2, h - 2, 42, 36, 4, c.wood);
    for (let j = 0; j < 24; j++) {
      const z = h + Math.round(0.73 * j);
      for (const x of [j, 47 - j]) {
        for (const y of [4, 34]) box(x, y, h, 1, 2, z - h, c.buff);
        box(x, 0, z, 1, 40, 3, tall ? c.orange : c.clay);
        for (let y = 3; y < 40; y += 7) box(x, y, z + 2, 1, 2, 2, tall ? c.apricot : c.orange);
        for (const y of [0, 38]) box(x, y, z - 1, 1, 2, 4, c.brick);
      }
    }
    box(21, 0, h + 17, 6, 40, 4, c.brick);
    box(9, 28, h + 4, 6, 6, 16, c.limestone);
    box(8, 27, h + 19, 8, 8, 3, c.wood);
    for (const y of [0, 39]) put(24, y, h + 21, c.gold);
  };
}

function belfry({ box, disk }: Sculpt, c: Tints) {
  for (const [z, h, col] of [
    [0, 9, c.buff],
    [9, 46, c.plaster],
    [55, 5, c.rust],
    [60, 22, c.white],
    [82, 5, c.buff],
    [87, 18, c.limestone],
  ]) {
    for (const k of [5, 32]) {
      box(k, 5, z, 3, 30, h, col);
      box(5, k, z, 30, 3, h, col);
    }
  }
  for (const x of [3, 31]) for (const y of [3, 31]) box(x, y, 3, 6, 6, 98, c.white);
  for (const z of [15, 40, 66, 89])
    for (const x of [2, 33]) {
      box(x, 15, z, 5, 10, 12, c.deep);
      box(15, x, z, 10, 5, 12, c.glass);
    }
  for (const z of [0, 54, 81, 101]) {
    box(1, 1, z, 38, 38, 3, c.buff);
    box(0, 0, z + 3, 40, 40, 3, c.limestone);
  }
  for (let z = 0; z < 32; z++) {
    const r = Math.round(18 * (1 - z / 32) ** 1.4) + 1;
    box(20 - r, 20 - r, 107 + z, 2 * r, 2 * r, 1, z % 7 === 0 ? c.shade : c.patina);
    for (const x of [20 - r, 18 + r])
      for (const y of [20 - r, 18 + r]) box(x, y, 107 + z, 2, 2, 1, c.teal);
  }
  box(19, 19, 136, 3, 3, 15, c.gold);
  disk(1, 20, 20, 147, 4, c.gilt);
}

function grove(s: Sculpt, c: Tints) {
  const { box, oval, line, random } = s;
  function cypress(x: number, y: number, h: number, r: number) {
    const h0 = Math.round(0.23 * h);
    box(x - 1, y - 1, 0, 3, 3, h - 4, c.wood);
    for (let z = h0; z <= h; z += 3) {
      const f = (z - h0) / (h - h0);
      const w = Math.max(1, r * (0.67 + 0.37 * Math.sin(Math.PI * f * 1.65) - f * 0.27));
      const color = c.forest[Math.floor(f * 3 + random() * 1.4)];
      oval(x, y, z, w, w * 0.92, 4, color);
      if (z % 2 === 1)
        oval(x - 2, y - w * 0.6, z + 1, Math.max(1, w * 0.53), 0.38 * w + 1, 3, c.forest[4]);
    }
  }
  cypress(10, 11, 59, 9);
  cypress(23, 9, 38, 7);
  cypress(17, 23, 47, 8);
  line([4, 14, 0], [8, 15, 6], c.moss[3], 3);
  for (let j = 0; j < 11; j++)
    oval(6 + random() * 19, 5 + random() * 19, 2, 5, 5, 3, c.moss[3 + (j % 3)]);
}

function orchard({ oval, line, random, box }: Sculpt, c: Tints) {
  box(13, 13, 0, 5, 5, 25, c.elm);
  for (let j = 0; j < 8; j++) {
    const a = (j * Math.PI) / 4;
    const x = 16 + Math.cos(a) * 9,
      y = 16 + Math.sin(a) * 9,
      z = 21 + random() * 7;
    line([15, 15, 11], [x, y, z], c.elm, 2);
    oval(x, y, z, 6, 6, 6, c.autumn[1 + (j % 2)]);
    oval(x - 1, y - 1, z + 4, 5, 6, 4, c.autumn[3]);
  }
  oval(16, 16, 29, 10, 10, 10, c.autumn[3]);
  oval(13, 16, 35, 7, 7, 6, c.autumn[4]);
}

function vine({ oval, box, random }: Sculpt, c: Tints) {
  box(3, 8, 70, 43, 12, 7, c.moss[1]);
  for (let x = 2; x < 47; x += 3) {
    const h = 12 + Math.round(16 * Math.sin(x * 0.28) + random() * 24) + 18;
    const y = Math.floor(3 + random() * 7);
    box(x, y, 74 - h, 3, 5, h, c.moss[1 + (x % 3)]);
    box(x, y - 1, 74 - h, 2, 2, Math.floor(h * 0.83), c.moss[4]);
    const r = 3 + random() * 4;
    oval(x, 9 + random() * 6, 74, r, r, r, c.moss[3 + ((x >> 1) % 3)]);
    if (x % 2 === 0) oval(x, y, 64 - h * 0.48, 3, 3, 4, c.moss[4]);
  }
}

export function districts({ part, group }: Atlas) {
  const cottage = part("villa", "Дом винодела", [48, 40, 56], villa(false));
  const manor = part("manor", "Дом с балконом", [48, 40, 74], villa(true));
  const watch = part("belfry", "Колокольня", [40, 40, 152], belfry);
  const trees = part("cypress", "Кипарисы", [32, 32, 64], grove);
  const gold = part("garden", "Абрикос", [32, 32, 42], orchard);
  const vineWall = part("vine", "Висячий сад", [48, 24, 84], vine);
  const upper = group("arcade", "Храмовый сад", 6);
  for (const side of [-1, 1]) {
    for (const y of [587, 645, 710]) upper(trees, 496 + 136 * side, y, 576);
    upper(gold, 496 + 142 * side, 746, 576);
    upper(gold, 496 + 80 * side, 540, 576);
    upper(trees, 496 + 49 * side, 522, 576);
  }
  const ivy = group("hanging", "Висячие сады", 2);
  for (const x of [336, 417, 572, 648]) ivy(vineWall, x, 484, 495);
  for (const y of [535, 680, 770]) ivy(vineWall, 668, y, 495, 1);
  function town(x: number, y: number, z: number, label: string, reverse = false) {
    const place = group("town-" + x + "-" + y, label, 4);
    const k = reverse ? -1 : 1;
    place(manor, x - 50 * k, y + 36, z, 0);
    place(cottage, x, y + 39, z, 2);
    place(watch, x + 51 * k, y + 28, z);
    place(cottage, x + 42 * k, y - 26, z, 1);
    place(manor, x - 44 * k, y - 17, z, 2);
    place(trees, x + 2 * k, y + 2, z, 1);
    place(gold, x - 20 * k, y - 48, z);
    place(trees, x + 46 * k, y + 59, z);
    ivy(vineWall, x + 32 * k, y - 81, z - 73);
    ivy(vineWall, x + 79, y - 21, z - 75, 1);
  }
  town(336, 384, 304, "Гончарный квартал", true);
  town(656, 384, 304, "Сады придворных");
  town(168, 400, 240, "Западные ворота", true);
  town(824, 400, 240, "Восточные ворота");
  const sanctuary = group("cloister", "Высокие монастыри", 4);
  for (const x of [176, 832]) {
    for (const v of [-39, 39]) {
      sanctuary(watch, x + v, 660, 368);
      sanctuary(manor, x + v, 606, 368);
      sanctuary(trees, x + Math.round(v * 1.5), 577, 368);
      ivy(vineWall, x + Math.round(v * 1.7), 566, 295);
    }
    sanctuary(cottage, x, 694, 368);
    sanctuary(gold, x, 655, 368);
    sanctuary(trees, x, 598, 368);
  }
  for (const x of [296, 696]) {
    const sign = x === 296 ? -1 : 1;
    const dock = group("dock-" + x, x === 296 ? "Винная площадь" : "Птичий рынок", 7);
    dock(manor, x + 43 * sign, 246, 112, sign);
    dock(cottage, x + 48 * sign, 193, 112, sign);
    dock(cottage, x + sign * 2, 184, 112);
    dock(gold, x + sign * 3, 258, 112);
    dock(trees, x - sign * 48, 169, 112);
    ivy(vineWall, x - sign * 22, 144, 40);
  }
  for (const x of [104, 888]) {
    const dock = group("village-" + x, x === 104 ? "Оливковый причал" : "Малая верфь", 7);
    dock(watch, x - 30, 245, 48);
    dock(cottage, x + 34, 227, 48, 1);
    dock(trees, x + 53, 178, 48);
    dock(cottage, x - 10, 181, 48);
    dock(gold, x - 54, 194, 48);
  }
}
