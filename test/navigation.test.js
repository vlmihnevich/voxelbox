import test from "node:test";
import assert from "node:assert/strict";
import { Vector3 } from "three";
import { navigation } from "../src/ui/navigation.ts";
import { OrbitCamera } from "../src/view/camera.ts";

test("mouse gestures keep tool clicks, orbit and pan separate", () => {
  const calls = [];
  const canvas = {
    style: {},
    clientWidth: 640,
    clientHeight: 480,
    focus() {},
    setPointerCapture() {},
    addEventListener() {},
    getBoundingClientRect: () => ({ left: 0, top: 0 }),
  };
  const camera = {
    orbit: () => calls.push("orbit"),
    pan: () => calls.push("pan"),
  };
  navigation(
    canvas,
    camera,
    () => {},
    () => calls.push("edit"),
  );
  function gesture(button, dx, shiftKey = false, pointerType = "mouse") {
    const start = {
      pointerId: 1,
      button,
      shiftKey,
      pointerType,
      clientX: 10,
      clientY: 10,
      preventDefault() {},
    };
    const end = { ...start, clientX: start.clientX + dx };
    canvas.onpointerdown(start);
    canvas.onpointermove(end);
    canvas.onpointerup(end);
  }
  gesture(0, 1);
  gesture(0, 20);
  gesture(2, 0);
  gesture(2, 20);
  gesture(1, 20);
  gesture(2, 20, true);
  gesture(0, 20, false, "touch");
  gesture(0, 0, false, "touch");
  assert.deepEqual(calls, ["edit", "orbit", "pan", "pan", "orbit", "edit"]);
});

test("panning moves the model by the dragged pixels after orbit and zoom", () => {
  const orbit = new OrbitCamera([32, 32, 32]);
  orbit.orbit(27, -12);
  orbit.zoom = 2.6;
  const point = new Vector3(6, 11, 8);
  const width = 630,
    height = 400;
  const project = () => point.clone().project(orbit.update(width, height));
  const before = project();
  orbit.pan(42, -18, width, height);
  const after = project();
  assert.ok(Math.abs(((after.x - before.x) * width) / 2 - 42) < 1e-7);
  assert.ok(Math.abs((-(after.y - before.y) * height) / 2 + 18) < 1e-7);
});
