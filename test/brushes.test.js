import { test } from "node:test";
import assert from "node:assert/strict";
import { VoxelVolume } from "../src/model/volume.ts";
import { VoxelDocument } from "../src/model/document.ts";
import {
  newBrush,
  line,
  solid,
  visitWrites,
  applyBrush,
  planarFace,
  dab,
  reflected,
} from "../src/editor/brushes.ts";
import { inPolygon, screenSelection } from "../src/editor/screen.ts";
import { brushHit } from "../src/brush.ts";
import { OrbitCamera } from "../src/view/camera.ts";
import { Matrix4 } from "three";

function collect(fn, ...args) {
  const points = [];
  fn(...args, (...p) => points.push(p));
  return points;
}
function fixture() {
  const doc = new VoxelDocument(new VoxelVolume([8, 8, 8]));
  const session = {
    doc,
    active: doc.layers[0],
    editable: true,
    execute(cmd) {
      if (!cmd) return false;
      cmd.redo();
      doc.invalidate();
      this.last = cmd;
      return true;
    },
  };
  return {
    session,
    brush: newBrush(),
    start: [1, 1, 1],
    end: [3, 3, 1],
    normal: [0, 0, 1],
    tool: "add",
    color: 7,
  };
}

test("a gap-free line has identical cells when reversed in any octant", () => {
  for (let x = -3; x <= 3; x++)
    for (let y = -3; y <= 3; y++)
      for (let z = -3; z <= 3; z++) {
        const a = [1, 0, 0],
          b = [x, y, z];
        const points = collect(line, a, b);
        assert.deepEqual(points, collect(line, b, a).reverse());
        for (let i = 1; i < points.length; i++)
          assert.equal(Math.max(...points[i].map((n, j) => Math.abs(n - points[i - 1][j]))), 1);
      }
});
test("round and cubic tips, mirror planes, seam and mask", () => {
  const stroke = fixture(),
    { brush, session } = stroke;
  brush.radius = 1;
  assert.equal(collect(dab, [1, 1, 1], brush).length, 27);
  brush.tip = "round";
  assert.equal(collect(dab, [1, 1, 1], brush).length, 7);
  brush.mirror.fill(true);
  const cells = [];
  reflected(brush, [7, 8, 7], (...cell) => cells.push(cell))(3, 0, 3, 5);
  assert.deepEqual(cells, [
    [3, 0, 3, 5],
    [3, 7, 3, 5],
  ]);
  brush.radius = 0;
  session.selection = { min: [1, 1, 1], max: [2, 2, 2] };
  assert.equal(collect(visitWrites, stroke).length, 2);
  applyBrush(stroke);
  assert.equal(session.doc.visibleVolume.count, 2);
  session.last.undo();
  assert.equal(session.doc.visibleVolume.count, 0);
});
test("shape depth follows clicked normal, flat outlines allow a single pixel", () => {
  const brush = { ...newBrush(), shape: "box", depth: 3, hollow: true };
  const cells = collect(solid, brush, [4, 3, 3], [4, 1, 1], [-1, 0, 0], 1);
  assert.equal(cells.length, 26);
  assert.ok(!cells.some(([x, y, z]) => x === 3 && y === 2 && z === 2));
  brush.depth = 1;
  assert.equal(collect(solid, brush, [0, 0, 0], [2, 2, 0], [0, 0, 1], 1).length, 8);
  assert.equal(collect(solid, brush, [0, 0, 0], [0, 0, 0], [0, 0, 1], 1).length, 1);
  brush.depth = 3;
  brush.shape = "sphere";
  brush.hollow = false;
  assert.equal(collect(solid, brush, [0, 0, 0], [2, 2, 0], [0, 0, 1], 1).length, 19);
  brush.shape = "cylinder";
  const cylinder = collect(solid, brush, [0, 0, 0], [4, 4, 0], [0, 0, 1], 1);
  assert.equal(cylinder.length, 63);
});
test("extrusion visits only the coplanar connected surface and stops at an obstruction", () => {
  const stroke = fixture(),
    { brush, session } = stroke;
  const v = session.active.volume;
  for (const p of [
    [1, 1, 0, 1],
    [2, 1, 0, 1],
    [2, 2, 0, 2],
    [1, 2, 0, 1],
    [1, 2, 1, 3],
    [6, 6, 0, 1],
    [2, 1, 2, 3],
  ])
    v.set(...p);
  const face = collect(planarFace, v, v, [1, 1, 0], [0, 0, 1], true, false);
  assert.deepEqual(face, [
    [1, 1, 0],
    [2, 1, 0],
  ]);
  brush.shape = "face";
  brush.depth = 3;
  stroke.hit = [1, 1, 0];
  applyBrush(stroke);
  assert.equal(v.get(1, 1, 3), 7);
  assert.equal(v.get(2, 1, 1), 7);
  assert.equal(v.get(2, 1, 2), 3);
  assert.equal(v.get(2, 1, 3), 0);
  assert.equal(v.get(2, 2, 1), 0);
  session.last.undo();
  assert.equal(v.count, 7);
});
test("flooding respects color and disconnected islands, stamping preserves colors", () => {
  const stroke = fixture(),
    { brush, session } = stroke;
  const v = session.active.volume;
  v.set(1, 1, 0, 1);
  v.set(1, 2, 0, 1);
  v.set(1, 3, 0, 2);
  v.set(7, 7, 0, 1);
  brush.shape = "fill";
  stroke.hit = [1, 1, 0];
  assert.equal(collect(visitWrites, stroke).length, 2);
  brush.sameColor = false;
  assert.equal(collect(visitWrites, stroke).length, 3);
  brush.shape = "stamp";
  brush.stamp = {
    size: [3, 1, 1],
    cells: [
      [0, 0, 0, 5],
      [2, 0, 0, 8],
    ],
  };
  assert.deepEqual(collect(visitWrites, stroke), [
    [2, 3, 1, 5],
    [4, 3, 1, 8],
  ]);
  session.editable = false;
  assert.equal(applyBrush(stroke), false);
});
test("axial views can draw on the back wall and explicit work planes", () => {
  const v = new VoxelVolume([8, 8, 8]);
  const ray = { origin: [1.5, -8, 2.5], direction: [0, 1, 0] };
  assert.deepEqual(brushHit(v, ray, "add").cell, [1, 7, 2]);
  assert.deepEqual(brushHit(v, ray, "add", { axis: 1, level: 3 }).cell, [1, 3, 2]);
});
test("the marquee selects all depths and a concave lasso can exclude centres", () => {
  assert.ok(
    inPolygon(
      [
        [0, 0],
        [3, 0],
        [3, 2],
        [2, 1],
        [0, 4],
      ],
      1,
      1,
    ),
  );
  assert.equal(
    inPolygon(
      [
        [0, 0],
        [3, 0],
        [3, 2],
        [2, 1],
        [0, 4],
      ],
      2,
      2,
    ),
    false,
  );
  const v = new VoxelVolume([8, 8, 8]);
  v.set(3, 3, 0, 1);
  v.set(3, 3, 7, 2);
  v.set(6, 6, 3, 3);
  const camera = new OrbitCamera(v.size);
  camera.pitch = Math.PI / 2;
  camera.yaw = -Math.PI / 2;
  const c = camera.update(800, 800);
  const matrix = new Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse).elements;
  const selection = screenSelection(
    v,
    matrix,
    800,
    800,
    [
      [300, 300],
      [500, 520],
    ],
    false,
  );
  assert.equal(selection.mask.count, 2);
  assert.ok(selection.mask.has(3, 3, 7));
});
test("span sweep agrees with point sampling including mirrors, flat and even footprints", async () => {
  const { sweep } = await import("../src/editor/sweep.ts");
  const size = [67, 21, 19];
  for (const flatTip of [true, false])
    for (const even of [true, false])
      for (const tip of ["cube", "round"])
        for (const a of [0, 1, 2]) {
          const b = { ...newBrush(), flatTip, even, tip, radius: 5, mirror: [true, false, true] };
          const normal = [0, 0, 0];
          normal[a] = 1;
          const centres = [
            [34, 10, 3],
            [35, 10, 4],
            [32, 9, 6],
            [0, 2, 5],
            [65, 18, 17],
          ];
          const expected = new Set(),
            actual = new Set();
          const key = (x, y, z) => x + 256 * y + 65536 * z;
          const sample = reflected(b, size, (x, y, z) => {
            if (x >= 0 && x < size[0] && y >= 0 && y < size[1] && z >= 0 && z < size[2])
              expected.add(key(x, y, z));
          });
          for (const p of centres) dab(p, b, sample, normal);
          sweep(size, b, normal, centres, (x, y, z) => {
            assert.ok(!actual.has(key(x, y, z)));
            actual.add(key(x, y, z));
          });
          assert.deepEqual(actual, expected);
        }
});
test("axes extrude, tapered volumes narrow and a projected line follows a step", () => {
  const stroke = fixture(),
    { brush, session } = stroke;
  brush.axes[2] = true;
  const cells = collect(visitWrites, stroke);
  assert.equal(cells.length, 24);
  brush.axes[2] = false;
  brush.taper = true;
  brush.depth = 4;
  brush.shape = "box";
  const pyramid = collect(visitWrites, stroke);
  assert.equal(pyramid.filter((p) => p[2] === 4).length, 1);
  brush.shape = "line";
  brush.projectLine = true;
  session.active.volume.set(1, 1, 0, 3);
  session.active.volume.set(2, 2, 2, 4);
  assert.deepEqual(collect(visitWrites, stroke), [
    [1, 1, 1, 7],
    [2, 2, 3, 7],
  ]);
});
test("centred and even geometry brushes are clipped only after computing the true shape", () => {
  const brush = {
    ...newBrush(),
    shape: "box",
    depth: 2,
    centerShape: true,
    equalSides: true,
    evenShape: true,
  };
  const points = collect(solid, brush, [5, 5, 0], [6, 7, 0], [0, 0, 1], 1);
  assert.equal(points.length, 6 * 6 * 2);
  const stroke = fixture();
  stroke.brush = brush;
  stroke.start = [0, 0, 0];
  stroke.end = [1, 2, 0];
  assert.equal(collect(visitWrites, stroke).length, 4 * 4 * 2);
});
