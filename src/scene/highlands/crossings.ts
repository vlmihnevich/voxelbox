import type { Atlas, Sculpt, Tints } from "./world.ts";

// The load-bearing ring follows an ellipse. A second row of open
// spandrels separates the arch from the paving where it grows deep.
function viaduct(w: number, h: number) {
  return ({ box }: Sculpt, c: Tints) => {
    const deck = h - 11,
      half = w / 2 - 10;
    for (let x = 0; x < w; x++) {
      const t = (x - w * 0.5 + 0.5) / half;
      const z = Math.abs(t) >= 1 ? 0 : Math.round((deck - 16) * Math.sqrt(1 - t * t));
      box(x, 5, z, 1, 21, 4, c.buff);
      box(x, 3, z + 4, 1, 25, 9, x % 10 === 0 ? c.rust : c.limestone);
      box(x, 2, z + 13, 1, 27, 2, c.white);
      if (x < 16 || x >= w - 16 || x % 16 < 4 || z > deck - 27) {
        for (const y of [4, 24]) box(x, y, z + 15, 1, 4, deck - z - 15, c.buff);
      }
    }
    for (const x of [0, w - 18]) {
      box(x, 4, 0, 18, 24, 8, c.rust);
      box(x, 6, 6, 18, 20, 8, c.buff);
    }
    box(0, 3, deck - 5, w, 26, 5, c.limestone);
    box(0, 1, deck, w, 30, 3, c.white);
    for (const y of [2, 28]) {
      box(0, y, deck + 3, w, 2, 2, c.gold);
      for (let x = 0; x < w; x += 8) box(x, y, deck + 4, 3, 2, 6, c.buff);
      box(0, y, deck + 9, w, 2, 2, c.plaster);
    }
  };
}

function incline(n: number) {
  return ({ box }: Sculpt, c: Tints) => {
    for (let j = 0; j < n; j += 2) {
      box(3, j, Math.max(0, j - 9), 26, 2, Math.min(12, j + 1), c.rust);
      box(1, j, j, 30, 2, 2, c.plaster);
      for (const x of [2, 27]) {
        box(x, j, j + 2, 3, 2, 6, c.buff);
        box(x - 1, j, j + 8, 5, 2, 2, c.white);
        if (j % 16 === 0) box(x - 1, j, j + 10, 5, 3, 4, c.gold);
      }
    }
  };
}

function lift({ box, disk }: Sculpt, c: Tints) {
  for (const x of [3, 33]) {
    box(x, 14, 0, 11, 27, 136, c.limestone);
    box(x + 2, 10, 0, 7, 8, 136, c.buff);
    box(x + 3, 8, 0, 5, 5, 136, c.white);
    box(x - 1, 12, 116, 13, 30, 12, c.gold);
  }
  for (const z of [0, 65, 123]) {
    box(0, 10, z, 48, 32, 5, c.buff);
    box(0, 8, z + 5, 48, 36, 5, c.white);
    box(0, 8, z + 10, 48, 36, 3, c.rust);
  }
  for (const z of [24, 89])
    for (const x of [4, 34]) {
      box(x - 1, 14, z, 12, 27, 6, c.bronze);
      box(x + 1, 8, z, 7, 5, 6, c.gold);
    }
  box(12, 32, 0, 24, 6, 136, c.shade);
  for (const x of [16, 29]) {
    box(x, 8, 0, 3, 4, 136, c.bronze);
    box(x, 5, 126, 3, 8, 4, c.bronze);
    disk(1, x + 1, 6, 128, 6, c.iron);
    disk(1, x + 1, 5, 128, 3, c.gold);
  }
}

function capsule({ box, disk }: Sculpt, c: Tints) {
  for (const [z, h, col] of [
    [0, 3, c.gold],
    [3, 12, c.clay],
    [15, 14, c.glass],
    [29, 3, c.brick],
    [32, 3, c.red],
    [35, 3, c.scarlet],
  ]) {
    const gap = z === 0 || z >= 32 ? 0 : 3;
    box(gap, gap, z, 32 - gap * 2, 24 - gap * 2, h, col);
  }
  for (const x of [2, 10, 20, 28]) box(x, 1, 12, 2, 22, 18, c.gilt);
  disk(1, 16, 2, 8, 5, c.gold);
  box(12, 2, 7, 8, 4, 2, c.red);
  box(14, 6, 38, 4, 12, 5, c.iron);
}

