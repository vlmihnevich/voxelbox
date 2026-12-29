import type { OrbitCamera } from "../view/camera.ts";
import type { Vec2 } from "../view/projected-motion.ts";
import type { Bounds, Vec3, Point } from "../model/volume.ts";
import { parent, query } from "./controls.ts";
export type FrameRect = { x: number; y: number; width: number; height: number };
export type Handles = { center: Vec2; unit: Vec2[]; vectors: Vec2[] };
export type RepeatSettings = { copies: Vec3; gap: Vec3; both: boolean };
export type RepeatGrip = RepeatSettings & { start: Vec2; axis: number; gapHandle: boolean; unit: Vec2 };
type Overlay = { marquee?: FrameRect } & (
  | { center?: undefined }
  | (Handles & {
      active: number;
      mode: "move" | "rotate" | "repeat";
      offset?: Point;
      feedback?: string;
    })
);
const scaled = (p: Vec2, n: number): Vec2 => [p[0] * n, p[1] * n];
import { sub } from "../scene/transform.ts";
import { projectedAxes } from "../view/projected-motion.ts";
const length = (v: Vec2) => Math.hypot(...v);

const dot = (a: Vec2, b: Vec2) => a[0] * b[0] + a[1] * b[1];
export function gizmo(canvas: HTMLCanvasElement) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.id = "world-gizmo";
  svg.innerHTML = `<rect class="world-marquee"/><g class="world-axes">${Array.from(
    "XYZ",
    (name) =>
      '<g stroke="var(--' +
      name.toLowerCase() +
      ')" fill="var(--' +
      name.toLowerCase() +
      ')"><line/><circle r="9"/><text stroke="none">' +
      name +
      '</text><rect width="12" height="12" rx="2"/></g>',
  ).join("")}
    <circle r="4" fill="white" stroke="#24282e" stroke-width="1.5"/></g><text class="move-label"></text>`;
  parent(canvas).append(svg);
  const axes = query<SVGGElement>(svg, ".world-axes"),
    label = query<SVGTextElement>(svg, ".move-label");
  const groups = [...axes.querySelectorAll("g")];
  const set = (el: Element, attrs: Record<string, number | string>) => {
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  };
  const box = query<SVGRectElement>(svg, ".world-marquee");
  return (data: Overlay) => {
    const { marquee } = data;
    box.style.display = marquee ? "" : "none";
    if (marquee) set(box, marquee);
    axes.style.display = data.center ? "" : "none";
    label.textContent = "";
    if (!data.center) return;
    const { center, vectors, active, mode, offset, feedback } = data;
    set(axes, { transform: "translate(" + center.join(" ") + ")" });
    groups.forEach((group, i) => {
      const [x, y] = vectors[i];
      group.style.display = length(vectors[i]) < 12 ? "none" : "";
      group.classList.toggle("dragging", active === i);
      set(group.children[0], { x2: x, y2: y, "stroke-dasharray": mode === "rotate" ? "3 3" : "none" });
      set(group.children[1], { cx: x, cy: y });
      set(group.children[2], { x, y });
      query<SVGRectElement>(group, "rect").style.display = mode === "repeat" ? "" : "none";
      if (mode === "repeat") set(group.children[3], { x: x * 0.53 - 6, y: y * 0.53 - 6 });
    });
    if (offset || feedback) {
      set(label, { x: center[0], y: center[1] - 18 });
      label.textContent = feedback ?? "Δ " + offset?.join("  ");
    }
  };
}

export function worldHandles(
  camera: OrbitCamera,
  base: Point,
  wh: Vec2,
  repeat: boolean,
): Handles | undefined {
  const projection = projectedAxes(camera, base, ...wh);
  if (!projection) return;
  const { center, unit } = projection;
  const radius = Math.min(91, Math.min(...wh) * 0.23);
  const maxScale = Math.max(...unit.map(length));
  const vectors = unit.map((v) =>
    scaled(v, radius / Math.max(0.01, repeat ? Math.max(maxScale * 0.1, length(v)) : maxScale)),
  );
  return { center, unit, vectors };
}
export function hitAxis(handles: Handles | undefined, pos?: Vec2 | null) {
  if (!handles?.center || !pos) return -1;
  const v = sub(pos, handles.center);
  if (length(v) < 8) return -1;
  return handles.vectors.findIndex((tip) => {
    if (length(tip) < 12) return false;
    const amount = Math.max(0.15, Math.min(1, dot(v, tip) / dot(tip, tip)));
    return length(sub(v, scaled(tip, amount))) < 10;
  });
}

export function onGapHandle(handles: Handles, pos: Vec2, axis: number) {
  return length(sub(sub(pos, handles.center), scaled(handles.vectors[axis], 0.53))) < 11;
}
export function repeatDelta(
  g: RepeatGrip,
  array: RepeatSettings & { box: Bounds },
  pos: Vec2,
  shiftKey: boolean,
) {
  const { unit, axis, gapHandle } = g;
  const copies: Vec3 = [...g.copies],
    gap: Vec3 = [...g.gap];
  const px = dot(sub(pos, g.start), unit) / Math.max(0.00001, length(unit));
  const both = g.both || shiftKey;
  if (gapHandle)
    gap[axis] = Math.min(
      256,
      Math.max(0, (g.gap[axis] || 0) + Math.round(px / Math.max(1, length(unit)))),
    );
  else {
    const step = (array.box.max[axis] - array.box.min[axis] + 1 + (gap[axis] || 0)) * length(unit);
    copies[axis] = Math.min(
      63,
      Math.max(-63, (g.copies[axis] || 0) + Math.round(px / Math.min(64, Math.max(18, step)))),
    );
  }
  if (copies[axis] !== array.copies[axis] || gap[axis] !== array.gap[axis] || both !== array.both)
    return { copies, gap, both };
  return;
}
