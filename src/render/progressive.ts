import type { VoxelDocument } from "../model/document.ts";
import type { EnvironmentImage } from "./environment.ts";
import type { RenderVolume } from "./atlas.ts";
import type { loadFilter } from "./oidn.ts";
import {
  defaultSettings,
  normalizeSettings,
  settingsSchema,
  type Materials,
  type RenderSettings,
} from "../model/materials.ts";
import {
  emitterKey,
  materialTable,
  packScene,
  pathKey,
  resolution,
  viewParameters,
  type RenderCamera,
  type RenderView,
} from "./scene.ts";
import { PathGPU } from "./gpu.ts";
import { isSurface } from "./isosurface.ts";

type RenderDocument = Pick<VoxelDocument, "revision" | "size" | "render" | "palette" | "materials"> & {
  readonly visibleVolume: RenderVolume;
  changedChunks?(revision: number): ReadonlySet<number> | null;
};
export type RenderProgress = {
  samples: number;
  goal: number;
  paused: boolean;
  width: number;
  height: number;
  preview: boolean;
  lowPrecision?: boolean;
  capturing: boolean;
  displayCut: number;
  oidn: "off" | "working" | "ready" | "pending";
  filterMessage?: string;
};
export type CaptureOptions = {
  samples?: number;
  signal?: AbortSignal;
  shutter?: number;
  raw?: boolean;
};
type CaptureRequest = {
  samples: number;
  signal?: AbortSignal;
  shutter: number;
  raw: boolean;
  abort(): void;
  resolve(value: PromiseLike<Blob>): void;
  reject(reason: unknown): void;
};

const cancelled = () => new DOMException("Рендер прерван", "AbortError");

function png(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject: (reason: unknown) => void) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Не удалось записать PNG."))),
      "image/png",
    );
  });
}

// No permanent animation loop. The editor supplies a snapshot on redraw,
// then one RAF at a time advances it until paused, complete or stopped.
export class Progressive {
  readonly canvas;
  readonly onProgress;
  readonly onError;
  readonly unbind;
  active = false;
  paused = false;
  oidn = false;
  filterAuto = true;
  frame = 0;
  width = 0;
  height = 0;
  lost = false;
  sceneDirty = false;
  private environmentDirty = false;
  private tableDirty = false;
  private preview = false;
  private pending = false;
  private refreshDisplay = false;
  private manualFilter = false;
  private resumeAt = 0;
  private cut = 0;
  private key: string | undefined;
  private paletteKey?: string;
  private lightSignature?: string;
  private revision = -1;
  private inputs?: { view: RenderView; volume: RenderVolume; materials: Float32Array };
  settings: RenderSettings = defaultSettings;
  environment: EnvironmentImage | null = null;
  gpu: PathGPU | null = null;
  error: Error | null = null;
  private request: CaptureRequest | undefined;
  private filterQueue = Promise.resolve();
  private filterJob: AbortController | undefined;
  private filterLifetime: AbortController | undefined;
  private model: ReturnType<typeof loadFilter> | undefined;
  private filterMessage: string | undefined;

  get view() {
    return this.inputs?.view;
  }
  get volume() {
    if (!this.inputs) throw new Error("Сцена ещё не подготовлена.");
    return this.inputs.volume;
  }
  get materials() {
    if (!this.inputs) throw new Error("Палитра ещё не подготовлена.");
    return this.inputs.materials;
  }

  constructor(
    canvas: HTMLCanvasElement,
    onProgress: (progress: RenderProgress) => void,
    onError: (error: Error) => void,
  ) {
    this.canvas = canvas;
    this.onProgress = onProgress;
    this.onError = onError;
    this.unbind = new AbortController();
    const options = { signal: this.unbind.signal };
    canvas.addEventListener(
      "webglcontextlost",
      (e) => {
        e.preventDefault();
        this.lost = true;
        this.gpu = null;
        this.fail(new Error("Контекст рендера потерян. Ожидаю восстановления WebGL."));
      },
      options,
    );
    canvas.addEventListener(
      "webglcontextrestored",
      () => {
        this.lost = false;
        this.sceneDirty = this.environmentDirty = true;
        this.restart();
      },
      options,
    );
  }

  draw(
    doc: RenderDocument,
    camera: RenderCamera,
    settings = doc.render,
    materials = doc.materials,
    originZ = 0,
    palette = doc.palette,
  ) {
    try {
      this.update(doc, camera, settings, materials, originZ, palette);
    } catch (error) {
      // Flattening an oversized world can fail before the first RAF.
      this.fail(error);
    }
  }

