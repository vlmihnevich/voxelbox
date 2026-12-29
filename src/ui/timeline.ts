import type { EditorContext } from "./context.ts";
import type { SceneNode } from "../scene/graph.ts";
import type { fileActions } from "./files.ts";
import { hasKey, errorText } from "../model/values.ts";
import { keys as keyBindings } from "./bindings.ts";
import {
  addFrame,
  changeFrames,
  hasCurrentFrame,
  keyFrames,
  updateTimeline,
  type FrameChange,
  type Track,
} from "../scene/animation.ts";
import { LAST_FRAME, validFrame, type ShapeKey, type Timeline } from "../scene/frames.ts";
import {
  $,
  press,
  input as fieldById,
  button,
  select,
  query,
  parent,
  eventElement,
  required,
} from "./controls.ts";
import { icon } from "./icons.ts";
import { promptDialog } from "./dialogs.ts";
import { packModels, unpackModels, channelTargets, loopChannel } from "../scene/timeline-ops.ts";
import { sequenceImport } from "./timeline-import.ts";
import { playbackFps, rememberSpeed, speedStep } from "./console-timeline-speed.ts";

type TimelineOptions = Pick<EditorContext, "getProject" | "refresh" | "status" | "getMode"> & {
  playbackFrame?(frame: number): void;
  exportAnimation?(): Promise<void>;
  openProject: ReturnType<typeof fileActions>["openProject"];
};
type TimelineDrag = {
  id: number;
  kind: "start" | "end" | "seek" | "range" | "keys";
  start: number;
  end: number;
  copy: boolean;
  wasSelected: boolean;
};

const clamp = (frame: number) => Math.max(0, Math.min(LAST_FRAME, Math.round(frame)));
const pct = (frame: number, max: number) => (100 * frame) / max + "%";
const frameOutside = (frame: number, keys: readonly ShapeKey[]) =>
  frame < keys[0].frame || frame > keys[keys.length - 1].frame;
const names = { keys: "Положение", shapes: "Модель" };

function ruler(width: number, max: number) {
  const ticks = document.createDocumentFragment();
  const step =
    [1, 2, 5, 10, 15, 20, 30, 45, 60, 90, 120, 180, 360].find((n) => (width * n) / max >= 36) ?? max;
  const minor = step % 5 === 0 && (width * step) / max >= 32 ? step / 5 : step;
  for (let i = 0; i <= max; i += minor) {
    const tick = document.createElement("span");
    tick.style.left = pct(i, max);
    if (i % step === 0) tick.textContent = String(i);
    ticks.append(tick);
  }
  $("frame-ticks").replaceChildren(ticks);
}

function marker(frame: number, tracks: ReadonlySet<Track>, max: number, selected: boolean) {
  const node = document.createElement("span");
  node.className = selected ? "frame-mark chosen" : "frame-mark";
  node.dataset.frame = String(frame);
  node.style.left = pct(frame, max);
  node.title = frame + " · " + [...tracks].map((k) => names[k]).join(" и ");
  for (const track of ["keys", "shapes"] as const) {
    const shape = document.createElement("i");
    shape.className = tracks.has(track) ? (track === "keys" ? "pose" : "shape") : "empty";
    node.append(shape);
  }
  return node;
}

