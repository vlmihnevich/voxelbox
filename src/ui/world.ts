import type { EditorContext } from "./context.ts";
import { $, required } from "./controls.ts";
import { errorText } from "../model/values.ts";
import { mapVec3, type Bounds, type Vec3 } from "../model/volume.ts";
import type { ProjectedAxes, Vec2 } from "../view/projected-motion.ts";
import type { WorldPreview } from "../view/world.ts";
import type { SceneGraph, SceneHit, SceneEntry, Pattern, ModelEntry } from "../scene/graph.ts";
import type { Handles, RepeatGrip, RepeatSettings, FrameRect } from "./world-gizmo.ts";
import type { RepeatPreview, WorldTool } from "./world-tools.ts";

type ArrayTarget = {
  graph: SceneGraph;
  selection: Set<string>;
  box: Bounds;
  leaves: ModelEntry[];
  nodes: number;
};
type CopyMode = "duplicate" | "link";
type Movement = {
  kind: "move";
  start: Vec2;
  axis: number;
  motion: ProjectedAxes;
  ids: Set<string>;
  bounds: Bounds;
  targets?: Pick<SceneGraph, "visible">;
} & ({ copy: CopyMode; leaves: ModelEntry[] } | { copy?: never });
type Gesture =
  | Movement
  | { kind: "pending"; start: Vec2; entry: SceneEntry; copy?: CopyMode; surface: boolean }
  | { kind: "marquee"; start: Vec2; hit?: SceneHit; marquee?: FrameRect }
  | { kind: "stamp" }
  | ({ kind: "repeat" } & RepeatGrip);
export type Modifiers = Partial<Pick<MouseEvent, "shiftKey" | "ctrlKey" | "altKey" | "metaKey">>;
import { worldPanel } from "./world-panel.ts";
import { worldTools } from "./world-tools.ts";
import { Objects, descendants, unlocked } from "../scene/objects.ts";
import { repeatPlan, stampTransform, surfaceOffset } from "../scene/world-tools.ts";
import { PatternLibrary } from "../scene/library.ts";
import { pickObject } from "../scene/graph.ts";
import { identity, centerOf, add, sub, rotate, linear, mergeBoxes } from "../scene/transform.ts";
import { keys } from "./bindings.ts";

import { gizmo, worldHandles, hitAxis, onGapHandle, repeatDelta } from "./world-gizmo.ts";
import { projectedAxes, projectedMove } from "../view/projected-motion.ts";
const moveKeys: Record<string, Vec3> = {
  ArrowLeft: [-1, 0, 0],
  ArrowRight: [1, 0, 0],
  ArrowUp: [0, 1, 0],
  ArrowDown: [0, -1, 0],
  PageUp: [0, 0, 1],
  PageDown: [0, 0, -1],
};
const rect = (a: Vec2, b: Vec2) => ({
  x: Math.min(a[0], b[0]),
  y: Math.min(a[1], b[1]),
  width: Math.abs(a[0] - b[0]),
  height: Math.abs(a[1] - b[1]),
});

