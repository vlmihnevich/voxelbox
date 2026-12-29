import type { Point } from "../model/volume.ts";
import type { GLQueries } from "../webgl-queries.ts";
import type { AxisFlags } from "./brushes.ts";
import { constrain, randomCell, type FilterData } from "./filters.ts";

export interface ShaderArgument {
  label: string;
  value: number;
  step: number | "any";
  variable?: string | null;
  min?: number;
  max?: number;
}
export interface ShaderOptions {
  action: "shader";
  color: number;
  code: string;
  args?: number[];
  iterations?: number;
  seed?: number;
  mirror?: AxisFlags;
  axes?: AxisFlags;
  origin?: Point;
  frame?: number;
  frameCount?: number;
  palette?: Uint32Array;
  indices?: number[];
}

const vertex = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(2.0 * p - 1.0, 0.0, 1.0);
}`;

// Interpret only flat, quoted metadata. The source is compiled as GLSL by
// WebGL in a dedicated worker. No user-provided JavaScript is evaluated.
export function shaderArguments(source: string) {
  const result: ShaderArgument[] = [];
  for (const match of source.matchAll(/^\s*\/\/\s*arg\s*:\s*\{([^}\n]*)\}/gim)) {
    if (result.length >= 16) break;
    const fields = new Map(
      Array.from(match[1].matchAll(/(\w+)\s*=\s*['"]([^'"]*)['"]/g), (m) => [m[1], m[2]] as const),
    );
    const variable = fields.get("var");
    const range = fields.get("range")?.trim().split(/\s+/).map(Number);
    const arg: ShaderArgument = {
      label: fields.get("name") || "iArgs[" + result.length + "]",
      value: Number(fields.get("value")) || 0,
      step: Number(fields.get("step")) > 0 ? Number(fields.get("step")) : "any",
      variable: variable && /^[a-zA-Z_]\w*$/.test(variable) ? variable : null,
    };
    if (range?.length === 2 && range.every(Number.isFinite) && range[0] <= range[1])
      [arg.min, arg.max] = range;
    result.push(arg);
  }
  return result;
}

function fragment(source: string) {
  const aliases = shaderArguments(source)
    .map(({ variable }, i) => (variable ? "#define " + variable + " (iArgs[" + i + "])" : ""))
    .join("\n");
  return `#version 300 es
