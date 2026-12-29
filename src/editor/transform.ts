import { makeFragment, visitFragment, type Fragment } from "./region.ts";
import { mapVec3, validSize, type Vec3, type Point, type VoxelWriter } from "../model/volume.ts";

// Inverse sample each target cell centre. Exact quarter turns stay on the
// integer path so four turns always restore every index and empty margin.
export function turnFragment(fragment: Fragment, axis: number, degrees: number) {
  if (![0, 1, 2].includes(axis) || !Number.isFinite(degrees)) return null;
  if (degrees % 90 === 0) return rotateFragment(fragment, axis, degrees / 90);
  const angle = ((degrees % 360) * Math.PI) / 180;
  const cos = Math.cos(angle),
    sin = Math.sin(angle);
  const a = (axis + 1) % 3,
    b = (axis + 2) % 3;
  const size: Vec3 = [...fragment.size],
    w = size[a],
    h = size[b];
  size[a] = Math.round(Math.abs(w * cos) + Math.abs(h * sin));
  size[b] = Math.round(Math.abs(h * cos) + Math.abs(w * sin));
  if (!validSize(size)) return null;
  const [width, height, depth] = fragment.size;
  const input = new Uint8Array(width * height * depth);
  visitFragment(fragment, (x, y, z, index) => {
    input[x + width * (y + height * z)] = index;
  });
  const stride = [1, width, width * height],
    target = [0, 0, 0];
  return makeFragment(size, fragment.origin, fragment.masked, (push) => {
    for (let j = 0; j < size[b]; j++)
      for (let i = 0; i < size[a]; i++) {
        const u = i + 0.5 - size[a] / 2,
          v = j + 0.5 - size[b] / 2;
        const x = Math.floor(cos * u + sin * v + w / 2);
        const y = Math.floor(-sin * u + cos * v + h / 2);
        if (x < 0 || x >= w || y < 0 || y >= h) continue;
        target[a] = i;
        target[b] = j;
        const start = x * stride[a] + y * stride[b];
        for (let k = 0; k < size[axis]; k++) {
          const index = input[start + k * stride[axis]];
          if (!index) continue;
          target[axis] = k;
          push(target[0], target[1], target[2], index);
        }
      }
  });
}

function remap(
  fragment: Fragment,
  size: Point,
  map: (x: number, y: number, z: number, index: number, push: VoxelWriter) => void,
) {
  if (!validSize(size)) return null;
  return makeFragment(size, fragment.origin, fragment.masked, (push) => {
    visitFragment(fragment, (x, y, z, index) => map(x, y, z, index, push));
  });
}

export function rotateFragment(fragment: Fragment, axis: number, turns = 1) {
  if (![0, 1, 2].includes(axis) || !Number.isInteger(turns)) return null;
  const n = ((turns % 4) + 4) % 4;
  if (n === 0) return fragment;
  const size: Vec3 = [...fragment.size],
    a = (axis + 1) % 3,
    b = (axis + 2) % 3;
  const w = size[a],
    h = size[b],
    p = [0, 0, 0];
  if (n !== 2) [size[a], size[b]] = [h, w];
  return remap(fragment, size, (x, y, z, index, push) => {
    p[0] = x;
    p[1] = y;
    p[2] = z;
    const u = p[a],
      v = p[b];
    p[a] = n === 1 ? h - 1 - v : n === 2 ? w - 1 - u : v;
    p[b] = n === 1 ? u : n === 2 ? h - 1 - v : w - 1 - u;
    push(p[0], p[1], p[2], index);
  });
}

export function flipFragment(fragment: Fragment, axis: number) {
  if (![0, 1, 2].includes(axis)) return null;
  const end = fragment.size[axis] - 1;
  return remap(fragment, fragment.size, (x, y, z, index, push) => {
    push(axis === 0 ? end - x : x, axis === 1 ? end - y : y, axis === 2 ? end - z : z, index);
  });
}

export function diagonalFragment(fragment: Fragment, axis: number) {
  if (![0, 1, 2].includes(axis)) return null;
  const a = (axis + 1) % 3,
    b = (axis + 2) % 3,
    size: Vec3 = [...fragment.size];
  [size[a], size[b]] = [size[b], size[a]];
  return remap(fragment, size, (x, y, z, index, push) => {
    if (axis === 0) push(x, z, y, index);
    if (axis === 1) push(z, y, x, index);
    if (axis === 2) push(y, x, z, index);
  });
}

export function scaleFragment(fragment: Fragment, factor: number | Point) {
  const f = typeof factor !== "number" ? factor : [factor, factor, factor];
  if (f.length !== 3 || !f.every((n) => Number.isFinite(n) && n > 0)) return null;
  const size = mapVec3(fragment.size, (n, i) => Math.max(1, Math.round(n * f[i])));
  if (!validSize(size)) return null;
  // Inverse nearest-neighbour sampling. Each source interval maps to a disjoint
  // group of target cells, including empty intervals when scaling down.
  const edge = size.map((n, i) =>
    Array.from({ length: fragment.size[i] + 1 }, (_, x) => Math.ceil((x * n) / fragment.size[i])),
  );
  return remap(fragment, size, (x, y, z, index, push) => {
    for (let k = edge[2][z]; k < edge[2][z + 1]; k++)
      for (let j = edge[1][y]; j < edge[1][y + 1]; j++)
        for (let i = edge[0][x]; i < edge[0][x + 1]; i++) push(i, j, k, index);
  });
}

export function repeatFragment(fragment: Fragment, axis: number, count: number) {
  if (![0, 1, 2].includes(axis) || !Number.isInteger(count) || count < 1) return null;
  const size: Vec3 = [...fragment.size],
    step = size[axis];
  size[axis] *= count;
  return remap(fragment, size, (x, y, z, index, push) => {
    for (let i = 0; i < count; i++) {
      push(x, y, z, index);
      if (axis === 0) x += step;
      if (axis === 1) y += step;
      if (axis === 2) z += step;
    }
  });
}

export function shearFragment(fragment: Fragment, axis: number, first: number, second = 0) {
  if (![0, 1, 2].includes(axis) || !Number.isFinite(first) || !Number.isFinite(second)) return null;
  const a = (axis + 1) % 3,
    b = (axis + 2) % 3,
    size: Vec3 = [...fragment.size];
  const du = Math.round((size[axis] - 1) * first),
    dv = Math.round((size[axis] - 1) * second);
  size[a] += Math.abs(du);
  size[b] += Math.abs(dv);
  const p = [0, 0, 0];
  return remap(fragment, size, (x, y, z, index, push) => {
    p[0] = x;
    p[1] = y;
    p[2] = z;
    p[a] += Math.round(first * p[axis]) - Math.min(0, du);
    p[b] += Math.round(second * p[axis]) - Math.min(0, dv);
    push(p[0], p[1], p[2], index);
  });
}

export function wrapFragment(fragment: Fragment, delta: Point) {
  const size = fragment.size;
  const shifts = delta.map((n, i) => ((n % size[i]) + size[i]) % size[i]);
  return remap(fragment, size, (x, y, z, index, push) => {
    push((x + shifts[0]) % size[0], (y + shifts[1]) % size[1], (z + shifts[2]) % size[2], index);
  });
}