export function worldEditor(context: EditorContext) {
  const { camera, canvas, getProject, getMode, refresh, redraw, status, setMode, setColor } = context;
  let objects: Objects | undefined,
    g: Gesture | undefined,
    preview: WorldPreview | undefined,
    mode: "move" | "rotate" = "move",
    handles: Handles | undefined,
    anchor: string | undefined;
  let tool: WorldTool = "move",
    array: (ArrayTarget & RepeatPreview) | undefined,
    library: PatternLibrary,
    pattern: Pattern | undefined,
    rotation = identity().r,
    stamp: ReturnType<typeof stampTransform>,
    lastPointer: Vec2 | null = null;
  const drawGizmo = gizmo(canvas);
  const { interactions } = context;
  let wrapGap: Vec3 = [0, 0, 0];
  const wh = (): Vec2 => [canvas.clientWidth, canvas.clientHeight];
  function getObjects() {
    if (!objects || objects.project !== getProject()) {
      objects = new Objects(getProject());
      library = new PatternLibrary(getProject());
      pattern = library.items[0];
      rotation = identity().r;
      anchor = undefined;
      cancel();
    }
    objects.magic = keys.profile === "magic";
    return objects;
  }
  function chooseAll(hidden = false) {
    const p = getProject();
    const entries = p.levelItems.filter((it) => it.visible || hidden);
    p.selection = new Set(entries.map((it) => it.node.id));
    if (p.leaves.length) p.activeId = p.leaves[0].node.id;
    refresh();
  }
  function invert(hidden = false) {
    const p = getProject();
    p.selection = new Set(
      p.levelItems
        .filter((it) => (it.visible || hidden) && !p.selection.has(it.node.id))
        .map((it) => it.node.id),
    );
    if (p.leaves.length) p.activeId = p.leaves[0].node.id;
  }
  function choose(id: string, e: Modifiers = {}) {
    const p = getProject();
    if (e.shiftKey && anchor && !e.altKey) {
      const ids = [...document.querySelectorAll<HTMLElement>("#objects .object-row")].map((el) =>
        required(el.dataset.id),
      );
      const a = ids.indexOf(anchor),
        b = ids.indexOf(id);
      if (a >= 0 && b >= 0) {
        p.selection = new Set(ids.slice(Math.min(a, b), Math.max(a, b) + 1));
        p.select(id, "add");
      } else p.select(id, "add");
    } else {
      p.select(id, e.altKey ? "subtract" : e.ctrlKey || e.metaKey ? "toggle" : "replace");
      anchor = id;
    }
    refresh();
  }
  function enterModel(id?: string) {
    const p = getProject();
    if (id) p.select(id);
    if (!p.active.visible || p.active.locked) {
      status("Покажите объект и снимите блокировку перед редактированием.");
      return;
    }
    setMode("model");
  }
  function level(up = false) {
    const p = getProject();
    if (up && p.leaveGroup()) return refresh();
    if (!up && p.roots.length === 1 && !p.roots[0].doc) {
      p.enterGroup(p.roots[0].node.id);
      return refresh();
    }
    enterModel();
  }
  const panel = worldPanel({
    ...context,
    getObjects,
    choose,
    chooseAll,
    invert,
    enterModel,
    level,
    changeGizmo: () => {
      cancel();
      mode = mode === "move" ? "rotate" : "move";
      refresh();
    },
  });
  const controls = worldTools({
    choose: setTool,
    editRepeat,
    apply: applyRepeat,
    turn,
    choosePattern: (index) => usePattern(library.items[index]),
  });
  function cancel() {
    tool = "move";
    preview = undefined;
    g = undefined;
    array = undefined;
    stamp = null;
    handles = undefined;
    if (library) controls.render(tool, library, pattern);
    redraw();
  }
  function setTool(next: WorldTool) {
    const p = getProject(),
      o = getObjects();
    cancel();
    if (next === "repeat") {
      const roots = p.roots;
      if (!roots.length || !roots.every((it) => unlocked(it) && it.visible)) {
        status("Для повторения выберите видимые незаблокированные объекты.");
        return;
      }
      const box = o.box;
      if (!box) return;
      const target: ArrayTarget = {
        graph: p.graph,
        selection: new Set(p.selection),
        box,
        leaves: p.leaves.filter((it) => it.visible),
        nodes: descendants(roots).size,
      };
      editRepeat({ copies: [0, 0, 0], gap: [...wrapGap], both: false }, target);
    }
    tool = next;
    if (tool === "move") mode = "move";
    if (tool === "stamp")
      pattern = pattern && library.items.includes(pattern) ? pattern : library.items[0];
    canvas.focus({ preventScroll: true });
    $("world-panel").scrollTop = 0;
    refresh();
  }
  function editRepeat({ copies, gap, both }: RepeatSettings, source: ArrayTarget | undefined = array) {
    if (!source) return;
    const { box, nodes, leaves } = source;
    const plan = repeatPlan(box, copies, gap, both, nodes);
    const offsets = plan.offsets ?? [];
    let summary = plan.size?.join(" × ") + " · Видимых копий " + offsets.length * leaves.length;
    const boxes = offsets.map((t) => ({ min: add(box.min, t), max: add(box.max, t) }));
    const ghosts: Pick<ModelEntry, "doc" | "matrix">[] = [];
    if (offsets.length * leaves.length <= 128) {
      for (const offset of offsets)
        for (const { doc, matrix } of leaves)
          ghosts.push({ doc, matrix: { r: matrix.r, t: add(matrix.t, offset) } });
    } else summary += " · Показаны границы";
    preview = { ghosts, boxes: boxes.length > 256 ? [mergeBoxes([box, ...boxes]) ?? box] : boxes };
    array = { ...source, copies, gap, both, plan, summary };
    controls.array(array);
    redraw();
  }
  function matches() {
    const p = getProject();
    return (
      array &&
      array.graph === p.graph &&
      array.selection.size === p.selection.size &&
      [...array.selection].every((id) => p.selection.has(id))
    );
  }
  function applyRepeat() {
    if (!array || !matches() || !array.plan.offsets?.length) return;
    const { copies, gap, both, summary } = array;
    if (!getObjects().repeatGrid(copies, gap, both, controls.linked)) {
      status(getProject().linkError ?? "Проверьте границы координат и блокировки.");
      return;
    }
    cancel();
    refresh();
    status(summary);
  }
  function usePattern(item: Pattern) {
    getObjects();
    if (!library.items.includes(item)) return;
    pattern = item;
    rotation = identity().r;
    setTool("stamp");
  }
  function turn(axis: number, n = 1) {
    rotation = axis < 0 ? identity().r : linear(rotate(axis, n), rotation);
    redraw();
  }
  function hover(pos: Vec2 | null) {
    lastPointer = pos;
    if (array && !matches()) cancel();
    if (tool !== "stamp" && g?.kind !== "stamp") return;
    stamp = null;
    preview = undefined;
    if (!pos || !pattern || pos.some((v, i) => v < 0 || v >= wh()[i])) return;
    const ray = camera.ray(...pos, ...wh()),
      doc = library.model(pattern);
    const placement = stampTransform(doc.size, rotation, ray, pickObject(getProject().graph, ray));
    if (!placement) return;
    stamp = placement;
    preview = { ghosts: [{ doc, matrix: stamp.matrix }], boxes: [stamp.box] };
  }
  function placeStamp(pos: Vec2 | null) {
    hover(pos);
    if (
      !stamp ||
      !pattern ||
      !library.place(pattern, getObjects(), controls.asReference, stamp.t, stamp.r)
    )
      status("Укажите доступный объект или пол и проверьте блокировки слоя.");
    else status("Добавлен объект · " + pattern.name);
  }
  function pick(pos: Vec2) {
    return pickObject(getProject().graph, camera.ray(...pos, ...wh()));
  }
  function frame(pointer: Vec2 | null) {
    const p = getProject(),
      roots = p.roots;
    const marquee = g?.kind === "marquee" && g.marquee ? { marquee: g.marquee } : {};
    if (
      tool === "marquee" ||
      tool === "stamp" ||
      g?.kind === "stamp" ||
      !roots.length ||
      !roots.some((it) => it.visible) ||
      !roots.every(unlocked)
    ) {
      handles = undefined;
      drawGizmo(marquee);
      return;
    }
    const origin = array ? centerOf(array.box) : required(getObjects().anchor, "опора выбора");
    const base = preview?.matrix ? add(origin, preview.matrix.t) : origin;
    handles = worldHandles(camera, base, wh(), !!array);
    if (!handles) {
      drawGizmo(marquee);
      return;
    }
    const active =
      g?.kind === "move" || g?.kind === "repeat"
        ? g.axis
        : g?.kind === "pending"
          ? -1
          : hitAxis(handles, pointer);
    const feedback =
      g?.kind === "repeat" && array
        ? g.gapHandle
          ? "Интервал " + array.gap.join("  ")
          : "Копии " + array.copies.join("  ")
        : undefined;
    drawGizmo({
      ...handles,
      active,
      mode: array ? ("repeat" as const) : mode,
      ...marquee,
      ...(preview?.matrix && { offset: preview.matrix.t }),
      ...(feedback && { feedback }),
    });
  }
  function start(pos: Vec2, e: PointerEvent) {
    const p = getProject(),
      axis = hitAxis(handles, pos),
      mod = e.ctrlKey || e.metaKey;
    if (array) {
      if (axis >= 0 && handles) {
        const { copies, gap, both } = array,
          unit = handles.unit[axis];
        const gapHandle = onGapHandle(handles, pos, axis);
        g = { kind: "repeat", axis, start: pos, unit, copies, gap, both, gapHandle };
      }
      return;
    }
    if (tool === "stamp" || (mod && e.altKey)) {
      if (!pattern) {
        status("Сначала выберите образец в библиотеке штампов.");
        return;
      }
      g = { kind: "stamp" };
      hover(pos);
      return;
    }
    const hit = pick(pos);
    if (tool === "marquee" && !mod) {
      g = { kind: "marquee", start: pos, ...(hit && { hit }) };
      return;
    }
    if (e.altKey && hit && !e.shiftKey) {
      setColor(hit.index);
      return;
    }
    if (axis >= 0 && mode === "rotate" && !mod) {
      getObjects().orient(axis, "rotate", e.shiftKey ? -1 : 1);
      refresh();
      return;
    }
    if (axis < 0 && !hit) {
      g = { kind: "marquee", start: pos };
      return;
    }
    const copy: CopyMode | undefined = e.shiftKey
      ? interactions.dragReference && (!mod || interactions.surfaceMove)
        ? "link"
        : "duplicate"
      : undefined;
    if (axis < 0 && hit) {
      let entry: SceneEntry = hit.entry;
      while (entry.parent && entry.parent !== p.scopeEntry && !mod) entry = entry.parent;
      if (p.scopeEntry && entry.parent !== p.scopeEntry && !mod) return;
      if (mod) {
        g = {
          kind: "pending",
          start: pos,
          entry,
          ...(copy && { copy }),
          surface: interactions.surfaceMove,
        };
        return;
      }
      if (keys.profile === "magic") {
        p.select(entry.node.id, e.shiftKey ? "toggle" : "replace");
        refresh();
        return;
      }
      if (!p.selection.has(entry.node.id)) p.select(entry.node.id, e.shiftKey ? "add" : "replace");
      refresh();
    }
    if (!p.roots.length || !p.roots.every(unlocked)) return;
    g = startMove(pos, axis, copy);
  }
  function startMove(pos: Vec2, axis: number, copy?: CopyMode, surface = false): Movement | undefined {
    const p = getProject(),
      roots = p.roots;
    const origin = required(getObjects().anchor, "опора выбора");
    const motion = projectedAxes(camera, origin, ...wh());
    const bounds = getObjects().box;
    if (!motion || !bounds) return;
    const ids = descendants(roots);
    const move = {
      kind: "move" as const,
      axis,
      start: pos,
      motion,
      ids,
      bounds,
      ...(surface && { targets: { visible: p.graph.visible.filter((it) => !ids.has(it.node.id)) } }),
    };
    return copy ? { ...move, copy, leaves: p.leaves.filter((it) => it.visible) } : move;
  }
  function showMove(g: Movement, t: Vec3 | null) {
    if (!t || !t.some(Boolean)) {
      preview = undefined;
      return;
    }
    const matrix = { ...identity(), t };
    if (!g.copy) {
      preview = { ids: g.ids, matrix };
      return;
    }
    // Keep the source visible and show the pending copy without shadows.
    const ghosts =
      g.leaves.length <= 128
        ? g.leaves.map((it) => ({
            doc: it.doc,
            matrix: { r: it.matrix.r, t: add(it.matrix.t, t) },
          }))
        : [];
    preview = { matrix, ghosts, boxes: [{ min: add(g.bounds.min, t), max: add(g.bounds.max, t) }] };
  }
  function drag(pos: Vec2, e: PointerEvent) {
    if (!g) return;
    if (g.kind === "stamp") return;
    if (g.kind === "repeat") {
      if (!array) return;
      const values = repeatDelta(g, array, pos, e.shiftKey);
      if (values) editRepeat(values);
      return;
    }
    if (g.kind === "marquee") {
      g.marquee = rect(g.start, pos);
      return;
    }
    if (g.kind === "pending") {
      const p = getProject(),
        id = g.entry.node.id;
      if (!p.selection.has(id)) {
        p.select(id);
        refresh();
      }
      if (!p.roots.every(unlocked)) {
        g = undefined;
        return;
      }
      g = startMove(g.start, -1, g.copy, g.surface);
      if (!g) return;
    }
    if (g.targets) {
      const ray = camera.ray(...pos, ...wh());
      const hit = pickObject(g.targets, ray);
      const offset = Math.hypot(...sub(pos, g.start)) <= 3 ? null : surfaceOffset(g.bounds, ray, hit);
      showMove(g, offset);
      return;
    }
    showMove(g, projectedMove(g.motion, sub(pos, g.start), g.axis));
  }
  function end(pos: Vec2 | null, e: PointerEvent | KeyboardEvent | undefined, moved: boolean) {
    if (!e) {
      cancel();
      return;
    }
    const p = getProject();
    if (array) {
      g = undefined;
      if ("code" in e && (e.code === "Enter" || e.code === "NumpadEnter")) applyRepeat();
      return;
    }
    if (g?.kind === "stamp") placeStamp(pos);
    else if (g?.kind === "pending") p.select(g.entry.node.id, "toggle");
    else if (g?.kind === "marquee") {
      if (!e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) p.selection.clear();
      const action = e.altKey ? "subtract" : "add";
      if (moved && g.marquee) {
        const { x, y, width, height } = g.marquee;
        for (const it of p.levelItems) {
          const [u, v] = camera.screen(centerOf(it.box), ...wh());
          if (it.visible && u >= x && u <= x + width && v >= y && v <= y + height)
            p.select(it.node.id, action);
        }
      } else if (g.hit) {
        let entry: SceneEntry = g.hit.entry;
        while (entry.parent && entry.parent !== p.scopeEntry) entry = entry.parent;
        if (entry.parent === p.scopeEntry) p.select(entry.node.id, action);
      }
    } else if (g?.kind === "move" && preview?.matrix?.t.some(Boolean)) {
      const { t } = preview.matrix,
        o = getObjects();
      p.linkError = null;
      try {
        const done = g.copy ? o.duplicate(g.copy === "link", t) : o.move(t, e.altKey);
        // The preview snaps back, so explain why the drop was refused.
        if (!done) status(p.linkError ?? "Проверьте границы координат и блокировки.");
      } catch (error) {
        status(errorText(error));
      }
    }
    g = undefined;
    preview = undefined;
    stamp = null;
    refresh();
  }
  function key(e: KeyboardEvent) {
    const p = getProject(),
      o = getObjects(),
      k = e.code;
    const shift = e.shiftKey,
      mod = e.ctrlKey || e.metaKey;
    let action: (() => boolean | string | void) | undefined;
    if (!mod && !e.altKey) {
      const next =
        k === "KeyM" ? "marquee" : k === "KeyN" ? "repeat" : k === "KeyP" ? "stamp" : undefined;
      if (next) {
        e.preventDefault();
        if (!e.repeat) setTool(next);
        return true;
      }
      if (k === "Escape" && tool !== "move") {
        e.preventDefault();
        cancel();
        refresh();
        return true;
      }
      if (array) {
        if (k === "Enter" || k === "NumpadEnter") {
          e.preventDefault();
          applyRepeat();
          return true;
        }
        if (moveKeys[k]) {
          e.preventDefault();
          const copies = mapVec3(array.copies, (v, i) =>
            Math.min(63, Math.max(-63, v + moveKeys[k][i])),
          );
          editRepeat({ copies, gap: array.gap, both: array.both || shift });
          return true;
        }
      }
      if (tool === "stamp") {
        const rotation = {
          Minus: [2, 1],
          Equal: [2, -1],
          NumpadAdd: [2, -1],
          NumpadSubtract: [2, 1],
          Digit9: [0, -1],
          Digit0: [0, 1],
          Home: [-1],
        }[k];
        if (rotation) {
          e.preventDefault();
          turn(rotation[0], rotation[1]);
          return true;
        }
        if (k === "Enter" || k === "NumpadEnter") {
          e.preventDefault();
          if (pattern) {
            placeStamp(lastPointer);
            refresh();
          }
          return true;
        }
      }
    }
    if (mod && k === "KeyD" && keys.profile === "magic") {
      e.preventDefault();
      p.selection.clear();
      refresh();
      return true;
    }
    if (mod)
      action = {
        KeyN: () => $("add-object").click(),
        KeyI: () => invert(shift),
        KeyA: () => chooseAll(shift),
        KeyD: () => o.duplicate(shift),
        KeyR: () => (shift ? o.ungroup() : o.group()),
        KeyT: () => o.detach(shift),
        KeyC: () => o.copy(shift),
        KeyX: () => o.copy(true) && o.remove(),
        KeyV: () => o.paste(),
        KeyH: () => (shift ? $("show-all").click() : o.toggleVisible()),
      }[k];
    else if (moveKeys[k]) action = () => o.move(mapVec3(moveKeys[k], (n) => n * (shift ? 8 : 1)));
    else
      action = {
        Delete: () => o.remove(),
        Backspace: () => o.remove(),
        Escape: () => p.selection.clear(),
        Enter: () => {
          if (e.target === canvas) enterModel();
        },
        KeyG: () => o.align(2, "ground"),
        Minus: () => o.orient(2, "rotate", 1),
        Equal: () => o.orient(2, "rotate", -1),
        Digit9: () => o.orient(0, "rotate", -1),
        Digit0: () => o.orient(0),
        NumpadAdd: () => o.orient(2, "rotate", -1),
        NumpadSubtract: () => o.orient(2, "rotate", 1),
      }[k];
    if (!action || (k === "Enter" && e.target !== canvas)) return false;
    e.preventDefault();
    try {
      p.linkError = null;
      if (action() === false)
        status(p.linkError ?? "Выберите подходящие объекты и проверьте блокировки.");
    } catch (error) {
      status(errorText(error));
    }
    refresh();
    return true;
  }
  window.addEventListener(
    "keydown",
    (e) => {
      if (
        !array ||
        e.defaultPrevented ||
        getMode() !== "world" ||
        document.querySelector("dialog[open]")
      )
        return;
      if (
        (e.ctrlKey || e.metaKey) &&
        e.code === "KeyZ" &&
        !e.shiftKey &&
        !(e.target instanceof Element && e.target.closest("input,select,textarea"))
      ) {
        e.preventDefault();
        e.stopImmediatePropagation();
        cancel();
        refresh();
      }
    },
    true,
  );
  canvas.addEventListener("dblclick", (e) => {
    const mode = getMode(),
      pos: Vec2 = [e.offsetX, e.offsetY];
    if (mode === "world" && tool === "move" && !e.altKey && interactions.switchObjects) {
      const hit = pick(pos);
      const project = getProject();
      if (!hit) {
        if (project.leaveGroup()) refresh();
        else enterModel();
        return;
      }
      let entry: SceneEntry = hit.entry;
      while (entry.parent && entry.parent !== project.scopeEntry) entry = entry.parent;
      if (entry.doc || e.ctrlKey) enterModel(hit.entry.node.id);
      else {
        project.enterGroup(entry.node.id);
        refresh();
      }
    }
  });
  return {
    level,
    getObjects,
    setTool,
    combine: panel.combine,
    get tool() {
      return tool;
    },
    get wrapGap(): Vec3 {
      // Handle drags are provisional. Escape must leave the next operation
      // at its previous defaults; only explicit F1 preferences persist.
      return array?.gap?.every(Number.isInteger) ? [...array.gap] : [...wrapGap];
    },
    set wrapGap(value: Vec3) {
      if (array && matches()) editRepeat({ ...array, gap: [...value] });
      else wrapGap = [...value];
    },
    pick,
    hover,
    usePattern,
    get clipboard() {
      return getObjects().clipboard;
    },
    render() {
      getObjects();
      if (array && !matches()) cancel();
      if (!pattern || !library.items.includes(pattern)) pattern = library.items[0];
      panel.render(mode);
      controls.render(tool, library, pattern);
    },
    get preview() {
      return preview;
    },
    frame,
    key,
    start,
    drag,
    end,
    cancel,
    tap(p: Vec2 | null, e?: PointerEvent) {
      if (!p || !e) return;
      start(p, e);
      end(p, e, false);
    },
  };
}
