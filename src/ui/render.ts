import type { MaterialClipboard, EditorContext } from "./context.ts";
import type { EditorSession } from "../editor/session.ts";
import type { Project } from "../scene/project.ts";
import type { Point } from "../model/volume.ts";
import type { ControlValue } from "../render/controls.ts";
import { hasKey } from "../model/values.ts";
import {
  defaultSettings,
  normalizeMaterial,
  normalizeSettings,
  lensAngles,
  type RenderSettings,
} from "../model/materials.ts";
import { Progressive, type CaptureOptions } from "../render/progressive.ts";
import { fixedSize, type FrameSize } from "../model/frame-size.ts";
import { focusDepth, type RenderCamera } from "../render/scene.ts";
import { renderEnvironment } from "./render-environment.ts";
import { renderExport } from "./render-export.ts";
import { renderForm } from "./render-form.ts";
import { locate } from "./render-picking.ts";
import { renderState } from "./render-state.ts";
import { captureSession } from "./capture-settings.ts";
import { materialScope, materialIndices } from "./material-scope.ts";

export type RenderPanelOptions = Pick<EditorContext, "canvas" | "refresh" | "status"> & {
  root: HTMLElement;
  camera: RenderCamera;
  getSession(): Project | EditorSession;
  getOrigin?(): Point;
  getIndex(): number;
  getIndices?(): readonly number[];
  getProject?(): Project;
  exportVideo?(): void;
  materialClipboard?: MaterialClipboard;
};

