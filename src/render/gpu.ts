import type { EnvironmentImage } from "./environment.ts";
import type { GLQueries } from "../webgl-queries.ts";
import type { Ray } from "../model/raycast.ts";
import type { Vec3 } from "../model/volume.ts";
import { vertex, trace, display, probe } from "./shaders.ts";
import { linearRGB, focusDepth, type RenderView, type PackedScene } from "./scene.ts";
import { settingsSchema, usesEnvironment, type RenderSettings } from "../model/materials.ts";

type GL = WebGL2RenderingContext;
type Program = ReturnType<typeof program>;
type Tile = { size?: [number, number]; origin?: [number, number]; shutter?: number; samples?: number };
type UniformValue = number | boolean | readonly number[];
type Setter = (value: UniformValue) => void;

// Resolve WebGL's active uniforms once when linking. Optimized-out inputs
// have no setter. Every vector uses a matching GLSL width.
function uniformSetter(gl: GL, type: number, loc: WebGLUniformLocation | null): Setter {
  switch (type) {
    case gl.FLOAT:
      return (value) => gl.uniform1f(loc, Number(value));
    case gl.INT:
    case gl.BOOL:
    case gl.SAMPLER_2D:
    case gl.UNSIGNED_INT_SAMPLER_3D:
      return (value) => gl.uniform1i(loc, Number(value));
    case gl.FLOAT_VEC2:
      return (value) => gl.uniform2fv(loc, vector(value));
    case gl.FLOAT_VEC3:
      return (value) => gl.uniform3fv(loc, vector(value));
    case gl.FLOAT_VEC4:
      return (value) => gl.uniform4fv(loc, vector(value));
    default:
      throw new Error("Неизвестный тип параметра WebGL: " + type);
  }
}
function vector(value: UniformValue) {
  if (typeof value !== "object") throw new Error("Параметр шейдера должен быть вектором.");
  return value;
}

export function program(gl: GL, source: string) {
  const queries: GLQueries = gl;
  const p = gl.createProgram();
  const shaders: WebGLShader[] = [];
  try {
    for (const [type, code] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, source],
    ] as const) {
      const shader = gl.createShader(type);
      if (!shader) throw new Error("Не удалось создать шейдер WebGL.");
      shaders.push(shader);
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      gl.attachShader(p, shader);
    }
    gl.linkProgram(p);
    if (queries.getProgramParameter(p, gl.LINK_STATUS) !== true) {
      const errors = shaders.map((s) => gl.getShaderInfoLog(s)).join(" ");
      throw new Error(errors || gl.getProgramInfoLog(p) || "Не удалось скомпоновать шейдеры.");
    }
  } catch (error) {
    gl.deleteProgram(p);
    throw error;
  } finally {
    for (const s of shaders) gl.deleteShader(s);
  }
  const uniforms = new Map<string, Setter>();
  const count = Number(queries.getProgramParameter(p, gl.ACTIVE_UNIFORMS));
  for (let i = 0; i < count; i++) {
    const info = gl.getActiveUniform(p, i);
    if (!info) continue;
    const { name, type } = info;
    uniforms.set(name, uniformSetter(gl, type, gl.getUniformLocation(p, name)));
  }
  function use<T extends Record<keyof T, UniformValue>>(values: T) {
    gl.useProgram(p);
    for (const key in values) uniforms.get(key)?.(values[key]);
  }
  use.dispose = () => gl.deleteProgram(p);
  return use;
}

