import { currentExample, exampleHref, parseExampleLink, syncExampleLink } from "./ui/example-link.ts";
import { withSourceNames } from "./model/names.ts";
import { locale } from "./ui/i18n/locale.ts";
import type { EditorAction } from "./ui/manual/request.ts";
import type { Tour } from "./ui/coach/commands.ts";
export { currentKeys } from "./ui/coach/commands.ts";
import { inspectControl } from "./ui/coach/context.ts";
import { videoRecipe } from "./model/movie-recipes.ts";
import { captureSession, movieSetup } from "./ui/capture-settings.ts";
import type { EditorContext, EditMode, Mode, RenderPanel } from "./ui/context.ts";
import type { BrushTool } from "./editor/brushes.ts";
import type { WorkspaceView } from "./io/project.ts";
import type { FrameSize } from "./model/frame-size.ts";
import type { ModelOperation } from "./ui/model-objects.ts";
import type { RenderCamera } from "./render/scene.ts";
import type { Guide, ViewSession } from "./view/guides.ts";
import type { Vec2 } from "./view/projected-motion.ts";
import { mapVec3, type Point } from "./model/volume.ts";
import { errorText } from "./model/values.ts";
import { beacon, beaconView, beaconColor } from "./model/beacon.ts";
import { componentPanel } from "./ui/components.ts";
import { projects } from "./ui/projects.ts";
import { screenshot } from "./ui/screenshot.ts";
import { timeline } from "./ui/timeline.ts";
import { sequence } from "./ui/sequence.ts";
import { worldEditor } from "./ui/world.ts";
import { sub } from "./scene/transform.ts";
import { Project } from "./scene/project.ts";
import { download } from "./ui/download.ts";
import { exchange } from "./ui/exchange.ts";
import { newBrush } from "./editor/brushes.ts";
import { OrbitCamera, occupiedBounds } from "./view/camera.ts";
import { viewpoints } from "./view/viewpoints.ts";
import { Viewport } from "./view/viewport.ts";
import { bindFileAction, runFileAction } from "./ui/file-commands.ts";
import { $, press, button, eventElement } from "./ui/controls.ts";
import { navigation } from "./ui/navigation.ts";
import { syncBrush } from "./ui/console-brush.ts";
import { commandConsole } from "./ui/console.ts";
import { compass } from "./ui/compass.ts";
import { panelLayout } from "./ui/layout.ts";
import { workspace } from "./ui/workspace.ts";
import { installToggleGroups } from "./ui/toggle-group.ts";
import { shaderBrush } from "./ui/shader-brush.ts";
import { manipulation } from "./ui/manipulation.ts";
import { libraryPanel } from "./ui/library.ts";
import { advancedBrush } from "./ui/advanced-brush.ts";
import { modeling } from "./ui/editing.ts";
import { modelObjects } from "./ui/model-objects.ts";
import { Objects } from "./scene/objects.ts";
import { layerPanel } from "./ui/layers.ts";
import { selectionPanel } from "./ui/selection.ts";
import { fileActions } from "./ui/files.ts";
import { palettePanel } from "./ui/palette.ts";
import { viewSettings } from "./ui/view-settings.ts";
import { shortcuts } from "./ui/shortcuts.ts";
import { modifiers } from "./ui/modifiers.ts";
import { targetFeedback } from "./ui/target-feedback.ts";
import { interactionOptions } from "./ui/interaction-options.ts";
import { installAppearance } from "./ui/appearance.ts";

function status(text: string) {
  $("message").textContent = text;
}

installAppearance(status);
const canvas = $("viewport", "canvas");
function createViewport() {
  try {
    return new Viewport(canvas);
  } catch (error) {
    status("Для 3D-вида требуется WebGL 2. Проверьте аппаратное ускорение браузера.");
    throw error;
  }
}
const viewport = createViewport();
let project = withSourceNames(() => new Project(beacon(), "Маяк")),
  session = project.session;
let mode: Mode = "model",
  originMode: EditMode = "model",
  tool: BrushTool = "add",
  active = beaconColor,
  pointer: Vec2 | null = null;
