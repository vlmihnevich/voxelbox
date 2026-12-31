import type { EditorContext } from "./context.ts";
import { brushHit, planeCell, type BrushHit } from "../brush.ts";
import {
  applyBrush,
  brushDepth,
  geometryEnds,
  visitBrushSelection,
  visitWrites,
  type Brush,
  type BrushTool,
  type BrushContext,
} from "../editor/brushes.ts";
import type { BoxStroke } from "../editor/box-draft.ts";
import type { EditorSession } from "../editor/session.ts";
import { Mask, selected, type CombineMode } from "../editor/mask.ts";
import type { Vec2 } from "../view/projected-motion.ts";
import { normalDrag, type NormalDrag } from "../view/normal-drag.ts";
import type { Guide, ViewSession } from "../view/guides.ts";
import type { Ray } from "../model/raycast.ts";
import { mapVec3, type Vec3, type Point, type Voxel } from "../model/volume.ts";
import { $, parent } from "./controls.ts";
import { appleKeys } from "./shortcut-label.ts";
import { keys } from "./bindings.ts";
import { fits, bounds, wrapPlacement } from "../editor/region.ts";
import { cost } from "../editor/sweep.ts";
import { screenSelection } from "../editor/screen.ts";
import { FaceDraft } from "../editor/extrusion.ts";
import { previewCells, previewShell } from "../view/preview-cells.ts";
import { faceHint } from "../editor/face-hint.ts";
import { faceGuide, faceSummary } from "./face-guide.ts";

type Context = Pick<
  EditorContext,
  | "canvas"
  | "camera"
  | "getSession"
  | "getProject"
  | "getTool"
  | "getColor"
  | "setColor"
  | "brush"
  | "refresh"
  | "redraw"
  | "status"
> & {
  beginBox(stroke: BoxStroke, mode?: CombineMode): void;
};
type Tool = BrushContext["tool"];
type Feedback = { guide: Guide; hover?: Vec3; preview?: ViewSession | null };
type Plane = { axis: number; hit: BrushHit; start: Vec3; outward: boolean };
type Refusal = {
  message: string;
  events: AbortController;
  timer: number;
  layer: EditorSession["active"];
  revision: number;
  shape: Brush["shape"];
  tool: BrushTool;
};

const clamp = (n: number, max: number) => Math.max(0, Math.min(max, n));
const add = (a: Point, b: Point) => mapVec3(a, (n, i) => n + b[i]);
const delta = (a: Point, b: Point) => mapVec3(a, (n, i) => n - b[i]);
function combine(brush: Brush, e: PointerEvent): CombineMode {
  return e.shiftKey ? (e.altKey ? "subtract" : "add") : e.altKey ? "subtract" : brush.combine;
}
const clearHint = () => (keys.profile === "magic" ? "Ctrl + D" : "Esc") + " снимет выделение";
function outline(canvas: HTMLCanvasElement) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.style.cssText = "pointer-events:none;position:absolute;inset:0;width:100%;height:100%;z-index:2";
  const path = document.createElementNS(svg.namespaceURI, "path");
  path.setAttribute("fill", "#58dcd022");
  path.setAttribute("stroke", "#58dcd0");
  path.setAttribute("stroke-dasharray", "5 3");
  svg.append(path);
  parent(canvas).append(svg);
  return (points: Vec2[] | null) => path.setAttribute("d", points ? "M" + points.join("L") + "Z" : "");
}

// A planar stroke is locked to the initiating face. This avoids drilling into
// the volume or stacking new cells onto the previous event of the same stroke.
function onPlane(ray: Ray, g: Plane) {
  const a = g.axis;
  if (a < 0) return null;
  const positive = g.hit.normal[a] > 0;
  const level = g.start[a] + (positive !== g.outward ? 1 : 0);
  const p = planeCell(ray, a, level);
  if (p) p[a] = g.start[a];
  return p;
}

