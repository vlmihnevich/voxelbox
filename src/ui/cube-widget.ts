import { parent, eventElement } from "./controls.ts";
import { cameraTransition, orbitOnScreen } from "../view/camera-transition.ts";
import type { OrbitCamera } from "../view/camera.ts";

export type CubeContext = {
  camera: OrbitCamera;
  redraw(): void;
  refresh(): void;
  canvas: HTMLCanvasElement;
};

const svg = <K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number>,
  text?: string,
): SVGElementTagNameMap[K] => {
  const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, String(value));
  if (text) el.textContent = text;
  return el;
};

function face(axis: number, side: number, u: number, v: number): [number, number, number] {
  const p: [number, number, number] = [0, 0, 0];
  p[axis] = side;
  p[(axis + 1) % 3] = u;
  p[(axis + 2) % 3] = v;
  return p;
}

// Every face is divided into a centre, four narrow edges and four corners.
// The signed coordinates of the hit region give the exact view direction.
export function cubeWidget({ camera, redraw, refresh, canvas }: CubeContext) {
  const transition = cameraTransition(camera, redraw, refresh);
  // Any new interaction takes control away from an in-progress transition.
  document.addEventListener("pointerdown", transition.cancel, true);
  document.addEventListener("wheel", transition.cancel, { capture: true, passive: true });
  document.addEventListener("keydown", transition.cancel, true);
  const widget = document.createElement("div");
  widget.id = "camera-cube";
  const root = svg("svg", { id: "view-cube", viewBox: "-56 -56 112 112", "aria-label": "Куб видов" });
  widget.append(root);
  parent(canvas).append(widget);
  const directions = [
    ["left", "Повернуть камеру влево", "rotate(180 12 12)"],
    ["right", "Повернуть камеру вправо", ""],
    ["up", "Повернуть камеру вверх", "rotate(-90 12 12)"],
    ["down", "Повернуть камеру вниз", "rotate(90 12 12)"],
    ["roll-left", "Повернуть изображение против часовой стрелки", ""],
    ["roll-right", "Повернуть изображение по часовой стрелке", "translate(24 0) scale(-1 1)"],
  ] as const;
  for (const [direction, label, transform] of directions) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "cube-arrow cube-arrow-" + direction;
    button.dataset.direction = direction;
    button.title = label;
    button.setAttribute("aria-label", label);
    const icon = svg("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", focusable: "false" });
    const path = direction.startsWith("roll")
      ? "M18.5 15.5A7 7 0 0 0 6.5 8L4.5 10M4.5 5.5V10H9"
      : "M7 12h10m-4-4 4 4-4 4";
    icon.append(svg("path", { d: path, transform }));
    button.append(icon);
    button.onclick = () => {
      const next = { yaw: camera.yaw, pitch: camera.pitch, roll: camera.roll };
      const step = Math.PI / 2;
      if (direction === "left" || direction === "right") {
        next.yaw += direction === "left" ? -step : step;
      } else if (direction === "up" || direction === "down") {
        next.pitch += direction === "up" ? step : -step;
        if (next.pitch > step) {
          next.pitch = Math.PI - next.pitch;
          next.yaw += Math.PI;
        } else if (next.pitch < -step) {
          next.pitch = -Math.PI - next.pitch;
          next.yaw += Math.PI;
        }
      } else {
        next.roll += direction === "roll-left" ? -step : step;
      }
      next.yaw = Math.atan2(Math.sin(next.yaw), Math.cos(next.yaw));
      next.roll = Math.atan2(Math.sin(next.roll), Math.cos(next.roll));
      transition.moveTo(next);
    };
    widget.append(button);
  }
  const colors = [
    ["#743e43", "#cf6965"],
    ["#42634a", "#72b477"],
    ["#385872", "#709dcc"],
  ];
  const edges = [-1, -0.53, 0.53, 1];
  let drag: { x: number; y: number; moved: boolean; normal?: string } | null = null;
  let previous: number[] | undefined;
  let hovered: string | null = null;
  function highlight(normal: string | null) {
    if (normal === hovered) return;
    hovered = normal;
    for (const tile of root.querySelectorAll<SVGPolygonElement>("polygon[data-normal]"))
      tile.classList.toggle("is-hovered", tile.dataset.normal === normal);
  }
  function draw() {
    const m = camera.camera.matrixWorld.elements;
    if (previous && previous.every((n, i) => n === m[i])) return;
    previous = m.slice(0, 11);
    const project = ([x, y, z]: [number, number, number]) => [
      (m[0] * x + m[1] * y + m[2] * z) * 29,
      -(m[4] * x + m[5] * y + m[6] * z) * 29,
    ];
    const tiles: SVGElement[] = [];
    for (let i = 0; i < 3; i++) {
      const side = m[8 + i] < 0 ? -1 : 1;
      if (Math.abs(m[8 + i]) < 1e-4) continue;
      for (let u = 0; u < 3; u++)
        for (let v = 0; v < 3; v++) {
          const points = [
            [u, v],
            [u + 1, v],
            [u + 1, v + 1],
            [u, v + 1],
          ]
            .map(([a, b]) => project(face(i, side, edges[a], edges[b])))
            .join(" ");
          const dir = face(i, side, u - 1, v - 1);
          const poly = svg("polygon", {
            points,
            fill: colors[i][+(side > 0)],
            "data-normal": dir.join(","),
          });
          if (dir.join(",") === hovered) poly.classList.add("is-hovered");
          poly.append(
            svg(
              "title",
              {},
              "Вид вдоль " +
                dir
                  .map((n, i) => (n ? (n > 0 ? "+" : "−") + "XYZ"[i] : ""))
                  .filter(Boolean)
                  .join(" "),
            ),
          );
          tiles.push(poly);
        }
      if (Math.abs(m[8 + i]) > 0.26) {
        const [x, y] = project(face(i, side, 0, 0));
        tiles.push(svg("text", { x, y }, (side > 0 ? "+" : "−") + "XYZ"[i]));
      }
    }
    root.replaceChildren(...tiles);
  }
  root.onpointerover = (e) => {
    if (drag) return;
    const tile = eventElement(e).closest<SVGPolygonElement>("polygon[data-normal]");
    highlight(tile?.dataset.normal ?? null);
  };
  root.onpointerleave = () => highlight(null);
  root.onpointerdown = (e) => {
    if (e.button !== 0) return;
    root.setPointerCapture(e.pointerId);
    drag = {
      x: e.clientX,
      y: e.clientY,
      moved: false,
      normal: eventElement(e).getAttribute("data-normal") ?? "",
    };
  };
  root.onpointermove = (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 3) return;
    drag.moved = true;
    highlight(null);
    drag.x = e.clientX;
    drag.y = e.clientY;
    orbitOnScreen(camera, dx, dy);
    redraw();
  };
  root.onpointercancel = root.onlostpointercapture = () => {
    drag = null;
  };
  root.onpointerup = () => {
    if (drag && !drag.moved && drag.normal) {
      const [x, y, z] = drag.normal.split(",").map(Number);
      transition.moveTo({
        pitch: Math.atan2(z, Math.hypot(x, y)),
        yaw: x || y ? Math.atan2(y, x) : -Math.PI / 2,
        roll: 0,
      });
    }
    drag = null;
  };
  return { root: widget, draw };
}
