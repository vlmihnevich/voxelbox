import { facade, type District } from "./district.ts";

export function buildings({ zone, model, place, c }: District) {
  // One urban block spans sixteen 8-cell bricks. Roads on neighbouring
  // plots line up, and the exposed slab edges become the walls of the canal.
  const quay = model("quay", "Улица и причал", [128, 128, 8], (b) => {
    const edge = facade(b, 128);
    b.box(0, 0, 0, 128, 128, 8, c.asphalt);
    b.box(12, 12, 7, 104, 104, 1, c.pavement);
    edge(0, 0, 2, 128, 1, 3, c.seal);
    edge(0, 0, 5, 128, 2, 1, c.amber);
    edge(0, 0, 6, 128, 2, 1, c.zinc);
    edge(14, 10, 7, 100, 2, 1, c.concrete);
    edge(16, 1, 7, 96, 1, 1, c.oldGold);
    for (let u = 15; u < 116; u += 8) {
      edge(u, 6, 7, 4, 1, 1, c.bone);
      edge(u, 0, 0, 3, 3, 7, c.zinc);
    }
    for (let u = 0; u < 10; u += 2) {
      edge(12, u, 7, 4, 1, 1, c.concrete);
      edge(111, u, 7, 4, 1, 1, c.concrete);
    }
  });
  const water = model("water", "Пролив", [128, 128, 4], (b) => {
    b.box(0, 0, 0, 128, 128, 4, c.water);
    for (let i = 0; i < 100; i++) {
      const x = b.random() * 125,
        y = b.random() * 127;
      b.box(
        x,
        y,
        3,
        3 + 19 * b.random(),
        1,
        1,
        b.random() < 0.1 ? c.wake : b.random() < 0.5 ? c.wave : c.river,
      );
    }
  });
  // A low retail podium and a recessed arcade establish a human scale.
  const plinth = model("shop", "Торговая галерея", [96, 96, 8], (b) => {
    const { box } = b,
      edge = facade(b, 96);
    box(1, 1, 0, 94, 94, 7, c.gun);
    box(0, 0, 6, 96, 96, 2, c.bone);
    edge(3, 0, 6, 90, 2, 1, c.cream);
    for (let u = 7; u <= 80; u += 12) {
      edge(u, 1, 0, 10, 3, 5, b.random() < 0.44 ? c.litGold : c.darkPane);
      edge(u, 0, 0, 2, 4, 6, c.zinc);
      edge(u + 2, 0, 5, 9, 4, 1, [c.rust, c.teal, c.seal, c.magenta][((u - 3) / 4) % 4]);
    }
  });
  function office(k: number) {
    const walls = [c.zinc, c.shell, c.plum, c.marine];
    const panes = [c.litTint, c.litGold, c.litPink, c.litWhite];

    const wall = walls[k];
    return model("office" + k, ["Индекс", "Атриум", "Синтез", "Лазурь"][k], [64, 64, 64], (b) => {
      const { box } = b,
        edge = facade(b, 64);
      box(5, 5, 0, 54, 54, 64, wall);
      box(14, 14, 0, 36, 36, 64, 0);
      for (let z = 0; z < 64; z += 8) {
        edge(7, 4, z, 50, 3, 7, k === 2 ? c.plum : c.darkPane);
        edge(5, k === 1 ? 0 : 3, z + 6, 54, k === 1 ? 6 : 3, 2, k === 1 ? c.bone : wall);
        for (let u = 9; u < 55; u += 6) {
          const color =
            b.random() < (k === 1 ? 0.21 : 0.31) ? panes[k] : b.random() < 0.32 ? c.skyPane : c.midPane;
          edge(u, 4, z + 1, 4, 1, k === 2 ? 3 : 4, color);
        }
      }
      // Structural bays, sun shades, illuminated cornices and service shafts.
      for (const d of [4, 54]) {
        edge(d, 2, 0, 6, 6, 64, wall);
        edge(d + 1, 1, 0, 2, 1, 64, k === 1 ? c.chalk : k === 3 ? c.jade : c.shell);
      }
      if (k === 0) {
        for (const u of [15, 32, 45]) edge(u, 2, 0, 2, 3, 64, c.shell);
        edge(22, 0, 0, 8, 6, 64, c.navy);
        edge(25, 0, 0, 3, 2, 64, c.cyan);
      } else if (k === 1) {
        edge(12, 0, 3, 8, 5, 53, c.chalk);
        edge(13, 0, 5, 5, 2, 51, c.red);
        edge(26, 0, 39, 31, 5, 2, c.amber);
      } else if (k === 2) {
        edge(3, 0, 0, 58, 6, 3, c.lilac);
        edge(5, 0, 3, 54, 5, 2, c.rose);
        edge(26, 0, 0, 12, 7, 64, c.indigo);
        for (const u of [25, 30, 36]) edge(u, 0, 0, 2, 5, 64, c.mall);
        for (let z = 5; z < 64; z += 8) edge(32, 0, z, 4, 4, 2, c.violet);
      } else {
        edge(6, 2, 58, 52, 4, 4, c.cyan);
        for (let u = 12; u < 54; u += 8) edge(u, 1, 0, 2, 5, 64, c.teal);
        for (let z = 0; z < 64; z += 4) {
          const u = 17 + Math.abs(((z + 2) % 40) - 20);
          edge(u, 0, z, 5, 5, 4, c.mint);
        }
      }
    });
  }
  const offices = [0, 1, 2, 3].map(office);
  function cap(k: number) {
    return model(
      "cap" + k,
      ["Узел связи", "Зимняя терраса", "Бегущая строка", "Купол биржи"][k],
      [64, 64, 56],
      (b) => {
        const { box, disk } = b,
          edge = facade(b, 64);
        const wall = [c.zinc, c.bone, c.mall, c.teal][k],
          mark = [c.cyan, c.cream, c.rose, c.litTint][k];
        box(3, 3, 0, 58, 58, 7, wall);
        edge(4, 2, 2, 56, 6, 3, mark);
        box(7, 7, 7, 50, 50, 3, c.navy);
        box(10, 10, 10, 44, 44, 8, c.zinc);
        if (k === 0 || k === 2) {
          box(17, 16, 18, 31, 32, 19, wall);
          edge(20, 15, 24, 24, 3, 6, c.darkPane);
          for (let i = 0; i < 4; i++) edge(20 + i * 6, 15, 26, 4, 1, 3, mark);
          box(21, 19, 36, 22, 28, 6, c.navy);
          for (let i = 0; i < 4; i++) box(23 + i * 5, 21, 42, 3, 24, 4, wall);
          for (const u of [12, 50]) {
            edge(u, 10, 17, 2, 2, 24, c.gun);
            edge(u, 10, 41, 2, 2, k === 0 ? 13 : 4, c.gold);
            edge(u, 10, k === 0 ? 53 : 44, 2, 2, 2, c.signal);
          }
        } else if (k === 1) {
          for (const u of [14, 34])
            for (const v of [14, 34]) {
              box(u, v, 18, 16, 16, 7, c.gun);
              for (let i = 0; i < 5; i++) box(u + 2 + i * 3, v + 1, 25, 1, 14, 2, c.bone);
            }
          for (const u of [11, 49]) {
            box(u, 11, 18, 4, 4, 29, c.copper);
            box(u, 11, 47, 4, 4, 3, c.signal);
          }
          box(10, 10, 46, 44, 3, 2, c.gold);
        } else {
          for (let z = 18; z < 51; z++) {
            const r = 19 - 15 * ((z - 18) / 32) ** 2;
            disk(2, 32, 32, z, r, z % 6 === 0 ? c.gold : z % 6 === 2 ? c.litTint : c.marine);
          }
          box(30, 30, 48, 5, 5, 8, c.cream);
        }
      },
    );
  }
  const roofs = [0, 1, 2, 3].map(cap);
  const heliport = model("heliport", "Воздушный порт", [64, 64, 24], (b) => {
    b.box(3, 3, 0, 58, 58, 4, c.gun);
    for (let z = 3; z < 9; z++) b.disk(2, 32, 32, z, 23 + z, z === 7 ? c.blue : c.zinc);
    b.disk(2, 32, 32, 9, 30, c.asphalt);
    b.disk(2, 32, 32, 9, 27, c.cream, 25);
    for (const x of [21, 37]) b.box(x, 18, 9, 6, 28, 1, c.bone);
    b.box(24, 29, 9, 18, 6, 1, c.bone);
    for (const x of [6, 54])
      for (const y of [6, 54]) {
        b.box(x, y, 3, 4, 4, 15, c.red);
        b.box(x, y, 18, 4, 4, 4, c.signal);
      }
  });
  const radio = model("radio", "Каскадная антенна", [64, 64, 112], (b) => {
    const edge = facade(b, 64);
    for (let i = 0; i < 6; i++) {
      const w = 62 - i * 8;
      b.box(1 + 4 * i, 1 + 4 * i, i * 10, w, w, 10, i % 2 === 0 ? c.marine : c.teal);
      edge(2 + 4 * i, 1 + 4 * i, i * 10 + 6, w - 2, 2, 2, i % 2 === 0 ? c.litTint : c.cyan);
    }
    for (let i = 0; i < 4; i++) b.box(25 + 4 * i, 29, 60, 3, 5, 19 + 6 * i, c.copper);
    b.box(29, 29, 76, 6, 6, 31, c.shell);
    for (let k = 0; k < 4; k++) b.disk(2, 32, 32, 76 + 6 * k, 12 - k * 2, c.rust);
    b.box(30, 30, 106, 4, 4, 6, c.signal);
  });
  const lowrise = model("low", "Жилой модуль", [32, 32, 40], (b) => {
    const edge = facade(b, 32);
    b.box(1, 1, 0, 30, 30, 40, c.pavement);
    for (let z = 0; z < 40; z += 8) {
      edge(0, 0, z, 32, 3, 2, c.seal);
      for (let u = 3; u < 27; u += 5)
        edge(u, 1, z + 3, 3, 1, 3, (u + z) % 3 === 0 ? c.litGold : c.darkPane);
    }
    edge(5, 0, 0, 3, 2, 40, c.maroon);
    edge(7, 0, 0, 1, 2, 40, c.litGold);
    b.box(3, 3, 39, 26, 26, 1, c.zinc);
  });
  const rooftop = model("roof", "Крыша с водяным баком", [32, 32, 16], (b) => {
    const { box, disk } = b;
    box(3, 3, 0, 26, 26, 2, c.asphalt);
    for (let j = 2; j < 14; j++) disk(2, 12, 12, j, 7, j % 6 === 0 ? c.gold : c.rust);
    disk(2, 12, 12, 14, 6, c.copper);
    box(22, 7, 2, 5, 13, 7, c.shell);
    box(5, 21, 2, 18, 5, 3, c.zinc);
    for (let u = 6; u < 21; u += 3) box(u, 22, 5, 2, 3, 1, c.cream);
  });
  const grove = model("grove", "Сад на крыше", [32, 32, 30], (b) => {
    const { box, oval, random } = b;
    box(1, 1, 0, 30, 30, 2, c.shade);
    for (let i = 0; i < 8; i++) {
      const x = 6 + (i % 3) * 9,
        y = 7 + Math.floor(i / 3) * 9,
        h = 12 + Math.floor(7 * random());
      box(x - 1, y - 1, 2, 3, 3, h, c.oldGold);
      oval(x, y, h, 5, 6, 8, c.shade);
      oval(x, y, h + 3, 6, 6, 6, i % 3 ? c.leaf : c.magenta);
      oval(x + 1, y, h + 6, 5, 4, 4, i % 3 ? c.bud : c.poppy);
    }
  });

  // Replace a few repetitive roof silhouettes with high-contrast,
  // self-contained neon murals. Their supports terminate at the façade.
  const signs = zone("marquee", "Световые панно", 5, [512, 512, 192]);
  const sunset = model("poster", "Панно «Закат»", [48, 8, 80], (b) => {
    const { box, disk, line } = b;
    box(0, 3, 0, 48, 5, 80, c.gun);
    box(2, 2, 2, 44, 2, 76, c.violet);
    box(3, 1, 3, 42, 2, 74, c.plum);
    disk(1, 24, 1, 51, 18, (_x, _y, z) => (z < 48 ? c.rose : z < 56 ? c.amber : c.cream));
    for (let z = 35; z <= 53; z += 4) box(5, 1, z, 39, 1, 1, c.plum);
    for (let i = 0; i < 4; i++) line([5, 1, 20 - i * 3], [21, 1, 45 - i * 3], c.blue);
    for (let i = 0; i < 4; i++) line([21, 1, 45 - i * 3], [40, 1, 18 - i * 3], c.cyan);
    for (let i = 0; i < 4; i++) box(7, 1, 6 + i * 3, 15, 1, 1, c.rose);
    box(39, 1, 16, 3, 1, 27, c.rose);
  });
  const chevrons = model("chevrons", "Указатель к поездам", [40, 8, 72], ({ box, line }) => {
    box(0, 2, 0, 40, 6, 72, c.navy);
    box(2, 1, 1, 36, 1, 70, c.marine);
    for (const x of [0, 38]) box(x, 1, 0, 2, 1, 72, c.cyan);
    for (let z = 6; z < 58; z += 18)
      for (const x of [6, 34]) line([x, 1, z + 11], [20, 1, z], z > 24 ? c.litGold : c.cream, 4);
  });
  const retro = model("arcade", "Панно «07»", [56, 8, 52], ({ box }) => {
    box(0, 1, 0, 56, 7, 52, c.red);
    box(1, 0, 2, 54, 2, 48, c.rose);
    box(3, 0, 4, 50, 1, 44, c.black);
    box(7, 0, 9, 18, 1, 33, c.rose);
    box(11, 0, 13, 10, 1, 25, c.black);
    box(29, 0, 37, 19, 1, 5, c.cream);
    for (let i = 0; i < 14; i++) box(43 - i, 0, 35 - 2 * i, 6, 1, 2, c.cream);
  });
  const art = [sunset, chevrons, retro];
  // The southern waterfront is kept low. Towers rise in offset ranks on
  // both sides of the axis, leaving a clear line of sight to the observatory.
  const plan = [
    [0, 1, 1, 0, 0, 1, 2, 0],
    [2, 0, 2, 0, 0, 1, 0, 2],
    [0, 0, 0, 0, 0, 0, 0, 0],
    [4, 0, 1, 0, 0, 1, 0, 3],
    [1, 5, 3, 0, 0, 3, 2, 3],
    [3, 2, 4, 0, 0, 2, 6, 4],
    [2, 7, 2, 1, 2, 7, 2, 1],
    [0, 3, 5, 3, 6, 4, 2, 0],
  ];
  const banks = zone("bank", "Набережные", 0, [512, 512, 0]);
  const flats = zone("south", "Южная слобода", 1, [512, 128, 16]);
  const mid = zone("station", "Вокзальная площадь", 2, [512, 480, 16]);
  const east = zone("east", "Восточный деловой район", 2, [832, 800, 16]);
  const west = zone("west", "Западный деловой район", 2, [192, 800, 16]);
  for (const [j, row] of plan.entries())
    for (const [i, n] of row.entries()) {
      const x = i * 128 + 64,
        y = j * 128 + 64;
      const canal =
        (j < 2 && i >= 3 && i <= 4) || j === 2 || ((j === 0 || j === 7) && (i === 0 || i === 7));
      place(banks, canal ? water : quay, x, y, 0);
      if (i >= 3 && i <= 4 && j >= 4 && j <= 5) place(banks, quay, x, y, 8);
      if (!n) continue;
      const site = j < 2 ? flats : j < 5 ? mid : i < 4 ? west : east;
      const k = (i * 3 + j * 7 + i * j * 2 + n) % 4;
      const ox = (i + j + k) % 2 === 0 ? -16 : 16,
        oy = (i + 2 * j) % 3 ? 16 : -16;
      place(site, plinth, x, y, 8);
      for (let z = 0; z < n; z++) place(site, offices[k], x + ox, y + oy, 16 + z * 64);
      const roof =
        (i + 2 * j) % 7 === 2
          ? heliport
          : j > 3 && ((i + 3 * j) % 5 === 0 || (k === 3 && i >= 5))
            ? radio
            : roofs[k];
      place(site, roof, x + ox, y + oy, 16 + n * 64);
      if (n >= 3 && (i * 3 + j * 7) % 4 <= 2) {
        const sign = art[(i + j * 5) % 3];
        place(signs, sign, x + ox, y + oy - 36, 16 + 64 * n - sign.size[2] - 7);
      }
      if (n >= 3 && (i + j) % 3 === 1) place(signs, chevrons, x + ox + 36, y + oy, 16 + 64 * n - 87, 1);
      for (const [corner, sx, sy] of [
        [0, -2 * ox, -oy],
        [1, -2 * ox, 2 * oy],
        [2, 2 * ox, -2 * oy],
      ]) {
        const home = (i * 19 + k + corner * 2) % 3 !== 0;
        if (home) place(site, lowrise, x + sx, y + sy, 16);
        const terrace = (i + k + corner) % 3 ? rooftop : grove;
        place(site, terrace, x + sx, y + sy, home ? 56 : 16, (i + corner) % 4);
      }
    }
}
