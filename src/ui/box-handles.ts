import { mapVec3, type Vec3, type Point, type Bounds } from "../model/volume.ts";
import {
  projectedAxes,
  projectedMove,
  type ProjectedAxes,
  type Vec2,
} from "../view/projected-motion.ts";
import type { OrbitCamera } from "../view/camera.ts";

type Part = "move" | "resize";
type Marker = {
  group: SVGGElement;
  axis: number;
  side: number;
  move: Vec2;
  resize: Vec2;
  motion: ProjectedAxes | null;
  free: { direction: Vec2; pixels: number } | null;
};
type Hit = Marker & { part: Part; name: string };
type Initial = { values: Point; origin: Point; both: boolean };
export type BoxAction = Pick<Hit, "group" | "axis" | "part" | "name"> & {
  boxMove(
    initial: Initial,
    grid: Point,
    delta: Vec2,
    shift: boolean,
  ): ReturnType<typeof dragBox> | null;
};
type Direction = { direction: Vec2; fallback?: boolean };

const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const dot = (a: Vec2, b: Vec2) => a[0] * b[0] + a[1] * b[1];
const axes = "XYZ";

// Work from pointerdown so reversing the drag or changing Shift never
// compounds rounding. A shift of one face is a two-cell change in length
// when the opposite face moves with it.
export function dragBox(
  initial: Initial,
  grid: Point,
  axis: number,
  side: number,
  part: Part,
  steps: number,
  symmetric: boolean,
) {
  const values: Vec3 = [...initial.values],
    origin: Vec3 = [...initial.origin];
  const low = origin[axis],
    high = grid[axis] - low - values[axis];
  if (part === "move") origin[axis] += clamp(steps, -low, high);
  else if (symmetric) {
    const gain = clamp(steps * side, Math.ceil((1 - values[axis]) / 2), Math.min(low, high));
    origin[axis] -= gain;
    values[axis] += 2 * gain;
  } else {
    const gain = clamp(steps * side, 1 - values[axis], side < 0 ? low : high);
    if (side < 0) origin[axis] -= gain;
    values[axis] += gain;
  }
  return { values, origin };
}

// Looking straight down an axis collapses two grips. Keep its physical
// identity and put that pair in the largest clear angular interval.
export function handleDirections({ unit, scale }: Pick<ProjectedAxes, "unit" | "scale">) {
  const lengths = unit.map((v) => Math.hypot(...v));
  const order = [0, 1, 2].sort((a, b) => lengths[b] - lengths[a]);
  const placed: Vec2[] = [];
  const result: Direction[] = [];
  const overlap = (v: Vec2) => Math.max(0, ...placed.map((p) => Math.abs(dot(v, p))));
  for (const axis of order) {
    const length = lengths[axis],
      vector = unit[axis];
    const direction: Vec2 = [vector[0] / (length || 1), vector[1] / (length || 1)];
    if (length < scale * 0.15 || overlap(direction) > 0.92) continue;
    placed.push(direction);
    result[axis] = { direction };
  }
  for (const axis of order) {
    if (result[axis]) continue;
    let direction: Vec2 = [1, 0],
      score = Infinity;
    for (let i = 0; i < 24; i++) {
      const a = (-Math.PI * i) / 24;
      const test: Vec2 = [Math.cos(a), Math.sin(a)];
      const value = overlap(test);
      if (value < score - 1e-8) {
        direction = test;
        score = value;
      }
    }
    if (dot(direction, unit[axis]) < -1e-8) direction = [-direction[0], -direction[1]];
    placed.push(direction);
    result[axis] = { direction, fallback: true };
  }
  return result;
}

const attr = (
  el: Element,
  props: Partial<
    Record<"data-box-side" | "style" | "x1" | "x2" | "y1" | "y2" | "d" | "x" | "y", string | number>
  >,
) => {
  for (const [key, value] of Object.entries(props)) el.setAttribute(key, String(value));
};
const partName = ({ axis, side }: Marker, part: Part) =>
  (part === "move" ? "Сдвиг по " : "Размер по ") + (side === 1 ? "+" : "−") + axes[axis];

// A side's projected centre can fall well inside the visible silhouette.
// Project its eight corners relative to the pivot. The homogeneous divide
// matters on close perspective views, especially on the near faces.
function projectedCorners({ unit, slope }: ProjectedAxes, half: Point) {
  return Array.from({ length: 8 }, (_, corner) => {
    const d = half.map((n, i) => (corner & (1 << i) ? n : -n));
    const w = 1 + slope.reduce((sum, k, i) => sum + k * d[i], 0);
    return [0, 1].map((j) => unit.reduce((sum, v, i) => sum + v[j] * d[i], 0) / Math.max(0.001, w));
  });
}