export function texture(gl: GL, unit: number, target: number, filter: number = gl.NEAREST) {
  const tex = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(target, tex);
  gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, filter);
  gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(target, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(target, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return tex;
}

const angle = (degrees: number) => (degrees * Math.PI) / 180;
const choice = (s: RenderSettings, key: "shape" | "pass" | "sky" | "projection" | "tone") => {
  const values: readonly string[] = settingsSchema[key][1];
  return values.indexOf(s[key]);
};

function rayParameters(
  s: RenderSettings,
  view: RenderView,
  width: number,
  height: number,
  preview: boolean,
  tile: Tile,
  hasEnvironment: boolean,
  lightCount: number,
) {
  const color = (value: number) => linearRGB(value, s.colorProfile === "power" ? s.gamma : 0);
  const ibl = usesEnvironment(s, hasEnvironment);
  const yaw = angle(s.sunYaw),
    pitch = angle(s.sunPitch);
  const framing = { imageSize: tile.size ?? [width, height], tileOrigin: tile.origin ?? [0, 0] };
  return {
    ...framing,
    shutter: tile.shutter ?? 0,
    shutterSamples: tile.samples ?? 1,
    ...view,
    distanceToTarget: view.distance,
    antiAlias: s.antiAlias,
    passType: choice(s, "pass"),
    globalIllumination: s.globalIllumination,
    misReflect: s.misReflect,
    misScatter: s.misScatter,
    pixelated: s.pixelated,
    bounces: preview ? Math.min(3, s.bounces) : s.bounces,
    diffuseDepth: s.diffuseDepth,
    scatterDepth: s.scatterDepth,
    specularDepth: s.specularDepth,
    clampEnergy: s.clamp,
    shape: choice(s, "shape"),
    cellSize: s.cellSize,
    voxelScale: [s.scaleX, s.scaleY, s.scaleZ],
    gridGroundOnly: s.gridGroundOnly,
    groundFade: s.groundFade,
    lightCount: s.shape === "cube" && s.cellSize === 1 ? lightCount : 0,
    edgeWidth: s.edges ? s.edgeWidth : 0,
    edgeColor: color(s.edgeColor),
    gridWidth: s.grid ? s.gridWidth : 0,
    gridColor: color(s.gridColor),
    spacing: s.gridSpacing,
    ground: s.ground,
    floorZ: s.groundLevel - 0.005,
    floorColor: color(s.groundColor),
    floorGloss: s.groundGloss,
    floorRoughness: s.groundRoughness,
    sunDir: [Math.cos(yaw) * Math.cos(pitch), Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch)],
    solar: color(s.sunColor).map((x) => (s.sun ? s.sunPower * x : 0)),
    sunRadius: angle(s.sunSize),
    shadows: s.shadows,
    sunDisk: s.sunDisk,
    translucentShadows: s.translucentShadows,
    skyMode: ibl ? 3 : choice(s, "sky"),
    rotation: angle(s.environmentRotation),
    skyColor: color(s.skyColor),
    horizon: color(s.horizon),
    skyPower: ibl ? s.environmentPower : s.skyPower,
    atmosphere: [s.rayleigh, s.mie, s.ozone, s.haze],
    rayleighColor: color(s.rayleighColor),
    mieColor: color(s.mieColor),
    ozoneColor: color(s.ozoneColor),
    transparent: s.transparent,
    flatBackground: s.background === "color",
    backgroundColor: color(s.backgroundColor),
    fog: s.fog,
    fogColor: color(s.fogColor),
    fogPhase: s.fogPhase,
    projection: s.projection === "vox" ? 0 : choice(s, "projection"),
    aperture: s.aperture,
    blades: s.blades,
    bladeAngle: angle(s.bladeAngle),
    focusDepth: focusDepth(s, view),
  };
}

