import type { Builder, District } from "./district.ts";

const turn = Math.PI * 2;

// The origin of each sector is the axis of the building. A quarter model
// holds two half-facades; outer corners are stepped, with a service void inside.
function sector({ box }: Builder) {
  return (x: number, y: number, z: number, w: number, d: number, h: number, ink: number) => {
    box(x, y, z, w, d, h, ink);
    box(y, x, z, d, w, h, ink);
  };
}

export function meridian({ model, zone, place, quadrant, c }: District) {
  const x = 512,
    y = 640;
  const foundation = zone("spire-base", "Вокзал и контрфорсы", 3, [x, y, 16]);
  const needle = zone("spire-main", "Башня «Меридиан»", 3, [x, y, 176]);
  const orbit = zone("spire-orbit", "Кольцевая обсерватория", 3, [x, y, 672]);
  const crown = zone("spire-crown", "Шпиль и маяк", 3, [x, y, 720]);

  // Grand steps, cast-metal foundations and a luminous public hall.
  const lobby = model("lobby", "Арочная галерея", [128, 128, 96], (b) => {
    const { box } = b,
      edge = sector(b);
    box(0, 0, 0, 116, 116, 10, c.gun);
    edge(0, 116, 0, 54, 12, 3, c.zinc);
    for (let i = 0; i < 9; i++) edge(0, 106 + i * 2, 3, 38, 2, 10 - i, c.bone);
    edge(0, 93, 10, 88, 13, 62, c.petrol);
    edge(3, 105, 12, 25, 1, 28, c.litGold);
    for (let u = 3; u < 86; u += 6) {
      edge(u, 105, 42, 4, 2, 20, c.litTint);
      edge(u, 106, 10, 2, 3, 56, c.gold);
    }
    for (const u of [29, 52, 75]) {
      edge(u, 96, 10, 9, 16, 64, c.chalk);
      edge(u + 2, 111, 18, 5, 2, 54, c.copper);
    }
    for (let h = 0; h < 4; h++)
      edge(0, 103, 67 + h * 3, 90, 11 - h * 2, 2, h === 1 ? c.amber : c.chalk);
    edge(0, 76, 73, 80, 29, 5, c.seal);
    edge(0, 71, 78, 69, 20, 18, c.midPane);
    for (let u = 0; u < 68; u += 8) edge(u, 90, 78, 3, 2, 18, c.shell);
    edge(0, 73, 91, 74, 19, 5, c.copper);
    for (let u = 0; u < 71; u += 11) edge(u, 83, 93, 4, 8, 3, c.gold);
    box(78, 78, 9, 30, 30, 78, c.gun);
    box(74, 74, 65, 38, 38, 5, c.cream);
    box(76, 76, 74, 34, 34, 8, c.zinc);
    box(89, 89, 80, 8, 8, 16, c.red);
  });
  quadrant(foundation, lobby, x, y, 16);
  const buttress = model("foot", "Опорная ферма", [104, 104, 64], (b) => {
    const { box, line } = b,
      edge = sector(b);
    edge(0, 59, 0, 62, 25, 64, c.navy);
    edge(0, 83, 10, 54, 3, 42, c.midPane);
    for (let u = 6; u < 52; u += 10) {
      edge(u, 81, 0, 5, 9, 55, c.bone);
      edge(u, 89, 4, 3, 2, 50, c.amber);
    }
    for (let k = 0; k < 4; k++)
      edge(0, 78, 52 + k * 3, 56, 14 - k * 2, 3, [c.gold, c.rose, c.shell, c.chalk][k]);
    for (let step = 0; step < 8; step++) {
      const d = 44 - 3 * step;
      box(55, 55, step * 8, d, d, 8, c.zinc);
      edge(60, 55 + d, step * 8, d - 12, 3, 8, c.chalk);
    }
    for (const u of [61, 68]) {
      line([u, 102, 3], [u, 81, 59], c.gold, 4);
      line([102, u, 3], [81, u, 59], c.gold, 4);
    }
  });
  quadrant(foundation, buttress, x, y, 112);

  // Paired fluted buttresses lead the eye to the amber face of the clock.
  function tower(id: string, name: string, radius: number, accent: number, tint: number) {
    return model(id, name, [radius, radius, 64], (b) => {
      const { box } = b,
        edge = sector(b);
      const r = radius;
      edge(0, r - 22, 0, r - 14, 13, 64, c.navy);
      edge(0, r - 10, 0, r - 21, 3, 64, c.midPane);
      for (let i = 0; i < 8; i++) {
        const z = 8 * i;
        edge(0, r - 8, z, r - 20, 3, 2, c.zinc);
        for (let u = 12; u < r - 21; u += 6)
          edge(u, r - 7, z + 3, 4, 1, 3, (i * 3 + u) % 7 < 2 ? c.litGold : tint);
      }
      for (let u = 13; u < r - 23; u += 12) edge(u, r - 8, 0, 3, 6, 64, c.shell);
      edge(0, r - 9, 0, 12, 8, 64, c.gun);
      edge(0, r - 3, 0, 5, 2, 64, accent);
      edge(7, r - 4, 0, 2, 4, 64, c.gold);
      for (let j = 0; j < 4; j++) {
        const u = r - 21 + j * 4;
        edge(u, r - 20, 0, 4, 19 - j * 3, 64, j % 2 === 0 ? c.bone : c.zinc);
        edge(u, r - 3 - j * 3, 0, 1, 2, 64, c.chalk);
      }
      box(r - 18, r - 18, 0, 12, 12, 64, c.oldGold);
      box(r - 14, r - 14, 0, 9, 9, 64, c.gold);
      box(r - 12, r - 12, 0, 8, 8, 64, accent);
      for (let z = 2; z < 64; z += 28) {
        edge(0, r - 5, z, 11, 5, 2, c.zinc);
        box(r - 14, r - 14, z, 11, 11, 2, c.gun);
      }
    });
  }
  const shaft = tower("shaft", "Пилон нижней башни", 72, c.amber, c.darkPane);
  for (let i = 0; i < 5; i++) quadrant(needle, shaft, x, y, 176 + 64 * i);
  const collar = model("collar", "Переходный ярус", [96, 96, 48], (b) => {
    const edge = sector(b);
    for (let i = 0; i < 8; i++) {
      const r = [72, 78, 82, 86, 86, 74, 66, 60][i];
      const wall = [c.copper, c.gold, c.chalk, c.gun, c.zinc, c.cream, c.seal, c.copper][i];
      edge(0, 46, 6 * i, r - 24, r - 46, 6, wall);
      b.box(r - 25, r - 25, 6 * i, 16, 16, 6, wall);
    }
    for (let i = 0; i < 12; i++) {
      const u = i * 5;
      edge(u, 81, 17, 2, 6, 13, c.shell);
      edge(u + 2, 85, 19, 3, 1, 6, c.litTint);
    }
  });
  quadrant(needle, collar, x, y, 496);
  const capital = tower("capital", "Зал астрономов", 56, c.cyan, c.skyPane);
  quadrant(needle, capital, x, y, 544);
  quadrant(needle, capital, x, y, 608);

  // The open ring has two decks, a belt of glass and twelve landing lights.
  const halo = model("halo", "Дуга обсерватории", [176, 176, 48], (b) => {
    const { box, disk, line } = b;
    // Clip one continuous circular wall to this sector. Position centres at
    // half a voxel so quarter seams meet without duplicating the axis.
    for (let u = 0; u < 172; u++)
      for (let v = 0; v < 172; v++) {
        const r = Math.hypot(u + 0.5, v + 0.5);
        if (r < 139 || r > 171) continue;
        const angle = Math.atan2(v + 0.5, u + 0.5);
        const rib = ((angle * 112) / turn) % 1 < 0.11;
        if (r < 166) box(u, v, 8, 1, 1, 19, c.gun);
        if (r > 145 && r < 168) box(u, v, 6, 1, 1, 3, c.gold);
        if (r > 144 && r < 169) box(u, v, 11, 1, 1, 2, c.cyan);
        if (r > 144 && r < 169) box(u, v, 14, 1, 1, 10, rib ? c.navy : c.litGold);
        if (r >= 142) box(u, v, 24, 1, 1, 4, c.chalk);
        if (r > 158 && r < 170) box(u, v, 28, 1, 1, 2, c.amber);
        if (r > 152 && r < 166) box(u, v, 30, 1, 1, 3, c.copper);
        if (rib && r > 139 && r < 171) box(u, v, 10, 1, 1, 14, c.zinc);
      }
    for (let u = 0; u < 3; u++) {
      const a = ((u + 0.5) * turn) / 12;
      const px = Math.round(154 * Math.cos(a)),
        py = Math.round(154 * Math.sin(a));
      box(px - 8, py - 8, 4, 16, 16, 32, c.zinc);
      box(px - 5, py - 5, 35, 10, 10, 5, c.gold);
      box(px - 3, py - 3, 40, 6, 6, 6, c.signal);
      line([17, 17, 19], [px, py, 19], c.shell, 8);
      line([17, 17, 24], [px, py, 24], c.cream, 2);
    }
    for (let z = 0; z < 48; z++) {
      const r = z < 12 ? 61 : z < 30 ? 67 : 55;
      const band = z === 11 || z === 29 ? c.amber : z < 12 || z >= 30 ? c.gold : c.navy;
      disk(2, 0, 0, z, r, band, 24);
    }
  });
  quadrant(orbit, halo, x, y, 672);
  const fin = tower("fin", "Световой пилон", 44, c.amber, c.skyPane);
  for (const z of [720, 784]) quadrant(crown, fin, x, y, z);
  const dome = model("dome", "Навигационная корона", [108, 108, 80], (b) => {
    const { box, disk } = b;
    for (let z = 0; z < 80; z++) {
      const r = Math.floor(46 - 35 * (z / 80) ** 1.9);
      disk(
        2,
        53.5,
        53.5,
        z,
        r,
        z % 10 < 2 ? c.amber : z % 10 < 6 ? c.copper : c.gold,
        Math.max(1, r - 12),
      );
    }
    for (let i = 0; i < 12; i++) {
      const a = (i * turn) / 12;
      for (let z = 0; z < 80; z++) {
        const r = Math.floor(46 - 35 * (z / 80) ** 1.9);
        box(51 + r * Math.cos(a), 51 + r * Math.sin(a), z, 5, 5, 1, c.chalk);
      }
      box(51 + 48 * Math.cos(a), 51 + 48 * Math.sin(a), 0, 5, 5, 15, c.signal);
    }
    box(42, 42, 70, 24, 24, 10, c.gold);
  });
  place(crown, dome, x, y, 848);
  const star = model("star", "Радиомаяк", [48, 48, 96], (b) => {
    const { box, disk } = b;
    box(18, 18, 0, 12, 12, 58, c.zinc);
    box(21, 21, 58, 6, 6, 34, c.gold);
    box(22, 22, 92, 4, 4, 4, c.signal);
    for (let z = 3; z < 52; z += 9) {
      disk(2, 24, 24, z, 18 - z / 5, c.amber);
      disk(2, 24, 24, z + 1, 18 - z / 5, c.gold);
    }
    for (let z = 48; z < 73; z++)
      disk(2, 24, 24, z, 6 + 7 * Math.sin(((z - 48) * Math.PI) / 24), c.cream);
  });
  return place(crown, star, x, y, 928);
}