let scheduled = false,
  render: RenderPanel | undefined,
  loading: Promise<typeof import("./ui/render.ts")> | undefined,
  demo = true;
const brush = newBrush(),
  camera = new OrbitCamera(session.doc.size);
const getProject = () => project,
  getSession = () => project.session,
  getColor = () => active,
  getTool = () => tool,
  getMode = () => mode;
const isWorld = () => mode === "world" || (mode === "render" && originMode === "world");
const views = viewpoints({ camera, getProject, isWorld });
const base: Omit<EditorContext, "interactions"> = {
  materialClipboard: {},
  camera,
  canvas,
  viewport,
  brush,
  views,
  getRender: () => render,
  isWorld,
  getSession,
  getMode,
  getTool,
  getColor,
  setColor,
  chooseTool,
  setMode,
  refresh,
  redraw,
  resetView,
  status,
  download,
  getProject,
  getDocuments: () => [
    ...project.state.models.values(),
    ...project.state.patterns.map((item) => item.doc),
  ],
  getVolume: () =>
    mode === "world" || (mode === "render" && originMode === "world")
      ? project.doc.visibleVolume
      : project.session.doc.visibleVolume,
};
// A captured edit owns its temporary placement until the pointer transaction
// ends. Handle cancellation before timeline and shortcut listeners can replace it.
window.addEventListener(
  "keydown",
  (e) => {
    if (!zoom.editing() || /^(Control|Shift|Meta|Alt)/.test(e.code)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.code === "Escape" || ((e.ctrlKey || e.metaKey) && e.code === "KeyZ")) zoom.cancel();
    else if (e.code === "Enter" || e.code === "NumpadEnter") {
      zoom.commit(e);
      if (session.placement && mode === "model") selection.act("commit");
    }
  },
  true,
);
const display = viewSettings(base);
const context: EditorContext = { ...base, interactions: interactionOptions($("view-interaction")) };
const manip = manipulation(context);
const edit = modeling({ ...context, beginBox: (stroke, mode) => manip.beginBox(stroke, mode) });
const target = targetFeedback(canvas);

