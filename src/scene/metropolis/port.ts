import type { District } from "./district.ts";

// Quay walls surround an inlet. Building and vessel origins are on the water
// surface, four cells below the road deck.
export function waterfront({ zone, model, place, c }: District) {
  const docks = zone("docks", "Гавань «Восток»", 0, [512, 128, 4]);
  const promenade = zone("boulevard", "Огни бульваров", 5, [512, 512, 8]);

  const pier = model("pier", "Причал паромов", [64, 128, 64], ({ box, line }) => {
    box(0, 0, 0, 52, 128, 5, c.navy);
    box(0, 2, 5, 49, 124, 2, c.road);
    box(50, 1, 4, 2, 126, 2, c.cyan);
    for (let j = 0; j < 8; j++) {
      box(52, j * 16 + 5, 0, 4, 5, 9, c.zinc);
      box(52, j * 16 + 5, 8, 4, 5, 1, c.amber);
      box(6, j * 16, 6, 1, 8, 1, c.chalk);
    }
    box(10, 11, 7, 27, 106, 13, c.zinc);
    box(35, 12, 9, 3, 104, 8, c.litGold);
    box(8, 9, 19, 35, 110, 4, c.bone);
    for (let j = 0; j < 8; j++) {
      const y = 14 + j * 14;
      box(9, y, 8, 3, 3, 34, c.gold);
      line([10, y, 40], [38, y, 20], c.bone, 3);
      line([12, y, 38], [46, y, 28], c.gold, 2);
      if (j < 7)
        for (let x = 12; x <= 43; x++) {
          const z = Math.round(39 - 0.33 * (x - 12));
          box(x, y, z, 1, 15, 2, x === 43 ? c.cream : x % 8 === 0 ? c.darkPane : c.red);
        }
    }
    box(41, 4, 15, 3, 117, 3, c.copper);
    for (let y = 12; y < 127; y += 10) {
      box(41, y, 6, 3, 3, 13, c.gun);
      box(40, y, 14, 5, 2, 2, c.litWhite);
    }
  });
  for (const y of [64, 192]) {
    place(docks, pier, 416, y, 4);
    place(docks, pier, 608, y, 4, 2);
  }

  const liner = model("liner", "Речной трамвай", [36, 104, 32], ({ box }) => {
    for (let y = 2; y < 102; y++) {
      const w = Math.min(17, 2 + Math.floor(y * 0.6), Math.floor((118 - y) * 0.65));
      box(18 - w, y, 0, 2 * w, 1, 7, c.black);
      box(18 - w, y, 6, 2 * w, 1, 2, c.copper);
      box(20 - w, y, 8, 2 * w - 4, 1, 2, c.chalk);
      if (w > 10) {
        box(19 - w, y, 4, 2 * w - 2, 1, 1, c.cyan);
        box(20 - w, y, 10, 1, 1, 1, c.cream);
        box(15 + w, y, 10, 1, 1, 1, c.cream);
      }
    }
    box(9, 28, 10, 18, 59, 12, c.red);
    box(8, 27, 13, 20, 60, 6, c.darkPane);
    box(7, 26, 19, 22, 62, 4, c.chalk);
    box(12, 36, 23, 12, 20, 6, c.zinc);
    for (let i = 0; i < 8; i++) box(8, 30 + 7 * i, 14, 20, 5, 4, c.litTint);
    for (const y of [66, 80]) box(13, y, 23, 10, 4, 5, c.marine);
  });
  place(docks, liner, 480, 91, 4);
  place(docks, liner, 551, 181, 4, 2);
  place(docks, liner, 72, 290, 4, 1);
  place(docks, liner, 929, 290, 4, 3);
  const median = model("median", "Стела порта", [48, 96, 84], ({ box, disk, line }) => {
    for (let z = 0; z < 9; z++) disk(2, 24, 38, z, 23, z === 7 ? c.cyan : c.seal);
    box(17, 30, 9, 14, 16, 21, c.gold);
    for (const x of [12, 32]) box(x, 34, 9, 4, 7, 53, c.marine);
    for (let y = 31; y <= 40; y++) disk(1, 24, y, 52, 23, y === 31 ? c.cream : c.gold, 19);
    for (let j = 0; j < 4; j++) {
      line([9, 30 - j, 53], [24, 30 - j, 64], c.cyan, 2);
      line([24, 30 - j, 64], [39, 30 - j, 53], c.cyan, 2);
      line([9, 30 - j, 53], [24, 30 - j, 42], c.cyan, 2);
      line([24, 30 - j, 42], [39, 30 - j, 53], c.cyan, 2);
    }
    // The inner prism is mounted to the ring on a bronze axle.
    box(8, 31, 51, 33, 4, 4, c.copper);
    box(8, 30, 51, 3, 4, 4, c.copper);
    box(37, 30, 51, 3, 4, 4, c.copper);
    disk(1, 24, 30, 53, 6, c.amber);
    box(22, 33, 59, 4, 4, 25, c.chalk);
    box(22, 33, 79, 4, 4, 5, c.signal);
  });
  place(docks, median, 512, 53, 4);

  // The same road segment is placed along x or y. Its vehicle stream sits
  // between the pavement strips, avoiding the underpasses and ferry docks.
  const lane = model("lane", "Поток такси", [24, 94, 17], ({ box }) => {
    for (const x of [1, 21]) {
      box(x, 1, 0, 2, 92, 1, c.road);
      for (let y = 12; y < 92; y += 32) {
        box(x, y, 0, 2, 2, 13, c.shell);
        box(x === 1 ? 1 : 16, y, 12, 7, 2, 1, c.shell);
        box(x === 1 ? 5 : 16, y, 11, 3, 2, 1, c.pearl);
      }
    }
    for (let k = 0; k < 5; k++) {
      const y = [8, 20, 46, 52, 74][k];
      const x = k % 2 ? 14 : 4;
      box(x, y, 0, 6, 13, 4, k === 1 ? c.flame : k === 2 ? c.red : c.seal);
      box(x + 1, y + 2, 4, 4, 8, 2, c.black);
      box(x + 1, y + 5, 5, 4, 4, 1, c.gold);
      box(x, y, 1, 6, 1, 2, k % 2 ? c.rose : c.cream);
      box(x, y + 12, 1, 6, 1, 2, k % 2 ? c.cream : c.rose);
    }
  });
  for (let i = 1; i < 8; i++)
    for (let j = 0; j < 8; j++) {
      if (j >= 4 && ((j !== 4 && j !== 5) || i < 3 || i > 5))
        place(promenade, lane, 128 * i, 128 * j + 64, 8);
      else if (j < 2 && (i === 2 || i === 6)) place(promenade, lane, 128 * i, 128 * j + 64, 8);
      if (i >= 4 && i <= 6 && j !== 3 && j !== 4 && (i !== 4 || (j !== 1 && j !== 6)))
        place(promenade, lane, 128 * j + 64, 128 * i, 8, 1);
    }

  const lamps = model("lamps", "Огни причала", [128, 8, 35], ({ box }) => {
    box(0, 5, 0, 128, 2, 3, c.gun);
    box(0, 5, 3, 128, 2, 1, c.cyan);
    for (let x = 3; x < 128; x += 16) {
      box(x, 4, 0, 3, 4, 18, c.bone);
      box(x, 3, 17, 3, 5, 3, c.pearl);
      if (x % 64 === 3) {
        box(x, 4, 18, 2, 2, 16, c.gold);
        box(x + 2, 4, 22, 9, 1, 8, c.rose);
      }
    }
  });
  for (const i of [0, 2, 5, 7]) place(promenade, lamps, i * 128 + 64, 252, 8);
}