  update(
    doc: RenderDocument,
    camera: RenderCamera,
    settings: Partial<RenderSettings>,
    materials: Materials,
    originZ: number,
    palette = doc.palette,
  ) {
    const w = this.canvas.clientWidth,
      h = this.canvas.clientHeight;
    if (!w || !h || this.lost) return;
    const s = { ...defaultSettings, ...normalizeSettings(settings) };
    // The world adapter already translates the camera into the tracing
    // grid. The ground is anchored in world space, independent of its bounds.
    s.groundLevel -= originZ;
    const [width, height] = resolution(s, w, h);
    const view = viewParameters(camera, width, height, doc.size, s.projection, s);
    const key = pathKey(s, view, width, height);
    const volume = doc.visibleVolume;
    const changes = doc.revision === this.revision ? null : doc.changedChunks?.(this.revision);
    const inputGamma = s.colorProfile === "power" ? s.gamma : 0;
    const paletteKey = JSON.stringify([materials, [...palette], inputGamma]);
    const shadingChanged = paletteKey !== this.paletteKey;
    const rebuild =
      volume !== this.inputs?.volume ||
      isSurface(s.shape) !== isSurface(this.settings.shape) ||
      (doc.revision !== this.revision && changes?.size !== 0);
    this.active = true;
    if (this.gpu) this.canvas.classList.remove("rt-unavailable");
    this.revision = doc.revision;
    this.paletteKey = paletteKey;
    let table = this.inputs?.materials;
    if (shadingChanged || !table) {
      table = materialTable({ palette, materials }, inputGamma);
      const lights = emitterKey(table);
      if (!isSurface(s.shape) && lights !== this.lightSignature) this.sceneDirty = true;
      this.lightSignature = lights;
      this.tableDirty = true;
    }
    const repack = s.sparseVolume !== this.settings.sparseVolume && Math.max(...volume.size) <= 256;
    if (rebuild || repack) this.sceneDirty = true;
    this.inputs = { view, volume, materials: table };
    this.width = width;
    this.height = height;
    this.canvas.classList.toggle("rt-alpha", s.transparent);
    const changedDisplay = JSON.stringify(s) !== JSON.stringify(this.settings);
    this.settings = s;
    if (rebuild || shadingChanged || key !== this.key) {
      this.key = key;
      this.restart(true);
    } else if (changedDisplay) {
      this.refreshDisplay = true;
      this.schedule();
    } else if (!this.error && this.needsWork()) this.schedule();
  }

  get samples() {
    return this.pending || this.preview ? 0 : this.gpu?.samples || 0;
  }

  get goal() {
    return this.request?.samples ?? this.settings.samples;
  }

  needsWork() {
    return (
      this.pending ||
      this.preview ||
      this.refreshDisplay ||
      !!this.request ||
      (!this.paused && this.samples < this.goal)
    );
  }

  setEnvironment(image: EnvironmentImage | null) {
    this.environment = image;
    this.environmentDirty = true;
    this.restart();
  }

  restart(interactive = false) {
    this.abort();
    this.manualFilter = false;
    this.error = null;
    this.pending = true;
    this.preview = false;
    this.resumeAt = interactive ? performance.now() + 140 : 0;
    this.schedule();
  }

  // OIDN is a local session preference. Never infer consent to load it
  // from an imported project or put it on the geometry undo stack.
  get useOIDN() {
    return this.oidn && ["beauty", "clay"].includes(this.settings.pass);
  }

  // A manual denoise belongs to this view. A new trace or an export uses
  // the automatic preference again, independently of the selected filter.
  get displayCut() {
    return this.filterAuto || this.manualFilter ? this.cut : 1;
  }

  setFilterAuto(enabled: boolean) {
    if (enabled === this.filterAuto) return;
    this.filterAuto = enabled;
    this.manualFilter = false;
    if (!enabled && !this.request) this.cancelFilter();
    this.refreshDisplay = true;
    this.schedule();
  }

  compare(cut: number, manual = true) {
    this.cut = cut;
    this.manualFilter = manual;
    this.refreshDisplay = true;
    this.schedule();
  }

  async setOIDN(enabled: boolean) {
    if (!enabled) {
      if (this.oidn) this.disableOIDN();
      return;
    }
    if (!this.inputs || !["beauty", "clay"].includes(this.settings.pass))
      throw new Error("OIDN доступен для каналов «Полный рендер» и «Глина».");
    this.oidn = true;
    this.filterMessage = "";
    this.compare(0);
    this.progress();
    const loading = this.loadFilter(this.gpu);
    try {
      await loading;
    } catch (reason) {
      if (loading !== this.model) throw cancelled();
      this.disableOIDN(reason);
      throw reason;
    }
    if (loading !== this.model) throw cancelled();
  }