// Scene meshes live in world coordinates. The tracing grid starts at the
// scene minimum. Translate only the camera supplied to the tracing adapter.
const localCamera = new OrbitCamera(session.doc.size);
const renderCamera: RenderCamera = {
  get target() {
    return originMode === "world" ? sub(camera.target, project.graph.box.min) : camera.target;
  },
  update(w: number, h: number) {
    if (originMode !== "world") return camera.update(w, h);
    localCamera.load({ ...camera.snapshot(), target: this.target });
    camera.update(w, h);
    return localCamera.update(w, h);
  },
};
// Replacing children invalidates ancestor CSS selectors on every mouse move.
// Keep the footer's text node and write it after the viewport reads its size.
const positionLabel = $("position").firstChild;
if (!(positionLabel instanceof Text)) throw Error("Нет поля координат.");
const positionText = positionLabel;
function showPosition(at?: Point | null) {
  const next = ["X", "Y", "Z"].map((s, i) => s + " " + (at?.[i] ?? "—")).join("　");
  if (positionText.data !== next) positionText.data = next;
}
function draw() {
  scheduled = false;
  if (!canvas.clientWidth || !canvas.clientHeight) return;
  if (mode === "render") {
    target();
    ui.guide?.(null, session);
    render?.draw(palette.preview());
    ui.orientation();
    compassView();
    return;
  }
  if (mode === "world") {
    target();
    world.hover?.(pointer);
    const { preview } = world;
    const colors = palette.preview();
    viewport.drawWorld(camera, project, {
      ...(preview && { preview }),
      ...(colors && { palette: colors }),
    });
    world.frame(pointer);
    ui.guide?.(null, session);
    const t = world.preview?.matrix?.t;
    const value = t
      ? "Δ " + t.map((n) => (n > 0 ? "+" : "") + n).join("　")
      : project.roots.length > 1
        ? "Выбрано объектов · " + project.roots.length
        : (project.roots[0]?.node.name ?? "");
    if (positionText.data !== value) positionText.data = value;
    ui.orientation();
    compassView();
    return;
  }
  const { hover, guide, preview }: { hover?: Point; guide?: Guide; preview?: ViewSession | null } =
    live.active
      ? { guide: live.guide }
      : manip.active
        ? { guide: manip.guide }
        : edit.feedback(pointer);
  viewport.draw(
    camera,
    live.session ?? manip.session ?? preview ?? session,
    hover,
    tool,
    active,
    guide,
    project,
    palette.preview(),
  );
  manip.draw();
  live.draw();
  target(guide, camera);
  if (manip.active || live.active) edit.releaseHints();
  showPosition(hover);
  ui.guide?.(mode === "model" ? guide : null, session);
  ui.orientation();
  compassView();
}
function redraw() {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(draw);
}
function resetView() {
  if (mode === "world" || (mode === "render" && originMode === "world")) {
    camera.reset(project.doc.size, project.graph.box);
    camera.zoom = 0.75;
    redraw();
    return;
  }
  const doc = session.doc;
  camera.reset(doc.size, occupiedBounds(doc.visibleVolume));
  if (!doc.visibleVolume.count && viewport.options.frame) camera.frameEmpty(doc.size);
  if (demo && doc.size.join() === "72,72,66") {
    Object.assign(camera, beaconView());
  }
  redraw();
}
function getView(): WorkspaceView {
  return {
    mode: mode === "render" ? originMode : mode,
    frame: project.doc.frame,
    id: project.activeId,
    layer: session.doc.layers.indexOf(session.active),
    color: active,
    camera: camera.snapshot(),
    orbits: views.write(),
    shaderPresets: components.write(),
    demo,
  };
}
function replace(next: Project, view: WorkspaceView = {}) {
  time.stop();
  zoom.cancel();
  edit.releaseHints();
  render?.stop();
  viewport.world.dispose();
  next.journal.restoresSelection = project.journal.restoresSelection;
  project = next;
  views.read(view.orbits);
  components.read(view.shaderPresets);
  project.setFrame(view.frame);
  if (view.id && project.graph.byId.get(view.id)?.doc) project.select(view.id);
  session = project.session;
  if (view.layer !== undefined && session.doc.layers[view.layer])
    session.selectLayer(session.doc.layers[view.layer]);
  demo = view.demo === true;
  active =
    typeof view.color === "number" &&
    Number.isInteger(view.color) &&
    view.color > 0 &&
    view.color <= 255
      ? view.color
      : demo
        ? beaconColor
        : 1;
  pointer = null;
  tool = "add";
  mode = originMode =
    view.mode === "world" || !project.active.visible || project.active.locked ? "world" : "model";
  Object.assign(brush, newBrush(), { plane: null });
  viewport.options.frame = !demo;
  prevSize = session.doc.size;
  resetView();
  camera.load(view.camera);
}
async function capturePNG(): Promise<Blob | undefined> {
  if (mode === "render") {
    if (!render) throw new Error("Рендер ещё не запущен.");
    await render.save();
    return;
  }
  return captureRaster();
}
function captureRaster(size?: FrameSize) {
  return viewport.withOutputSize(size, () => {
    if (mode === "world") viewport.drawWorld(camera, project, { clean: true });
    else viewport.draw(camera, session, null, tool, active, { clean: true }, project);
    const blob = new Promise<Blob>((resolve, reject: (reason: unknown) => void) =>
      canvas.toBlob(
        (data) => (data ? resolve(data) : reject(new Error("Снимок недоступен."))),
        "image/png",
      ),
    );
    redraw();
    return blob;
  });
}
async function captureImage() {
  if (mode !== "render") return captureRaster();
  if (!render) throw Error("Дождитесь инициализации рендера.");
  return render.snapshot();
}
async function setMode(next: Mode | "return"): Promise<void> {
  if (next === "return") next = originMode;
  if (next === mode) return;
  time.stop();
  const previous = mode === "render" ? originMode : mode;
  if (next === "model" && (!project.active.visible || project.active.locked)) {
    status("Выберите видимый незаблокированный объект.");
    return;
  }
  zoom.cancel();
  edit.releaseHints();
  if (mode === "world") world.cancel();
  pointer = null;
  if (next !== "render" && previous !== next) views.remember(previous);
  if (next === "render") originMode = previous;
  else render?.stop();
  mode = next;
  session = project.session;
  if (mode !== "render" && previous !== mode) {
    prevSize = session.doc.size;
    if (!views.restore(mode)) resetView();
  }
  refresh();
  if (next === "render" && !render) {
    status("Подготовка трассировки…");
    try {
      loading ??= import("./ui/render.ts");
      const { renderPanel } = await loading;
      if (mode !== "render") return;
      render ??= renderPanel({
        getProject,
        materialClipboard: context.materialClipboard,
        exportVideo: () => runFileAction("export-video"),
        canvas: $("render-canvas", "canvas"),
        root: $("render-panel"),
        getSession: () => (originMode === "world" ? project : getSession()),
        getOrigin: () => (originMode === "world" ? project.graph.box.min : [0, 0, 0]),
        getIndex: getColor,
        getIndices: palette.getIndices,
        camera: renderCamera,
        refresh,
        status,
      });
      refresh();
    } catch (error) {
      loading = undefined;
      mode = originMode;
      refresh();
      status("Не удалось открыть рендер. " + errorText(error));
      return;
    }
  }
  status(
    mode === "render"
      ? "Щелчок по объекту задаёт фокус · Alt выбирает материал"
      : mode === "world"
        ? "Мир · Tab для возврата к модели"
        : "Готово к работе",
  );
}
function openModel(id: string | null, operation?: ModelOperation) {
  zoom.cancel();
  views.remember("model");
  if (operation && !operation(new Objects(project))) {
    status(project.linkError || "Проверьте доступность объекта и слоя.");
    return;
  }
  if (id) project.select(id);
  project.scope = project.active.node.parent;
  session = project.session;
  pointer = null;
  session.clearSelection();
  prevSize = session.doc.size;
  if (!views.restore("model")) resetView();
  refresh();
  status(project.active.node.name);
}
function chooseTool(name: BrushTool) {
  if (mode !== "model") setMode("model");
  if (mode !== "model") return;
  if (live.active) live.clear();
  if (manip.active) manip.clear();
  if (name !== tool) {
    session.placement = null;
    session.anchor = null;
  }
  tool = name;
  ui.showTools();
  refresh();
}
function setColor(i: number) {
  if (!Number.isInteger(i) || i < 1 || i > 255) return;
  active = i;
  refresh();
}

