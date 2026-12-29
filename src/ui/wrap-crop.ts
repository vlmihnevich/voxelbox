import type { Vec2 } from "../view/projected-motion.ts";
import type { Point, Vec3 } from "../model/volume.ts";
import type { BoxDraft } from "../editor/box-draft.ts";
import type { Manipulation } from "../editor/manipulation.ts";
import { query, axisInputs, press } from "./controls.ts";

type Draft = BoxDraft | Manipulation;
type Part = "head" | "shaft";
export type Handle = SVGGElement & {
  vector?: Vec2;
  arrow?: { dx: number; dy: number; x: number; y: number; length: number };
};
export type FrameAction = { group: Handle; axis: number; part: Part; name: string; vector: Vec2 };
type Initial = { values: Point; origin: Point; both: boolean };

const axes = "XYZ";
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(n, max));

export function frameControls(root: HTMLElement, onMirror: (axis: number) => void) {
  const origins = axisInputs(query(root, "#transform-origin .axes"), "Начало", -255, 255);
  const mirrors = query(root, "#transform-mirrors");
  const buttons = Array.from(axes, (axis, i) => {
    const node = document.createElement("button");
    node.type = "button";
    node.textContent = axis;
    node.dataset.tileAxis = axis;
    node.title = "Чередовать зеркальные копии по " + axis;
    node.setAttribute("aria-label", node.title);
    node.onclick = () => onMirror(i);
    mirrors.append(node);
    return node;
  });
  return {
    origins,
    enable(draft: Draft | null) {
      if (draft?.framed) root.dataset.frame = draft.kind;
      else delete root.dataset.frame;
      query(root, "#transform-origin").hidden = !draft?.framed;
      mirrors.hidden = draft?.kind !== "wrap";
      const box = draft?.kind === "box";
      for (const [i, field] of origins.entries()) {
        field.min = box ? "0" : "-255";
        field.max = String(box ? draft.session.doc.size[i] - 1 : 255);
      }
    },
    show(draft: Draft, force: boolean) {
      if (!draft.framed) return;
      const numeric = draft.values.every(Number.isFinite);
      for (const [i, f] of origins.entries()) {
        if (force || (document.activeElement !== f && numeric)) f.value = String(draft.origin[i]);
        if (draft.kind === "wrap") {
          buttons[i].disabled = !numeric;
          press(buttons[i], draft.mirror[i]);
        }
      }
    },
  };
}

// Moving the arrow head leaves the extent alone. The shaft moves the
// positive face. With Shift each face travels the same integer distance.
export function frameDrag(initial: Initial, axis: number, part: Part, steps: number, shift: boolean) {
  const values: Vec3 = [...initial.values],
    origin: Vec3 = [...initial.origin];
  let delta = Math.round(steps);
  if (part === "head") origin[axis] = clamp(origin[axis] + delta, -255, 255);
  else if (initial.both || shift) {
    delta = clamp(delta, Math.ceil((1 - values[axis]) / 2), Math.floor((256 - values[axis]) / 2));
    origin[axis] -= delta;
    values[axis] += 2 * delta;
  } else values[axis] = clamp(values[axis] + delta, 1, 256);
  return { values, origin };
}

// Keep the same SVG handles as the other J tools. Hit testing on the
// underlying canvas lets right-drag, middle-drag and the wheel pass through.
export function frameGuide(
  canvas: HTMLCanvasElement,
  svg: SVGSVGElement,
  handles: Handle[],
  hover: (name?: string) => void,
) {
  const grips = handles.map((group) => {
    const grip = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
    grip.classList.add("frame-grip");
    group.append(grip);
    return grip;
  });
  let visible = false,
    aim: FrameAction | null = null;
  function highlight(next: FrameAction | null) {
    if (next?.name === aim?.name) return;
    if (aim) delete aim.group.dataset.aim;
    aim = next;
    if (next) next.group.dataset.aim = next.part;
    hover(next?.name);
  }
  function pick(e: PointerEvent) {
    const hit = e.pointerType === "touch" ? 13 : 9;
    let best: (FrameAction & { across: number }) | null = null;
    for (const [axis, group] of handles.entries()) {
      if (group.style.display === "none" || !group.arrow || !group.vector) continue;
      const { dx, dy, x, y, length } = group.arrow;
      const u = e.offsetX - x,
        v = e.offsetY - y;
      const along = u * dx + v * dy,
        across = Math.abs(u * dy - v * dx);
      const head = Math.hypot(u, v) <= hit + 5 || (along > 0 && along <= 23 && across <= hit + 2);
      if (!head && (along > -13 || along < -length + 10 || across > hit)) continue;
      const part = head ? "head" : "shaft";
      const name = (head ? "Сдвиг " : "Размер ") + axes[axis];
      const action: FrameAction = { group, axis, part, name, vector: group.vector };
      if (head) return action;
      if (!best || across < best.across) best = { ...action, across };
    }
    return best;
  }
  canvas.addEventListener("pointermove", (e) => {
    if (visible) highlight(!e.buttons ? pick(e) : null);
  });
  canvas.addEventListener("pointerleave", () => highlight(null));
  return {
    enable(active: boolean) {
      visible = !!active;
      svg.classList.toggle("framing", visible);
      highlight(null);
      for (const group of handles) delete group.arrow;
    },
    start(e: PointerEvent) {
      const action = pick(e);
      highlight(action);
      return action;
    },
    arrow(axis: number, base: Point, x: number, y: number) {
      const group = handles[axis],
        grip = grips[axis];
      const length = Math.hypot(x - base[0], y - base[1]);
      if (length < 36) {
        group.style.display = "none";
        return;
      }
      const dx = (x - base[0]) / length,
        dy = (y - base[1]) / length;
      group.arrow = { x, y, dx, dy, length };
      const point = (u: number, v = 0) => [x + dx * u - dy * v, y + dy * u + dx * v];
      const triangle = group.children[1];
      triangle.setAttribute("d", `M${point(4, -10)} L${point(20)} L${point(4, 10)}Z`);
      const half = Math.min(13, (length - 28) / 2);
      grip.setAttribute("points", [-half, half].map((d) => point(-length * 0.52 + d)).join(" "));
    },
  };
}