function flag({ box, put }: Sculpt, c: Tints) {
  box(2, 2, 0, 10, 10, 6, c.buff);
  box(0, 0, 6, 14, 14, 4, c.white);
  box(5, 5, 10, 4, 4, 52, c.bronze);
  box(4, 4, 61, 6, 6, 6, c.gold);
  for (let x = 0; x < 34; x++) {
    const y = 6 + Math.round(Math.sin(x * 0.24) * 2);
    const d = Math.round(Math.sin(x * 0.24 + 0.6) * 2);
    for (let z = 0; z < 19; z++) {
      if (x > 25 + Math.abs(z - 9)) continue;
      const color =
        z === 2 || z === 16 ? c.gold : Math.abs(x - 10) + Math.abs(z - 9) < 6 ? c.gilt : c.red;
      put(x + 9, y, z + 38 + d, color);
      put(x + 9, y + 1, z + 38 + d, color);
    }
  }
}

function boardwalk({ box }: Sculpt, c: Tints) {
  for (let i = 0; i < 128; i += 5) box(i, 0, 13, 4, 24, 3, c.deck);
  for (const x of [2, 33, 64, 95, 122])
    for (const y of [1, 19]) {
      box(x, y, 0, 4, 4, 22, c.wood);
      box(x, y, 22, 4, 4, 2, c.buff);
    }
  for (const y of [3, 17]) box(0, y, 9, 128, 4, 4, c.elm);
}

function seawall({ box }: Sculpt, c: Tints) {
  for (let z = 0; z < 104; z++) {
    const i = z < 9 || z >= 96 ? 1 : z < 24 || z > 87 ? 3 : 6;
    const col = z < 9 ? c.rock[2] : z < 24 || z > 87 ? c.rock[4] : z % 14 < 2 ? c.rock[3] : c.rock[5];
    for (const x of [i, 60 - i]) {
      box(x, i, z, 4, 64 - 2 * i, 1, col);
      box(i, x, z, 64 - 2 * i, 4, 1, col);
    }
  }
  box(0, 0, 98, 64, 64, 5, c.buff);
  box(3, 3, 103, 58, 58, 1, c.limestone);
}

function parapet({ box }: Sculpt, c: Tints) {
  box(0, 0, 0, 96, 9, 5, c.buff);
  for (let i = 0; i < 96; i += 8) {
    box(i, 1, 5, 4, 7, 13, c.white);
    box(i + 1, 0, 11, 3, 9, 4, c.gold);
  }
  box(0, 1, 16, 96, 7, 4, c.plaster);
}

function traveller({ box }: Sculpt, c: Tints) {
  for (const x of [0, 3]) box(x, 1, 0, 2, 3, 5, c.wood);
  box(0, 0, 5, 5, 5, 5, c.red);
  box(0, 4, 5, 5, 2, 5, c.bronze);
  box(1, 1, 10, 3, 3, 3, c.buff);
  box(0, 0, 13, 5, 5, 2, c.gold);
}

function market({ box }: Sculpt, c: Tints) {
  box(2, 2, 0, 36, 21, 3, c.oak);
  for (const x of [2, 34]) for (const y of [6, 18]) box(x, y, 1, 3, 3, 24, c.wood);
  box(2, 2, 3, 36, 7, 7, c.elm);
  for (let x = 3; x < 36; x += 6) box(x, 3, 10, 4, 4, 3, x % 4 === 3 ? c.orange : c.moss[4]);
  for (let x = 0; x < 40; x += 5) {
    const tint = x % 10 === 0 ? c.scarlet : c.white;
    for (let y = 0; y < 24; y++) box(x, y, 20 + Math.floor(y / 4), 5, 1, 3, tint);
    box(x, 0, 16, 5, 2, 5, tint);
  }
}

