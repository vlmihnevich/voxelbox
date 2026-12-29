import { runFileAction, type FileCommand } from "./file-commands.ts";
import type { EditorContext } from "./context.ts";
import type { BrushShape, BrushTool } from "../editor/brushes.ts";
import type { Binding } from "./bindings.ts";
import type { worldEditor } from "./world.ts";
import type { selectionPanel } from "./selection.ts";
import type { libraryPanel } from "./library.ts";
import type { projects } from "./projects.ts";
import type { Navigation } from "./navigation.ts";
import { mapVec3, type Vec3 } from "../model/volume.ts";
type ShortcutOptions = EditorContext & {
  zoom: Navigation;
  selection: ReturnType<typeof selectionPanel>;
  world: ReturnType<typeof worldEditor>;
  library: ReturnType<typeof libraryPanel>;
  catalog: ReturnType<typeof projects>;
  captureWindow(): void;
  openExport(kind: "jpeg"): void;
};
import { $ } from "./controls.ts";
import { rotateFragment } from "../editor/transform.ts";
import { modifySpace } from "../editor/patterns.ts";
import { keys } from "./bindings.ts";
import { nativeBrushAction, nativeBrushKey } from "./console-brush.ts";
import { cameraKeys } from "./camera-keys.ts";

const actions = ["add", "erase", "paint", "pick", "select"] as const satisfies readonly BrushTool[];
const shapes = [
  "voxel",
  "line",
  "box",
  "face",
  "stamp",
  "ellipse",
  "sphere",
  "cylinder",
  "fill",
] as const satisfies readonly BrushShape[];
const arrows: Record<string, Vec3> = {
  ArrowLeft: [-1, 0, 0],
  ArrowRight: [1, 0, 0],
  ArrowUp: [0, 1, 0],
  ArrowDown: [0, -1, 0],
  PageUp: [0, 0, 1],
  PageDown: [0, 0, -1],
};
const commands: Record<string, string> = {
  KeyC: "copy",
  KeyX: "cut",
  KeyD: "duplicate",
  KeyV: "paste",
  KeyA: "all",
  KeyI: "invert",
};
const display: Record<string, string> = {
  KeyE: "edges",
  KeyG: "grid",
  KeyB: "bg-objects",
  KeyM: "wire",
  KeyU: "ground",
  KeyF: "frame",
  KeyW: "shadow",
};
const aliases: Partial<Record<string, Binding>> = { KeyR: "erase", KeyT: "add", Digit4: "stamp" };

