import { mapVec3, type Point } from "../model/volume.ts";
import type { Vec2 } from "../view/projected-motion.ts";
import type { OrbitCamera } from "../view/camera.ts";
import { query } from "./controls.ts";
import { Euler, Matrix4, Quaternion, Vector3 } from "three";

type Arc = ReturnType<typeof axisArc>;
type Target = { name: string; group: SVGGElement } & (
  { mode: "screen" | "trackball" } | ({ mode: "axis"; marker: boolean } & Arc)
);
type Frame = { x: number; y: number; radius: number; arcs: Arc[]; view: Quaternion };
export type SpinAction = { group: SVGGElement; name: string } & (
  { axis: number } | { axis?: number; spin(e: PointerEvent): { values: Point; angle: number } }
);

const rad = Math.PI / 180;
const normal = () => new Vector3(0, 0, 1);
const orientation = (values: Point) =>
  new Quaternion().setFromEuler(new Euler(...mapVec3(values, (n) => n * rad), "ZYX"));

// Equal arc lengths per pixel on a diameter. At the rim the point reaches
// the equator. Continuing outside slides along it without flipping the axis.
function sphere([x, y]: Vec2, radius: number) {
  const r = Math.hypot(x, y);
  if (!r) return normal();
  const angle = (Math.PI / 2) * Math.min(1, r / radius);
  const scale = Math.sin(angle) / r;
  return new Vector3(x * scale, -y * scale, Math.cos(angle));
}

function angles(rotation: Quaternion) {
  // atan2 keeps the full tilt even a fraction of a degree from either pole.
  const m = new Matrix4().makeRotationFromQuaternion(rotation).elements;
  const cosY = Math.hypot(m[0], m[1]);
  const y = Math.atan2(-m[2], cosY);
  const x = cosY > 1e-10 ? Math.atan2(m[6], m[10]) : 0;
  const z = cosY > 1e-10 ? Math.atan2(m[1], m[0]) : Math.atan2(-m[4], m[5]);
  return mapVec3([x, y, z], (n) => Math.round((n / rad) * 1e10) / 1e10 || 0);
}

// Pixel offsets from the projected pivot, positive downwards. Compose the
// gesture on the left in camera coordinates frozen on pointerdown. A drag
// back to its start always recovers the exact original fields.
export function rotationGesture(
  mode: "screen" | "trackball",
  view: Quaternion,
  values: Point,
  start: Vec2,
  radius: number,
) {
  const initial = orientation(values);
  const from = sphere(start, radius);
  const [x, y] = start;
  return (end: Vec2, step = 0) => {
    let axis = normal(),
      angle: number;
    if (mode === "screen") {
      const [u, v] = end;
      angle = Math.atan2(y * u - x * v, x * u + y * v);
    } else {
      const to = sphere(end, radius);
      axis.crossVectors(from, to);
      angle = Math.atan2(axis.length(), from.dot(to));
      if (axis.lengthSq() < 1e-20) axis.crossVectors(from, normal());
    }
    if (step) angle = Math.round(angle / (rad * step)) * step * rad;
    if (Math.abs(angle) < 1e-10) return { values, angle: 0 };
    axis.normalize().applyQuaternion(view);
    const spin = new Quaternion().setFromAxisAngle(axis, angle);
    return { values: angles(spin.multiply(initial)), angle };
  };
}

function ticks() {
  return Array.from({ length: 24 }, (_, n) => {
    const a = (n * Math.PI) / 12;
    const point = (r: number) => [Math.cos(a) * r, Math.sin(a) * r].join(" ");
    return "M" + point(n % 6 ? 96 : 91) + "L" + point(100);
  }).join("");
}

const distance = ([x, y]: Vec2, [u, v]: Vec2) => Math.hypot(x - u, y - v);
const polar = (a: number) => [100 * Math.cos(a), 100 * Math.sin(a)];
const scalePoint = (p: Vec2, r: number) => p.map((n) => (n * 100) / Math.max(r, Math.hypot(...p)));