  loadFilter(gpu: PathGPU | null) {
    if (this.model) return this.model;
    const { signal } = (this.filterLifetime = new AbortController());
    this.model = (async () => {
      if (!navigator.gpu || gpu?.lowPrecision)
        throw new Error("Для OIDN нужны WebGPU и HDR в WebGL 2. Рендер доступен без OIDN.");
      try {
        const { loadFilter } = await import("./oidn.ts");
        signal.throwIfAborted();
        return await loadFilter(signal);
      } catch (cause) {
        signal.throwIfAborted();
        throw new Error(
          "Не удалось запустить OIDN. Проверьте поддержку WebGPU. Рендер доступен без OIDN.",
          { cause },
        );
      }
    })();
    return this.model;
  }

  disableOIDN(reason?: unknown) {
    this.abort(reason);
    this.manualFilter = false;
    this.releaseFilter();
    this.oidn = false;
    this.filterMessage = reason instanceof Error ? reason.message : undefined;
    this.refreshDisplay = true;
    this.progress();
    this.schedule();
  }

  releaseFilter() {
    this.filterLifetime?.abort();
    this.filterLifetime = undefined;
    this.gpu?.clearFilter();
    this.model?.then(
      (model) => model.dispose(),
      () => {},
    );
    this.model = undefined;
  }

  // The model owns one workspace shared across shots. A photo requested
  // during a pause must wait for any active preview job to settle.
  async filterFrame(gpu: PathGPU, signal: AbortSignal) {
    const run = async () => {
      signal.throwIfAborted();
      const model = await this.loadFilter(gpu);
      signal.throwIfAborted();
      try {
        await model.filter(gpu, signal);
      } catch (cause) {
        signal.throwIfAborted();
        throw new Error("Не удалось обработать кадр OIDN. Рендер доступен без OIDN.", { cause });
      }
    };
    const queued = this.filterQueue.then(run);
    this.filterQueue = queued.catch(() => {});
    return queued;
  }

  async finishImage(gpu: PathGPU) {
    const job = (this.filterJob = new AbortController());
    this.progress();
    try {
      await this.filterFrame(gpu, job.signal);
    } catch (reason) {
      if (job.signal.aborted) return;
      this.disableOIDN(reason);
      return;
    }
    if (job.signal.aborted) return;
    this.filterJob = undefined;
    this.refreshDisplay = true;
    this.schedule();
  }

  pause(paused: boolean) {
    this.paused = paused;
    this.progress();
    if (!paused || this.useOIDN) this.schedule();
  }

  progress() {
    this.onProgress({
      samples: this.samples,
      goal: this.goal,
      paused: this.paused && !this.request,
      width: this.width,
      height: this.height,
      preview: this.pending || this.preview,
      ...(this.gpu && { lowPrecision: this.gpu.lowPrecision }),
      capturing: Boolean(this.request),
      displayCut: this.displayCut,
      oidn: !this.useOIDN
        ? "off"
        : this.filterJob
          ? "working"
          : (this.filterAuto || this.manualFilter) && this.samples && this.gpu?.filtered
            ? "ready"
            : "pending",
      ...(this.filterMessage !== undefined && { filterMessage: this.filterMessage }),
    });
  }

