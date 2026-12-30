import type { Point } from "../volume.ts";
import { kit, type Example } from "./kit.ts";

const editingLayer = "Грузовой челнок";

// The dock is open at both ends. Its pressure doors, docking arms and
// lighting tracks sit outside a clear octagonal approach corridor.
function create() {
  const { doc, ink, next, put, box, disk, line, random } = kit(
    [224, 184, 224],
    "Киль и двигатели",
    6091,
  );
  const alloy = (rgb: number, metalness = 0.48, roughness = 0.36) =>
    ink(rgb, { type: "metal", metalness, roughness, specular: 0.46 });
  const light = (rgb: number, emission: number) => ink(rgb, { type: "emit", emission });
  const red = alloy(0xd3451c, 0.29);
  const saffron = alloy(0xc96c29, 0.3);
  const scarlet = alloy(0x933425, 0.29);
  const ochre = alloy(0x77402b, 0.42);
  const carbon = ink(0x101923);
  const black = alloy(0x182835);
  const graphite = alloy(0x253645);
  const deep = alloy(0x364b56);
  const iron = alloy(0x516772);
  const blue = alloy(0x628388, 0.38);
  const teal = alloy(0x83a1a3, 0.36);
  const grey = alloy(0x9aafa9, 0.24);
  const bone = alloy(0xc0c7b9, 0.23);
  const pale = alloy(0xe6e4cf, 0.18);
  const canopy = alloy(0x0c3e58, 0.78, 0.14);
  const brass = alloy(0xdba965);
  const amber = light(0xff7821, 4.2);
  const ember = light(0xff4517, 4.5);
  const ice = light(0xb3e9f3, 2.2);
  const plasma = light(0x299fe6, 3.2);
  const arc = light(0xe2f5ff, 4.3);
  const daytime = [grey, bone, bone, pale, grey, teal];
  const hull = [iron, blue, teal, grey, teal, blue];
  const machinery = [deep, iron, black, graphite, iron, deep];
  const choose = (array: number[]) => array[Math.floor(random() * array.length)];

  // Pressurised modules are closed skins with a dark seam below the plates.
  function casing(
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    h: number,
    face: number,
    lid = face,
  ) {
    for (const i of [0, h - 1]) box(x, y, z + i, w, d, 1, lid);
    for (const i of [0, w - 1]) box(x + i, y, z + 1, 1, d, h - 2, face);
    for (const i of [0, d - 1]) box(x, y + i, z + 1, w, 1, h - 2, face);
  }

  // A continuous family of access panels, louvers, corner clamps and cable
  // trenches. Work in local face coordinates to wrap them onto the roof.
  type Skin = "front" | "side" | "roof" | "back" | "port";
  function plates(
    skin: Skin,
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    palette: number[],
    scale = 22,
  ) {
    function paint(u: number, v: number, w: number, h: number, offset: number, d: number, c: number) {
      if (skin === "front") box(x + u, y - offset - d, z + v, w, d, h, c);
      if (skin === "back") box(x + u, y + offset + 1, z + v, w, d, h, c);
      if (skin === "side") box(x + offset + 1, y + u, z + v, d, w, h, c);
      if (skin === "port") box(x - offset - d, y + u, z + v, d, w, h, c);
      if (skin === "roof") box(x + u, y + v, z + offset + 1, w, h, d, c);
    }
    function tile(u: number, v: number, w: number, h: number) {
      if (w > scale && w >= h) {
        const cut = Math.floor(w * (0.35 + 0.3 * random()));
        tile(u, v, cut, h);
        tile(u + cut, v, w - cut, h);
        return;
      }
      if (h > scale) {
        const cut = Math.floor(h * (0.35 + 0.3 * random()));
        tile(u, v, w, cut);
        tile(u, v + cut, w, h - cut);
        return;
      }
      const t = 1 + Math.floor(random() * 3);
      const kind = random(),
        shade = choose(palette);
      paint(u, v, w - 1, h - 1, 0, t, shade);
      if (kind < 0.17 && w >= 7 && h >= 7) {
        paint(u + 1, v + 1, w - 3, h - 3, t, 1, carbon);
        for (let j = 2; j < h - 2; j += 3) paint(u + 1, v + j, w - 3, 1, t + 1, 1, iron);
        if (random() < 0.4) paint(u + 2, v + 1, w - 5, 1, t + 1, 1, amber);
      } else if (kind < 0.34 && w > 7 && h > 7) {
        paint(u + 1, v + 2, w - 3, h - 5, t, 1, black);
        for (let i = 2; i < w - 2; i += 3) paint(u + i, v + 1, 1, h - 3, t + 1, 1, choose(palette));
        paint(u + 2, v + h - 4, w - 5, 1, t + 2, 1, graphite);
      } else if (kind < 0.68 && w > 6 && h > 6) {
        paint(u + 1, v + h - 3, w - 3, 1, t, 1, choose(palette));
        paint(u + w - 3, v + 1, 1, 2, t, 1, deep);
        if (kind < 0.44) paint(u + 1, v + 1, Math.min(5, w - 4), 1, t, 1, random() < 0.5 ? red : ice);
      } else {
        paint(u, v, Math.min(3, w - 1), 1, t, 1, deep);
        if (w > 9 && h > 8) paint(u + w - 3, v + h - 5, 2, 4, t, 1, choose(palette));
      }
    }
    tile(0, 0, width, height);
  }
  function moduleAt(
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    h: number,
    palette: number[],
  ) {
    casing(x, y, z, w, d, h, deep, iron);
    plates("front", x, y, z, w, h, palette);
    plates("side", x + w - 1, y, z, d, h, palette);
    plates("roof", x, y, z + h - 1, w, d, palette);
    plates("back", x, y + d - 1, z, w, h, palette);
    plates("port", x, y, z, d, h, palette);
  }
  function rail(x: number, y: number, z: number, n: number, alongY = false) {
    box(x, y, z + 2, alongY ? 1 : n, alongY ? n : 1, 1, grey);
    for (let i = 0; i < n; i += 5) box(x + (alongY ? 0 : i), y + (alongY ? i : 0), z, 1, 1, 2, iron);
  }
  function truss(x: number, y: number, z: number, n: number, h: number, alongY = false, shade = iron) {
    const point = (u: number, v: number): Point => [x + (alongY ? 0 : u), y + (alongY ? u : 0), z + v];
    for (let i = 0; i < n; i += h) {
      const end = Math.min(n, i + h);
      line(point(i, 0), point(end, h), shade);
      line(point(i, h), point(end, 0), shade);
      line(point(i, 0), point(i, h), black);
    }
    for (const v of [0, h]) line(point(0, v), point(n, v), shade);
  }
  function antenna(x: number, y: number, z: number, n: number) {
    box(x - 2, y - 2, z, 5, 5, 6, black);
    box(x - 1, y - 1, z + 6, 3, 3, 4, iron);
    box(x, y, z + 10, 1, 1, n - 9, grey);
    box(x - 2, y, z + 12, 5, 1, 1, red);
    box(x, y, z + n, 1, 1, 2, ember);
  }
  function radiator(x: number, y: number, z: number, count: number) {
    box(x, y, z, 11, count * 3, 2, graphite);
    for (let i = 0; i < count; i++) {
      box(x, y + 3 * i, z + 2, 11, 1, 2, grey);
      box(x + 1, y + 3 * i, z + 4, 9, 1, 1, bone);
    }
  }

  // An irregular keel gives the station a suspended silhouette.
  moduleAt(28, 61, 33, 159, 83, 22, machinery);
  for (const [x, y, w, d, z] of [
    [35, 57, 35, 40, 12],
    [59, 97, 32, 33, 19],
    [82, 66, 46, 52, 21],
    [138, 54, 24, 55, 17],
    [144, 101, 36, 38, 12],
    [113, 119, 21, 18, 25],
  ]) {
    moduleAt(x, y, z, w, d, 35 - z, hull);
    for (let i = 3; i < w - 3; i += 6) {
      const end = Math.ceil(2 + random() * (z - 4));
      box(x + i, y + 1, end, 4, 5, z - end, graphite);
      box(x + i, y, end + 1, 1, 1, z - end, iron);
      box(x + i, y + 1, end + 2, 4, 5, 1, i % 12 === 3 ? red : grey);
    }
  }
  for (const [x, y] of [
    [44, 81],
    [155, 124],
    [117, 87],
    [142, 72],
  ]) {
    for (let z = 3; z <= 23; z++) disk(2, x, y, z, z < 7 ? 8 : 7, z % 5 === 0 ? teal : black, 5.6);
    disk(2, x, y, 8, 6, plasma);
    disk(2, x, y, 7, 3, arc);
  }
  for (let i = 0; i < 5; i++) {
    const x = 56 + i * 23;
    box(x, 53, 31, 15, 6, 20, black);
    box(x, 52, 32, 15, 1, 1, red);
    for (let j = 0; j < 6; j++) box(x, 51, 34 + j * 3, 15, 2, 1, j === 2 ? amber : iron);
    box(x - 2, 49, 30, 3, 9, 22, teal);
  }

  next("Борта и свод");
  moduleAt(22, 59, 52, 35, 91, 106, hull);
  moduleAt(153, 56, 47, 44, 92, 120, hull);
  moduleAt(56, 61, 133, 99, 84, 17, daytime);
  // Upper and lower bulkheads contour the octagonal throat.
  for (let i = 0; i < 15; i++)
    for (const z of [55 + i, 132 - i]) {
      for (const x of [57, 138 + i]) {
        box(x, 57, z, 15 - i, 88, 1, graphite);
        box(x, 57, z, 15 - i, 2, 1, iron);
      }
    }
  // A second row of stepped housing at the rear, with a service spine.
  moduleAt(40, 148, 49, 20, 20, 87, machinery);
  moduleAt(151, 148, 35, 22, 24, 110, daytime);
  for (const x of [26, 179]) {
    casing(x, 148, 54, 12, 10, 74, deep);
    for (let z = 49; z < 132; z += 11) box(x - 1, 145, z, 14, 15, 3, iron);
  }
  box(66, 145, 139, 81, 3, 3, black);
  box(65, 147, 140, 82, 1, 1, ice);
  truss(55, 149, 131, 99, 8, false, blue);

  next("Стапели");
  // Five successive ribs lead through the open slipway.
  for (const [j, y] of [51, 59, 81, 108, 142].entries()) {
    const frame = j === 0 ? grey : j === 1 ? red : deep;
    for (let i = 0; i < 4; i++) {
      const loop: Point[] = [
        [56 + i, y, 69],
        [71, y, 54 + i],
        [138, y, 54 + i],
        [153 - i, y, 69],
        [153 - i, y, 118],
        [138, y, 133 - i],
        [71, y, 133 - i],
        [56 + i, y, 118],
        [56 + i, y, 69],
      ];
      for (let k = 1; k < loop.length; k++) line(loop[k - 1], loop[k], i === 0 ? graphite : frame, 2);
    }
    for (const x of [61, 146]) {
      box(x, y - 2, 71, 3, 5, 42, black);
      for (let z = 71; z < 114; z += 7) {
        box(x, y - 3, z, 3, 5, 5, iron);
        box(x, y - 4, z, 3, 1, 1, j % 2 === 0 ? amber : ice);
      }
    }
    box(72, y - 2, 129, 66, 5, 3, graphite);
    for (let k = 0; k < 5; k++) box(75 + k * 13, y - 3, 129, 7, 1, 1, j === 0 ? amber : ice);
  }
  for (const x of [60, 149]) {
    for (let z = 76; z <= 116; z += 15) {
      box(x - 1, 56, z, 3, 90, 3, deep);
      box(x, 56, z + 1, 1, 90, 1, red);
      truss(x, 57, z + 3, 87, 5, true);
    }
    for (const y of [61, 86, 113]) {
      box(x - 3, y, 78, 7, 14, 17, carbon);
      box(x - 3, y, 94, 7, 14, 2, y === 86 ? red : ochre);
      box(x < 100 ? x + 4 : x - 5, y + 2, 81, 2, 10, 7, y === 61 ? grey : iron);
      box(x < 100 ? x + 6 : x - 6, y + 3, 86, 1, 8, 1, ice);
    }
  }

  next("Посадочная палуба");
  casing(65, 14, 45, 82, 51, 10, black, iron);
  for (let x = 68; x < 146; x += 12) {
    truss(x, 14, 36, 46, 8, true);
    line([x, 14, 45], [x, 58, 30], deep, 2);
  }
  truss(65, 13, 45, 81, 7, false, blue);
  for (const x of [64, 143]) {
    box(x, 13, 52, 4, 46, 4, grey);
    box(x, 13, 54, 4, 2, 2, red);
    rail(x + 1, 14, 56, 36, true);
  }
  for (let x = 70; x < 142; x += 8) {
    box(x, 12, 51, 4, 2, 2, red);
    box(x, 13, 50, 3, 1, 1, amber);
  }
  for (let x = 70; x < 142; x += 6) {
    box(x, 16, 55, 5, 131, 1, x % 12 === 10 ? deep : iron);
    for (let y = 20; y < 145; y += 10) box(x, y, 56, 5, 1, 1, graphite);
  }
  for (const x of [74, 134]) {
    box(x, 17, 56, 3, 130, 1, black);
    box(x + 1, 17, 57, 1, 130, 1, saffron);
    for (let y = 20; y < 143; y += 7) box(x, y, 58, 3, 1, 1, ice);
  }
  for (let i = 0; i < 16; i++) box(105, 18 + 8 * i, 56, 2, 4, 1, grey);
  // Approach chevrons and a pair of strapped cargo boxes parked clear of the lane.
  for (let i = 0; i < 3; i++)
    for (const side of [-1, 1]) {
      const x = 105 + side * 5,
        y = 21 + 6 * i;
      line([x, y + 4, 56], [x + side * 7, y, 56], bone);
    }
  for (const [x, y, paint] of [
    [80, 24, saffron],
    [124, 34, bone],
  ]) {
    box(x - 1, y - 1, 56, 10, 17, 1, graphite);
    box(x, y, 57, 8, 15, 6, paint);
    for (let i = 1; i < 14; i += 3) box(x + 1, y + i, 63, 6, 1, 1, paint);
    for (const i of [1, 12]) {
      box(x, y + i, 63, 8, 1, 1, iron);
      box(x + 7, y + i, 57, 1, 1, 7, iron);
    }
    box(x + 2, y - 1, 58, 4, 1, 4, deep);
    box(x + 2, y - 2, 60, 2, 1, 1, brass);
  }
  for (let i = 0; i < 4; i++) {
    const x = 82 + i * 16;
    box(x, 61, 126, 5, 79, 3, iron);
    for (let y = 72; y < 135; y += 12) box(x, y, 125, 5, 6, 1, ice);
  }

  next("Шлюзы и шлюпки");
  // Exposed lift tracks, pressure doors and three orange rescue pods.
  moduleAt(17, 38, 54, 26, 48, 46, hull);
  moduleAt(24, 43, 113, 30, 26, 50, daytime);
  for (let i = 0; i < 3; i++) {
    const x = 24 + 10 * i;
    for (let z = 63; z < 92; z++) {
      const t = Math.min(z - 63, 91 - z),
        r = t < 2 ? 2.2 : 4;
      disk(2, x, 32, z, r, t === 0 ? black : t === 2 ? grey : t < 5 ? saffron : red);
    }
    box(x - 2, 28, 81, 5, 2, 5, canopy);
    box(x - 1, 27, 84, 3, 1, 1, ice);
    box(x - 2, 27, 69, 5, 2, 2, bone);
    for (const sign of [-1, 1]) box(x + sign * 4, 29, 61, 1, 10, 32, deep);
    for (const z of [66, 77, 87]) box(x - 3, 34, z, 6, 9, 2, black);
  }
  for (const z of [53, 93, 106, 136]) {
    box(12, 25, z, 46, 20, 2, black);
    rail(13, 25, z + 2, 44);
    truss(16, 25, z - 6, 39, 6, false, iron);
    for (let i = 0; i < 4; i++) box(18 + i * 11, 24, z, 5, 1, 1, z === 93 ? amber : teal);
  }
  for (const x of [14, 50]) {
    box(x, 33, 25, 3, 4, 121, deep);
    box(x, 31, 25, 1, 2, 121, iron);
    for (let z = 32; z < 143; z += 10) box(x - 1, 31, z, 5, 7, 1, grey);
  }
  box(20, 41, 96, 35, 14, 11, deep);
  box(23, 39, 98, 28, 2, 4, canopy);
  for (let i = 0; i < 6; i++) box(26 + i * 4, 38, 100, 3, 1, 1, amber);
  for (const y of [76, 105, 137]) {
    casing(11, y, 72, 13, 18, 56, graphite, grey);
    for (let z = 78; z < 127; z += 6) box(9, y + 1, z, 2, 16, 3, iron);
  }
  for (const z of [45, 139]) {
    box(13, 48, z, 13, 98, 4, black);
    truss(11, 52, z + 3, 94, 7, true, blue);
    for (let y = 53; y < 147; y += 10) box(11, y, z + 3, 4, 1, 1, iron);
  }
  moduleAt(18, 84, 150, 34, 46, 16, hull);
  radiator(24, 88, 167, 10);
  radiator(37, 99, 167, 8);

  next("Центр управления");
  // Starboard tower. Keep a few large quiet surfaces amongst the machinery.
  moduleAt(155, 37, 44, 39, 47, 48, machinery);
  moduleAt(161, 44, 103, 31, 35, 59, daytime);
  moduleAt(151, 99, 158, 40, 46, 26, daytime);
  casing(156, 32, 90, 41, 40, 21, iron, teal);
  for (let i = 0; i < 2; i++) {
    const z = 92 + i * 9;
    box(153, 30, z, 46, 37, 2, grey);
    box(156, 31, z + 2, 41, 2, 5, canopy);
    box(196, 32, z + 2, 1, 36, 5, canopy);
    for (let j = 0; j < 8; j++) {
      box(158 + j * 5, 30, z + 4, 3, 1, 1, j % 3 === 0 ? amber : ice);
      box(157 + j * 5, 30, z + 2, 1, 1, 5, deep);
    }
    for (let j = 0; j < 7; j++) box(197, 33 + j * 5, z + 4, 1, 3, 1, j % 2 === 1 ? ice : teal);
    rail(154, 30, z + 2, 43);
    rail(198, 30, z + 2, 36, true);
  }
  // A band of amber windows around the flight control deck.
  casing(147, 95, 174, 47, 54, 9, graphite, grey);
  for (let x = 149; x < 193; x += 4) box(x, 94, 178, 3, 1, 2, x % 3 === 0 ? brass : amber);
  for (let y = 97; y < 147; y += 4) box(194, y, 178, 1, 3, 2, amber);
  box(146, 94, 181, 50, 57, 2, bone);
  box(148, 97, 183, 46, 52, 1, teal);
  for (const [x, y, w, d, h] of [
    [153, 101, 20, 16, 9],
    [153, 124, 26, 18, 7],
    [183, 119, 6, 23, 12],
  ]) {
    casing(x, y, 184, w, d, h, iron, bone);
    for (let j = 1; j < d - 2; j += 4) box(x + 1, y + j, 184 + h, w - 2, 2, 1, grey);
  }
  antenna(157, 106, 193, 24);
  antenna(170, 129, 191, 20);
  antenna(186, 126, 196, 15);
  for (let x = 162; x < 187; x += 7) box(x, 97, 184, 4, 3, 2, graphite);
  for (const z of [48, 82, 111, 139]) {
    box(153, 38, z, 42, 11, 2, graphite);
    for (let x = 156; x < 192; x += 4) box(x, 36, z, 3, 2, 1, teal);
    box(155, 35, z + 1, 38, 1, 1, z === 139 ? brass : scarlet);
    rail(154, 37, z + 2, 40);
  }
  for (let z = 52; z < 79; z += 5) {
    box(157, 30, z, 33, 7, 4, black);
    box(160, 29, z, 26, 1, 1, z === 62 ? amber : iron);
    box(159, 28, z + 2, 29, 3, 1, teal);
  }
  for (const x of [153, 188]) {
    box(x, 29, 47, 5, 7, 36, deep);
    for (let z = 51; z < 83; z += 7) box(x, 28, z, 5, 2, 3, grey);
  }
  box(163, 38, 119, 26, 4, 19, grey);
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 5; j++) {
      const x = 165 + i * 7 + j;
      box(x, 37, 121 + j * 2, 4, 1, 2, scarlet);
      box(x, 37, 123 + j * 2, 4, 1, 2, red);
    }
  for (let y = 52; y < 146; y += 12) {
    const length = y % 24 === 4 ? 51 : 45;
    box(198, y, 56, 5, 7, length, deep);
    box(202, y + 1, 58, 2, 5, length - 4, grey);
    for (let z = 62; z < 100; z += 11) box(203, y, z, 2, 7, 2, iron);
    box(204, y + 1, 89, 1, 5, 4, red);
    box(202, y, 102, 1, 7, 1, amber);
  }
  for (const y of [63, 73, 113, 123, 133]) {
    box(199, y, 103, 6, 5, 41, black);
    box(204, y, 105, 2, 5, 36, red);
    box(206, y + 1, 107, 1, 3, 32, scarlet);
    for (let z = 107; z < 142; z += 8) box(203, y - 1, z, 5, 7, 2, iron);
  }
  for (const z of [55, 102, 139]) {
    truss(207, 56, z, 88, 6, true, blue);
    box(196, 54, z + 6, 12, 92, 1, graphite);
    rail(207, 54, z + 7, 92, true);
  }
  for (let i = 0; i < 4; i++) {
    const y = 69 + i * 19;
    casing(198, y, 24, 11, 16, 22, deep, teal);
    plates("side", 208, y, 24, 16, 21, daytime, 13);
    box(186, y + 3, 31, 14, 9, 7, graphite);
    box(202, y, 46, 4, 14, 2, iron);
    box(200, y + 2, 48, 8, 10, 5, deep);
    box(208, y + 4, 30, 1, 8, 2, red);
  }
  // Recessed rotary transfer coupling on the long wall.
  for (let x = 197; x < 213; x++) {
    const rim = Math.abs(x - 206) > 4;
    disk(0, x, 97, 117, rim ? 14 : 16, rim ? iron : teal, 11.1);
  }
  disk(0, 211, 97, 117, 11.3, carbon);
  disk(0, 212, 97, 117, 10, black);
  disk(0, 212, 97, 117, 10, ember, 8.4);
  disk(0, 213, 97, 117, 13, deep, 11);
  disk(0, 213, 97, 117, 6, grey);
  disk(0, 214, 97, 117, 4, graphite);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    line(
      [214, 97 + 8 * Math.cos(a), 117 + 8 * Math.sin(a)],
      [214, 97 + 14 * Math.cos(a), 117 + 14 * Math.sin(a)],
      graphite,
      2,
    );
  }

  next("Верхний причал");
  casing(59, 22, 145, 91, 67, 8, black, deep);
  for (let x = 63; x < 148; x += 10) {
    truss(x, 22, 137, 40, 7, true, iron);
    line([x, 28, 137], [x, 50, 126], graphite, 2);
  }
  truss(60, 21, 138, 89, 7, false, iron);
  box(58, 20, 145, 93, 3, 3, grey);
  for (let x = 59; x < 150; x += 8) box(x, 19, 145, 5, 1, 3, x % 3 === 0 ? red : iron);
  box(59, 21, 149, 90, 2, 2, scarlet);
  for (let x = 64; x < 149; x += 13) box(x, 20, 149, 7, 1, 1, amber);
  for (const x of [63, 142]) {
    box(x, 24, 153, 3, 69, 1, grey);
    for (let y = 25; y < 92; y += 6) box(x, y, 153, 3, 3, 1, brass);
    rail(x, 24, 154, 65, true);
  }
  for (let x = 69; x < 141; x += 9) {
    box(x, 24, 153, 8, 70, 1, iron);
    for (let y = 25; y < 95; y += 23) box(x, y, 153, 2, 3, 1, teal);
  }
  for (const y of [103, 112, 121, 130]) {
    box(57, y, 149, 93, 5, 4, graphite);
    box(58, y, 153, 91, 5, 2, blue);
    for (let x = 63; x < 146; x += 14) box(x, y, 155, 5, 5, 2, grey);
  }
  moduleAt(63, 102, 155, 23, 26, 11, machinery);
  for (let i = 0; i < 3; i++) radiator(92 + i * 13, 105, 156, 10);
  for (const i of [0, 1]) {
    const y = 90 + i * 10;
    box(48, y, 151, 108, 6, 3, black);
    rail(53, y, 154, 98);
    truss(56, y, 145, 99, 6, false, i === 0 ? iron : teal);
  }

  next("Обшивка и галереи");
  // Small details establish the scale. The ladder landings connect to the
  // corresponding decks behind the two foreground maintenance shafts.
  function ladder(x: number, y: number, z: number, h: number) {
    for (const i of [0, 4]) box(x + i, y, z, 1, 1, h, iron);
    for (let i = 1; i < h; i += 3) box(x, y, z + i, 5, 1, 1, teal);
    for (let i = 2; i < h; i += 17) {
      box(x - 1, y - 1, z + i, 7, 3, 1, deep);
      box(x - 1, y + 1, z + i, 1, 10, 2, graphite);
      box(x + 5, y + 1, z + i, 1, 10, 2, graphite);
      put(x - 1, y - 1, z + i + 1, brass);
    }
  }
  function conduit(x: number, y: number, z: number, h: number, c: number) {
    box(x, y + 2, z, 2, 5, h, black);
    box(x, y, z, 2, 2, h, c);
    for (let i = 1; i < h - 1; i += 6) box(x - 1, y - 1, z + i, 4, 3, 1, iron);
  }
  // Lower lifting machinery, guide rail and airlock identification.
  casing(15, 34, 26, 36, 29, 19, graphite, blue);
  for (let i = 0; i < 5; i++) {
    const x = 20 + i * 6;
    conduit(x, 30, 28, 18, i === 1 ? scarlet : iron);
    box(x, 29, 45, 4, 6, 2, black);
    put(x + 2, 29, 44, ice);
  }
  box(12, 31, 24, 42, 11, 3, iron);
  box(15, 32, 23, 38, 8, 1, black);
  ladder(14, 22, 27, 111);
  ladder(50, 25, 105, 48);
  for (let z = 96; z < 137; z += 4) box(22, 32, z, 18, 8, 1, iron);
  for (const x of [20, 38, 42, 46]) conduit(x, 32, 109, 24, x === 42 ? ochre : deep);
  for (const x of [26, 33, 42]) {
    box(x, 39, 139, 5, 4, 21, iron);
    box(x + 1, 37, 140, 4, 3, 19, x === 42 ? blue : bone);
    for (const z of [141, 150, 157]) box(x, 36, z, 5, 1, 1, teal);
  }
  box(24, 35, 144, 23, 2, 10, deep);
  for (const [i, row] of ["0100111", "1100001", "0100111", "0100100", "1110111"].entries())
    for (let j = 0; j < row.length; j++)
      if (row[j] === "1") box(28 + 2 * j, 34, 146 + (4 - i), 2, 1, 1, bone);
  box(26, 34, 144, 19, 1, 1, red);
  for (let i = 0; i < 5; i++) box(26 + i * 6, 38, 154, 4, 4, 2, graphite);
  box(24, 33, 154, 29, 10, 1, graphite);
  truss(22, 33, 154, 32, 5);
  for (let i = 0; i < 5; i++) box(23 + i * 7, 32, 156, 3, 1, 1, i === 0 ? amber : brass);

  // Segmented piping beyond the windows of the traffic control centre.
  ladder(148, 33, 47, 105);
  for (const x of [158, 188, 193]) {
    conduit(x, 34, 112, 46, x === 193 ? ochre : iron);
    box(x, 31, 118, 1, 3, 18, black);
    for (const z of [117, 132, 147, 155]) box(x - 1, 32, z, 4, 4, 2, grey);
  }
  for (const x of [164, 168, 181, 185]) {
    box(x, 35, 115, 3, 6, 3, deep);
    box(x, 34, 116, 2, 2, 1, x === 168 ? ice : iron);
  }
  for (let z = 0; z < 5; z++) box(181, 34, 144 + 3 * z, 6, 10, 1, teal);
  for (let i = 0; i < 8; i++) {
    const x = 158 + i * 4;
    box(x, 26, 86, 2, 7, 5, graphite);
    box(x, 25, 86, 2, 1, 2, i === 2 || i === 6 ? brass : teal);
    box(x, 27, 46, 2, 10, 3, deep);
  }
  // Hull joints over the ventral thruster racks.
  casing(145, 34, 21, 26, 24, 23, iron, graphite);
  plates("front", 145, 34, 21, 26, 21, machinery, 10);
  for (let i = 0; i < 7; i++) {
    const x = 147 + i * 6;
    box(x, 32, 20, 5, 14, 13, black);
    box(x, 31, 22, 3, 1, 10, i === 2 || i === 3 ? scarlet : iron);
    box(x, 30, 21, 3, 1, 1, i === 0 || i === 4 ? amber : teal);
    box(x, 34, 33, 4, 20, 6, iron);
    box(x, 34, 39, 5, 5, 5, deep);
  }
  for (let y = 54; y <= 141; y += 12) {
    box(204, y, 65, 2, 6, 2, deep);
    box(204, y, 81, 1, 6, 5, iron);
    box(205, y + 1, 84, 1, 3, 1, grey);
    box(204, y, 92, 2, 6, 3, graphite);
    for (let z = 68; z < 81; z += 3) box(204, y, z, 2, 5, 1, z === 77 && y % 24 === 6 ? ochre : teal);
  }
  casing(209, 60, 122, 8, 14, 35, black, iron);
  for (let i = 0; i < 10; i++) box(217, 58, 124 + 3 * i, 3, 17, 1, blue);
  box(214, 64, 120, 3, 5, 2, red);
  for (const y of [54, 60, 68, 75]) {
    box(195, y, 113, 15, 2, 3, iron);
    box(206, y, 114, 4, 2, 10, deep);
  }
  for (let y = 88; y < 144; y += 9) {
    box(197, y, 145, 5, 5, 21, deep);
    box(202, y, 147, 2, 6, 14, blue);
    box(204, y + 2, 151, 1, 3, 9, teal);
    box(197, y, 166, 4, 3, 2, grey);
  }
  truss(204, 87, 163, 56, 5, true, teal);
  for (const y of [90, 107, 126, 139]) box(194, y, 163, 11, 2, 2, iron);
  for (const y of [69, 85, 100, 115, 130]) {
    const x = 208;
    box(x, y, 46, 4, 6, 7, graphite);
    for (let i = 0; i < 3; i++) box(x + 4, y, 46 + 2 * i, 1, 6, 1, grey);
    box(x + 1, y, 26, 4, 3, 19, iron);
    box(x + 5, y, 31, 2, 3, 9, black);
    box(x + 5, y, 41, 2, 3, 2, ochre);
  }
  // Upper maintenance hatch and lines to the instrument platform.
  for (let i = 0; i < 3; i++) {
    const x = 165 + i * 10;
    box(x, 46, 163, 8, 25, 1, graphite);
    for (let k = 1; k < 24; k += 3) box(x, 46 + k, 164, 8, 1, 2, teal);
  }
  for (const [x, y] of [
    [32, 114],
    [173, 138],
    [182, 115],
  ]) {
    const z = x === 32 ? 172 : 194;
    box(x - 3, y - 3, z - 11, 7, 7, 11, deep);
    disk(2, x, y, z, 4, iron);
    for (let j = 0; j < 4; j++) disk(2, x, y, z + 1 + j, Math.sqrt(16 - j * j), pale);
  }
  antenna(45, 120, 172, 24);
  antenna(25, 98, 172, 16);
  for (let x = 95; x < 143; x += 4) {
    box(x, 140, 153, 2, 8, 7, graphite);
    box(x, 141, 160, 2, 4, 2, blue);
  }
  rail(69, 142, 161, 76);
  for (let y = 47; y < 88; y += 5) {
    for (const x of [66, 140]) box(x, y, 153, 2, 3, 1, y % 3 === 0 ? saffron : grey);
  }
  for (const x of [63, 143]) {
    box(x, 21, 137, 3, 3, 16, blue);
    line([x, 21, 141], [x, 37, 127], iron, 2);
  }
  next("Портовый кран");
  // The trussed boom is counterbalanced by the machinery on the outer arm.
  casing(29, 43, 159, 24, 28, 8, deep, teal);
  for (let z = 165; z <= 176; z++) disk(2, 41, 55, z, z % 4 === 0 ? 10 : 9, z % 3 === 0 ? iron : ochre);
  for (const x of [35, 47])
    for (const y of [50, 60]) {
      line([x, y, 174], [41, y, 205], saffron, 2);
      box(x, y, 176, 2, 2, 14, red);
    }
  for (const z of [179, 186, 190]) box(31, 47, z, 21, 17, 2, z === 190 ? deep : ochre);
  box(36, 49, 179, 11, 12, 10, iron);
  box(35, 48, 182, 13, 14, 4, canopy);
  box(35, 47, 185, 13, 1, 1, amber);
  for (const y of [50, 60]) {
    truss(6, y, 190, 90, 7, false, saffron);
    box(6, y, 197, 91, 1, 2, red);
    line([8, y, 199], [41, y, 208], graphite);
    line([41, y, 208], [92, y, 199], graphite);
    box(40, y, 196, 3, 1, 13, saffron);
  }
  box(6, 51, 190, 91, 9, 1, graphite);
  for (let x = 7; x < 96; x += 6) {
    box(x, 49, 190, 1, 13, 1, iron);
    box(x, 50, 197, 2, 11, 1, black);
  }
  box(7, 49, 198, 89, 1, 1, iron);
  for (let x = 9; x < 95; x += 7) put(x, 49, 199, grey);
  box(6, 49, 188, 19, 13, 10, deep);
  for (let x = 7; x <= 22; x += 4) box(x, 48, 188, 3, 1, 10, iron);
  box(39, 49, 207, 5, 13, 2, red);
  put(41, 55, 209, ember);
  box(83, 50, 187, 11, 11, 4, graphite);
  for (const x of [85, 91]) box(x, 55, 171, 1, 1, 16, black);
  box(84, 53, 170, 9, 5, 3, saffron);
  for (let i = 0; i < 3; i++) box(85 + i * 3, 52, 170, 1, 1, 3, black);

  next(editingLayer);
  const cx = 110,
    cz = 169;
  for (const x of [99, 119])
    for (const y of [39, 69]) {
      box(x - 2, y - 2, 154, 7, 8, 2, graphite);
      box(x, y, 156, 3, 3, 6, grey);
    }
  // Octagonal orange fuselage with a narrowing armoured cockpit.
  for (let y = 32; y <= 87; y++) {
    const taper = Math.max(0, y - 70);
    const w = 14 - Math.floor(taper * 0.52);
    const h = 12 - Math.floor(taper * 0.54);
    for (let z = -h; z <= h; z++) {
      const r = w - Math.max(0, Math.abs(z) - h + 5);
      const color =
        z < -h + 3 ? black : y === 36 || y === 53 || y === 66 ? scarlet : z === h ? saffron : red;
      box(cx - r, y, cz + z, 2 * r + 1, 1, 1, color);
    }
  }
  // Exhaust rings face the open end of the upper dock.
  for (let y = 19; y < 34; y++) {
    const radius = y < 24 ? 10.6 : y < 28 ? 11 : 12;
    const c = y === 19 || y === 27 ? grey : y === 23 ? iron : y === 30 ? saffron : graphite;
    disk(1, cx, y, cz, radius, c, 7.5);
  }
  disk(1, cx, 24, cz, 8, canopy);
  disk(1, cx, 23, cz, 7, plasma);
  disk(1, cx, 22, cz, 5, ice);
  disk(1, cx, 20, cz, 6.8, black, 5.2);
  disk(1, cx, 21, cz, 2, arc);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    box(cx + Math.cos(a) * 10 - 1, 21, cz + Math.sin(a) * 10 - 1, 3, 9, 3, i % 2 === 0 ? iron : deep);
  }
  for (const sign of [-1, 1]) {
    // Swept outriggers and their own recessed ion drives.
    for (let j = 12; j <= 30; j++) {
      const y = 38 + Math.round((30 - j) * 0.86);
      box(cx + sign * j, 32, 164, 1, y - 31, 3, j > 27 ? pale : red);
      box(cx + sign * j, y, 166, 1, 6, 2, scarlet);
    }
    const x = cx + sign * 20;
    for (let y = 29; y < 64; y++) {
      const radius = y > 55 ? 6 - (y - 55) * 0.55 : 6;
      disk(1, x, y, 165, radius, y === 33 || y === 48 || y === 49 ? bone : y < 33 ? graphite : red);
    }
    disk(1, x, 28, 165, 5.6, iron);
    disk(1, x, 27, 165, 5.6, grey);
    disk(1, x, 26, 165, 4.7, black);
    disk(1, x, 25, 165, 3.1, plasma);
    for (let k = 0; k < 10; k++) box(x - 1, 32 + k * 0.42, 170 + k, 3, 16 - k, 1, k < 7 ? red : pale);
    box(x - 2, 36, 171, 5, 10, 1, graphite);
    box(x, 45, 171, 1, 7, 1, ice);
    for (const y of [38, 63]) box(cx + sign * 14 - 1, y, 164, 3, 4, 9, saffron);
    box(cx + sign * 14, 43, 165, 1, 12, 4, scarlet);
    box(cx + sign * 15, 46, 166, 1, 7, 2, bone);
    box(cx + sign * 11, 34, 176, 1, 33, 1, bone);
  }
  box(102, 37, 181, 17, 16, 1, scarlet);
  for (let i = 0; i < 5; i++) box(104, 38 + i * 3, 182, 13, 2, 1, deep);
  box(100, 55, 181, 21, 3, 1, pale);
  box(106, 54, 182, 9, 6, 1, pale);
  for (let y = 64; y < 79; y++) {
    const taper = Math.max(0, y - 68);
    const h = 6 - Math.ceil(taper * 0.46),
      w = 9 - Math.floor(taper * 0.53);
    box(cx - w, y, 178 - Math.floor(taper * 0.5), w * 2 + 1, 1, h, y === 64 ? bone : canopy);
    box(cx, y, 179 - Math.floor(taper * 0.5), 1, 1, h, red);
  }
  for (let x = 81; x <= 139; x += 58) put(x, 32, 167, ember);
  // Reinforced shrouds and thermal tiles on the small cargo vehicle.
  for (const sign of [-1, 1]) {
    const x = cx + sign * 10;
    for (let j = 0; j < 5; j++) box(x, 36 + j * 5, 178, 1, 3, 3, j === 2 ? iron : ochre);
    for (let j = 0; j < 5; j++)
      box(cx + sign * 14, 40 + j * 4, 171, 1, 2, 3, j === 1 ? brass : scarlet);
    for (let j = 0; j < 4; j++) box(cx + sign * 24, 36 + j * 4, 167, 1, 2, 2, deep);
  }
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI * i) / 5;
    put(cx + 9 * Math.cos(a), 18, cz + 9 * Math.sin(a), i % 3 === 1 ? brass : deep);
  }
  doc.notes = ["Обшивка, металл и стекло", "Огни и ионные двигатели"];
  doc.render = {
    ground: false,
    background: "color",
    backgroundColor: 0x34485c,
    sunYaw: -130,
    sunPitch: 51,
    sunPower: 2.25,
    sunColor: 0xffefcd,
    sunSize: 5,
    skyPower: 1.16,
    skyColor: 0x9dc8ee,
    horizon: 0xb2ddff,
    exposure: -0.86,
    contrast: 1.04,
    saturation: 1.02,
    denoise: 0.78,
    bloom: 0.2,
    threshold: 1.25,
    radius: 12,
    vignette: 0.18,
  };
  return doc;
}

export const shipyard: Example = {
  id: "Shipyard",
  name: "Орбитальная верфь",
  view: { target: [111, 86, 106], zoom: 1.075, yaw: -1.11, pitch: 0.39 },
  layer: editingLayer,
  color: 1,
  detail: { target: [118, 64, 149], zoom: 2.07, yaw: -0.78, pitch: 0.48 },
  create,
};
