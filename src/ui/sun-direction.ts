import type { RenderActions } from "./render-form.ts";
import { defaultSettings, type RenderSettings } from "../model/materials.ts";
import { element } from "../render/controls.ts";
import { sunVector } from "../render/scene.ts";

type Angles = Pick<RenderSettings, "sunYaw" | "sunPitch">;
type Drag = Angles & { pointer: number; x: number; y: number; speed: number };

// A matte sphere viewed from -Y. It is only redrawn when the light moves
// or changes colour, independently of camera, sample count and GPU state.
function sphere(canvas: HTMLCanvasElement) {
  const size = 144;
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    canvas.hidden = true;
    return () => {};
  }
  const pixels = ctx.createImageData(size, size);
  const normals = new Float32Array(size * size * 3);
  for (let i = 0; i < size * size; i++) {
    const x = ((i % size) + 0.5 - size / 2) / (size / 2);
    const z = (size / 2 - Math.floor(i / size) - 0.5) / (size / 2);
    const r = x * x + z * z;
    if (r > 1) continue;
    normals[i * 3] = x;
    normals[i * 3 + 1] = -Math.sqrt(1 - r);
    normals[i * 3 + 2] = z;
    pixels.data[4 * i + 3] = 255;
  }
  return (s: RenderSettings) => {
    const [x, y, z] = sunVector(s);
    const { data } = pixels;
    const r = s.sunColor >> 16,
      g = (s.sunColor >> 8) & 255,
      b = s.sunColor & 255;
    for (let i = 0, j = 0; i < data.length; i += 4, j += 3) {
      if (!data[i + 3]) continue;
      const light = x * normals[j] + y * normals[j + 1] + z * normals[j + 2];
      const diffuse = 0.81 * Math.sqrt(Math.max(0, light));
      const ambient = 40 + 11 * normals[j + 2] + 12 * (1 + normals[j + 1]);
      data[i] = ambient + r * diffuse;
      data[i + 1] = ambient + 6 + g * diffuse;
      data[i + 2] = ambient + 16 + b * diffuse;
    }
    ctx.putImageData(pixels, 0, 0);
  };
}

function turn({ sunYaw, sunPitch }: Angles, dx: number, dy: number): Angles {
  const yaw = sunYaw + dx;
  return {
    sunYaw: Math.abs(yaw) <= 180 ? yaw : ((((yaw + 180) % 360) + 360) % 360) - 180,
    sunPitch: Math.min(90, Math.max(-90, sunPitch - dy)),
  };
}

export function sunDirection(parent: HTMLElement, actions: RenderActions) {
  const axes = element("div", "rt-direction");
  const handle = element("canvas");
  handle.id = "rt-sun-direction";
  handle.title =
    "Потяните влево или вправо для изменения азимута, вверх или вниз для изменения высоты. Shift — точная настройка.";
  handle.tabIndex = 0;
  handle.setAttribute("role", "slider");
  handle.setAttribute("aria-label", "Направление солнца");
  handle.setAttribute("aria-valuemin", "-180");
  handle.setAttribute("aria-valuemax", "180");
  handle.setAttribute("aria-description", "Влево и вправо меняют азимут, вверх и вниз — высоту.");
  axes.append(handle);
  parent.append(axes);
  const paint = sphere(handle);
  let current: Angles = defaultSettings;
  let color = -1;
  let drag: Drag | undefined;

  function stop() {
    if (!drag) return;
    const { pointer } = drag;
    drag = undefined;
    if (handle.hasPointerCapture(pointer)) handle.releasePointerCapture(pointer);
  }
  function cancel() {
    if (!drag) return;
    stop();
    actions.cancelSun();
  }
  handle.onpointerdown = (event) => {
    if (event.button || drag || !event.isPrimary) return;
    const speed = (event.shiftKey ? 15 : 90) / handle.getBoundingClientRect().width;
    drag = { ...current, pointer: event.pointerId, x: event.clientX, y: event.clientY, speed };
    handle.focus({ preventScroll: true });
    handle.setPointerCapture(event.pointerId);
  };
  function move(event: PointerEvent, preview: boolean) {
    if (!drag || event.pointerId !== drag.pointer) return;
    const { x, y, speed } = drag;
    const next = turn(
      drag,
      Math.round((event.clientX - x) * speed),
      Math.round((event.clientY - y) * speed),
    );
    if (!preview) stop();
    if (!preview || next.sunYaw !== current.sunYaw || next.sunPitch !== current.sunPitch)
      actions.changeSun(next, preview);
  }
  handle.onpointermove = (e) => move(e, true);
  handle.onpointerup = (e) => move(e, false);
  handle.onpointercancel = handle.onlostpointercapture = handle.onblur = cancel;
  handle.onkeydown = (event) => {
    const undo = (event.ctrlKey || event.metaKey) && event.code === "KeyZ" && !event.shiftKey;
    if (drag && (event.key === "Escape" || undo)) {
      event.preventDefault();
      event.stopPropagation();
      return cancel();
    }
    if (event.ctrlKey || event.altKey || event.metaKey || drag) return;
    const dx = Number(event.key === "ArrowRight") - Number(event.key === "ArrowLeft");
    const dy = Number(event.key === "ArrowDown") - Number(event.key === "ArrowUp");
    if (!dx && !dy) return;
    event.preventDefault();
    event.stopPropagation();
    const step = event.shiftKey ? 10 : 1;
    actions.changeSun(turn(current, dx * step, dy * step), false);
  };
  function sync(s: RenderSettings) {
    axes.hidden = !s.sun;
    if (s.sunYaw === current.sunYaw && s.sunPitch === current.sunPitch && color === s.sunColor) return;
    current = { sunYaw: s.sunYaw, sunPitch: s.sunPitch };
    color = s.sunColor;
    handle.setAttribute("aria-valuenow", String(s.sunYaw));
    handle.setAttribute("aria-valuetext", "Азимут " + s.sunYaw + "°, высота " + s.sunPitch + "°");
    paint(s);
  }
  return { axes, sync, stop };
}
