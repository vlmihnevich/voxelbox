import test from "node:test";
import assert from "node:assert/strict";
import { OrbitCamera } from "../src/view/camera.ts";
import { VoxelVolume } from "../src/model/volume.ts";
import { raycast } from "../src/model/raycast.ts";

const w = 769,
  h = 482;

test("project → pick hits the same cell from either projection and every principal view", () => {
  const v = new VoxelVolume([11, 10, 9]);
  v.set(6, 4, 2, 44);
  const camera = new OrbitCamera(v.size);
  camera.target = [5.5, 5, 4.5];
  for (const view of ["left", "right", "front", "back", "top", "bottom", "iso"]) {
    camera.setView(view);
    for (const projection of ["ortho", "perspective"]) {
      camera.projection = projection;
      const [x, y] = camera.screen([6.5, 4.5, 2.5], w, h);
      const ray = camera.ray(x, y, w, h);
      assert.deepEqual(raycast(v, ray.origin, ray.direction).cell, [6, 4, 2]);
    }
  }
});
test("target-plane location under the wheel stays fixed during zoom and projections agree", () => {
  const camera = new OrbitCamera([16, 16, 16]);
  camera.setView("top");
  const point = [11, 6, 0],
    [x, y] = camera.screen(point, w, h);
  camera.projection = "perspective";
  camera.zoomAt(1.3, x, y, w, h);
  const next = camera.screen(point, w, h);
  assert.ok(Math.hypot(next[0] - x, next[1] - y) < 1e-7);
  const saved = camera.snapshot();
  camera.orbit(10, 10);
  assert.ok(camera.load(saved));
  assert.deepEqual(camera.snapshot(), saved);
  assert.equal(camera.load({ ...saved, zoom: NaN }), false);
  assert.deepEqual(camera.snapshot(), saved);
});
test("world camera slots preserve centre and orientation through rotated and reflected models", async () => {
  const { transformCamera } = await import("../src/view/viewpoints.ts");
  const { inverse } = await import("../src/scene/transform.ts");
  const c = new OrbitCamera([31, 24, 25]);
  c.roll = 0.4;
  for (const pitch of [0.24, Math.PI / 2, -Math.PI / 2])
    for (const r of [
      [2, 3, 1],
      [-2, 1, 3],
      [1, -2, 3],
      [-2, -3, -1],
    ]) {
      c.pitch = pitch;
      const m = { r, t: [5, 1, -8] },
        s = c.snapshot();
      const before = c.update(640, 480).matrixWorld.elements.slice();
      const local = transformCamera(transformCamera(s, m), inverse(m));
      assert.ok(c.load(local));
      const after = c.update(640, 480).matrixWorld.elements;
      assert.ok(
        before.every((n, i) => Math.abs(n - after[i]) < 1e-7),
        JSON.stringify({ pitch, r }),
      );
    }
});
test("free camera rotates around its eye and moves in its own reference frame", () => {
  const c = new OrbitCamera([18, 18, 18]);
  c.projection = "free";
  const eye = c.update(w, h).position.clone();
  c.orbit(17, 42);
  assert.ok(c.update(w, h).position.distanceTo(eye) < 1e-7);
  c.fly(0, 1, 0, 0.5, w, h);
  assert.ok(Math.abs(c.update(w, h).position.distanceTo(eye) - 9) < 1e-7);
});
