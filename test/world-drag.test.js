import test from "node:test";
import assert from "node:assert/strict";
import { OrbitCamera } from "../src/view/camera.ts";
import { projectedAxes, projectedMove } from "../src/view/projected-motion.ts";
import { worldHandles, hitAxis, onGapHandle, repeatDelta } from "../src/ui/world-gizmo.ts";
import { surfaceOffset } from "../src/scene/world-tools.ts";
import { add, sub } from "../src/scene/transform.ts";

test("world axis drag recovers the exact signed translation even off centre in perspective", () => {
  const wh = [993, 611],
    camera = new OrbitCamera([96, 96, 96]);
  camera.target = [20, -9, 30];
  let checks = 0;
  for (const projection of ["ortho", "perspective", "free"])
    for (const roll of [0, 1.2, -0.67, Math.PI])
      for (const yaw of [-1.23, 0.63, 2.4, -2.72])
        for (const pitch of [-0.7, 0.55, 0.95]) {
          Object.assign(camera, { projection, yaw, pitch, roll, fov: 72 });
          const pivot = [39, 5, 24];
          const axes = projectedAxes(camera, pivot, ...wh);
          const start = camera.screen(pivot, ...wh).slice(0, 2);
          assert.ok(Math.hypot(...sub(axes.center, start)) < 1e-8);
          for (const shift of [
            [-13, 0, 0],
            [25, 0, 0],
            [0, 12, 0],
            [0, -23, 0],
            [0, 0, 19],
            [0, 0, -9],
            [4, 11, 0],
            [-9, -16, 0],
          ]) {
            const axis = shift.filter(Boolean).length === 1 ? shift.findIndex(Boolean) : -1;
            const point = camera.screen(add(pivot, shift), ...wh).slice(0, 2);
            assert.deepEqual(projectedMove(axes, sub(point, start), axis), shift);
            checks++;
          }
        }
  assert.equal(checks, 1152);
});

test("edge-on dragging uses the stable plane, misses end-on arrows and ignores points behind the eye", () => {
  const camera = new OrbitCamera([32, 32, 32]);
  camera.target = [0, 0, 0];
  camera.setView("front");
  const projection = projectedAxes(camera, camera.target, 900, 520);
  assert.deepEqual(projectedMove(projection, [4 * camera.scale, 2 * camera.scale], -1), [4, 0, -2]);
  assert.equal(projectedMove(projection, [2, 0], 1), null);
  camera.projection = "perspective";
  assert.equal(projectedAxes(camera, [0, -1e4, 0], 900, 520), null);
});

test("the inner repeat grip updates a gap independently of the outer copy count", () => {
  const camera = new OrbitCamera([32, 32, 32]);
  camera.setView("front");
  const handles = worldHandles(camera, camera.target, [700, 500], true);
  const start = add(
    handles.center,
    handles.vectors[0].map((n) => n * 0.53),
  );
  assert.equal(hitAxis(handles, start), 0);
  assert.equal(onGapHandle(handles, start, 0), true);
  assert.equal(onGapHandle(handles, add(handles.center, handles.vectors[0]), 0), false);
  const box = { min: [0, 0, 0], max: [3, 4, 2] },
    array = { box, copies: [1, 0, 0], gap: [0, 0, 0], both: false };
  const drag = { ...array, unit: handles.unit[0], axis: 0, gapHandle: true, start };
  assert.deepEqual(repeatDelta(drag, array, add(start, [camera.scale * 3, 0]), true), {
    copies: [1, 0, 0],
    gap: [3, 0, 0],
    both: true,
  });
});

test("surface translation touches either sign of each normal and the floor", () => {
  const box = { min: [-8, 4, 1], max: [-3, 7, 3] },
    world = [10, 11, 12];
  for (const i of [0, 1, 2])
    for (const sign of [-1, 1]) {
      const normal = [0, 0, 0];
      normal[i] = sign;
      const hit = { world, normal, t: 8 };
      const ray = {
        origin: add(
          world,
          normal.map((x) => x * 8),
        ),
        direction: normal.map((x) => -x),
      };
      const t = surfaceOffset(box, ray, hit);
      assert.equal((sign > 0 ? box.min : box.max)[i] + t[i], world[i] + sign);
    }
  assert.equal(surfaceOffset(box, { origin: [1, 2, 10], direction: [0, 0, -1] })[2], -1);
  assert.equal(surfaceOffset(box, { origin: [1, 2, 10], direction: [0, 1, 0] }), null);
});