// Project the front half of each great circle. When an axis faces the
// camera its whole ring is visible. Reserve the centre for the trackball.
function axisArc(group: SVGGElement, basis: Vector3[], index: number, radius: number, labels: Vec2[]) {
  const u = basis[(index + 1) % 3],
    v = basis[(index + 2) % 3];
  const full = Math.hypot(u.z, v.z) < 1e-6;
  const first = full ? 0 : Math.atan2(v.z, u.z) - Math.PI / 2;
  const count = full ? 128 : 64;
  const points: Vec2[] = [];
  for (let i = 0; i <= count; i++) {
    const a = first + (i * Math.PI) / 64;
    const c = radius * Math.cos(a),
      s = radius * Math.sin(a);
    const p: Vec2 = [u.x * c + v.x * s, -u.y * c - v.y * s];
    points.push(p);
  }
  const choices = [0.16, 0.84, 0.04, 0.96, 0.32, 0.68, 0.5].map(
    (t) => points[Math.round(t * (points.length - 1))],
  );
  const label = choices.find((p) => labels.every((q) => distance(p, q) >= 30)) ?? choices[0];
  labels.push(label);
  const [, path, dot, text] = group.children;
  group.style.display = "";
  // All three label positions must be known before drawing any arc.
  // Leave a small gap around every letter, including on compact screens.
  function draw() {
    let d = "",
      move = true;
    for (const p of points) {
      if (Math.hypot(...p) < Math.max(12, radius * 0.26) || labels.some((q) => distance(p, q) < 11)) {
        move = true;
        continue;
      }
      d += (move ? "M" : "L") + p.map((n) => n.toFixed(2)).join(" ");
      move = false;
    }
    path.setAttribute("d", d);
  }
  dot.setAttribute("cx", String(label[0]));
  dot.setAttribute("cy", String(label[1]));
  text.setAttribute("x", String(label[0]));
  text.setAttribute("y", String(label[1]));
  // On the projected hemisphere, dot products with u and v give the
  // position along this axis ring even if it is viewed edge-on.
  function angle([x, y]: Vec2) {
    const p = new Vector3(x, -y, Math.sqrt(Math.max(0, radius * radius - x * x - y * y)));
    return Math.atan2(p.dot(v), p.dot(u));
  }
  return { group, index, label, points, angle, draw };
}

