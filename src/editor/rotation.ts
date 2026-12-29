import { validSize, type Point } from "../model/volume.ts";
import { makeFragment, visitFragment, type Fragment } from "./region.ts";

const clean = (n: number) => (Math.abs(n - Math.round(n)) < 1e-12 ? Math.round(n) : n);

// The three fields apply X, then Y, then Z about the same centre. Each
// row of Rz Ry Rx projects onto one destination axis.
function matrix(degrees: Point) {
  const [x, y, z] = degrees.map((a) => ((a % 360) * Math.PI) / 180);
  const cx = Math.cos(x),
    cy = Math.cos(y),
    cz = Math.cos(z);
  const sx = Math.sin(x),
    sy = Math.sin(y),
    sz = Math.sin(z);
  return [
    cz * cy,
    cz * sy * sx - sz * cx,
    cz * sy * cx + sz * sx,
    sz * cy,
    sz * sy * sx + cz * cx,
    sz * sy * cx - cz * sx,
    -sy,
    cy * sx,
    cy * cx,
  ].map(clean);
}

// The dense index is lazy and private to this draft. Every preview samples
// the original masked cells, even across several drags and changes of view.
export function rotationSampler(source: Fragment) {
  const [w, h, d] = source.size;
  let input: Uint8Array | undefined;
  return (degrees: Point) => {
    const m = matrix(degrees);
    const [a, b, c, e, f, g, i, j, k] = m;
    if ((a === 1 && f === 1 && k === 1) || (w === 1 && h === 1 && d === 1)) return source;
    const size = [0, 3, 6].map((r) =>
      Math.round(Math.abs(m[r]) * w + Math.abs(m[r + 1]) * h + Math.abs(m[r + 2]) * d),
    );
    if (!validSize(size)) return null;
    const [width, height, depth] = size;
    // Signed permutations are exact on the lattice, including mixed even
    // and odd sizes. Only visit occupied cells for these sparse rotations.
    if (m.every(Number.isInteger)) {
      const dx = (width - 1 - a * (w - 1) - b * (h - 1) - c * (d - 1)) / 2;
      const dy = (height - 1 - e * (w - 1) - f * (h - 1) - g * (d - 1)) / 2;
      const dz = (depth - 1 - i * (w - 1) - j * (h - 1) - k * (d - 1)) / 2;
      return makeFragment(size, source.origin, source.masked, (push) => {
        visitFragment(source, (x, y, z, index) =>
          push(
            a * x + b * y + c * z + dx,
            e * x + f * y + g * z + dy,
            i * x + j * y + k * z + dz,
            index,
          ),
        );
      });
    }

    if (!input) {
      const cells = new Uint8Array(w * h * d);
      visitFragment(source, (x, y, z, index) => {
        cells[x + w * (y + h * z)] = index;
      });
      input = cells;
    }
    const lookup = input;
    // R is orthonormal. R-transpose maps destination cell centres back
    // to the original bounding box with a single nearest-neighbour lookup.
    return makeFragment(size, source.origin, source.masked, (push) => {
      for (let z = 0; z < depth; z++) {
        const t = z + 0.5 - depth / 2;
        for (let y = 0; y < height; y++) {
          const v = y + 0.5 - height / 2;
          const ox = e * v + i * t,
            oy = f * v + j * t,
            oz = g * v + k * t;
          for (let x = 0; x < width; x++) {
            const u = x + 0.5 - width / 2;
            const sx = Math.floor(a * u + ox + w / 2),
              sy = Math.floor(b * u + oy + h / 2),
              sz = Math.floor(c * u + oz + d / 2);
            if (sx < 0 || sx >= w || sy < 0 || sy >= h || sz < 0 || sz >= d) continue;
            const index = lookup[sx + w * (sy + h * sz)];
            if (index) push(x, y, z, index);
          }
        }
      }
    });
  };
}