export function crossings({ part, group }: Atlas) {
  const great = part("bridge", "Королевский мост", [256, 32, 128], viaduct(256, 128));
  const little = part("arch", "Арочный пролёт", [144, 32, 80], viaduct(144, 80));
  const gate = part("arc", "Ворота", [96, 32, 56], viaduct(96, 56));
  const footing = part("pier-head", "Опора подъёмника", [48, 48, 56], ({ box }, c) => {
    for (const x of [2, 37]) box(x, 9, 0, 9, 34, 56, c.buff);
    box(0, 6, 0, 48, 39, 5, c.white);
    box(8, 28, 5, 32, 12, 51, c.shade);
    for (const x of [16, 29]) box(x, 8, 0, 3, 20, 56, c.bronze);
    box(0, 7, 51, 48, 37, 5, c.limestone);
  });
  const stair = part("stair", "Ступени на склон", [32, 128, 144], incline(128));
  const ascent = part("ramp", "Малая лестница", [32, 64, 80], incline(64));
  const shaft = part("lift", "Башня подъёмника", [48, 48, 136], lift);
  const tram = part("tram", "Кабина", [32, 24, 44], capsule);
  const pennant = part("banner", "Знамя", [48, 16, 68], flag);
  const buttress = part("buttress", "Опора над водой", [64, 64, 104], seawall);
  const rail = part("rail", "Балюстрада", [96, 10, 20], parapet);
  const citizen = part("traveller", "Путник", [6, 6, 16], traveller);
  const tent = part("market", "Торговая лавка", [40, 24, 32], market);
  const way = group("road", "Королевская дорога", 5);
  way(great, 496, 272, 184);
  for (const [x, k] of [
    [368, 1],
    [624, -1],
  ]) {
    way(buttress, x, 272, 8);
    way(footing, x, 272, 112);
    way(shaft, x, 272, 168);
    way(tram, x, 250, x < 500 ? 212 : 141);
    way(pennant, x, 261, 304);
    // The landing connects the bridge to the gates of each middle ward.
    way(gate, x, 312, 256, 1);
    for (const z of [304, 440]) way(shaft, x, 486, z);
    way(tram, x, 459, x < 500 ? 354 : 493);
    way(pennant, x - 24 * k, 496, 576);
  }
  for (const [x, k] of [
    [280, 1],
    [712, -1],
  ]) {
    way(little, x, 632, 296);
    way(ascent, x - 32 * k, 446, 240, -k);
    way(stair, x - 168 * k, 515, 240);
    way(stair, x - 52 * k, 316, 112);
    way(ascent, x - 80 * k, 214, 48, -k);
  }
  const court = group("terrace", "Смотровые площадки", 6);
  for (const x of [327, 665]) for (const y of [604, 700]) court(rail, x, y, 576, 1);
  for (const x of [448, 544]) court(rail, x, 804, 576);
  const promenade = group("people", "Праздничный базар", 7);
  promenade(tent, 340, 229, 112, -1);
  promenade(tent, 655, 220, 112, 1);
  for (const [x, y] of [
    [441, 271],
    [459, 276],
    [537, 268],
    [546, 269],
    [572, 276],
  ])
    promenade(citizen, x, y, 304);
  for (const [x, y] of [
    [335, 199],
    [670, 230],
    [676, 225],
  ])
    promenade(citizen, x, y, 112, 1);
  for (const [x, y] of [
    [451, 507],
    [464, 515],
    [511, 540],
    [520, 543],
    [614, 630],
    [619, 639],
  ])
    promenade(citizen, x, y, 576);
  const landing = part("landing", "Сходни", [32, 24, 40], incline(24));
  const dock = part("pier", "Мостки", [128, 24, 24], boardwalk);
  const harbour = group("harbour", "Причалы", 7);
  for (const x of [144, 920]) {
    harbour(dock, x, 105, 8, 1);
    harbour(landing, x, 116, 24);
    harbour(dock, x, 75, 8);
    harbour(pennant, x - 51, 76, 24);
  }
}
