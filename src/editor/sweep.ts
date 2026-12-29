import type { Point } from "../model/volume.ts";
import type { Brush } from "./brushes.ts";
import type { CellVisitor } from "./mask.ts";

// Wide freehand and line strokes are a union of short horizontal spans.
// A bitset represents the union, including mirrors, before testing the
// selection or touching history. One 256³ grid needs at most 2 MiB.
export function sweep(
  size: Point,
  brush: Brush,
  normal: Point,
  centres: readonly Point[],
  visit: CellVisitor,
) {
  const [sx, sy, sz] = size,
    stride = Math.ceil(sx / 32);
  const bits = new Uint32Array(stride * sy * sz);
  const [mx, my, mz] = brush.mirror;
  function range(y: number, z: number, lo: number, hi: number) {
    const row = stride * (y + z * sy),
      left = row + (lo >> 5),
      right = row + (hi >> 5);
    const a = -1 << (lo & 31),
      b = -1 >>> (31 - (hi & 31));
    if (left === right) bits[left] |= a & b;
    else {
      bits[left] |= a;
      for (let i = left + 1; i < right; i++) bits[i] = 0xffffffff;
      bits[right] |= b;
    }
  }
  function spans(y: number, z: number, lo: number, hi: number) {
    range(y, z, lo, hi);
    if (mx) range(y, z, sx - 1 - hi, sx - 1 - lo);
  }
  const r = brush.radius,
    extra = Number(brush.even),
    max = r + extra,
    half = extra / 2;
  const flat = brush.flatTip ? normal.findIndex(Boolean) : -1,
    round = brush.tip === "round";
  const rr = Math.max((r + half + 0.25) ** 2, 0.75);
  for (const [x, y, z] of centres) {
    for (let k = flat === 2 ? 0 : -r; k <= (flat === 2 ? 0 : max); k++) {
      const iz = z + k;
      if (iz < 0 || iz >= sz) continue;
      for (let j = flat === 1 ? 0 : -r; j <= (flat === 1 ? 0 : max); j++) {
        const iy = y + j;
        if (iy < 0 || iy >= sy) continue;
        let left = flat === 0 ? x : x - r,
          right = flat === 0 ? x : x + max;
        if (round) {
          const d = rr - (flat === 2 ? 0 : (k - half) ** 2) - (flat === 1 ? 0 : (j - half) ** 2);
          if (d < 0) continue;
          if (flat !== 0) {
            const width = Math.sqrt(d);
            left = x + Math.ceil(half - width);
            right = x + Math.floor(half + width);
          }
        }
        left = Math.max(0, left);
        right = Math.min(sx - 1, right);
        if (left > right) continue;
        spans(iy, iz, left, right);
        if (my) spans(sy - 1 - iy, iz, left, right);
        if (mz) {
          spans(iy, sz - 1 - iz, left, right);
          if (my) spans(sy - 1 - iy, sz - 1 - iz, left, right);
        }
      }
    }
  }
  for (let i = 0; i < bits.length; i++) {
    let m = bits[i];
    if (!m) continue;
    const base = (i % stride) * 32,
      row = Math.floor(i / stride),
      y = row % sy,
      z = Math.floor(row / sy);
    while (m) {
      visit(base + 31 - Math.clz32(m & -m), y, z);
      m &= m - 1;
    }
  }
}

export function cost(brush: Brush, a: Point, b: Point) {
  const diameter = brush.radius * 2 + 1 + Number(brush.even);
  const steps = Math.max(...a.map((v, i) => Math.abs(v - b[i]))) + 1;
  return (1 << brush.mirror.filter(Boolean).length) * steps * diameter ** (brush.flatTip ? 2 : 3);
}