  schedule() {
    if (!this.active || this.frame || this.lost || this.error) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      try {
        this.advance();
      } catch (error) {
        this.fail(error);
      }
    });
  }

  advance() {
    if (!this.inputs) return;
    const { view, volume, materials } = this.inputs;
    const gpu = (this.gpu ??= new PathGPU(this.canvas));
    this.canvas.classList.remove("rt-unavailable");
    if (gpu.busy) return this.schedule();

    if (this.environmentDirty) {
      gpu.environment(this.environment);
      this.environmentDirty = false;
    }
    if (this.sceneDirty) {
      const packed = packScene(volume, materials, this.settings, gpu.max3D);
      gpu.upload(packed, materials);
      this.sceneDirty = false;
    } else if (this.tableDirty) gpu.updateMaterials(materials);
    this.tableDirty = false;

    if (this.pending || this.preview) {
      const fast = !this.request && performance.now() < this.resumeAt;
      if (this.preview && fast) return this.schedule();
      const ratio = fast ? Math.min(1, Math.sqrt(68000 / (this.width * this.height))) : 1;
      this.preview = ratio < 1;
      this.pending = false;
      const [width, height] = [this.width, this.height].map((x) => Math.max(1, Math.round(x * ratio)));
      gpu.reset(this.settings, view, width, height, this.preview, {
        shutter: this.request?.shutter ?? 0,
        samples: this.goal,
      });
      this.progress();
    }
    const advance = !gpu.samples || ((!this.paused || this.request) && gpu.samples < this.goal);
    if (advance && this.filterJob) this.cancelFilter();
    let complete = advance && gpu.tile();
    // With a small target and a high sample count, one path per refresh would
    // turn 100,000 samples into a 28-minute wait even on a one-pixel image.
    // Keep the initial sample immediate and cap both paths and queued draws.
    if (complete && gpu.samples > 1 && !this.preview && this.goal > 4096) {
      const paths = Math.min(256, Math.floor(180000 / (gpu.width * gpu.height)));
      const until = Math.min(this.goal, gpu.samples + paths - 1);
      while (gpu.samples < until && complete) complete = gpu.tile();
    }
    if (complete || (this.refreshDisplay && gpu.samples)) {
      gpu.show(this.settings, this.displayCut);
      this.refreshDisplay = false;
      this.progress();
    }
    const finished = this.samples >= this.goal;
    if (
      this.useOIDN &&
      (this.request ? !this.request.raw : this.filterAuto || this.manualFilter) &&
      this.samples &&
      !gpu.filtered &&
      (finished || (this.paused && !this.request))
    ) {
      // Wait for the WebGL fence before reading the last complete sample.
      if (complete) {
        gpu.fence();
        this.schedule();
      } else if (!this.filterJob) void this.finishImage(gpu);
      return;
    }
    if (this.request && finished) {
      gpu.show(this.settings, this.request.raw ? 1 : 0);
      const current = this.request;
      this.finishRequest();
      this.progress();
      current.resolve(png(this.canvas));
      if (this.displayCut !== (current.raw ? 1 : 0)) this.refreshDisplay = true;
    }
    gpu.fence();
    if (this.needsWork() || !gpu.samples) this.schedule();
  }

  fail(reason: unknown) {
    const error = reason instanceof Error ? reason : new Error(String(reason));
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    // A restored context reuses the most recent camera and scene inputs.
    // Clearing a valid key here makes the first PNG request after restoration
    // discard the freshly accumulated image and start again from one sample.
    if (!this.lost) this.key = undefined;
    this.pending = true;
    this.preview = false;
    this.error = error;
    this.canvas.classList.add("rt-unavailable");
    this.abort(error);
    this.onError(error);
  }

  // The caller has already updated camera and document via draw(). Batch
  // rendering may ask for more samples than the interactive quality setting.
  capture({
    samples = this.settings.samples,
    signal,
    shutter = 0,
    raw = !this.filterAuto,
  }: CaptureOptions = {}): Promise<Blob> {
    if (this.error) return Promise.reject(this.error);
    if (!this.active || signal?.aborted) return Promise.reject(cancelled());
    if (this.request) return Promise.reject(new Error("Съёмка уже идёт."));
    if (!Number.isInteger(samples) || samples < 1 || samples > settingsSchema.samples[2])
      return Promise.reject(new RangeError("Число выборок должно быть от 1 до 100 000."));
    if (!Number.isFinite(shutter) || shutter < 0 || shutter > 2 * Math.PI)
      return Promise.reject(new RangeError("Угол затвора должен быть от 0 до полного оборота."));
    return new Promise<Blob>((resolve, reject: (reason: unknown) => void) => {
      const abort = () => {
        this.abort();
        this.progress();
        this.schedule();
      };
      if (shutter || this.samples > samples) {
        this.cancelFilter();
        this.pending = true;
      }
      this.request = { samples, resolve, reject, ...(signal && { signal }), abort, shutter, raw };
      signal?.addEventListener("abort", abort, { once: true });
      this.progress();
      this.schedule();
    });
  }

  async snapshot(filtered = false) {
    const raw = !filtered && this.displayCut === 1;
    if (!this.gpu || !this.samples || (this.useOIDN && !raw && !this.gpu.filtered))
      return this.capture({ samples: this.samples || 1, raw });
    this.gpu.show(this.settings, raw ? 1 : 0);
    const blob = png(this.canvas);
    if (this.displayCut !== (raw ? 1 : 0)) {
      this.refreshDisplay = true;
      this.schedule();
    }
    return blob;
  }

  finishRequest() {
    this.request?.signal?.removeEventListener("abort", this.request.abort);
    if (this.request?.shutter) this.pending = true;
    this.request = undefined;
  }

  cancelFilter() {
    this.filterJob?.abort();
    this.filterJob = undefined;
  }

  abort(reason: unknown = cancelled()) {
    this.cancelFilter();
    if (this.request) {
      this.request.reject(reason);
      this.finishRequest();
    }
  }

  stop() {
    this.active = false;
    this.abort();
    this.releaseFilter();
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.key = undefined;
  }

  dispose() {
    this.stop();
    this.unbind.abort();
    this.gpu?.dispose();
    this.gpu = null;
  }
}