export function boxHandles(
  canvas: HTMLCanvasElement,
  camera: OrbitCamera,
  svg: SVGSVGElement,
  panel: HTMLElement,
  hover: (name?: string) => void,
) {
  const root = document.createElementNS("http://www.w3.org/2000/svg", "g");
  root.id = "box-gizmo";
  const leader = document.createElementNS("http://www.w3.org/2000/svg", "line");
  leader.classList.add("box-leader");
  root.append(leader);
  const markers: Marker[] = [];
  for (let axis = 0; axis < 3; axis++)
    for (const side of [-1, 1]) {
      const group = document.createElementNS("http://www.w3.org/2000/svg", "g");
      const label = axes[axis];
      attr(group, {
        "data-box-side": (side < 0 ? "-" : "+") + label.toLowerCase(),
        style: "color:var(--" + label.toLowerCase() + ")",
      });
      group.innerHTML = `<line/><path data-box-action="move"/><rect data-box-action="resize" width="13" height="13" rx="2"/><text>${side === 1 ? label : ""}</text>`;
      root.append(group);
      markers.push({ group, axis, side, move: [0, 0], resize: [0, 0], motion: null, free: null });
    }
  svg.append(root);
  let enabled = false,
    aim: Hit | null = null,
    last: number[] | null = null;
  function highlight(hit: Hit | null) {
    if (aim?.group === hit?.group && aim?.part === hit?.part) return;
    if (aim) delete aim.group.dataset.aim;
    aim = hit;
    if (aim) aim.group.dataset.aim = aim.part;
    hover(aim?.name);
  }
  function pick(e: PointerEvent) {
    if (!enabled || !last) return null;
    const hit = e.pointerType === "touch" ? 15 : 11;
    let best = hit,
      target: Hit | null = null;
    for (const marker of markers) {
      for (const part of ["resize", "move"] as const) {
        const [x, y] = marker[part];
        const d = Math.hypot(x - e.offsetX, y - e.offsetY);
        if (d < best) {
          best = d;
          target = { ...marker, part, name: partName(marker, part) };
        }
      }
    }
    return target;
  }
  canvas.addEventListener("pointermove", (e) => {
    if (enabled) highlight(e.buttons ? null : pick(e));
  });
  canvas.addEventListener("pointerleave", () => highlight(null));
  return {
    enable(on: boolean) {
      enabled = on;
      last = null;
      highlight(null);
      svg.classList.toggle("boxing", on);
      panel.classList.remove("box-above");
    },
    draw(box: Bounds) {
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      const pivot = mapVec3(box.min, (n, i) => (n + box.max[i] + 1) / 2);
      const projection = projectedAxes(camera, pivot, w, h);
      if (!projection) {
        root.style.display = "none";
        last = null;
        return;
      }
      root.style.display = "";
      const [cx, cy] = projection.center;
      const previous = panel.classList.contains("box-above");
      const threshold = Math.max(h * 0.52, h - panel.offsetHeight - 126);
      // Never move a focused field or jump the panel mid-drag.
      const fixed = last && (panel.contains(document.activeElement) || root.querySelector(".active"));
      const above = fixed ? previous : cy > threshold - (previous ? Math.min(42, h * 0.08) : 0);
      panel.classList.toggle("box-above", above);
      const top = above ? panel.offsetTop + panel.offsetHeight + 12 : 53;
      const bottom = above ? h - 12 : panel.offsetTop - 12;
      const key = [
        ...box.min,
        ...box.max,
        ...projection.center,
        ...projection.unit.flat(),
        ...projection.slope,
        w,
        h,
        top,
        bottom,
      ];
      if (last && key.every((n, i) => n === last?.[i])) return;
      last = key;
      const compact = bottom - top < 162;
      const minimum = Math.max(38, Math.min(compact ? 51 : 72, (bottom - top) / 2, w / 2 - 14));
      const x = clamp(cx, minimum + 12, w - minimum - 12),
        y = clamp(cy, top + minimum, bottom - minimum);
      leader.style.display = Math.hypot(cx - x, cy - y) > 10 ? "" : "none";
      attr(leader, { x1: cx, y1: cy, x2: x, y2: y });
      const directions = handleDirections(projection);
      const corners = projectedCorners(
        projection,
        mapVec3(pivot, (n, i) => n - box.min[i]),
      );
      for (const marker of markers) {
        const { group, axis, side } = marker;
        const { direction, fallback } = directions[axis];
        const [dx, dy] = direction.map((v) => v * side);
        const face: Vec3 = [...pivot];
        face[axis] = side < 0 ? box.min[axis] : box.max[axis] + 1;
        const faceAxes = projectedAxes(camera, face, w, h);
        const span = Math.max(0, ...corners.map((p) => p[0] * dx + p[1] * dy));
        const limit = Math.min(
          dx > 0 ? (w - 12 - x) / dx : dx < 0 ? (12 - x) / dx : Infinity,
          dy > 0 ? (bottom - y) / dy : dy < 0 ? (top - y) / dy : Infinity,
        );
        const radius = clamp(span + (compact ? 36 : 48), minimum, limit);
        const arrow = radius - (compact ? 23 : 29);
        const at = (r: number, v = 0): Vec2 => [x + dx * r - dy * v, y + dy * r + dx * v];
        const [stem, tip, grip, text] = group.children;
        const [x1, y1] = at(Math.max(5, arrow - 26));
        const [x2, y2] = at(radius - 7);
        marker.move = at(arrow);
        marker.resize = at(radius);
        marker.motion = faceAxes;
        marker.free =
          fallback || !faceAxes ? { direction, pixels: Math.max(1, projection.scale) } : null;
        attr(stem, { x1, y1, x2, y2 });
        attr(tip, { d: `M${at(arrow + 9)}L${at(arrow - 8, -5.5)}L${at(arrow - 8, 5.5)}Z` });
        attr(grip, { x: marker.resize[0] - 6.5, y: marker.resize[1] - 6.5 });
        const [tx, ty] = at(radius - 10, 14);
        attr(text, { x: tx, y: ty });
      }
    },
    start(e: PointerEvent): BoxAction | undefined {
      const hit = pick(e);
      if (!hit) return;
      highlight(hit);
      const { motion, free, axis, side, part, name, group } = hit;
      return {
        group,
        axis,
        part,
        name,
        boxMove(initial, grid, delta, shift) {
          const step = free
            ? Math.round(dot(delta, free.direction) / free.pixels)
            : motion
              ? projectedMove(motion, delta, axis)?.[axis]
              : undefined;
          if (step === undefined) return null;
          return dragBox(initial, grid, axis, side, part, step, initial.both || shift);
        },
      };
    },
  };
}