// This context is private to the Render canvas. Texture units 1..5 hold
// immutable scene inputs, unit 0 is exclusively the previous running mean.
export class PathGPU {
  readonly canvas;
  readonly gl;
  readonly max3D: number;
  readonly lowPrecision;
  readonly cubes;
  readonly display;
  readonly targets;
  readonly inputs;
  readonly guide;
  readonly units;
  private trace: Program;
  private iso?: Program;
  private surfaceQuery?: Program;
  private shapeQuery?: Program;
  private pickFbo?: WebGLFramebuffer;
  private pickTexture?: WebGLTexture;
  private sync: WebGLSync | null = null;
  surfaceGuides?: Program;
  cubeGuides?: Program;
  grid?: {
    paged: boolean;
    gridSize: readonly number[];
    scaleOrigin: number[];
    regionGrid: readonly number[];
  };
  rayParameters?: ReturnType<typeof rayParameters>;
  filtered: WebGLTexture | null = null;
  private lightCount = 0;
  private row = 0;
  private rowsPerTile = 0;
  private hasEnvironment = false;
  marching = false;
  samples = 0;
  width = 0;
  height = 0;
  constructor(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: false,
      preserveDrawingBuffer: false,
    });
    if (!gl) throw new Error("Для рендера требуется WebGL 2");
    this.canvas = canvas;
    this.gl = gl;
    const limits: GLQueries = gl;
    this.max3D = Number(limits.getParameter(gl.MAX_3D_TEXTURE_SIZE));
    this.lowPrecision = !gl.getExtension("EXT_color_buffer_float");
    gl.disable(gl.DITHER);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    this.trace = this.cubes = program(gl, trace);
    this.display = program(gl, display);
    this.targets = [0, 1].map(() => ({
      texture: texture(gl, 0, gl.TEXTURE_2D),
      fbo: gl.createFramebuffer(),
    }));
    this.inputs = [
      texture(gl, 1, gl.TEXTURE_3D),
      texture(gl, 2, gl.TEXTURE_3D),
      texture(gl, 3, gl.TEXTURE_2D),
      texture(gl, 4, gl.TEXTURE_2D),
      texture(gl, 5, gl.TEXTURE_2D, gl.LINEAR),
    ];
    this.guide = texture(gl, 6, gl.TEXTURE_2D);
    this.environment(null);
    this.units = {
      previous: 0,
      voxels: 1,
      occupied: 2,
      palette: 3,
      lights: 4,
      environment: 5,
      guideTexture: 6,
      lowPrecision: this.lowPrecision,
    };
    this.trace(this.units);
    this.display(this.units);
  }

  environment(image: EnvironmentImage | null) {
    const gl = this.gl;
    const limits: GLQueries = gl;
    if (image && Math.max(image.width, image.height) > Number(limits.getParameter(gl.MAX_TEXTURE_SIZE)))
      throw new Error("Размер панорамы превышает предел текстуры видеокарты.");
    gl.activeTexture(gl.TEXTURE5);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA16F,
      image?.width || 1,
      image?.height || 1,
      0,
      gl.RGBA,
      gl.HALF_FLOAT,
      image?.data || null,
    );
    this.hasEnvironment = Boolean(image);
  }

  upload(scene: PackedScene, materials: Float32Array) {
    const gl = this.gl;
    const tableSize = scene.tableSize ?? scene.coarse;
    if (Math.max(...scene.atlasSize, ...tableSize) > this.max3D)
      throw new Error(
        "Атлас или таблица адресов превышает предел 3D-текстуры видеокарты (" + this.max3D + ").",
      );
    this.trace = scene.marching
      ? (this.iso ??= program(gl, trace.replace("#version 300 es", "#version 300 es\n#define MC")))
      : this.cubes;
    const scaleOrigin = scene.size.map((n, i) => (i === 2 ? 0 : (n - Number(!!scene.marching)) * 0.5));
    this.marching = !!scene.marching;
    this.grid = {
      paged: scene.paged,
      gridSize: scene.size,
      scaleOrigin,
      regionGrid: scene.roots ?? [0, 0, 0],
    };
    this.trace({ ...this.units, ...this.grid, resolution: [this.width || 1, this.height || 1] });
    for (const [unit, size, data] of [
      [1, scene.atlasSize, scene.cells],
      [2, tableSize, scene.blocks],
    ] as const) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      const wide = data instanceof Uint32Array;
      const two = scene.marching && unit === 1;
      gl.texImage3D(
        gl.TEXTURE_3D,
        0,
        wide ? gl.R32UI : two ? gl.RG8UI : gl.R8UI,
        ...size,
        0,
        two ? gl.RG_INTEGER : gl.RED_INTEGER,
        wide ? gl.UNSIGNED_INT : gl.UNSIGNED_BYTE,
        data,
      );
    }
    this.updateMaterials(materials);
    gl.activeTexture(gl.TEXTURE4);
    const columns = scene.marching ? 16 : 256;
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA32F,
      columns,
      scene.lights.length / (4 * columns),
      0,
      gl.RGBA,
      gl.FLOAT,
      scene.lights,
    );
    if (gl.getError() !== gl.NO_ERROR)
      throw new Error(
        "Не удалось загрузить текстуры сцены. Уменьшите её размер или скройте часть объектов.",
      );
    this.lightCount = scene.lightCount;
  }

  updateMaterials(materials: Float32Array) {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE3);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 256, 4, 0, gl.RGBA, gl.FLOAT, materials);
  }

  pick(ray: Ray, s: RenderSettings) {
    if (!this.grid) return null;
    const gl = this.gl;
    if (!this.pickFbo) {
      this.pickTexture = texture(gl, 7, gl.TEXTURE_2D);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32UI, 1, 1);
      this.pickFbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.pickFbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.pickTexture, 0);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.pickFbo);
    gl.viewport(0, 0, 1, 1);
    try {
      const query = this.marching
        ? (this.surfaceQuery ??= program(
            gl,
            probe.replace("#version 300 es", "#version 300 es\n#define MC"),
          ))
        : (this.shapeQuery ??= program(gl, probe));
      query({
        ...this.units,
        ...this.grid,
        probeOrigin: ray.origin,
        probeDirection: ray.direction,
        shape: choice(s, "shape"),
        cellSize: s.cellSize,
        voxelScale: [s.scaleX, s.scaleY, s.scaleZ],
        ground: s.ground,
        floorZ: s.groundLevel - 0.005,
      });
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      const result = new Uint32Array(4);
      gl.readPixels(0, 0, 1, 1, gl.RGBA_INTEGER, gl.UNSIGNED_INT, result);
      const index = result[2] >>> 16;
      if (!index) return null;
      const cell: Vec3 = [result[0], result[1], result[2] & 65535];
      return { cell, index, t: new Float32Array(result.buffer)[3] };
    } finally {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, this.width, this.height);
    }
  }

  resize(width: number, height: number) {
    if (width === this.width && height === this.height) return;
    const gl = this.gl;
    gl.viewport(0, 0, width, height);
    gl.activeTexture(gl.TEXTURE6);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.activeTexture(gl.TEXTURE0);
    for (const target of this.targets) {
      gl.bindTexture(gl.TEXTURE_2D, target.texture);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        this.lowPrecision ? gl.RGBA8 : gl.RGBA32F,
        width,
        height,
        0,
        gl.RGBA,
        this.lowPrecision ? gl.UNSIGNED_BYTE : gl.FLOAT,
        null,
      );
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, target.texture, 0);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, this.guide, 0);
      gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
        throw new Error("Недостаточно видеопамяти. Уменьшите размер кадра.");
    }
    this.width = width;
    this.height = height;
    this.trace({ resolution: [width, height] });
    this.display({ resolution: [width, height] });
  }

  reset(
    s: RenderSettings,
    view: RenderView,
    width: number,
    height: number,
    preview: boolean,
    tile: Tile = {},
  ) {
    this.clearFilter();
    this.resize(width, height);
    this.samples = this.row = 0;
    this.rayParameters = rayParameters(
      s,
      view,
      width,
      height,
      preview,
      tile,
      this.hasEnvironment,
      this.lightCount,
    );
    const { imageSize, tileOrigin } = this.rayParameters;
    this.display({ imageSize, tileOrigin });
    this.trace(this.rayParameters);
    // Limit the amount of work queued before the next opportunity to cancel.
    this.rowsPerTile = Math.max(1, Math.floor(524288 / width));
  }

  clearFilter() {
    if (this.filtered) this.gl.deleteTexture(this.filtered);
    this.filtered = null;
  }

  tile() {
    if (this.filtered) this.clearFilter();
    const gl = this.gl;
    const [old, next] = this.targets;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, old.texture);
    gl.bindFramebuffer(gl.FRAMEBUFFER, next.fbo);
    this.trace({ iteration: this.samples });
    const rows = Math.min(this.rowsPerTile, this.height - this.row);
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(0, this.row, this.width, rows);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.SCISSOR_TEST);
    this.row += rows;
    if (this.row < this.height) return false;
    this.row = 0;
    this.targets.reverse();
    this.samples++;
    return true;
  }

  show(s: RenderSettings, compareCut = 0) {
    const gl = this.gl;
    // Keep the previous image visible until a whole replacement is ready.
    if (this.canvas.width !== this.width) this.canvas.width = this.width;
    if (this.canvas.height !== this.height) this.canvas.height = this.height;
    gl.viewport(0, 0, this.width, this.height);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.targets[0].texture);
    this.display({
      compareCut,
      filtered: Boolean(this.filtered),
      filteredTexture: this.filtered ? 8 : 0,
      tone: choice(s, "tone"),
      iteration: this.samples,
      passType: choice(s, "pass"),
      exposure: s.exposure,
      gamma: s.gamma,
      albedoGamma: s.colorProfile === "power" ? s.gamma : 2.2,
      saturation: s.saturation,
      contrast: s.contrast,
      vignette: s.vignette,
      denoise: s.denoise,
      bloom: s.bloomEnabled ? s.bloom : 0,
      threshold: s.threshold,
      radius: s.radius,
      bloomAspect: s.bloomAspect,
      guided: s.guided,
    });
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  fence() {
    const gl = this.gl;
    if (this.sync) gl.deleteSync(this.sync);
    this.sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
  }

  get busy() {
    const gl = this.gl;
    if (!this.sync) return false;
    if (gl.clientWaitSync(this.sync, 0, 0) === gl.TIMEOUT_EXPIRED) return true;
    gl.deleteSync(this.sync);
    this.sync = null;
    return false;
  }

  dispose() {
    const gl = this.gl;
    this.clearFilter();
    this.cubes.dispose();
    this.iso?.dispose();
    this.surfaceQuery?.dispose();
    this.surfaceGuides?.dispose();
    this.cubeGuides?.dispose();
    this.shapeQuery?.dispose();
    if (this.pickFbo) {
      gl.deleteFramebuffer(this.pickFbo);
      if (this.pickTexture) gl.deleteTexture(this.pickTexture);
    }
    this.display.dispose();
    if (this.sync) gl.deleteSync(this.sync);
    for (const { fbo, texture } of this.targets) {
      gl.deleteFramebuffer(fbo);
      gl.deleteTexture(texture);
    }
    for (const texture of this.inputs) gl.deleteTexture(texture);
    gl.deleteTexture(this.guide);
  }
}