precision highp float;
precision highp int;
uniform highp usampler3D vbSource;
uniform highp sampler2D vbPalette;
uniform int vbBase, vbWidth;
uniform int i_num_color_sels;
uniform vec3 iVolumeSize, iMirror, iAxis, iOrigin;
uniform float iColorIndex, iIter, iArgs[16], iFrame, iNumFrames;
uniform vec4 iRand;
#define i_volume_size iVolumeSize
#define i_origin iOrigin
#define i_color_index iColorIndex
#define i_mirror iMirror
#define i_axis iAxis
#define i_iter iIter
#define i_args iArgs
#define i_frame iFrame
#define i_num_frames iNumFrames
#define i_rand iRand
out vec4 vbResult;
float color_sel(float k) {
  if (k < 0.0 || k >= float(i_num_color_sels)) return 0.0;
  return round(texelFetch(vbPalette, ivec2(int(k), 0), 0).a * 255.0);
}
vec4 palette(float k) {
  if (k < 0.0 || k >= 256.0) return vec4(0.0);
  return vec4(texelFetch(vbPalette, ivec2(int(k), 0), 0).rgb, 1.0);
}
float voxel(vec3 p) {
  if (any(lessThan(p, vec3(0.0))) || any(greaterThanEqual(p, iVolumeSize))) return 0.0;
  return float(texelFetch(vbSource, ivec3(p), 0).r);
}
${aliases}
#line 1
${source}
void main() {
  int i = vbBase + int(gl_FragCoord.x) + vbWidth * int(gl_FragCoord.y);
  ivec3 dims = ivec3(iVolumeSize);
  int row = i / dims.x;
  ivec3 coord = ivec3(i % dims.x, row % dims.y, row / dims.y);
  if (coord.z >= dims.z) discard;
  float value = map(vec3(coord) + 0.5);
  if (isnan(value) || isinf(value)) value = voxel(vec3(coord));
  vbResult = vec4(round(clamp(value, 0.0, 255.0)) / 255.0, 0.0, 0.0, 1.0);
}`;
}

function compile(gl: WebGL2RenderingContext, source: string) {
  const status: GLQueries = gl;
  const program = gl.createProgram();
  if (!program) throw Error("Не удалось создать программу WebGL.");
  for (const [type, code] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment(source)],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) throw Error("Не удалось создать шейдер WebGL.");
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    if (status.getShaderParameter(shader, gl.COMPILE_STATUS) !== true)
      throw new Error("GLSL · " + gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (status.getProgramParameter(program, gl.LINK_STATUS) !== true)
    throw new Error("GLSL · " + gl.getProgramInfoLog(program));
  gl.useProgram(program);
  return (name: string) => gl.getUniformLocation(program, name);
}

export function runShader({ source, size, mask }: FilterData, options: ShaderOptions) {
  const { code, args = [], seed = 1, iterations = 1, color, mirror = [0, 0, 0] } = options;
  if (
    !code?.trim() ||
    code.length > 65536 ||
    !Number.isInteger(iterations) ||
    iterations < 1 ||
    iterations > 64 ||
    args.length > 16 ||
    !args.every(Number.isFinite)
  )
    throw new Error("Проверьте текст шейдера, параметры и количество повторов.");
  if (typeof OffscreenCanvas === "undefined")
    throw new Error("В этом браузере недоступен OffscreenCanvas.");
  // Keep readback bounded to a 1024² tile, even for a 256³ volume.
  const width = Math.min(1024, source.length);
  const height = Math.min(1024, Math.ceil(source.length / width));
  const gl = new OffscreenCanvas(width, height).getContext("webgl2", {
    antialias: false,
    depth: false,
    stencil: false,
    alpha: false,
  });
  if (!gl) throw new Error("Для воксельного шейдера нужен WebGL 2 в рабочем потоке.");
  const location = compile(gl, code);
  gl.disable(gl.DITHER);
  gl.uniform3fv(location("iVolumeSize"), [...size]);
  gl.uniform3fv(location("iOrigin"), [...(options.origin ?? [0, 0, 0])]);
  gl.uniform3fv(location("iMirror"), mirror.map(Number));
  gl.uniform3fv(location("iAxis"), (options.axes ?? [0, 0, 0]).map(Number));
  gl.uniform1f(location("iColorIndex"), color);
  gl.uniform1f(location("iFrame"), options.frame ?? 0);
  gl.uniform1f(location("iNumFrames"), options.frameCount ?? 1);
  gl.uniform1fv(
    location("iArgs[0]"),
    Array.from({ length: 16 }, (_, i) => args[i] ?? 0),
  );
  const colors = new Uint8Array(256 * 4),
    indices = options.indices ?? [color];
  for (let i = 0; i < 256; i++) {
    const rgb = options.palette?.[i] ?? 0;
    colors.set([rgb >> 16, (rgb >> 8) & 255, rgb & 255, indices[i] ?? 0], 4 * i);
  }
  gl.uniform1i(location("i_num_color_sels"), indices.length);
  gl.uniform1i(location("vbPalette"), 1);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, colors);
  gl.activeTexture(gl.TEXTURE0);
  gl.uniform1i(location("vbWidth"), width);
  gl.uniform1i(location("vbSource"), 0);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.bindTexture(gl.TEXTURE_3D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texStorage3D(gl.TEXTURE_3D, 1, gl.R8UI, ...size);
  const bytes = new Uint8Array(width * height * 4);
  let input = source;
  for (let pass = 0; pass < iterations; pass++) {
    const result = new Uint8Array(source.length);
    gl.texSubImage3D(gl.TEXTURE_3D, 0, 0, 0, 0, ...size, gl.RED_INTEGER, gl.UNSIGNED_BYTE, input);
    gl.uniform1f(location("iIter"), pass);
    gl.uniform4fv(
      location("iRand"),
      [0, 1, 2, 3].map((n) => randomCell(n, pass, 0, seed)),
    );
    for (let base = 0; base < source.length; base += width * height) {
      const count = Math.min(source.length - base, width * height);
      const rows = Math.ceil(count / width);
      gl.uniform1i(location("vbBase"), base);
      gl.viewport(0, 0, width, rows);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.readPixels(0, 0, width, rows, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
      if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR)
        throw new Error("Ошибка WebGL при обработке объёма.");
      for (let i = 0; i < count; i++) result[base + i] = bytes[i * 4];
    }
    input = constrain(result, source, mask);
  }
  return input;
}
