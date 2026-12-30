import type { SceneNode } from "../graph.ts";
import type { District } from "./district.ts";

// An express eases into one terminal, reverses, then returns to its exact
// starting position on the first frame of the next loop. Keys are relative
// to the vehicle's parent so the entire line can be moved in the editor.
function shuttle(node: SceneNode, amplitude: number, phase: number) {
  const [x, y, z] = node.t;
  for (let frame = 0; frame <= 240; frame += 12) {
    const t = (frame * Math.PI) / 120 + phase;
    node.keys.push({ frame, t: [x + Math.round(amplitude * Math.sin(t)), y, z], r: node.r });
  }
}

export function transit({ zone, model, place, c }: District) {
  const site = zone("canal-transit", "Канальная линия", 4, [512, 344, 4]);
  const traffic = zone("express-trains", "Экспрессы", 6, [512, 344, 72]);
  const bridges = zone("bridges", "Въездные мосты", 4, [512, 320, 4]);
  const central = zone("terminal", "Центральный вокзал", 4, [512, 432, 8]);
  const sky = zone("ships", "Воздушный порт", 6, [512, 372, 580]);

  const road = model("bridge", "Арочный мост", [72, 256, 56], ({ box, line }) => {
    // On each bank the road descends sixteen cells in sixty-four.
    for (let y = 0; y < 256; y++) {
      const across = y >= 64 && y < 192;
      const deck = Math.min(16, Math.floor(Math.min(y, 255 - y) / 4));
      const base = across ? deck - 4 : 0;
      box(4, y, base, 64, 1, deck - base + 1, c.zinc);
      box(8, y, deck, 56, 1, 1, c.asphalt);
      for (const x of [9, 62]) box(x, y, deck + 1, 1, 1, 1, c.cream);
      for (const x of [20, 35, 50])
        if (y % 12 < 6) box(x, y, deck + 1, 2, 1, 1, x === 35 ? c.flame : c.bone);
      for (const x of [4, 64]) {
        box(x, y, deck + 1, 4, 1, 4, c.rust);
        const rise = Math.max(0, Math.round(23 - 22 * ((y - 128) / 89) ** 2));
        if (y % 9 === 0 && rise > 0) box(x + 1, y, deck + 4, 2, 2, rise, c.shell);
        box(x, y, deck + 4 + rise, 4, 1, 4, c.red);
        box(x, y, deck + 8 + rise, 4, 1, 1, c.amber);
      }
    }
    for (const y of [69, 173]) {
      box(4, y, 0, 64, 14, 15, c.zinc);
      line([2, y, 12], [2, y + 11, 25], c.gold, 3);
    }
    for (const y of [39, 128, 222]) {
      const d = y === 128 ? 16 : 8;
      for (const x of [17, 47]) {
        box(x - 4, y, d + 1, 8, 15, 4, x === 17 ? c.red : c.chalk);
        box(x - 3, y + 4, d + 4, 6, 7, 3, c.darkPane);
        box(x - 3, y + 5, d + 7, 6, 5, 1, x === 17 ? c.red : c.chalk);
        for (const u of [x - 3, x + 2]) box(u, y + 15, d + 2, 2, 1, 2, c.pearl);
      }
    }
  });
  for (const x of [192, 832]) place(bridges, road, x, 320, 8);

  const ramp = model("access", "Съезд с моста", [96, 64, 20], ({ box }) => {
    box(0, 0, 0, 96, 64, 1, c.asphalt);
    box(18, 0, 0, 60, 64, 1, c.road);
    for (const x of [13, 79]) {
      box(x, 0, 0, 4, 64, 2, c.bone);
      box(x + 1, 0, 1, 2, 64, 1, c.litWhite);
      for (const y of [4, 52]) {
        box(x - 5, y, 0, 6, 6, 15, c.zinc);
        box(x - 5, y, 13, 6, 6, 4, c.cyan);
        box(x - 5, y, 17, 6, 6, 1, c.gold);
      }
    }
    for (const x of [20, 32, 48, 62, 76])
      for (let y = 1; y < 64; y += 10) box(x, y, 1, 2, 6, 1, x === 48 ? c.gold : c.bone);
    for (const x of [26, 56]) {
      const y = x === 26 ? 14 : 37;
      box(x, y, 1, 13, 21, 5, c.red);
      box(x + 2, y + 6, 6, 9, 12, 3, c.darkPane);
      box(x + 2, y + 6, 9, 9, 10, 1, c.chalk);
      for (const u of [x + 1, x + 9]) box(u, y + 21, 3, 3, 1, 2, c.pearl);
    }
  });
  for (const x of [192, 832]) {
    place(bridges, ramp, x, 160, 8);
    place(bridges, ramp, x, 480, 8, 2);
  }
  const rail = model("rail", "Магнитная эстакада", [128, 48, 68], ({ box, line }) => {
    box(0, 0, 58, 128, 48, 6, c.gun);
    box(0, 0, 64, 128, 48, 4, c.bone);
    for (const y of [0, 44]) {
      box(0, y, 60, 128, 4, 3, c.cyan);
      for (let x = 0; x < 128; x += 16) box(x, y, 58, 2, 4, 7, c.zinc);
    }
    for (const y of [4, 28]) {
      box(0, y, 65, 128, 16, 3, c.black);
      for (let x = 0; x < 128; x += 4) box(x, y, 66, 2, 16, 1, c.pavement);
      for (const v of [2, 12]) box(0, y + v, 67, 128, 2, 1, c.gold);
    }
    box(4, 7, 0, 24, 34, 7, c.navy);
    box(7, 12, 7, 18, 24, 51, c.zinc);
    box(6, 11, 9, 20, 26, 4, c.red);
    box(5, 16, 16, 6, 16, 29, c.chalk);
    for (const y of [12, 32]) {
      line([16, y, 29], [31, y, 58], c.bone, 5);
      line([16, y, 39], [0, y, 56], c.bone, 5);
    }
  });
  for (let i = 0; i < 8; i++) place(site, rail, 128 * i + 64, 344, 4);

  const engine = model("express", "Скоростной состав", [176, 20, 20], ({ box }) => {
    for (let car = 0; car < 3; car++) {
      const x = car * 58 + 2;
      box(x, 4, 0, 56, 12, 4, c.black);
      box(x + 2, 1, 3, 52, 18, 13, c.chalk);
      box(x + 1, 2, 3, 54, 16, 12, c.bone);
      box(x, 4, 4, 56, 12, 10, c.darkPane);
      box(x + 2, 1, 7, 52, 18, 6, c.petrol);
      for (let u = 4; u < 50; u += 6) box(x + u, 1, 8, 4, 18, 4, c.litGold);
      for (const u of [11, 44]) box(x + u, 0, 4, 4, 20, 10, c.red);
      box(x + 3, 0, 4, 50, 20, 2, c.rose);
      box(x + 3, 2, 15, 50, 16, 3, c.red);
      for (const v of [4, 13]) box(x + 6, v, 18, 40, 3, 2, c.bone);
      box(x + 21, 8, 18, 14, 4, 1, c.zinc);
      if (car < 2) box(x + 56, 5, 3, 2, 10, 10, c.gun);
    }
    for (let i = 0; i < 7; i++) {
      const w = 18 - 2 * i;
      box(i, 10 - w / 2, 4, 2, w, 4 + i, c.chalk);
      box(174 - i, 10 - w / 2, 4, 2, w, 4 + i, c.chalk);
    }
    for (const x of [1, 173])
      for (const y of [4, 14]) box(x, y, 6, 2, 2, 2, x === 1 ? c.pearl : c.signal);
  });
  const first = place(traffic, engine, 512, 332, 72, 0, "Восточный экспресс");
  const second = place(traffic, engine, 512, 356, 72, 2, "Западный экспресс");
  shuttle(first, 380, -Math.PI / 16);
  shuttle(second, -380, -Math.PI / 4);

  // Clock face, roof windows and retail arcade above the train steps.
  const station = model("depot", "Подземный вестибюль", [128, 128, 80], ({ box, disk, line }) => {
    box(2, 0, 4, 124, 128, 5, c.pavement);
    for (let x = 0; x <= 124; x += 4) box(x, 0, 0, 4, 128, 5, c.gun);
    box(8, 22, 9, 112, 74, 16, c.navy);
    box(14, 26, 24, 100, 62, 22, c.darkPane);
    box(6, 20, 24, 116, 80, 6, c.bone);
    box(7, 20, 26, 114, 80, 2, c.cyan);
    for (const y of [16, 94]) {
      for (let x = 12; x < 118; x += 13) {
        box(x, y, 10, 5, 8, 35, c.gold);
        box(x + 1, y, 15, 3, 9, 21, c.amber);
      }
      box(6, y, 43, 116, 13, 6, c.bone);
    }
    for (let j = -34; j <= 34; j++) {
      const z = Math.round(25 * Math.sqrt(1 - (j / 34) ** 2));
      box(11, 60 + j, 45, 106, 1, z + 1, c.marine);
      if (j % 8 === 0) box(11, 60 + j, 46 + z, 106, 1, 1, c.cyan);
      for (let x = 12; x < 118; x += 13) box(x, 60 + j, 46 + z, 3, 1, 2, c.bone);
    }
    for (let y = 0; y < 26; y++) box(42, y, 8, 44, 1, y + 1, c.zinc);
    box(43, 13, 26, 42, 16, 32, c.shell);
    box(44, 20, 56, 40, 17, 23, c.shell);
    for (let i = 0; i < 6; i++) disk(1, 64, 12 + i, 55, 20, c.gold);
    disk(1, 64, 11, 55, 17, c.cream);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      box(63 + 14 * Math.cos(a), 10, 54 + 14 * Math.sin(a), 2, 2, 2, c.black);
    }
    line([64, 10, 55], [54, 10, 62], c.navy, 2);
    line([64, 10, 55], [70, 10, 63], c.navy, 2);
    for (const x of [20, 108]) {
      box(x, 5, 8, 3, 3, 53, c.red);
      box(x - 1, 4, 60, 5, 5, 5, c.pearl);
    }
  });
  for (const x of [448, 576]) place(central, station, x, 448, 8);
  const platform = model("stop", "Посадочный перрон", [128, 16, 32], ({ box }) => {
    box(0, 0, 0, 128, 16, 5, c.zinc);
    box(0, 0, 4, 128, 2, 1, c.amber);
    for (let i = 3; i < 124; i += 12) box(i, 11, 0, 3, 5, 24, c.zinc);
    box(0, 1, 24, 128, 15, 5, c.red);
    box(0, 0, 24, 128, 2, 1, c.cream);
  });
  for (const x of [448, 576]) place(central, platform, x, 376, 67);

  const blimp = model("airship", "Почтовый дирижабль", [160, 56, 64], ({ box, oval, disk }) => {
    // The nose points towards the eastern district.
    oval(79.5, 27.5, 37, 74, 26, 26, (u, _v, z) => {
      if (u < 25 || u > 135) return c.red;
      if (u < 29 || u > 131 || u === 81 || u === 82) return c.gold;
      if (z >= 32 && z < 40) return c.rust;
      if (z === 40 || z === 31) return c.amber;
      return z > 42 ? c.chalk : c.bone;
    });
    for (let i = 2; i < 28; i++) {
      box(i, 26, 36, 1, 4, Math.round(28 - i / 2), c.red);
      box(i, 26, i / 2 + 9, 1, 4, 32, c.rust);
      box(i, 0, 36, 1, 56, 3, c.red);
    }
    for (const u of [67, 78, 89]) {
      box(u, 1, 32, 5, 54, 6, c.cyan);
    }
    for (const side of [2, 52]) {
      box(97, side, 40, 21, 2, 10, c.red);
      box(102, side, 39, 2, 2, 5, c.rose);
    }
    box(60, 20, 5, 44, 16, 12, c.gun);
    box(64, 21, 1, 36, 14, 6, c.red);
    for (let u = 64; u < 98; u += 6) box(u, 20, 6, 4, 16, 5, c.cream);
    for (const y of [10, 46]) {
      box(33, y - 2, 16, 32, 5, 7, c.red);
      for (let i = 30; i < 37; i++) disk(0, i, y, 19, 4, i < 32 ? c.cyan : c.gun);
    }
  });
  const ship = place(sky, blimp, 228, 285, 662);
  shuttle(ship, 86, Math.PI / 8);
  return first;
}