export function rotationGuide(
  canvas: HTMLCanvasElement,
  camera: OrbitCamera,
  svg: SVGSVGElement,
  handles: SVGGElement[],
  hover: (name?: string) => void,
) {
  const group = document.createElementNS("http://www.w3.org/2000/svg", "g");
  group.id = "rotation-guide";
  group.innerHTML = `
    <circle class="rotation-ring" r="100"/>
    <path class="rotation-ticks" d="${ticks()}"/>
    <path class="rotation-pivot" d="M-3 0H3 M0-3V3"/>
    <path class="rotation-trace"/>
    <circle class="rotation-end" r="3"/>
  `;
  svg.prepend(group);
  const trace = query<SVGElement>(group, ".rotation-trace"),
    tip = query<SVGElement>(group, ".rotation-end");
  let frame: Frame | null = null,
    aim: Target | null | undefined;
  function pick(e: PointerEvent): Target | undefined {
    if (!frame) return;
    const { x, y, radius, arcs } = frame;
    const p: Vec2 = [e.offsetX - x, e.offsetY - y];
    const r = Math.hypot(...p),
      hit = e.pointerType === "touch" ? 11 : 7;
    if (r > radius + hit + 3) return;
    if (r >= radius - hit - 3) return { group, mode: "screen", name: "Экран" };
    const label = arcs.find((a) => distance(p, a.label) <= 12);
    const axis =
      label ??
      (r > Math.max(12, (radius - 26) * 0.26 - hit) &&
        arcs.find((a) => a.points.some((q) => distance(p, q) <= hit)));
    if (axis) return { ...axis, marker: !!label, mode: "axis", name: "Ось " + "XYZ"[axis.index] };
    return { group, mode: "trackball", name: "Трекбол" };
  }
  function highlight(target: Target | null | undefined) {
    if (aim?.name === target?.name) return;
    aim?.group.classList.remove("aimed");
    aim = target;
    aim?.group.classList.add("aimed");
    svg.dataset.aim = aim?.mode ?? "";
    hover(aim?.name);
  }
  canvas.addEventListener("pointermove", (e) => {
    if (frame) highlight(e.buttons ? null : pick(e));
  });
  canvas.addEventListener("pointerleave", () => highlight(null));

  return {
    enable(active: boolean) {
      frame = null;
      highlight(null);
      svg.classList.toggle("rotating", active);
      for (const handle of handles) handle.removeAttribute("transform");
    },
    draw([x, y, z]: Point, size: Point, valid: boolean) {
      svg.style.display = z < -1 || z > 1 ? "none" : "";
      if (svg.style.display === "none") {
        frame = null;
        return;
      }
      svg.classList.toggle("invalid", !valid);
      const top = canvas.clientWidth < 720 ? 50 : 78;
      const minimum = canvas.clientWidth < 420 ? 58 : 68;
      const limit = Math.min(
        canvas.clientWidth * 0.42,
        Math.max(minimum, canvas.clientHeight * 0.31),
        Math.max(minimum, y - top),
      );
      const radius = Math.min(limit, Math.max(96, (camera.scale * Math.hypot(...size)) / 2 + 24));
      const view = camera.camera.quaternion;
      if (frame && x === frame.x && y === frame.y && radius === frame.radius && view.equals(frame.view))
        return;
      group.setAttribute("transform", `translate(${x} ${y}) scale(${radius / 100})`);
      const inverse = view.clone().invert();
      const basis = handles.map((handle, i) => {
        handle.setAttribute("transform", `translate(${x} ${y})`);
        return new Vector3().setComponent(i, 1).applyQuaternion(inverse);
      });
      const labels: Vec2[] = [];
      const arcs = handles.map((handle, i) => axisArc(handle, basis, i, radius - 26, labels));
      for (const arc of arcs) arc.draw();
      frame = { radius, x, y, arcs, view: view.clone() };
    },
    start(e: PointerEvent, values: Point): SpinAction | undefined {
      const target = pick(e);
      if (!target || !frame) return;
      highlight(target);
      const { radius, x, y, view } = frame;
      const rect = canvas.getBoundingClientRect();
      const point = (e: PointerEvent): Vec2 => [e.clientX - rect.left - x, e.clientY - rect.top - y];
      const first = point(e);
      const { mode, name } = target;
      const group = target.group;

      if (mode === "axis") {
        const { index, angle } = target;
        if (target.marker) return { group, name, axis: index };
        const start = angle(first);
        const initial = orientation(values);
        const axis = new Vector3().setComponent(index, 1);
        const spin = (e: PointerEvent) => {
          const delta = angle(point(e)) - start;
          const step = e.shiftKey ? (e.altKey ? 15 : 5) : 1;
          const degrees = Math.round(Math.atan2(Math.sin(delta), Math.cos(delta)) / rad / step) * step;
          if (!degrees) return { values, angle: 0 };
          const spin = new Quaternion().setFromAxisAngle(axis, degrees * rad);
          return { values: angles(spin.multiply(initial)), angle: degrees * rad };
        };
        return { group, name, axis: index, spin };
      }
      const move = rotationGesture(mode, view, values, first, radius);
      const startAngle = Math.atan2(first[1], first[0]);
      const start = mode === "screen" ? polar(startAngle) : scalePoint(first, radius);
      const spin = (e: PointerEvent) => {
        const end = point(e);
        const result = move(end, e.shiftKey ? (e.altKey ? 15 : 5) : 0);
        const { angle } = result;
        const target = mode === "screen" ? polar(startAngle - angle) : scalePoint(end, radius);
        const command = mode === "screen" ? `A100 100 0 0 ${angle < 0 ? 1 : 0} ` : "L";
        trace.setAttribute("d", "M" + start.join(" ") + command + target.join(" "));
        tip.setAttribute("cx", String(target[0]));
        tip.setAttribute("cy", String(target[1]));
        return result;
      };
      return { group, name, spin };
    },
  };
}