export function modeling({
  canvas,
  camera,
  getSession,
  getProject,
  beginBox,
  getTool,
  getColor,
  setColor,
  brush,
  refresh,
  redraw,
  status,
}: Context) {
  const path = outline(canvas);
  const axisGuide = faceGuide(canvas);
  const hint = faceHint();
  type BoxTarget = NonNullable<ReturnType<typeof boxTarget>>;
  type Area = {
    kind: "area";
    hit: BrushHit;
    start: Vec3;
    end: Vec3;
    mode: CombineMode;
    boxTarget: BoxTarget | undefined;
  };
  type Drawing = Plane & {
    kind: "shape" | "stroke" | "maskShape";
    p: Vec2;
    end: Vec3;
    mode?: CombineMode;
    tool: Tool;
    brush: Brush;
    // Shift that began a selection means "add" until it is released once.
    heldShift?: boolean;
    last?: Vec3;
    boxTarget: BoxTarget | undefined;
  };
  type Gesture =
    | Drawing
    | Area
    | { kind: "size"; radius: number; p: Vec2 }
    | { kind: "placement"; old: Vec3 }
    | {
        kind: "face";
        p: Vec2;
        hit: BrushHit;
        draft: FaceDraft;
        projector: NormalDrag;
        mode: CombineMode | undefined;
      }
    | { kind: "marquee" | "lasso"; p: Vec2; points: Vec2[]; mode: CombineMode; hit: BrushHit | null }
    | { kind: "mask"; mask: Mask; mode: CombineMode; brush: Brush; last?: Vec3 | null }
    | (Plane & {
        kind: "shift";
        origin: Vec3;
        free: boolean;
        auto: boolean;
        p: Vec2;
        normalOnly: boolean;
        projector: NormalDrag | null;
        wrapped?: { at: string; view: ViewSession };
      });
  let g: Gesture | null = null;
  // A rejected drag often ends over empty space. Keep the reason from
  // pointerdown without freezing the normal hover feedback or starting an edit.
  let refusal: Refusal | null = null;
  const pickLayer = $("pick-target-layer", "button");
  function activateLayer(s: EditorSession, owner: EditorSession["active"]) {
    if (s.selectLayer(owner)) status("Активный слой · " + owner.name);
  }
  function clearRefusal() {
    if (!refusal) return;
    clearTimeout(refusal.timer);
    refusal.events.abort();
    pickLayer.hidden = true;
    refusal = null;
    redraw();
  }
  function refuse(message: string, s: EditorSession, tool: BrushTool, owner?: EditorSession["active"]) {
    const events = new AbortController();
    const options = { capture: true, signal: events.signal };
    const dismiss = (e: Event) => {
      if (e.target !== pickLayer || (e instanceof KeyboardEvent && e.key === "Escape")) clearRefusal();
    };
    window.addEventListener("pointerdown", dismiss, options);
    window.addEventListener("keydown", dismiss, options);
    window.addEventListener("wheel", clearRefusal, { ...options, passive: true });
    if (owner) {
      pickLayer.hidden = false;
      pickLayer.addEventListener(
        "click",
        () => {
          const valid =
            getSession() === s &&
            s.active === refusal?.layer &&
            s.doc.revision === refusal.revision &&
            !s.placement;
          clearRefusal();
          if (valid) activateLayer(s, owner);
          canvas.focus({ preventScroll: true });
          refresh();
        },
        options,
      );
    }
    refusal = {
      message,
      events,
      timer: window.setTimeout(clearRefusal, owner ? 7000 : 3600),
      layer: s.active,
      revision: s.doc.revision,
      shape: brush.shape,
      tool,
    };
  }
  const wh = (): Vec2 => [canvas.clientWidth, canvas.clientHeight];
  const ray = (p: Vec2) => camera.ray(...p, ...wh());
  function locate(p: Vec2 | null, tool = getTool()) {
    const s = getSession(),
      volume = s.doc.visibleVolume;
    if (!p) return null;
    const r = ray(p);
    if (s.placement || tool === "select")
      return brushHit(volume, r, "pick") ?? brushHit(volume, r, "add", brush.plane);
    if (tool === "pick") return brushHit(volume, r, "pick");
    if (!s.editable) return null;
    const action = brush.shape === "fill" || brush.shape === "face" ? "paint" : tool;
    const hit = brushHit(volume, r, action, brush.plane);
    if (!hit) return null;
    if (hit.hit && action !== "add" && s.doc.owner(hit.hit) !== s.active) return null;
    return hit;
  }
  function stroke(hit: BrushHit, start: Point, end: Point, tool: Tool, style = brush) {
    let normal = hit.normal;
    // Box has two independently picked corners. Convert the third span to
    // signed depth once for the brush visitor, preview and editable draft.
    if (style.shape === "box" && (tool !== "select" || style.select === "brush")) {
      const axis = normal.findIndex(Boolean);
      const delta = end[axis] - start[axis];
      if (axis >= 0 && delta !== 0) {
        style = { ...style, depth: Math.abs(delta) + 1 };
        normal = [...normal];
        normal[axis] = Math.sign(delta) * (tool === "add" ? 1 : -1);
        end = mapVec3(end, (n, i) => (i === axis ? start[i] : n));
      }
    }
    return {
      session: getSession(),
      brush: style,
      start,
      end,
      normal,
      hit: hit.hit,
      tool,
      color: getColor(),
    };
  }
  // A draft starts on pointerup, but its target is fixed on pointerdown.
  // Adjacent animation frames can share the very same session and volume.
  function boxTarget(s: EditorSession, area = false) {
    const tool = getTool();
    if (tool === "pick" || !brush.gizmo || (!area && brush.shape !== "box")) return;
    const project = getProject();
    return {
      project,
      id: project.activeId,
      frame: project.doc.frame,
      session: s,
      layer: s.active,
      revision: s.doc.revision,
      selection: s.selection,
      anchor: s.anchor,
      tool,
      area,
    };
  }
  function finishBox(
    s: EditorSession,
    moved: boolean,
    e: PointerEvent | KeyboardEvent | undefined,
    g: Area | Drawing,
    target: BoxTarget,
  ) {
    const project = getProject();
    const valid =
      brush.gizmo &&
      project === target.project &&
      project.activeId === target.id &&
      project.doc.frame === target.frame &&
      s === target.session &&
      s.active === target.layer &&
      s.doc.revision === target.revision &&
      s.selection === target.selection &&
      s.anchor === target.anchor &&
      target.tool === getTool() &&
      !s.placement &&
      (target.area
        ? brush.select === "box"
        : brush.shape === "box" && (target.tool !== "select" || brush.select === "brush"));
    if (!valid) status("Цель изменилась. Повторите протяжку блока.");
    else if (target.area && !moved)
      s.selectCorner(g.end, s.anchor && !e?.shiftKey && !e?.altKey ? undefined : g.mode);
    else
      beginBox(
        {
          ...stroke(g.hit, g.start, g.end, target.tool, g.kind === "area" ? brush : g.brush),
          area: target.area,
        },
        g.mode,
      );
  }
  function startFace(hit: BrushHit, p: Vec2, tool: Tool, mode?: CombineMode) {
    if (!hit?.hit || !hit.normal.some(Boolean)) return;
    const projector = normalDrag(camera, p, hit.hit, hit.normal, ...wh());
    if (!projector) return;
    const draft = new FaceDraft(stroke(hit, hit.cell, hit.cell, tool));
    g = { kind: "face", p, hit, projector, draft, mode };
  }
  // Follow Shift during the gesture, including presses without pointer motion.
  function constrain(shift: boolean) {
    if ((g?.kind !== "shape" && g?.kind !== "maskShape") || !["box", "ellipse"].includes(g.brush.shape))
      return;
    if (!shift) g.heldShift = false;
    const equalSides = brush.equalSides || (shift && !g.heldShift);
    if (g.brush.equalSides === equalSides) return;
    g.brush.equalSides = equalSides;
    redraw();
  }
  for (const type of ["keydown", "keyup"] as const)
    window.addEventListener(type, (e) => {
      if (e.key === "Shift") constrain(type === "keydown");
    });
  function move(p: Vec2, e?: PointerEvent) {
    if (!g) return;
    if (e) constrain(e.shiftKey);
    const s = getSession();
    if (g.kind === "face") {
      g.draft.move(g.projector.steps(p));
      return;
    }
    if (g.kind === "size") {
      brush.radius = clamp(g.radius + Math.round((p[0] - g.p[0]) / 10), 31);
      refresh();
      return;
    }
    if (g.kind === "marquee" || g.kind === "lasso") {
      if (g.kind === "marquee") g.points = [g.p, [p[0], g.p[1]], p, [g.p[0], p[1]]];
      else {
        const last = g.points[g.points.length - 1];
        if (Math.hypot(p[0] - last[0], p[1] - last[1]) >= 2) g.points.push(p);
      }
      path(g.points);
      return;
    }
    if (g.kind === "placement") {
      const hit = locate(p);
      if (hit && s.placement) s.placement.origin = [...hit.cell];
      return;
    }
    if (g.kind === "shift") {
      if (!s.placement) return;
      if (g.normalOnly) {
        const step = g.projector?.steps(p) ?? 0;
        s.placement.origin = add(
          g.origin,
          mapVec3(g.hit.normal, (n) => n * step),
        );
        return;
      }
      const plane = onPlane(ray(p), g);
      if (!plane) return;
      const d = delta(plane, g.start);
      if (!g.free) {
        const i = d.findIndex((n) => Math.abs(n) === Math.max(...d.map(Math.abs)));
        d.forEach((_, j) => {
          if (j !== i) d[j] = 0;
        });
      }
      s.placement.origin = add(g.origin, d);
      return;
    }
    if (g.kind === "area") {
      const hit = locate(p);
      if (hit) g.end = hit.cell;
      return;
    }
    if (g.kind === "mask") {
      const hit = locate(p);
      if (!hit?.hit) {
        g.last = null;
        return;
      }
      const { mask } = g;
      visitBrushSelection(stroke(hit, g.last ?? hit.cell, hit.cell, "select", g.brush), (x, y, z) =>
        mask.add(x, y, z),
      );
      g.last = hit.cell;
      return;
    }
    if (g.kind !== "stroke" && g.kind !== "shape" && g.kind !== "maskShape") return;
    if (g.brush.shape === "box") {
      const volume = s.doc.visibleVolume;
      const r = ray(p);
      // Attach uses the free cell next to the surface. Other operations
      // include the occupied endpoint and only edit the active layer.
      const corner =
        (g.tool !== "add" && brushHit(volume, r, "pick")) || brushHit(volume, r, "add", g.brush.plane);
      if (corner) g.end = corner.cell;
      return;
    }
    const point = onPlane(ray(p), g);
    if (!point) return;
    const cell = mapVec3(point, (n, i) => clamp(n, s.doc.size[i] - 1));
    g.end = cell;
    if (g.kind === "stroke" && (!g.last || g.last.some((n, i) => n !== cell[i]))) {
      applyBrush(stroke(g.hit, g.last ?? cell, cell, g.tool, g.brush));
      g.last = cell;
    }
  }
  // The real placement keeps its logical offset for the coordinate hint. The
  // ghost shows the same cells after they cross the edge of the grid.
  function wrappedView(shift: Extract<Gesture, { kind: "shift" }>, s: EditorSession) {
    const { placement, doc, active, selection } = s;
    if (placement?.mode !== "move" || !placement.fragment.cyclic) return null;
    const at = placement.origin.join();
    if (shift.wrapped?.at !== at) {
      const placed = wrapPlacement(doc.size, placement.fragment, placement.origin);
      const view = { doc, active, selection, placement: { ...placement, ...placed } };
      shift.wrapped = { at, view };
    }
    return shift.wrapped.view;
  }
  function start(p: Vec2, e: PointerEvent) {
    clearRefusal();
    const s = getSession(),
      tool = getTool(),
      ctrl = e.ctrlKey || e.metaKey;
    if (!ctrl && e.shiftKey && e.altKey && tool !== "select" && !s.placement) {
      const hit = locate(p, "pick");
      const owner = hit && s.doc.owner(hit.cell);
      if (owner) activateLayer(s, owner);
      return;
    }
    if (ctrl && e.altKey && !e.shiftKey && tool !== "select") {
      g = { kind: "size", radius: brush.radius, p };
      return;
    }
    if (!s.placement && !ctrl && ((e.altKey && tool !== "select") || tool === "pick")) {
      const hit = locate(p, "pick");
      if (hit) setColor(hit.index);
      return;
    }
    const hit = locate(p, ctrl ? "select" : tool);
    if (s.placement) {
      g = { kind: "placement", old: [...s.placement.origin] };
      move(p);
      return;
    }
    if (ctrl) {
      if (!hit || !s.beginDrag(hit.hit, keys.profile === "magic")) {
        status(
          s.selection
            ? "Начните перенос на вокселе выделения."
            : "Выберите слой под курсором и проверьте видимость и блокировки.",
        );
        return;
      }
      const placement = getSession().placement;
      if (!placement) return;
      const auto = !!placement.targets;
      g = {
        kind: "shift",
        hit,
        axis: hit.normal.findIndex(Boolean),
        start: hit.cell,
        origin: placement.origin,
        free: e.shiftKey,
        outward: false,
        auto,
        p,
        normalOnly: e.shiftKey && e.altKey,
        projector:
          e.shiftKey && e.altKey
            ? normalDrag(camera, p, hit.hit ?? hit.cell, hit.normal, ...wh())
            : null,
      };
      return;
    }
    if (tool === "pick") return;
    if (tool === "select") {
      if (!s.active.visible) {
        status("Сначала покажите активный слой.");
        return;
      }
      const mode = combine(brush, e);
      if (brush.select === "marquee" || brush.select === "lasso") {
        g = { kind: brush.select, p, points: [p], mode, hit };
        return;
      }
      if (!hit) {
        if (mode === "replace") s.clearSelection();
        return;
      }
      if (brush.select === "box")
        g = { kind: "area", hit, start: hit.cell, end: hit.cell, mode, boxTarget: boxTarget(s, true) };
      else if (brush.select === "brush") {
        if (brush.shape === "face") return startFace(hit, p, "select", mode);
        if (brush.shape === "stamp" && !brush.stamp && !s.clipboard) {
          status("Скопируйте фрагмент, чтобы использовать его как маску.");
          return;
        }
        if (brush.shape === "voxel") {
          g = { kind: "mask", mask: new Mask(s.doc.size), mode, brush: { ...brush } };
          move(p);
        } else {
          g = {
            kind: "maskShape",
            boxTarget: boxTarget(s),
            hit,
            p,
            start: hit.cell,
            end: hit.cell,
            outward: false,
            mode,
            heldShift: e.shiftKey,
            brush: { ...brush },
            axis: hit.normal.findIndex(Boolean),
            tool: "select",
          };
        }
      } else if (hit.hit) {
        if (brush.select === "connected")
          s.selectConnected(hit.cell, mode, brush.sameColor, brush.diagonal);
        else s.selectColor(hit.index, mode);
      }
      return;
    }
    if (!s.editable) {
      refuse(s.active.name + (s.active.locked ? " · слой заблокирован" : " · слой скрыт"), s, tool);
      return;
    }
    if (!hit) {
      const blocked = blockedTarget(p, s, tool, hit, e.pointerType === "touch");
      if (blocked) refuse(blocked.message, s, tool, blocked.layer);
      return;
    }
    if (brush.shape === "stamp" && !brush.stamp && !s.clipboard) {
      status("Скопируйте выделение, чтобы получить штамп.");
      return;
    }
    if (brush.shape === "face") return startFace(hit, p, tool);
    const continuous = brush.shape === "voxel";
    g = {
      kind: continuous ? "stroke" : "shape",
      boxTarget: boxTarget(s),
      hit,
      p,
      start: hit.cell,
      end: hit.cell,
      outward: tool === "add",
      brush: { ...brush },
      axis: hit.normal.findIndex(Boolean),
      tool,
    };
    if (continuous) {
      s.beginStroke();
      applyBrush(stroke(hit, hit.cell, hit.cell, tool));
      g.last = hit.cell;
    }
  }
  function end(_p: Vec2 | null, e: PointerEvent | KeyboardEvent | undefined, moved: boolean) {
    const s = getSession();
    if (g && "boxTarget" in g && g.boxTarget) {
      finishBox(s, moved, e, g, g.boxTarget);
    } else if (g) {
      if (g.kind === "face") {
        const result = g.draft.measure();
        const changed = g.draft.commit(s, g.mode);
        axisGuide();
        if (changed) status(faceSummary(result));
        else if (!g.draft.depth && g.draft.request) status("Достигнута граница модели.");
        else status("Грань не изменилась.");
      }
      if (g.kind === "stroke") s.endStroke();
      if (g.kind === "shape") applyBrush(stroke(g.hit, g.start, g.end, g.tool, g.brush));
      if (g.kind === "shift" && s.placement) {
        if (fits(s.active.volume, s.placement.fragment, s.placement.origin)) s.commitPlacement();
        else {
          s.placement = null;
          status("Перемещение выходит за границы модели.");
        }
        if (g.auto) s.clearSelection();
      }
      if (g.kind === "area") {
        if (moved) s.selectBox(g.start, g.end, g.mode);
        else s.selectCorner(g.end, s.anchor && !e?.shiftKey && !e?.altKey ? undefined : g.mode);
      }
      if (g.kind === "mask") s.setSelection(g.mask.selection(), g.mode);
      if (g.kind === "maskShape") {
        const mask = new Mask(s.doc.size);
        visitBrushSelection(stroke(g.hit, g.start, g.end, "select", g.brush), (x, y, z) =>
          mask.add(x, y, z),
        );
        s.setSelection(mask.selection(), g.mode);
      }
      if (g.kind === "marquee" || g.kind === "lasso") {
        const sel = moved
          ? screenSelection(
              s.active.volume,
              camera.matrix(...wh()).elements,
              ...wh(),
              g.points,
              g.kind === "lasso",
            )
          : g.hit?.hit
            ? bounds(g.hit.cell, g.hit.cell)
            : null;
        s.setSelection(sel, g.mode);
        path(null);
      }
    }
    g = null;
    refresh();
  }
  function cancel() {
    clearRefusal();
    const s = getSession();
    if (g?.kind === "face") {
      axisGuide();
      status("Выдавливание отменено");
    }
    if (g?.kind === "stroke") s.endStroke(true);
    if (g?.kind === "placement" && s.placement) s.placement.origin = g.old;
    if (g?.kind === "shift") {
      s.placement = null;
      if (g.auto) s.clearSelection();
    }
    if (g?.kind === "size") brush.radius = g.radius;
    g = null;
    path(null);
    refresh();
  }

  function blockedTarget(
    p: Vec2 | null,
    s: EditorSession,
    tool: BrushTool,
    hit: BrushHit | null,
    touch = false,
  ) {
    if (!p || s.placement || !["add", "paint", "erase"].includes(tool)) return null;
    const pick = hit ?? locate(p, "pick");
    if (!pick?.hit) return null;
    const owner = s.doc.owner(pick.hit);
    if (!owner) return null;
    const other =
      owner !== s.active && (tool !== "add" || ["face", "fill"].includes(brush.shape) || !s.editable);
    let message: string | undefined;
    if (other)
      message =
        owner.name +
        (owner.locked ? " · заблокирован" : "") +
        (touch
          ? " · выберите в списке слоёв"
          : appleKeys
            ? " · Shift + Option ⌥ + щелчок, чтобы выбрать слой"
            : " · Shift + Alt + щелчок, чтобы выбрать слой");
    else if (!s.editable)
      message = s.active.name + (s.active.locked ? " · слой заблокирован" : " · слой скрыт");
    else if (!hit && tool === "add") message = "Достигнута граница модели";
    else if (
      s.selection &&
      brush.mask !== "off" &&
      brush.shape === "voxel" &&
      !brush.radius &&
      !brush.even &&
      !brush.mirror.some(Boolean) &&
      !brush.axes.some(Boolean) &&
      selected(s.selection, ...pick.cell) !== (brush.mask === "inside")
    )
      message =
        brush.mask === "inside"
          ? "За пределами выделения · " + clearHint()
          : "Внутри исключённой области · " + clearHint();
    return message
      ? { message, cell: pick.hit, normal: pick.normal, layer: other ? owner : undefined }
      : null;
  }
  function feedback(p: Vec2 | null) {
    const result = previewAt(p);
    if (!refusal) return result;
    const s = getSession();
    if (
      refusal.layer !== s.active ||
      refusal.revision !== s.doc.revision ||
      refusal.tool !== getTool() ||
      refusal.shape !== brush.shape ||
      s.placement
    ) {
      clearRefusal();
      return result;
    }
    result.guide = {
      ...result.guide,
      refusal: refusal.message,
      blocked: {
        ...result.guide.blocked,
        message: "Жест не начат · активный слой «" + s.active.name + "»",
      },
    };
    return result;
  }
  function previewAt(p: Vec2 | null): Feedback {
    const s = getSession(),
      tool = getTool(),
      guide: Guide = {};
    if (brush.shape !== "face" || !p) hint(null);
    if (g?.kind === "face") {
      const { draft, projector, hit } = g;
      if (!draft.matches(s)) {
        axisGuide();
        return { guide: { hideCursor: true } };
      }
      const result = draft.measure();
      const { distance, range, delta: shift } = result;
      const hover = mapVec3(hit.hit ?? hit.cell, (n, i) => n + shift[i]);
      guide.extrusion = {
        ...result,
        solid: draft.solid,
        headOn: projector.headOn,
        limited: distance < draft.request,
      };
      guide.range = range;
      guide.cells = [];
      if (draft.mask) guide.box = draft.mask;
      if (!range) guide.hideCursor = true;
      axisGuide(g.p, projector, result);
      return { hover, guide, preview: draft.preview };
    }
    if (g?.kind === "marquee" || g?.kind === "lasso") {
      axisGuide();
      return { guide };
    }
    const hit = g && "hit" in g ? g.hit : locate(p);
    const blocked = !g && blockedTarget(p, s, tool, hit);
    if (blocked) {
      axisGuide();
      return { hover: blocked.cell, guide: { blocked, hideCursor: true, cells: [] } };
    }
    const faceTarget =
      !g &&
      p &&
      hit?.hit &&
      !s.placement &&
      brush.shape === "face" &&
      (["add", "erase", "paint"].includes(tool) || (tool === "select" && brush.select === "brush"));
    if (!faceTarget) axisGuide();
    let hover = g?.kind === "shift" ? s.placement?.origin : g && "end" in g ? g.end : hit?.cell;
    if (g?.kind === "area") guide.box = bounds(g.start, g.end);
    if (g?.kind === "stroke") hover = g.last;
    if ((g?.kind === "shape" || g?.kind === "maskShape") && ["box", "ellipse"].includes(g.brush.shape))
      guide.directionHint = "Shift — равные стороны · Esc — отмена";
    if (g?.kind === "mask") guide.box = g.mask.selection();
    const selecting = tool === "select" && brush.select === "brush";
    if (
      tool !== "pick" &&
      !s.placement &&
      hit &&
      (selecting || ["add", "paint", "erase"].includes(tool)) &&
      !s.inStroke
    ) {
      const b = g && "brush" in g ? g.brush : brush;
      const editing = stroke(hit, g && "start" in g ? g.start : hit.cell, hover ?? hit.cell, tool, b);
      if (b.shape === "face") {
        const guide: Guide = hint(editing) ?? { hideCursor: true };
        const projector =
          faceTarget && p && hit.hit && normalDrag(camera, p, hit.hit, hit.normal, ...wh());
        if (projector && guide.range) {
          axisGuide(p, projector, { axis: hit.normal.findIndex(Boolean), tool, distance: 0 });
          if (projector.headOn)
            guide.directionHint =
              tool === "add"
                ? "Тяните вверх, чтобы выдавить грань"
                : "Тяните вниз, чтобы пройти вглубь модели";
          else delete guide.directionHint;
        } else axisGuide();
        return hover ? { hover, guide } : { guide };
      }
      const cells: Voxel[] = [];
      guide.cells = cells;
      const min: Vec3 = [Infinity, Infinity, Infinity],
        max: Vec3 = [-Infinity, -Infinity, -Infinity];
      const [from, to] = geometryEnds(b, editing.start, editing.end, editing.normal);
      const depth = brushDepth(editing.brush);
      const volume = from.reduce((n, v, i) => n * (Math.abs(v - to[i]) + 1), depth);
      // A cubic tip is exactly its frame. A single ball is not, so always draw it.
      const ball =
        b.shape === "voxel" && b.tip === "round" && editing.start.every((n, i) => n === editing.end[i]);
      if (
        !ball &&
        (b.shape === "line" || b.shape === "voxel") &&
        cost(b, editing.start, editing.end) > 12000
      ) {
        const box = bounds(editing.start, editing.end);
        const normal = hit.normal.findIndex(Boolean);
        for (let i = 0; i < 3; i++) {
          if (!(b.flatTip && i === normal)) {
            box.min[i] = Math.max(0, box.min[i] - b.radius);
            box.max[i] = Math.min(s.doc.size[i] - 1, box.max[i] + b.radius + Number(b.even));
          }
          if (b.axes[i] || (i === normal && b.projectLine && b.shape === "line")) {
            box.min[i] = 0;
            box.max[i] = s.doc.size[i] - 1;
          }
          if (b.mirror[i]) {
            const lo = box.min[i];
            box.min[i] = Math.min(lo, s.doc.size[i] - 1 - box.max[i]);
            box.max[i] = Math.max(box.max[i], s.doc.size[i] - 1 - lo);
          }
        }
        guide.range = box;
      } else if (b.axes.some(Boolean)) {
        const box = bounds(editing.start, editing.end);
        guide.range = {
          min: mapVec3(box.min, (n, i) => (b.axes[i] ? 0 : n)),
          max: mapVec3(box.max, (n, i) => (b.axes[i] ? s.doc.size[i] - 1 : n)),
        };
      } else if (volume > 128000 && ["box", "ellipse"].includes(b.shape)) {
        const last = mapVec3(
          to,
          (n, i) => n + editing.normal[i] * (depth - 1) * (tool === "add" ? 1 : -1),
        );
        const inside = (point: Point) => mapVec3(point, (n, i) => clamp(n, s.doc.size[i] - 1));
        guide.range = bounds(inside(from), inside(last));
      } else if (b.shape !== "fill" || g) {
        (selecting ? visitBrushSelection : visitWrites)(editing, (x, y, z, c) => {
          if (cells.length <= previewCells) cells.push([x, y, z, c]);
          if (x < min[0]) min[0] = x;
          if (x > max[0]) max[0] = x;
          if (y < min[1]) min[1] = y;
          if (y > max[1]) max[1] = y;
          if (z < min[2]) min[2] = z;
          if (z > max[2]) max[2] = z;
        });
        if (cells.length) guide.range = { min, max };
        // Never show a part of the shape: it would look like the final result.
        guide.cells = previewShell(cells, { min, max });
      }
    }
    if (g?.kind === "shift") {
      const { size } = s.doc;
      const preview = wrappedView(g, s);
      if (preview && hover) hover = mapVec3(hover, (n, i) => ((n % size[i]) + size[i]) % size[i]);
      return hover ? { hover, guide, preview } : { guide, preview };
    }
    return hover ? { hover, guide } : { guide };
  }
  return {
    start,
    get dragThreshold() {
      return g?.kind === "face" ? Math.max(0.6, Math.min(4, g.projector.pixels * 0.42)) : 4;
    },
    drag: move,
    end,
    cancel,
    feedback,
    locate,
    releaseHints() {
      clearRefusal();
      hint(null);
      axisGuide();
    },
    tap(p: Vec2 | null, e?: PointerEvent) {
      if (!p || !e) return;
      start(p, e);
      end(p, e, false);
    },
  };
}