const layers = layerPanel(getSession, refresh, getColor, chooseTool, status);
const selection = selectionPanel(getSession, getColor, refresh, status, () => manip.begin("move"));
const palette = palettePanel(context);
const layout = panelLayout(context);
const compassView = compass(context);
const effects = modifiers({ ...context, getIndices: palette.getIndices, root: $("edit-actions") });
const live = shaderBrush({ ...context, effects, edit, manip, getIndices: palette.getIndices });
const world = worldEditor(context);
context.interactions.refresh();
const library = libraryPanel({ ...context, world });
const modelList = modelObjects({ ...context, openModel });
installToggleGroups();
const ui = workspace({ ...context, previewColor: palette.previewColor });
const advanced = advancedBrush(context);
function playbackFrame(frame: number) {
  const changed = project.setFrame(frame);
  session = project.session;
  if (changed && mode === "model") {
    if (manip.active) manip.clear();
    if (live.active) live.clear();
  }
  redraw();
}
function exportAnimation(video = false): Promise<void> {
  time.stop();
  return sequence(
    {
      ...context,
      getView,
      playbackFrame,
      captureRaster,
      getRender: () => render,
    },
    video,
  );
}
const time: ReturnType<typeof timeline> = timeline({
  ...context,
  exportAnimation,
  playbackFrame,
  openProject: (...args) => files.openProject(...args),
});
const files: ReturnType<typeof fileActions> = fileActions({
  ...context,
  replace,
  getView,
  capturePNG,
  importSprites: (list) => time.importSprites(list),
  importFiles: (list) => interchange.importFiles(list),
});
bindFileAction("export-video", () =>
  exportAnimation(true).catch((error: unknown) => status(errorText(error))),
);
const components = componentPanel({
  ...context,
  files,
  world,
  getIndices: palette.getIndices,
});
const catalog = projects({ ...context, files, getView });
const interchange: ReturnType<typeof exchange> = exchange({
  ...context,
  openDocument: files.openDocument,
  captureImage,
});
commandConsole({
  ...context,
  getIndices: palette.getIndices,
  chooseIndices: palette.choose,
  recallPalette: palette.recallPalette,
  effects,
  world,
  library,
  catalog,
  time,
  files,
  interchange,
  components,
  manip,
});
const interaction = () => (mode === "world" ? world : live.active ? live : edit);
const zoom = navigation(
  canvas,
  camera,
  (p) => {
    pointer = p;
    redraw();
  },
  (p, e) => {
    if (!p || !e) return;
    if (mode === "render") {
      if (e.altKey && render) setColor(render.pick(...p));
      else render?.focus(...p);
    } else if (mode === "model") {
      if (!manip.active) interaction().tap(p, e);
    } else world.tap(p, e);
  },
  {
    navigate: () => mode === "render" || manip.active,
    focus(pos) {
      if (mode === "render") {
        const hit = render?.cellAt(...pos);
        if (hit)
          camera.focusCell(mapVec3(hit, (n, i) => n + (isWorld() ? project.graph.box.min[i] : 0)));
        redraw();
        return;
      }
      const cell = mode === "world" ? world.pick?.(pos)?.world : edit.locate(pos, "pick")?.cell;
      if (cell) camera.focusCell(cell);
      redraw();
    },
    start: (...args) => interaction().start(...args),
    dragThreshold: () => {
      const current = interaction();
      return "dragThreshold" in current ? current.dragThreshold : 4;
    },
    drag: (...args) => interaction().drag(...args),
    end: (...args) => interaction().end(...args),
    cancel: () => interaction().cancel(),
    wheel(e) {
      if (e.altKey && mode === "model") {
        brush.radius = Math.max(0, Math.min(31, brush.radius - Math.sign(e.deltaY)));
        refresh();
        return true;
      }
      return false;
    },
  },
);
async function captureWindow() {
  try {
    await screenshot({ draw, mode, ...(render && { render }), download });
    status("Снимок окна сохранён");
  } catch (error) {
    status(errorText(error));
  }
}
bindFileAction("capture-window", () => requestAnimationFrame(captureWindow));
shortcuts({
  ...context,
  zoom,
  selection,
  world,
  library,
  catalog,
  captureWindow,
  openExport: interchange.openExport,
});
canvas.addEventListener("dblclick", (e) => {
  if (
    !context.interactions.switchObjects ||
    mode !== "model" ||
    live.active ||
    manip.active ||
    session.placement ||
    e.altKey ||
    e.ctrlKey ||
    e.metaKey
  )
    return;
  // Only background beyond the editable grid can switch mode. Fast repeated
  // brush clicks must never be mistaken for scene navigation.
  const pos: Vec2 = [e.offsetX, e.offsetY];
  if (!edit.locate(pos, "select")) setMode("world");
});

