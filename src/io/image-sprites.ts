import type { MeshVolume } from "./mesh-profile.ts";
import type { RasterImage } from "./image.ts";
import { surface } from "./mesh-write.ts";

function target(width: number, height: number) {
  if (width * height > 16777216 || Math.max(width, height) > 8192)
    throw new Error("Слишком большой спрайт для PNG. Сократите область экспорта.");
  const data = new Uint8ClampedArray(4 * width * height);
  const zBuffer = new Float32Array(width * height).fill(-Infinity);
  function put(x: number, y: number, depth: number, rgb: number, light = 1) {
    const p = x + y * width;
    if (depth <= zBuffer[p]) return;
    zBuffer[p] = depth;
    data[p * 4] = (rgb >> 16) * light;
    data[p * 4 + 1] = ((rgb >> 8) & 255) * light;
    data[p * 4 + 2] = (rgb & 255) * light;
    data[p * 4 + 3] = 255;
  }
  return { width, height, data, put };
}

// A one-pixel projection per grid coordinate. Nearer cells win independently
// of chunk storage order. The six bases keep screen-right and screen-up fixed.
const bases = {
  top: [1, 2, 3],
  bottom: [1, -2, -3],
  front: [1, 3, -2],
  back: [-1, 3, 2],
  left: [-2, 3, -1],
  right: [2, 3, 1],
};

export function planarSprite(
  volume: MeshVolume,
  palette: Uint32Array,
  view: keyof typeof bases = "top",
) {
  const basis = bases[view];
  const size = basis.map((axis) => volume.size[Math.abs(axis) - 1]);
  const out = target(size[0], size[1]);
  volume.forEach((x, y, z, c) => {
    const p = [x, y, z];
    const q = basis.map((axis, i) => (axis < 0 ? size[i] - 1 - p[-axis - 1] : p[axis - 1]));
    out.put(q[0], size[1] - q[1] - 1, q[2], palette[c]);
  });
  return out;
}

// Integer 2:1 diamonds and no antialiasing. Project adjacent faces onto a
// shared pixel grid, interpolating view depth at each pixel's centre.
export function isoSprite(volume: MeshVolume, palette: Uint32Array, turn = 0) {
  const [sx, sy, sz] = volume.size;
  const height = sx + sy + 2 * sz,
    width = 2 * (sx + sy);
  const out = target(width, height);
  const signX = turn === 1 || turn === 2 ? -1 : 1;
  const signY = turn >= 2 ? -1 : 1;
  const flip = turn % 2 === 1;
  const sideY = flip ? sx : sy;
  function project(p: readonly number[]) {
    const x = signX > 0 ? p[0] : sx - p[0],
      y = signY > 0 ? p[1] : sy - p[1];
    const a = flip ? y : x,
      b = flip ? x : y;
    return [2 * (a + b), sideY + 2 * sz + a - b - 2 * p[2], a - b + p[2]];
  }
  const facing = flip ? [-signX, signY, 1] : [signX, -signY, 1];
  surface(volume, (origin, axis, side, w, h, color) => {
    if (side !== facing[axis]) return;
    const u = (axis + 1) % 3,
      v = (axis + 2) % 3;
    const b = [...origin],
      c = [...origin];
    b[u] += w;
    c[v] += h;
    const p = project(origin),
      q = project(b),
      r = project(c);
    const dx = q[0] - p[0],
      dy = q[1] - p[1],
      ex = r[0] - p[0],
      ey = r[1] - p[1];
    const determinant = dx * ey - dy * ex;
    const minX = p[0] + Math.min(0, dx) + Math.min(0, ex);
    const maxX = p[0] + Math.max(0, dx) + Math.max(0, ex);
    const minY = p[1] + Math.min(0, dy) + Math.min(0, ey);
    const maxY = p[1] + Math.max(0, dy) + Math.max(0, ey);
    const shade = axis === 2 ? 1 : axis === (flip ? 0 : 1) ? 0.82 : 0.64;
    for (let y = minY; y < maxY; y++)
      for (let x = minX; x < maxX; x++) {
        const a = x + 0.5 - p[0],
          b = y + 0.5 - p[1];
        const s = (a * ey - b * ex) / determinant,
          t = (b * dx - a * dy) / determinant;
        if (s < 0 || s > 1 || t < 0 || t > 1) continue;
        out.put(x, y, p[2] + s * (q[2] - p[2]) + t * (r[2] - p[2]), palette[color], shade);
      }
  });
  return out;
}

export function spritePNG(sprite: RasterImage, scale = 1) {
  const { width, height, data } = sprite;
  if (width * height * scale * scale > 33554432 || Math.max(width, height) * scale > 8192)
    throw new Error("Уменьшите кратность спрайта.");
  const source = document.createElement("canvas");
  source.width = width;
  source.height = height;
  const base = source.getContext("2d");
  if (!base) throw Error("Недоступен холст для спрайта.");
  base.putImageData(new ImageData(data, width, height), 0, 0);
  let canvas = source;
  if (scale > 1) {
    canvas = document.createElement("canvas");
    canvas.width = width * scale;
    canvas.height = height * scale;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw Error("Недоступен холст для спрайта.");
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  }
  return new Promise<Blob>((resolve, reject: (reason: unknown) => void) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Не удалось записать спрайт."))),
      "image/png",
    ),
  );
}
