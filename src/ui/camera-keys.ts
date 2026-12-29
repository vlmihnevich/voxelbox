import type { OrbitCamera } from "../view/camera.ts";

type Context = {
  camera: OrbitCamera;
  canvas: HTMLCanvasElement;
  redraw(): void;
  refresh(): void;
  zoom(factor: number): void;
};

export function cameraKeys({ camera, canvas, redraw, refresh, zoom }: Context) {
  const held = new Set<string>();
  const flyKeys = new Set(["KeyA", "KeyD", "KeyW", "KeyS", "KeyQ", "KeyE"]);
  let request = 0,
    previous = 0,
    precise = false;
  function fly(now: number) {
    request = 0;
    if (camera.projection !== "free" || document.activeElement !== canvas || !held.size) {
      held.clear();
      return;
    }
    const down = (key: string) => Number(held.has("Key" + key));
    camera.fly(
      down("D") - down("A"),
      down("W") - down("S"),
      down("E") - down("Q"),
      Math.min(0.05, (now - previous) / 1000) * (precise ? 0.1 : 1),
      canvas.clientWidth,
      canvas.clientHeight,
    );
    previous = now;
    redraw();
    request = requestAnimationFrame(fly);
  }
  window.addEventListener("keyup", (e) => {
    held.delete(e.code);
    precise = e.shiftKey;
  });
  window.addEventListener("blur", () => held.clear());
  return {
    setPrecision(value: boolean) {
      precise = value;
    },
    canFly(key: string) {
      return camera.projection === "free" && flyKeys.has(key);
    },
    startFlight(key: string) {
      held.add(key);
      if (!request) {
        previous = performance.now() - 16;
        request = requestAnimationFrame(fly);
      }
    },
    nearestFace() {
      camera.nearestFace();
      refresh();
    },
    orbit(dx: number, dy: number) {
      camera.orbit(dx, dy);
      redraw();
    },
    zoom(factor: number) {
      zoom(factor);
    },
  };
}
