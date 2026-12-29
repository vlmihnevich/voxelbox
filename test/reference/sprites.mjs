import { VoxelDocument } from "../../src/model/document.ts";
import { VoxelVolume } from "../../src/model/volume.ts";
import { initialData } from "../../src/scene/graph.ts";
import { encodeSceneVox } from "../../src/io/vox-scene.ts";
import { writeFileSync, readFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
export function spriteFixtures() {
  const shapes = {};
  function create(name, size, visit) {
    const v = new VoxelVolume(size);
    for (let z = 0; z < size[2]; z++)
      for (let y = 0; y < size[1]; y++)
        for (let x = 0; x < size[0]; x++) {
          const c = visit(x, y, z);
          if (c) v.set(x, y, z, c);
        }
    const doc = new VoxelDocument(v);
    Object.assign(doc.palette, {
      1: 0xa09280,
      2: 0x22d5ff,
      3: 0xfc435d,
      ...(["Unit", "Duo", "Tiny", "SlabA"].includes(name) ? {} : { 4: 0x3560b1 }),
    });
    shapes[name] = initialData(doc, name);
  }
  create("Unit", [5, 6, 7], (x, y, z) => (x === 1 && y === 2 && z === 3 ? 1 : 0));
  create("Duo", [5, 6, 7], (x, y, z) =>
    y === 2 && z === 1 && (x === 1 || x === 2)
      ? 1
      : x === 2 && z === 2 && y === 2
        ? 2
        : x === 2 && z === 2 && y === 3
          ? 3
          : 0,
  );
  create("SlabA", [5, 6, 7], (x, y, z) =>
    x + y + z === 0 ? 1 : x === 4 && y === 5 && z === 6 ? 2 : 0,
  );
  create("Tiny", [1, 1, 1], () => 1);
  create("Xpair", [2, 1, 1], (x) => x + 1);
  create("Zpair", [1, 1, 2], (x, y, z) => z + 1);
  create("Quad", [2, 2, 1], (x, y) => 1 + x + 2 * y);
  create("Wall", [6, 6, 6], (x, y, z) => (y === 4 ? 1 : y === 1 && x === 2 && z === 3 ? 2 : 0));
  create("Step", [5, 5, 5], (x, y, z) =>
    y === 4 || (y === 3 && (x === 1 || x === 2) && z > 1 && z < 4)
      ? 1
      : y === 0 && x === 2 && z === 0
        ? 2
        : 0,
  );
  create("Terrace", [5, 7, 5], (x, y, z) =>
    z === 0 && x < 2
      ? 1
      : x === 4 && y === 0 && z > 1
        ? 2
        : (x + 7 * y + 3 * z) % 6 === 3
          ? 3 + (x % 2)
          : 0,
  );
  const gaps = [1, 2, 3, 4, 5, 6, 7, 8, 10, 16, 31, 64, 100, 127];
  create("Shade", [5 * gaps.length, 128, 9], (x, y, z) => {
    if (y === 127) return 1;
    if (y !== 127 - gaps[Math.floor(x / 5)]) return 0;
    return (z === 5 && x % 5 === 2) || (z === 1 && [1, 2].includes(x % 5)) ? 2 : 0;
  });
  create("Full", [7, 6, 5], () => 1);
  create("Hanging", [21, 13, 26], (x, y, z) => {
    const disc = (x - 10) ** 2 + (y - 6) ** 2;
    if (z === 25 && disc < 36) return 2;
    if (z === 0 && disc <= 16) return 4;
    if (z % 5 === 0 && disc > 9 && disc < 25) return 3;
    if (z > 8 && x === 10 && y === 6) return 1;
    return (x === 0 || x === 20) && y === 4 && z & 1 ? 4 : 0;
  });
  create("MazeGrid", [29, 27, 11], (x, y, z) => {
    const gap = (x * 39 + y * 491 + 97 * z) % 27;
    if (z === 0) return gap < 25 ? 1 : 0;
    if ((x % 3 === 0 || y % 4 === 2) && z <= (x * y + 3 * x + y) % 11 && gap < 22) return 2 + (gap % 3);
    return 0;
  });
  let seed = 3092764;
  create("Cascade", [13, 11, 9], (x, y, z) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const top = Math.floor((x + 2 * y) / 5);
    if (x === 12 && y === 9 && z === 8) return 3;
    if (seed >>> 24 < 26 && z > top) return 3;
    if (z > top || ((seed >>> 12) & 31) < 6) return 0;
    return 1 + (seed % 4);
  });
  return shapes;
}

export function pixels(path) {
  const data = readFileSync(path),
    width = data.readUInt32BE(16),
    height = data.readUInt32BE(20);
  if (!width || !height || width * height > 16777216) throw Error("Unexpected sprite dimensions");
  const rgba = execFileSync(
    "ffmpeg",
    ["-v", "error", "-i", path, "-f", "rawvideo", "-pix_fmt", "rgba", "-"],
    { maxBuffer: 68000000 },
  );
  if (rgba.length !== width * height * 4) throw Error("Expected a single PNG.");
  return { width, height, rgba };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [dir] = process.argv.slice(2);
  if (!dir) throw Error("Pass a folder for the synthetic controls.");
  mkdirSync(dir, { recursive: true });
  for (const [name, data] of Object.entries(spriteFixtures()))
    writeFileSync(join(dir, name + ".vox"), encodeSceneVox(data), { flag: "wx" });
}
