import { keys } from "./bindings.ts";
type Point = [number, number];
type Gesture = {
  id: number;
  mode: "edit" | "pan" | "focus" | "orbit" | "zoom";
  start: Point;
  last: Point;
  moved: boolean;
  threshold: number;
  tapEdits: boolean;
};
type CameraControls = {
  zoom: number;
  zoomAt?(
    factor: number,
    x: number | undefined,
    y: number | undefined,
    width: number,
    height: number,
  ): void;
  pan(dx: number, dy: number, width: number, height: number): void;
  orbit(dx: number, dy: number): void;
};
type EditorGestures = {
  cancel?(): void;
  end?(point: Point | null, event: PointerEvent | KeyboardEvent | undefined, moved: boolean): void;
  start?(point: Point, event: PointerEvent): void;
  drag?(point: Point, event: PointerEvent): void;
  focus?(point: Point): void;
  navigate?(event: PointerEvent): boolean;
  dragThreshold?(): number;
  wheel?(event: WheelEvent): boolean;
};
export type Navigation = ((factor: number, point?: Point | null) => void) & {
  editing(): boolean;
  commit(event?: PointerEvent | KeyboardEvent): boolean;
  cancel(): boolean;
};

// Navigation owns pointer capture. Editors own the gesture transaction and
// may roll it back when capture is lost, Esc is pressed or a second touch lands.
export function navigation(
  canvas: HTMLCanvasElement,
  camera: CameraControls,
  onPointer: (point: Point | null, event?: PointerEvent) => void,
  clickTool: (point: Point | null, event?: PointerEvent) => void,
  edit: EditorGestures = {},
): Navigation {
  let gesture: Gesture | null = null;
  let pointer: Point | null = null;
  let pinch: { center: Point; distance: number } | null = null;
  const contacts = new Map<number, Point>(),
    held = new Set<string>();
  const size = (): Point => [canvas.clientWidth, canvas.clientHeight];
  const point = (e: MouseEvent): Point => {
    const rect = canvas.getBoundingClientRect();
    return [e.clientX - rect.left, e.clientY - rect.top];
  };
  function updateHover(e?: PointerEvent) {
    onPointer(gesture?.moved && gesture.mode !== "edit" ? null : pointer, e);
  }
  function zoom(factor: number, p: Point | null = null) {
    if (camera.zoomAt) camera.zoomAt(factor, p?.[0], p?.[1], ...size());
    else camera.zoom = Math.min(9, Math.max(0.25, camera.zoom * factor));
    updateHover();
  }
  function end(cancel = false, e?: PointerEvent | KeyboardEvent) {
    const g = gesture;
    gesture = null;
    canvas.style.cursor = "";
    const release = e && "pointerId" in e ? e : undefined;
    if (g?.mode === "edit") {
      if (cancel) edit.cancel?.();
      else if (edit.end) edit.end(pointer, e, g.moved);
      else if (!g.moved) clickTool(pointer, release);
    } else if (!cancel && g?.tapEdits && !g.moved) clickTool(pointer, release);
    if (cancel) pointer = null;
    updateHover(release);
  }
  function pair(): { center: Point; distance: number } {
    const [a, b] = contacts.values();
    return {
      center: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
      distance: Math.hypot(a[0] - b[0], a[1] - b[1]),
    };
  }
  canvas.onpointerdown = (e) => {
    if (![0, 1, 2].includes(e.button)) return;
    if (gesture && e.pointerType !== "touch") return;
    e.preventDefault();
    canvas.focus({ preventScroll: true });
    pointer = point(e);
    canvas.setPointerCapture(e.pointerId);
    if (e.pointerType === "touch") {
      contacts.set(e.pointerId, pointer);
      if (contacts.size > 1) {
        if (gesture) end(true, e);
        pinch = pair();
        return;
      }
    }
    let mode: Gesture["mode"] = "edit";
    if (e.button === 1 || (e.button === 2 && e.shiftKey) || held.has("Space")) mode = "pan";
    else if (e.button === 0 && keys.profile === "magic" && held.has("KeyX")) mode = "focus";
    else if (
      e.button === 2 ||
      (e.pointerType === "touch" && canvas.dataset?.touchDraw !== "true") ||
      held.has(keys.profile === "magic" ? "KeyK" : "KeyX")
    )
      mode = "orbit";
    else if (held.has("KeyZ")) mode = "zoom";
    else if (edit.navigate?.(e)) mode = "orbit";
    const shortcut = ["Space", "KeyX", "KeyZ", "KeyK"].some((key) => held.has(key));
    gesture = {
      id: e.pointerId,
      mode,
      start: pointer,
      last: pointer,
      moved: false,
      threshold: 4,
      tapEdits:
        mode === "orbit" &&
        !shortcut &&
        e.button === 0 &&
        (e.pointerType === "touch" || !!edit.navigate?.(e)),
    };
    updateHover(e);
    if (mode === "edit") {
      edit.start?.(pointer, e);
      if (gesture && e.pointerType !== "touch") gesture.threshold = edit.dragThreshold?.() ?? 4;
    }
    if (mode === "focus") edit.focus?.(pointer);
  };
  canvas.onpointermove = (e) => {
    if (contacts.has(e.pointerId)) {
      contacts.set(e.pointerId, point(e));
      if (pinch && contacts.size >= 2) {
        const next = pair();
        camera.pan(next.center[0] - pinch.center[0], next.center[1] - pinch.center[1], ...size());
        zoom(next.distance / Math.max(1, pinch.distance), next.center);
        pinch = next;
        return;
      }
    }
    if (gesture && gesture.id !== e.pointerId) return;
    pointer = point(e);
    if (gesture) {
      const g = gesture;
      const dx = pointer[0] - g.last[0],
        dy = pointer[1] - g.last[1];
      if (Math.hypot(pointer[0] - g.start[0], pointer[1] - g.start[1]) > g.threshold) g.moved = true;
      if (g.moved) {
        if (g.mode === "edit") edit.drag?.(pointer, e);
        else if (g.mode === "focus") edit.focus?.(pointer);
        else {
          if (g.mode === "pan") camera.pan(dx, dy, ...size());
          else if (g.mode === "orbit") camera.orbit(dx, dy);
          else zoom(Math.exp(-dy * 0.015));
          canvas.style.cursor = "grabbing";
        }
        g.last = pointer;
      }
    }
    updateHover(e);
  };
  canvas.onpointerup = (e) => {
    contacts.delete(e.pointerId);
    if (contacts.size < 2) pinch = null;
    if (gesture?.id !== e.pointerId) return;
    pointer = point(e);
    if (Math.hypot(pointer[0] - gesture.start[0], pointer[1] - gesture.start[1]) > gesture.threshold)
      gesture.moved = true;
    if (gesture.moved && gesture.mode === "edit") edit.drag?.(pointer, e);
    end(false, e);
  };
  canvas.onpointercancel = canvas.onlostpointercapture = (e) => {
    contacts.delete(e.pointerId);
    if (contacts.size < 2) pinch = null;
    if (gesture?.id === e.pointerId) end(true, e);
  };
  canvas.onpointerleave = (e) => {
    if (!gesture) {
      pointer = null;
      updateHover(e);
    }
  };
  canvas.oncontextmenu = canvas.onauxclick = (e) => e.preventDefault();
  canvas.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      if (edit.wheel?.(e)) return;
      if (gesture?.mode === "edit") return;
      pointer = point(e);
      zoom(
        Math.exp(
          -Math.sign(e.deltaY) * Math.min(0.22, Math.abs(e.deltaY) * (e.deltaMode ? 0.1 : 0.002)),
        ),
        pointer,
      );
    },
    { passive: false },
  );
  zoom.editing = () => gesture?.mode === "edit";
  zoom.commit = (e?: PointerEvent | KeyboardEvent) => {
    if (!zoom.editing()) return false;
    end(false, e);
    return true;
  };
  zoom.cancel = () => {
    if (!gesture) return false;
    end(true);
    return true;
  };
  if (typeof window !== "undefined") {
    window.addEventListener("keydown", (e) => {
      if (
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !(e.target instanceof Element && e.target.closest("input,select,textarea,[contenteditable]"))
      )
        held.add(e.code);
      if (e.code === "Space" && e.target === canvas) e.preventDefault();
    });
    window.addEventListener("keyup", (e) => held.delete(e.code));
    window.addEventListener("blur", () => {
      held.clear();
      contacts.clear();
      pinch = null;
      zoom.cancel();
    });
  }
  return zoom;
}
