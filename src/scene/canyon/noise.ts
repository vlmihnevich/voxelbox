// Deterministic integer noise. The landscape must be identical in the
// gallery worker, the release scripts and the regression test.
export function hash(x: number, y: number, seed = 0) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = Math.imul(h ^ (h >>> 15), 1911520717);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// Smooth value noise in -1..1 with one feature per lattice cell.
export function noise(x: number, y: number, seed = 0) {
  const i = Math.floor(x),
    j = Math.floor(y);
  let u = x - i,
    v = y - j;
  u = u * u * (3 - 2 * u);
  v = v * v * (3 - 2 * v);
  const a = hash(i, j, seed),
    b = hash(i + 1, j, seed),
    c = hash(i, j + 1, seed),
    d = hash(i + 1, j + 1, seed);
  return 2 * (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) - 1;
}

export const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
export function smooth(from: number, to: number, value: number) {
  const t = clamp((value - from) / (to - from), 0, 1);
  return t * t * (3 - 2 * t);
}

// Broad shapes are evaluated every eighth cell and interpolated. Fine
// erosion is added afterwards, so the saving is not visible in the rock.
export function coarseField(edge: number, evaluate: (x: number, y: number) => number) {
  const step = 8,
    n = edge / step + 1;
  const data = new Float32Array(n * n);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) data[j * n + i] = evaluate(i * step, j * step);
  return (x: number, y: number) => {
    const i = Math.floor(x / step),
      j = Math.floor(y / step);
    const u = x / step - i,
      v = y / step - j;
    const at = j * n + i;
    const a = data[at],
      b = data[at + 1],
      c = data[at + n],
      d = data[at + n + 1];
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}

// Distance to a polyline, with the position along it in 0..1.
export function nearest(path: readonly (readonly [number, number])[], x: number, y: number) {
  let best = Infinity,
    along = 0;
  for (let i = 0; i + 1 < path.length; i++) {
    const [ax, ay] = path[i],
      [bx, by] = path[i + 1];
    const dx = bx - ax,
      dy = by - ay;
    const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    const d = Math.hypot(x - ax - t * dx, y - ay - t * dy);
    if (d < best) {
      best = d;
      along = (i + t) / (path.length - 1);
    }
  }
  return { distance: best, along };
}

// Catmull–Rom subdivision keeps river bends round at world scale.
export function curve(points: readonly (readonly [number, number])[], parts = 8) {
  const result: [number, number][] = [];
  const at = (i: number) => points[clamp(i, 0, points.length - 1)];
  for (let i = 0; i + 1 < points.length; i++)
    for (let k = 0; k < parts; k++) {
      const t = k / parts;
      const f = (axis: 0 | 1) => {
        const a = at(i - 1)[axis],
          b = at(i)[axis],
          c = at(i + 1)[axis],
          d = at(i + 2)[axis];
        return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
      };
      result.push([f(0), f(1)]);
    }
  const [x, y] = points[points.length - 1];
  result.push([x, y]);
  return result;
}

// Positive inside a convex outline, in cells from its nearest edge.
export function inset(outline: readonly (readonly [number, number])[], x: number, y: number) {
  let distance = Infinity;
  for (const [i, [ax, ay]] of outline.entries()) {
    const [bx, by] = outline[(i + 1) % outline.length];
    const dx = bx - ax,
      dy = by - ay;
    distance = Math.min(distance, (dx * (y - ay) - dy * (x - ax)) / Math.hypot(dx, dy));
  }
  return distance;
}
