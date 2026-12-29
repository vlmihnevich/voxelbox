import type { FaceColumns, FaceEnvelope } from "./face.ts";

// FaceColumns has already stopped at every obstruction. A full bounding
// box can be written by rows. Irregular walls keep their individual heights.
export function fullBox({ count, range }: Pick<FaceEnvelope, "count" | "range">) {
  if (!range) return false;
  const { min, max } = range;
  return count === (max[0] - min[0] + 1) * (max[1] - min[1] + 1) * (max[2] - min[2] + 1);
}

export function row(bits: Uint32Array, start: number, n: number) {
  const first = start >>> 5,
    last = (start + n - 1) >>> 5;
  const left = -1 << (start & 31),
    right = 0xffffffff >>> ((-start - n) & 31);
  if (first === last) bits[first] |= left & right;
  else {
    bits[first] |= left;
    bits.fill(0xffffffff, first + 1, last);
    bits[last] |= right;
  }
}

export function columnBits(face: FaceColumns, depth: number, result: FaceEnvelope) {
  const {
    size: [w, h, d],
    axis,
    columns,
    direction,
  } = face;
  const bits = new Uint32Array(Math.ceil((w * h * d) / 32));
  if (result.range && fullBox(result)) {
    const { min, max } = result.range;
    for (let z = min[2]; z <= max[2]; z++)
      for (let y = min[1]; y <= max[1]; y++) row(bits, min[0] + w * (y + h * z), max[0] - min[0] + 1);
  } else {
    const step = direction[axis] * [1, w, w * h][axis];
    for (const {
      point: [x, y, z],
      height,
    } of columns) {
      const n = Math.min(depth, height);
      if (!n) continue;
      let i = x + w * (y + h * z);
      if (axis === 0) row(bits, step < 0 ? i - n + 1 : i, n);
      else for (let j = 0; j < n; j++, i += step) bits[i >>> 5] |= 1 << (i & 31);
    }
  }
  return bits;
}