export function shortcuts({
  getSession,
  getTool,
  getMode,
  chooseTool,
  setMode,
  brush,
  selection,
  camera,
  canvas,
  zoom,
  getColor,
  setColor,
  refresh,
  redraw,
  status,
  world,
  library,
  catalog,
  captureWindow,
  openExport,
}: ShortcutOptions) {
  const chooseShape = (name: BrushShape) => {
    brush.shape = name;
    if (getTool() === "select" && brush.select === "brush") refresh();
    else chooseTool(["pick", "select"].includes(getTool()) ? "add" : getTool());
  };
  let profile = keys.profile;
  function syncProfile() {
    getSession().journal.restoresSelection = keys.profile === "magic";
    // N in the other profile is not a choice of connectivity for this one.
    if (profile !== keys.profile) delete brush.presets.region;
    profile = keys.profile;
  }
  syncProfile();
  window.addEventListener("voxelbox-bindings", syncProfile);
  const cameraControls = cameraKeys({ camera, canvas, redraw, refresh, zoom });
  window.addEventListener("keydown", (e) => {
    if (e.defaultPrevented || document.querySelector("dialog[open]")) return;
    if (!(e.target instanceof Element)) return;
    const s = getSession(),
      key = e.code,
      mod = e.ctrlKey || e.metaKey,
      mode = getMode();
    const magic = keys.profile === "magic";
    cameraControls.setPrecision(e.shiftKey);
    if (key === "F2" && !mod && !e.altKey) {
      e.preventDefault();
      if (e.repeat) return;
      if (e.target instanceof HTMLElement && e.target.closest("input,select")) e.target.blur();
      setMode(mode === "render" ? "return" : "render");
      canvas.focus({ preventScroll: true });
      return;
    }
    if (
      s.placement &&
      mode === "model" &&
      (key === "Escape" || (key === "Enter" && e.target.tagName !== "BUTTON"))
    ) {
      e.preventDefault();
      selection.act(key === "Escape" ? "cancel" : "commit");
      return;
    }
    if (e.target.closest("input,textarea,select,[contenteditable]")) return;
    const run = (fn: () => void) => {
      e.preventDefault();
      fn();
    };
    const click = (id: string) => run(() => $(id).click());
    const actionFromMenu = (id: FileCommand) => run(() => runFileAction(id));
    if (!mod && !e.altKey && e.target === canvas && cameraControls.canFly(key))
      return run(() => cameraControls.startFlight(key));
    if (mod && key === "Digit6") return run(captureWindow);
    if (mod && key === "Digit5") return run(() => cameraControls.nearestFace());
    if (key === "Escape" && zoom.cancel()) {
      e.preventDefault();
      return;
    }
    if (mod && key === "KeyS") return actionFromMenu(e.shiftKey ? "save-as" : "file-save");
    if (mod && key === "KeyO") return actionFromMenu("open");
    if (mod && key === "KeyZ") return click(e.shiftKey ? "redo" : "undo");
    if (mod && key === "KeyY") return click("redo");
    if (mod && key === "KeyP")
      return e.shiftKey ? run(() => catalog.duplicate()) : actionFromMenu("new");
    if (key === "F1") return actionFromMenu("console-toggle");
    if (key === "Tab" && e.target === canvas && !mod)
      return run(() =>
        mode === "world" ? world.level(e.shiftKey) : setMode(mode === "render" ? "return" : "world"),
      );
    if (mode === "world" && world?.key(e)) return;
    if (mode !== "render" && mod && !e.altKey && display[key]) return click(display[key]);
    if (mod && !e.altKey && mode === "model") {
      if (magic && /^Digit[123]$/.test(key))
        return run(() => {
          const i = Number(key.slice(-1)) - 1;
          brush.axes[i] = !brush.axes[i];
          refresh();
        });
      if (commands[key]) {
        if ((key === "KeyC" || key === "KeyX") && !s.selection) return;
        return run(() => {
          if (magic && key === "KeyD") {
            selection.act("clear");
            return;
          }
          if (getTool() !== "select") chooseTool("select");
          selection.act(commands[key]);
        });
      }
    }
    if (mod || e.altKey) return;
    if (key === "Escape")
      return run(() => {
        if (mode === "render") {
          setMode("return");
          return;
        }
        // Delete without a mask clears the whole layer in this profile.
        // Only an explicit command such as Ctrl+D may drop the selection.
        if (!magic) s.clearSelection();
        else if (!s.cancelCorner() && s.selection)
          status("Выделение сохранено · Ctrl + D снимет выделение");
        refresh();
      });
    if (key === "Digit5") return click("reset");
    if (key === "Digit6")
      return e.shiftKey ? run(() => openExport("jpeg")) : actionFromMenu("export-png");
    if (key === "Digit7") return click("save-view");
    if (key === "Digit8") return click("load-view");
    if (/^Numpad[0-9]$/.test(key))
      return run(() => {
        $("slot", "select").value = key.slice(-1);
        if (!magic) $("load-view").click();
        else status("Выбрана ячейка камеры " + (Number(key.at(-1)) + 1));
      });
    const action = keys.match(key) || (!magic ? aliases[key] : undefined);
    if (action === "fit") return click("reset");
    if (action === "projection") return click("projection");
    if (action === "previous" || action === "next")
      return run(() => setColor(((getColor() + (action === "previous" ? 253 : 255)) % 255) + 1));
    if (mode === "model") {
      if (key === "KeyJ" && !keys.match(key)) return click("manipulate");
      if (s.placement && (key === "Enter" || key === "NumpadEnter"))
        return run(() => selection.act("commit"));
      if (s.placement && ["Digit9", "Digit0", "Equal", "Minus"].includes(key))
        return run(() => {
          s.transformPlacement(
            key === "Digit9" ? 0 : key === "Digit0" ? 1 : 2,
            "rotate",
            key === "Minus" ? -1 : 1,
          );
          refresh();
        });
      if (
        brush.shape === "stamp" &&
        getTool() !== "select" &&
        !s.placement &&
        (brush.stamp || s.clipboard)
      ) {
        const a = { Minus: 2, Equal: 2, Digit9: 0, Digit0: magic ? 0 : 1 }[key];
        if (a !== undefined)
          return run(() => {
            const direction = magic
              ? key === "Equal" || key === "Digit9"
                ? -1
                : 1
              : key === "Minus"
                ? -1
                : 1;
            const source = brush.stamp ?? s.clipboard;
            if (!source) return;
            brush.stamp = rotateFragment(source, a, direction);
            refresh();
          });
        if (arrows[key] || key === "Home")
          return run(() => {
            brush.offset =
              key === "Home" ? [0, 0, 0] : mapVec3(brush.offset, (v, i) => v + arrows[key][i]);
            refresh();
          });
      }
      if (magic && nativeBrushAction(action))
        return run(() => nativeBrushKey({ brush, getTool, getSession, chooseTool }, action));
      const selectedTool = actions.find((t) => t === action);
      if (selectedTool) return run(() => chooseTool(selectedTool));
      const shape = shapes.find((t) => t === action);
      if (shape)
        return run(() => {
          if (action === "stamp" && !magic && library) library.step(key === "Digit3" ? -1 : 1);
          chooseShape(shape);
        });
      if (action === "connected")
        return run(() => {
          brush.select = "connected";
          chooseTool("select");
        });
      if (action === "shader") return click("fx-open");
      if (action?.startsWith("mirror"))
        return run(() => {
          const axis = "XYZ".indexOf(action.slice(-1));
          brush.mirror[axis] = !brush.mirror[axis];
          refresh();
        });
      if (action === "full" || action === "repaint")
        return run(() => {
          modifySpace(s, action === "full" ? "full" : "fill", getColor(), magic);
          refresh();
        });
      if (action === "decrease" || action === "increase")
        return run(() => {
          brush.radius = Math.max(0, Math.min(31, brush.radius + (action === "decrease" ? -1 : 1)));
          refresh();
        });
      if (key === "Delete" || key === "Backspace")
        return run(() => {
          if (magic && !s.selection && !s.anchor && !s.placement) {
            modifySpace(s, "zero", getColor());
            refresh();
          } else selection.act("delete");
        });
      if (arrows[key] && (s.selection || s.placement || magic))
        return run(() => {
          if (!s.move(mapVec3(arrows[key], (n) => n * (e.shiftKey ? 8 : 1))))
            status("Область нельзя сдвинуть дальше");
          refresh();
        });
    }
    if (e.target !== canvas) return;
    if (arrows[key])
      return run(() => {
        cameraControls.orbit(arrows[key][0] * 10, arrows[key][1] * 8);
      });
    if (key === "Equal" || key === "Minus")
      return run(() => cameraControls.zoom(key === "Equal" ? 1.1 : 1 / 1.1));
  });
}
