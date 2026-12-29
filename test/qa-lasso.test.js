import test from "node:test";
import assert from "node:assert/strict";
import { VoxelVolume } from "../src/model/volume.ts";
import { OrbitCamera } from "../src/view/camera.ts";
import { screenSelection } from "../src/editor/screen.ts";

// Independent crossing count. Coordinates are deliberately non-integral so
// caching one test at the pixel centre cannot replace the mathematical test.
function contains(points, x, y) {
  let crossings = 0;
  for (let i = 0; i < points.length; i++) {
    let a = points[i],
      b = points[(i + 1) % points.length];
    if (a[1] > b[1]) [a, b] = [b, a];
    if (y < a[1] || y >= b[1]) continue;
    const area = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
    if (area > 0) crossings++;
  }
  return crossings % 2 === 1;
}

test("lasso tests subpixel centres through depth, with crossed edges, repeats and off-canvas vertices", () => {
  const v = new VoxelVolume([19, 13, 11]),
    camera = new OrbitCamera(v.size);
  const w = 319,
    h = 237;
  for (let x = 0; x < 19; x++)
    for (let y = 0; y < 13; y++) for (let z = 0; z < 11; z++) v.set(x, y, z, 255);
  const outline = [
    [42.1, 87.7],
    [287.01, 87.7],
    [287.01, 87.7],
    [129.42, 132.2],
    [210.5, 380.1],
    [166.95, 122.05],
    [44.01, 167.21],
    [199.5, 53.8],
    [110.14, -32.5],
    [54.6, 202.4],
    [42.1, 87.7],
  ];
  for (const projection of ["ortho", "perspective"]) {
    camera.projection = projection;
    const selection = screenSelection(v, camera.matrix(w, h).elements, w, h, outline, true);
    let count = 0;
    v.forEach((x, y, z) => {
      const [u, t] = camera.screen([x + 0.5, y + 0.5, z + 0.5], w, h);
      const inside = contains(outline, u, t);
      count += Number(inside);
      assert.equal(selection.mask.has(x, y, z), inside, `${projection} ${x} ${y} ${z}`);
    });
    assert.equal(selection.mask.count, count);
    assert.ok(count > 0 && count < v.count);
  }
});