export function renderPanel(options: RenderPanelOptions) {
  const { canvas, root, getSession, getIndex, getOrigin, camera, refresh, status } = options;
  const getIndices = () => materialIndices(options);
  let outputSize: FrameSize | undefined;
  const engine = new Progressive(
    canvas,
    (progress) => form.progress(progress),
    (reason) => form.fail(reason),
  );
  const state = renderState({ ...options, getIndices }, (preview) => {
    // A final input can normalize to its old value. Refresh even that field.
    if (!preview) form.invalidate();
    draw();
  });
  const environment = renderEnvironment({
    getSession,
    refresh,
    draw,
    engine,
    showError(message) {
      form.environmentError(message);
      if (message) status(message);
    },
  });
  const output = renderExport({
    engine,
    camera,
    draw,
    status,
    report: (reason) => form.report(reason),
  });
  let project: Uint32Array | undefined,
    selectingFocus = false;
  const capture = () => captureSession(options.getProject?.() ?? getSession());
  function syncCapture() {
    const { pt_auto, filter_auto } = capture();
    const paused = !pt_auto;
    if (!engine.active) engine.paused = paused;
    else if (engine.paused !== paused) engine.pause(paused);
    if (engine.filterAuto !== filter_auto) {
      engine.setFilterAuto(filter_auto);
      form.invalidate();
    }
  }
  function pause(paused: boolean) {
    capture().pt_auto = !paused;
    engine.pause(paused);
  }
  const form = renderForm(root, {
    status,
    signal: engine.unbind.signal,
    active: () => engine.active,
    pause: () => pause(!engine.paused),
    restart() {
      pause(false);
      engine.restart();
      draw();
    },
    save: output.save,
    ...(options.exportVideo && { exportVideo: options.exportVideo }),
    savePhoto: output.savePhoto,
    compare: (cut, manual) => engine.compare(cut, manual),
    filterAuto: () => engine.filterAuto,
    setFilterAuto(value) {
      capture().filter_auto = value;
      syncCapture();
    },
    setOIDN: (value: boolean) => engine.setOIDN(value).catch(form.report),
    currentCut: () => engine.displayCut,
    currentMaterial: state.currentMaterial,
    toggleAll() {
      state.cancel();
      const scope = materialScope(options);
      scope.all = !scope.all;
      draw();
    },
    ...(options.materialClipboard && { materialClipboard: options.materialClipboard }),
    changeMaterial: state.changeMaterial,
    changeProperty: state.changeProperty,
    changeSetting,
    changeSun: state.changeSettings,
    cancelSun() {
      state.cancel();
      form.invalidate();
      draw();
    },
    applyPreset: state.applyPreset,
    loadHDR: environment.load,
    resetEnvironment(reset) {
      if (reset && engine.oidn) engine.setOIDN(false);
      environment.reset(reset);
    },
    toggle(property) {
      const current = engine.settings[property];
      changeSetting(
        property,
        property === "background" ? (current === "color" ? "sky" : "color") : !current,
        false,
      );
    },
    toggleFocus() {
      selectFocus(!selectingFocus);
      status(
        selectingFocus ? "Щёлкните по модели, чтобы задать глубину резкости." : "Выбор точки отменён.",
      );
    },
  });

  function selectFocus(active: boolean) {
    selectingFocus = active;
    form.selectFocus(active);
  }

  function changeSetting(key: keyof RenderSettings, value: ControlValue, preview: boolean) {
    const next: Partial<RenderSettings> = { [key]: value };
    if (key === "projection" && typeof value === "string" && hasKey(lensAngles, value))
      next.fov = lensAngles[value].initial;
    if (key === "focusLocked" && engine.view) {
      selectFocus(false);
      const depth = focusDepth(engine.settings, engine.view);
      if (value) next.focusDistance = Number(depth.toFixed(3));
      else {
        next.focus = Number((depth - engine.view.distance).toFixed(3));
        // Explicitly clear the old locked depth when merging into a sparse settings record.
        next.focusDistance = defaultSettings.focusDistance;
      }
    }
    if (!preview) form.checkRange(key, value);
    state.changeSettings(next, preview);
  }

  function draw(palette?: Uint32Array) {
    const doc = getSession().doc;
    const index = getIndex();
    if (doc.palette !== project) {
      environment.cancel();
      form.environmentError("");
      project = doc.palette;
      selectFocus(false);
      syncCapture();
    }
    try {
      environment.sync(doc);
    } catch (reason) {
      engine.fail(reason);
      return;
    }
    const { settings, materials } = state.inputs(doc, index);
    form.sync({
      index,
      selected: getIndices().length,
      all: materialScope(options).all,
      palette: palette ?? doc.palette,
      material: normalizeMaterial(materials?.[index]),
      options: { ...defaultSettings, ...normalizeSettings(settings) },
      environment: engine.environment,
      cut: engine.displayCut,
    });
    const frameSettings = outputSize
      ? { ...settings, ...fixedSize(outputSize), transparent: false }
      : settings;
    engine.draw(doc, camera, frameSettings, materials, getOrigin?.()?.[2] ?? 0, palette);
  }

  const pointAt = (x: number, y: number) => locate(engine, x, y, form.report);
  function cancel() {
    form.stop();
    environment.cancel();
    state.cancel();
    selectFocus(false);
    output.cancelPhoto();
  }

  return {
    draw,
    syncCapture,
    save: output.save,
    saveFiltered: output.saveFiltered,
    applyFilter: () => engine.compare(0),
    pause() {
      output.cancelPhoto();
      pause(true);
    },
    snapshot: output.snapshot,
    async capture(params?: CaptureOptions, size?: FrameSize) {
      outputSize = size;
      try {
        return await output.capture(params);
      } finally {
        outputSize = undefined;
      }
    },
    get oidn() {
      return engine.oidn;
    },
    setOIDN: (value: boolean) => engine.setOIDN(value),
    setDisplay<K extends keyof RenderSettings>(key: K, value: RenderSettings[K]) {
      changeSetting(key, value, false);
    },
    pick(x: number, y: number) {
      return pointAt(x, y)?.index || 0;
    },
    cellAt(x: number, y: number) {
      return pointAt(x, y)?.cell ?? null;
    },
    focus(x: number, y: number) {
      if (engine.settings?.focusLocked && !selectingFocus) {
        status("Глубина зафиксирована. В «Оптике» нажмите «Выбрать точку фокуса».");
        return false;
      }
      const point = pointAt(x, y);
      if (!point || !engine.view) {
        if (selectingFocus) status("Выберите точку на поверхности модели.");
        return false;
      }
      selectFocus(false);
      if (engine.settings.focusLocked)
        changeSetting("focusDistance", Number(point.depth.toFixed(3)), false);
      else changeSetting("focus", Number((point.depth - engine.view.distance).toFixed(3)), false);
      status("Фокус на материале № " + point.index);
      return true;
    },
    stop() {
      cancel();
      engine.stop();
    },
    dispose() {
      cancel();
      engine.dispose();
      root.replaceChildren();
    },
  };
}