let prevSize = session.doc.size;
function refresh() {
  session = project.session;
  if (
    (mode === "model" || (mode === "render" && originMode === "model")) &&
    (project.active.locked || !project.active.visible)
  ) {
    // History can restore a lock on a parent while a child editor is open.
    session.clearSelection();
    if (mode === "model") mode = "world";
    originMode = "world";
    pointer = null;
    resetView();
    status("Объект скрыт или заблокирован. Открыт мир.");
  }
  if (prevSize !== session.doc.size) {
    if (mode === "model" && prevSize.join() !== session.doc.size.join()) resetView();
    prevSize = session.doc.size;
  }
  layout();
  files.render();
  layers(session);
  selection.render(session, tool);
  palette();
  display();
  effects.render();
  library.update();
  syncBrush(brush, tool);
  ui.render(session, tool, mode);
  modelList();
  advanced();
  manip.render();
  live.render();
  time.render();
  if (mode === "world") world.render();
  $("dirty").textContent = session.dirty ? "●" : "";
  $("dirty").ariaLabel = session.dirty ? "Есть изменения" : "Сохранено";
  const inWorld = mode === "world" || (mode === "render" && originMode === "world");
  const count = inWorld
    ? project.graph.visible.reduce((n, it) => n + it.doc.visibleVolume.count, 0)
    : session.doc.visibleVolume.count;
  $("count").textContent = count.toLocaleString(locale());
  $("count").title = inWorld ? "Воксели видимых экземпляров" : "Видимые воксели";
  $("size").textContent = (inWorld ? project.doc : session.doc).size.join(" × ");
  button("undo").disabled = manip.active ? !manip.canUndo : !session.undoStack.length;
  button("redo").disabled = manip.active ? !manip.canRedo : !session.redoStack.length;
  for (const b of $("tools").querySelectorAll("button")) press(b, b.dataset.tool === tool);
  redraw();
}