export function timeline({
  getProject,
  refresh,
  status,
  getMode,
  playbackFrame,
  exportAnimation,
  openProject,
}: TimelineOptions) {
  const root = $("timeline"),
    strip = $("frame-strip"),
    toggle = $("timeline-toggle");
  const play = $("frame-play"),
    current = fieldById("frame-current");
  const frameButtons = [...root.querySelectorAll<HTMLButtonElement>("[data-key-op]")];
  const loops = [
    { input: fieldById("loop-transform"), track: "keys", property: "loopTransform" },
    { input: fieldById("loop-shape"), track: "shapes", property: "loopShape" },
  ] as const;
  const hold = document.createElement("button");
  hold.id = "held-frame";
  hold.title = "Создать отдельный ключ формы сейчас (F5)";
  hold.hidden = true;
  parent($("viewport")).append(hold);
  hold.onclick = () => add("shapes");
  let project = getProject(),
    local = false,
    full = false,
    track: Track | "" = "";
  let selected = new Set<number>(),
    keys = new Map<number, Set<Track>>(),
    anchor: number | undefined;
  let lastNodes: SceneNode[] | undefined,
    lastTargets: string | undefined,
    lastWidth = 0,
    scale = 0,
    drag: TimelineDrag | undefined,
    request: number | undefined;
  const importSprites = sequenceImport({ openProject, status }, () => setOpen(true));
  function showFrame(frame: number) {
    if (document.activeElement !== current) current.valueAsNumber = frame;
    $("frame-head").style.left = pct(frame, scale);
    strip.setAttribute("aria-valuenow", String(frame));
  }
  function band({ start, end }: Timeline) {
    $("frame-band").style.left = $("frame-start-handle").style.left = pct(start, scale);
    $("frame-band").style.right = pct(scale - end, scale);
    $("frame-end-handle").style.left = pct(end, scale);
  }
  function updateSelection() {
    for (const mark of $("frame-marks").querySelectorAll<HTMLElement>("[data-frame]"))
      mark.classList.toggle("chosen", selected.has(Number(mark.dataset.frame)));
    const list = [...selected].sort((a, b) => a - b);
    $("frame-selected").textContent = list.length
      ? "Выбрано кадров — " +
        list.length +
        " · " +
        list.slice(0, 6).join(", ") +
        (list.length > 6 ? "…" : "")
      : "Выберите ключи на шкале";
    button("frame-select-all").disabled = !keys.size;
    for (const b of frameButtons) b.disabled = selected.size < (b.dataset.keyOp === "reverse" ? 2 : 1);
  }
  function clearSelection() {
    selected.clear();
    anchor = undefined;
  }
  function render() {
    const p = getProject();
    hold.hidden = getMode() !== "model" || !p.heldFrame || request != null;
    if (!hold.hidden) {
      const { shapes, loopShape } = p.active.node;
      const outside = loopShape && frameOutside(p.doc.frame, shapes);
      hold.textContent =
        "Кадр " +
        p.doc.frame +
        (outside ? " · новый ключ изменит период цикла" : " · правка создаст новый ключ");
    }
    if (project !== p) {
      stop();
      project = p;
      lastNodes = undefined;
      clearSelection();
    }
    if (root.hidden) return;
    const t = p.state.timeline,
      frame = p.doc.frame;
    const selection = JSON.stringify([...p.selection]);
    const dirty = lastNodes !== p.state.nodes || lastTargets !== selection;
    if (dirty) {
      lastTargets = selection;
      lastNodes = p.state.nodes;
      keys = keyFrames(p, local);
      if (track) {
        for (const [i, set] of keys) {
          if (!set.has(track)) keys.delete(i);
          else keys.set(i, new Set([track]));
        }
      }
      selected = new Set([...selected].filter((f) => keys.has(f)));
    }
    const max = full ? LAST_FRAME : Math.max(1, t.end, frame, ...keys.keys());
    const width = strip.clientWidth;
    if (scale !== max || lastWidth !== width) {
      ruler(width, max);
      lastWidth = width;
    }
    if (dirty || scale !== max) {
      scale = max;
      $("frame-marks").replaceChildren(
        ...Array.from(keys, ([i, set]) => marker(i, set, scale, selected.has(i))),
      );
    }
    updateSelection();
    showFrame(frame);
    band(t);
    for (const key of ["start", "end", "fps"] as const) {
      const field = fieldById("frame-" + key);
      if (document.activeElement !== field) field.valueAsNumber = t[key];
    }
    const fps = playbackFps(t);
    const range = t.start + "–" + t.end + " · " + +fps.toFixed(3) + " к/с";
    $("frame-range").textContent = range;
    $("frame-config").title =
      "Диапазон и скорость · " + range + (fps === t.fps ? "" : " · в проекте " + t.fps + " к/с");
    fieldById("frame-interpolate").checked = t.interpolate;
    fieldById("frame-loop-option").checked = t.loop;
    for (const { input, track, property } of loops) {
      const targets = channelTargets(p, track);
      const enabled = targets.filter((it) => it.node[property]);
      input.disabled = !targets.length || targets.some((it) => it.locked);
      input.checked = enabled.length > 0;
      input.indeterminate = enabled.length > 0 && enabled.length !== targets.length;
    }
    fieldById("frame-auto").checked = p.autoKey;
    fieldById("frame-local").checked = local;
    fieldById("frame-full").checked = full;
    press($("frame-loop"), t.loop);
    press($("frame-scope"), local);
    query($("frame-scope"), "span").textContent = local ? "Выбор" : "Все";
    const activeTrack = defaultTrack();
    $("frame-key").dataset.track = activeTrack;
    $("frame-key").title = "Ключ · " + names[activeTrack] + " (K)";
    button("frame-play").disabled = t.start === t.end;
    button("frame-prev").disabled = frame <= 0;
    button("frame-next").disabled = frame >= LAST_FRAME;
    button("key-prev").disabled = ![...keys.keys()].some((key) => key < frame);
    button("key-next").disabled = ![...keys.keys()].some((key) => key > frame);
    button("frame-export").disabled = button("frame-render").disabled = !exportAnimation;
  }
  function defaultTrack() {
    return track || (getMode() === "world" ? "keys" : "shapes");
  }
  function setOpen(visible: boolean) {
    stop();
    root.hidden = !visible;
    press(toggle, visible);
    if (visible && document.body.classList.contains("focus")) $("focus-stage").click();
    refresh();
  }
  function seek(frame: number, keep = false) {
    stop();
    frame = clamp(frame);
    if (!keep) {
      selected = new Set(keys.has(frame) ? [frame] : []);
      anchor = frame;
    }
    getProject().setFrame(frame);
    refresh();
  }
  function selectRange(a: number, b: number) {
    selected = new Set([...keys.keys()].filter((n) => n >= Math.min(a, b) && n <= Math.max(a, b)));
  }
  function seekKey(direction: number, edge = false) {
    const frames = [...keys.keys()].sort((a, b) => a - b);
    if (direction < 0) frames.reverse();
    const next = edge ? frames.at(-1) : frames.find((f) => (f - project.doc.frame) * direction > 0);
    if (next == null) return false;
    seek(next);
    return true;
  }
  function limit(f: number) {
    const t = project.state.timeline;
    return Math.max(t.start, Math.min(t.end, f));
  }
  function settings(patch: Partial<Timeline>) {
    stop();
    const speed = speedStep(project.state.timeline);
    const changed = updateTimeline(project, patch);
    if (changed && !("fps" in patch)) rememberSpeed(project.state.timeline, speed);
    if (!changed) {
      for (const key of ["start", "end", "fps"] as const) {
        if (key in patch) fieldById("frame-" + key).valueAsNumber = project.state.timeline[key];
      }
    }
    refresh();
  }
  function scope(value: boolean) {
    local = value;
    lastNodes = undefined;
    clearSelection();
    render();
  }
  function add(channel: Track) {
    stop();
    const p = getProject(),
      frame = p.doc.frame;
    if (hasCurrentFrame(p, channel)) {
      status("Этот ключ уже существует");
    } else if (!addFrame(p, channel)) {
      status("Выберите доступный объект без блокировки");
      return false;
    } else status("Записан ключ · " + names[channel] + " · " + frame);
    if (track && track !== channel) {
      track = select("frame-channel").value = "";
      lastNodes = undefined;
    }
    anchor = frame;
    selected = new Set([frame]);
    refresh();
    return true;
  }
  function deleteCurrent() {
    if (!keys.has(project.doc.frame)) return false;
    const previous = selected;
    selected = new Set([project.doc.frame]);
    if (change("delete")) return true;
    selected = previous;
    return false;
  }
  function change(action: FrameChange["action"], delta = 0) {
    stop();
    if (!selected.size) return false;
    const min = Math.min(...selected),
      max = Math.max(...selected);
    const changingFrame = action === "move" || action === "copy";
    if (changingFrame && (!delta || !validFrame(min + delta) || !validFrame(max + delta))) {
      status("Сдвиг должен оставаться внутри кадров 0–" + LAST_FRAME);
      return false;
    }
    if (!changeFrames(project, { action, delta, frames: selected, local, ...(track && { track }) })) {
      status("Проверьте блокировку и совпадения ключей");
      return false;
    }
    const from = selected.has(project.doc.frame) ? project.doc.frame : min;
    if (action === "delete") clearSelection();
    else {
      const destination =
        action === "reverse" ? (f: number) => max + min - f : (f: number) => f + delta;
      selected = new Set([...selected].map(destination));
      anchor = destination(from);
      project.setFrame(anchor);
    }
    status(
      {
        move: "Ключи перенесены",
        copy: "Ключи скопированы",
        delete: "Ключи удалены",
        reverse: "Порядок ключей изменён",
      }[action],
    );
    refresh();
    return true;
  }

  function stop() {
    if (request == null) return;
    cancelAnimationFrame(request);
    request = undefined;
    play.replaceChildren(icon("play"));
    play.title = "Воспроизвести (Shift + Пробел)";
    play.setAttribute("aria-label", "Воспроизвести");
    press(play, false);
  }
  function playback() {
    if (request != null) {
      stop();
      refresh();
      return;
    }
    if (root.hidden) setOpen(true);
    hold.hidden = true;
    const p = getProject(),
      t = p.state.timeline;
    if (t.start === t.end) return;
    const first = p.doc.frame >= t.end ? t.start : limit(p.doc.frame);
    const fps = playbackFps(t);
    const startTime = performance.now();
    function advance(now: number) {
      // Use elapsed time rather than a fixed step per animation callback.
      if (p !== getProject() || root.hidden) return stop();
      const tick = Math.floor(((now - startTime) * fps) / 1000) + first;
      const next = t.loop
        ? t.start + ((tick - t.start) % (t.end - t.start + 1))
        : Math.min(t.end, tick);
      if (p.doc.frame !== next) {
        if (playbackFrame) playbackFrame(next);
        else {
          p.setFrame(next);
          refresh();
        }
        showFrame(next);
      }
      if (!t.loop && next >= t.end) {
        stop();
        refresh();
      } else request = requestAnimationFrame(advance);
    }
    play.replaceChildren(icon("pause"));
    play.title = "Пауза (Shift + Пробел)";
    play.setAttribute("aria-label", "Пауза");
    press(play, true);
    advance(startTime);
  }
  toggle.onclick = () => setOpen(Boolean(root.hidden));
  $("frame-close").onclick = () => setOpen(false);
  $("frame-first").onclick = () => seek(project.state.timeline.start);
  $("frame-last").onclick = () => seek(project.state.timeline.end);
  $("frame-prev").onclick = () => seek(project.doc.frame - 1);
  $("frame-next").onclick = () => seek(project.doc.frame + 1);
  $("key-prev").onclick = (e) => seekKey(-1, e.shiftKey);
  $("key-next").onclick = (e) => seekKey(1, e.shiftKey);
  $("frame-loop").onclick = () => settings({ loop: !project.state.timeline.loop });
  fieldById("frame-loop-option").onchange = () =>
    settings({ loop: fieldById("frame-loop-option").checked });
  for (const { input, track } of loops)
    input.onchange = () => {
      if (!loopChannel(project, track, input.checked)) status("Проверьте ключи и блокировку объектов");
      refresh();
    };
  fieldById("frame-interpolate").onchange = () =>
    settings({ interpolate: fieldById("frame-interpolate").checked });
  fieldById("frame-auto").onchange = () => {
    project.autoKey = fieldById("frame-auto").checked;
  };
  fieldById("frame-full").onchange = () => {
    full = fieldById("frame-full").checked;
    render();
  };
  fieldById("frame-local").onchange = () => scope(fieldById("frame-local").checked);
  $("frame-scope").onclick = () => scope(!local);
  select("frame-channel").onchange = () => {
    const channel = select("frame-channel").value;
    track = hasKey(names, channel) ? channel : "";
    scope(local);
  };
  $("frame-key").onclick = () => add(defaultTrack());
  for (const channel of ["keys", "shapes"] as const)
    $("frame-add-" + channel).onclick = () => add(channel);
  $("frame-select-all").onclick = () => {
    selected = new Set(keys.keys());
    updateSelection();
  };
  $("frame-invert").onclick = () => {
    selected = new Set([...keys.keys()].filter((i) => !selected.has(i)));
    updateSelection();
  };
  $("frame-clear").onclick = () => {
    clearSelection();
    updateSelection();
  };
  $("frame-pack").onclick = async () => {
    const p = project;
    if (p.selected.length < 2) return status("В мире выберите хотя бы две модели");
    const result = await promptDialog(
      "Объекты в анимацию",
      "Заменить объекты одним анимированным объектом? Порядок ключей совпадёт с порядком выбора моделей.",
      [
        ["create", "Создать", "primary"],
        ["cancel", "Отмена"],
      ],
      (form) => {
        const fields = document.createElement("div");
        fields.className = "sequence-fields";
        fields.innerHTML = `<label class="row">Первый кадр<input name="start" type="number" min="0" max="360" value="0" required></label>
          <label class="row">Шаг ключей<input name="step" type="number" min="1" max="360" value="1" required></label>
          <label class="row"><input type="checkbox" name="pose" checked>Сохранить положение и поворот</label>`;
        form.append(fields);
        const start = query<HTMLInputElement>(fields, "[name=start]");
        start.valueAsNumber = p.state.timeline.start;
        return () => ({
          start: start.valueAsNumber,
          step: query<HTMLInputElement>(fields, "[name=step]").valueAsNumber,
          transforms: query<HTMLInputElement>(fields, "[name=pose]").checked,
        });
      },
    );
    if (!result || project !== p) return;
    try {
      packModels(p, result);
      clearSelection();
      status("Объекты преобразованы в ключи");
      refresh();
    } catch (error) {
      status(errorText(error));
    }
  };
  $("frame-unpack").onclick = async () => {
    const p = project;
    const ok = await promptDialog(
      "Ключи в объекты",
      "Заменить одну модель статичными объектами в положениях ключей? Повторяющиеся модели останутся связанными.",
      [
        ["create", "Создать", "primary"],
        ["cancel", "Отмена"],
      ],
    );
    if (!ok || p !== project) return;
    try {
      unpackModels(p);
      clearSelection();
      status("Созданы объекты из ключевых кадров");
      refresh();
    } catch (error) {
      status(errorText(error));
    }
  };
  for (const button of frameButtons)
    button.onclick = () => {
      const op = button.dataset.keyOp;
      if (op === "move" || op === "copy" || op === "delete" || op === "reverse")
        change(op, fieldById("frame-delta").valueAsNumber);
    };
  for (const key of ["start", "end", "fps"] as const) {
    const field = fieldById("frame-" + key);
    field.onchange = () => {
      if (
        field.validity.valid &&
        !(key === "start" && field.valueAsNumber > project.state.timeline.end) &&
        !(key === "end" && field.valueAsNumber < project.state.timeline.start)
      ) {
        settings({ [key]: field.valueAsNumber });
      } else {
        field.valueAsNumber = project.state.timeline[key];
        status("Проверьте границы и скорость воспроизведения");
      }
    };
    field.onkeydown = (e) => {
      if (e.key === "Enter") field.blur();
    };
  }
  $("frame-render").onclick = $("frame-export").onclick = async () => {
    stop();
    try {
      await exportAnimation?.();
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError")) status(errorText(error));
    }
  };
  current.onchange = () => {
    const frame = current.valueAsNumber;
    current.valueAsNumber = validFrame(frame) ? frame : project.doc.frame;
    seek(+current.value);
  };
  current.onkeydown = (e) => {
    if (e.key === "Escape") current.valueAsNumber = project.doc.frame;
    if (e.key === "Enter" || e.key === "Escape") {
      e.stopPropagation();
      current.blur();
    }
  };
  play.onclick = playback;

  function at(x: number) {
    const rect = strip.getBoundingClientRect();
    return Math.max(0, Math.min(scale, Math.round(((x - rect.left) * scale) / rect.width)));
  }
  function dragTo(e: PointerEvent) {
    if (!drag || drag.id !== e.pointerId) return;
    const end = at(e.clientX);
    if (drag.end === end) return;
    drag.end = end;
    const { start, kind } = drag;
    if (kind === "seek" || kind === "range") {
      if (kind === "range") selectRange(anchor ?? start, end);
      seek(end, kind === "range");
    } else if (kind === "keys") {
      const delta = end - start;
      const ghosts = $("frame-ghosts");
      const dest = [...selected].map((i) => i + delta);
      ghosts.dataset.invalid = String(dest.some((n) => !validFrame(n)));
      ghosts.replaceChildren(
        ...[...selected]
          .filter((i) => validFrame(i + delta) && i + delta <= scale)
          .map((i) => marker(i + delta, required(keys.get(i)), scale, false)),
      );
      showFrame(end);
    } else {
      const t = project.state.timeline;
      drag.end = kind === "start" ? Math.min(t.end, end) : Math.max(t.start, end);
      band({ ...t, [kind]: drag.end });
      $("frame-range").textContent =
        kind === "start" ? drag.end + "–" + t.end : t.start + "–" + drag.end;
    }
  }
  function finishDrag(cancel = false) {
    if (!drag) return;
    const { start, end, kind, copy, wasSelected } = drag;
    drag = undefined;
    $("frame-ghosts").replaceChildren();
    if (!cancel && end === start && kind === "keys" && wasSelected) {
      if (copy) selected.delete(start);
      else selected = new Set([start]);
    } else if (!cancel && end !== start) {
      if (kind === "keys") change(copy ? "copy" : "move", end - start);
      if (kind === "start" || kind === "end") settings({ [kind]: end });
    }
    render();
  }
  strip.onpointerdown = (e) => {
    if (e.button !== 0 || drag) return;
    stop();
    e.preventDefault();
    strip.focus({ preventScroll: true });
    strip.setPointerCapture(e.pointerId);
    const target = eventElement(e);
    const hit = target.closest<HTMLElement>("[data-frame]");
    const handle = target.getAttribute("data-handle");
    if (handle !== null && handle !== "start" && handle !== "end") return;
    const f = handle ? project.state.timeline[handle] : hit ? Number(hit.dataset.frame) : at(e.clientX);
    const ctrl = e.ctrlKey || e.metaKey,
      wasSelected = selected.has(f);
    let kind: TimelineDrag["kind"] = handle ?? "seek";
    if (!handle) {
      if (e.shiftKey && !ctrl) {
        kind = "range";
        anchor ??= project.doc.frame;
        selectRange(anchor, f);
        seek(f, true);
      } else if (hit) {
        kind = "keys";
        if (!selected.has(f)) {
          if (!ctrl) selected.clear();
          selected.add(f);
        }
        anchor = f;
        seek(f, true);
      } else {
        kind = "seek";
        seek(f);
      }
    }
    drag = { id: e.pointerId, kind, start: f, end: f, copy: ctrl, wasSelected };
  };
  strip.onpointermove = dragTo;
  strip.onpointerup = (e) => {
    if (drag?.id !== e.pointerId) return;
    finishDrag();
  };
  strip.onlostpointercapture = strip.onpointercancel = () => finishDrag(true);
  strip.oncontextmenu = (e) => {
    e.preventDefault();
    if (e.ctrlKey || drag?.copy) return;
    if ($("frame-inspector").hidden) $("frame-edit").click();
  };
  strip.ondblclick = () => add(defaultTrack());

  window.addEventListener(
    "pointerdown",
    (e) => {
      if (request != null && !play.contains(e.target instanceof Node ? e.target : null)) {
        stop();
        refresh();
      }
    },
    true,
  );
  // Keyboard edits need the same stable frame as pointer edits. Let the
  // play/pause shortcut itself run, including its Shift keydown.
  window.addEventListener(
    "keydown",
    (e) => {
      if (
        request == null ||
        /^(Shift|Control|Alt|Meta)/.test(e.code) ||
        (e.code === "Space" && e.shiftKey) ||
        e.code === "Escape" ||
        (play.contains(e.target instanceof Node ? e.target : null) &&
          ["Enter", "Space"].includes(e.code))
      )
        return;
      stop();
      refresh();
    },
    true,
  );
  window.addEventListener(
    "keydown",
    (e) => {
      if (
        e.defaultPrevented ||
        (e.target instanceof Element && e.target.closest("input,textarea,select,[contenteditable]")) ||
        document.querySelector("dialog[open]") ||
        e.altKey
      )
        return;
      const handled = (fn: () => void) => {
        e.preventDefault();
        e.stopPropagation();
        fn();
      };
      const key = e.code;
      if (e.ctrlKey || e.metaKey) {
        if (key === "Comma" || key === "Period") {
          if (root.hidden) setOpen(true);
          handled(() => seekKey(key === "Comma" ? -1 : 1, e.shiftKey));
        }
        return;
      }
      if (key === "Space" && e.shiftKey)
        return handled(() => {
          if (!e.repeat) playback();
        });
      if (key === "KeyK" && keyBindings.profile !== "magic" && !e.shiftKey)
        return handled(() => {
          if (e.repeat) return;
          if (root.hidden) setOpen(true);
          add(defaultTrack());
        });
      if (root.hidden && ["F5", "F6", "Comma", "Period"].includes(key)) setOpen(true);
      if (root.hidden) return;
      if (key === "F5" || key === "F6")
        return handled(() => {
          if (e.repeat) return;
          if (key === "F5") add(defaultTrack());
          else deleteCurrent();
        });
      if (key === "Escape" && (request != null || drag))
        return handled(() => {
          stop();
          finishDrag(true);
          refresh();
        });
      if (key === "Comma" || key === "Period")
        return handled(() => seek(project.doc.frame + (key === "Comma" ? -1 : 1)));
      if (e.target !== strip) return;
      if (key === "Space")
        return handled(() => {
          if (!e.repeat) playback();
        });
      if (key === "Home" || key === "End")
        return handled(() =>
          seek(key === "Home" ? project.state.timeline.start : project.state.timeline.end),
        );
      if (key === "ArrowLeft" || key === "ArrowRight")
        return handled(() => seek(project.doc.frame + (key === "ArrowLeft" ? -1 : 1)));
      if (key === "Delete" || key === "Backspace") return handled(() => change("delete"));
    },
    true,
  );
  new ResizeObserver(() => {
    if (!root.hidden) render();
  }).observe(strip);
  return {
    render,
    stop,
    importSprites,
    seek,
    seekKey,
    deleteCurrent,
    show() {
      if (root.hidden) setOpen(true);
    },
    addCurrent: () => add(defaultTrack()),
    reverse: () => change("reverse"),
  };
}