$("tools").onclick = (e) => {
  const name = eventElement(e).closest<HTMLElement>("[data-tool]")?.dataset.tool;
  if (name === "add" || name === "erase" || name === "select" || name === "paint" || name === "pick")
    chooseTool(name);
};
function historyStep(direction: "undo" | "redo") {
  if (manip.active) {
    manip[direction]();
    return;
  }
  zoom.cancel();
  if (session[direction]()) {
    const action = direction === "undo" ? "Отменено" : "Повторено";
    const target = isWorld() ? "Мир" : project.active.node.name;
    status(action + " · " + target);
  }
  refresh();
}
$("undo").onclick = () => historyStep("undo");
$("redo").onclick = () => historyStep("redo");
new ResizeObserver(redraw).observe(canvas);
window.addEventListener("voxelbox-localized", refresh);
viewport.options.frame = false;
resetView();
refresh();

async function openLinkedExample() {
  const link = parseExampleLink(location.hash);
  // Back from the handbook returns to the example that is already open.
  // Reloading it here would discard the edits made in the meantime.
  if (link && exampleHref(link) === currentExample()) return;
  if (link) document.querySelector<HTMLDialogElement>("#example-gallery[open]")?.close();
  if (document.querySelector("dialog[open]")) return;
  if (location.hash === "#examples") runFileAction("demo");
  else if (link) {
    time.stop();
    if (!(await files.openExample(link))) syncExampleLink();
  }
}
window.addEventListener("hashchange", () => void openLinkedExample());
void openLinkedExample();

bindFileAction("file-manual", () => window.dispatchEvent(new Event("voxelbox-manual")));
bindFileAction("inspect-control", inspectControl);
async function guided(tour: Tour) {
  if (!tour.steps.length) return;
  const { guide } = await import("./ui/coach/session.ts");
  if (document.querySelector("#manual[open]")) return;
  await guide(tour, { getMode, setMode, status, command: runFileAction });
}
export async function lessonAction(action: EditorAction) {
  if (action === "editor") return;
  if (typeof action === "string") {
    runFileAction(action === "keys" ? "file-keys" : action === "new" ? "new" : "demo");
    return;
  }
  if ("spotlight" in action) return guided(action.spotlight);
  if ("shortcut" in action) {
    const { showKeys } = await import("./ui/coach/session.ts");
    showKeys(action.shortcut, action.label);
    return;
  }
  time.stop();
  if (document.querySelector("dialog[open]") || !(await files.openExample(action))) return;
  if (!action.recipe) return action.tour ? guided(action.tour) : undefined;
  const movie = videoRecipe(action.recipe);
  if (movie) {
    if (movie.source === "orbit")
      Object.assign(captureSession(project), {
        pt_spin_frames: action.movie?.frames ?? movie.frames,
        pt_spin_angle: Math.abs(movie.arc),
        pt_spin_blur: movie.shutter / 360,
      });
    movieSetup(project, {
      source: movie.source,
      animate: movie.animate,
      reverse: movie.arc < 0,
      fps: action.movie?.fps ?? movie.fps,
      format: action.movie?.format ?? movie.format,
    });
  }
  if (movie?.source !== "frames") await setMode("render");
  if (action.tour) await guided(action.tour);
}
