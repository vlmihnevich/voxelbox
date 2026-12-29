import { loadDenoiser, type Denoiser } from "oidn-webgpu";
import { program, texture, type PathGPU } from "./gpu.ts";
import { primary } from "./shaders.ts";

// Only loaded after the artist selects OIDN. The WebGL context still owns
// the original running mean and the complete display transform.

// Reuse actual camera samples, including lens jitter and shutter motion.
// The WebGPU model takes linear albedo and normals mapped to [0, 1].
const surfaces =
  primary +
  /* glsl */ `
void main() {
  vec3 albedo = vec3(0.), normal = vec3(0.);
  int count = min(4,iteration);
  for (int i=0; i<count; ++i) {
    vec3 o,d;
    int path = int((float(i)+.5)*float(iteration)/float(count));
    if (!primaryRay(path,o,d)) continue;
    Hit hit = march(o,d,0,INF);
    if (hit.t>=INF || (transparent && hit.id<0)) continue;
    vec3 color = surfaceColor(material(hit.id).color,hit,o+d*hit.t);
    albedo += passType==1 ? vec3(.7) : color;
    normal += hit.n;
  }
  pixel = vec4(albedo/float(count),1.);
  guide = vec4(normal*(.5/float(count))+.5,1.);
}
`;

function inputs(gpu: PathGPU, x: number, y: number, width: number, height: number) {
  const { gl, rayParameters, marching, samples } = gpu;
  if (!rayParameters || !gpu.grid) throw new Error("Кадр для фильтра ещё не подготовлен.");
  const name = marching ? "surfaceGuides" : "cubeGuides";
  const source = marching
    ? surfaces.replace("#version 300 es", "#version 300 es\n#define MC")
    : surfaces;
  const draw = (gpu[name] ??= program(gl, source));
  const fbo = gl.createFramebuffer();
  const buffers = [gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1];
  const targets: WebGLTexture[] = [];
  try {
    // Read the completed target only. Its sibling can contain a partially
    // traced sample when the user pauses in the middle of a large frame.
    gl.bindFramebuffer(gl.FRAMEBUFFER, gpu.targets[0].fbo);
    const data = new Float32Array(4 * width * height);
    gl.readPixels(x, y, width, height, gl.RGBA, gl.FLOAT, data);
    for (let i = 3; i < data.length; i += 4) {
      const a = data[i];
      if (a > 0 && a < 1) {
        data[i - 3] /= a;
        data[i - 2] /= a;
        data[i - 1] /= a;
      }
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    for (const attachment of buffers) {
      const tex = texture(gl, 9, gl.TEXTURE_2D);
      targets.push(tex);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, width, height);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, attachment, gl.TEXTURE_2D, tex, 0);
    }
    gl.drawBuffers(buffers);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
      throw new Error("Не хватает видеопамяти для карт поверхностей.");
    gl.viewport(0, 0, width, height);
    const [tx, ty] = rayParameters.tileOrigin;
    draw({
      ...gpu.units,
      ...gpu.grid,
      ...rayParameters,
      iteration: samples,
      tileOrigin: [tx + x, ty + y],
    });
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const [albedo, normal] = buffers.map((attachment) => {
      const image = new ImageData(width, height);
      gl.readBuffer(attachment);
      gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, image.data);
      return image;
    });
    if (gl.getError() !== gl.NO_ERROR || gl.isContextLost())
      throw new Error("Не удалось прочитать данные WebGL.");
    return { color: { data, width, height }, albedo, normal };
  } finally {
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, gpu.width, gpu.height);
    gl.deleteFramebuffer(fbo);
    for (const tex of targets) gl.deleteTexture(tex);
  }
}

// Bound CPU staging memory, even at 8 MP. Keep the pooling grid aligned
// (16 px), a full receptive-field radius and a common HDR scale across tiles.
async function filter(model: Denoiser, gpu: PathGPU, signal: AbortSignal) {
  const { gl, width, height } = gpu;
  const step = 768,
    border = 96;
  const output = texture(gl, 8, gl.TEXTURE_2D);
  try {
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, width, height);
    for (let y = 0; y < height; y += step) {
      for (let x = 0; x < width; x += step) {
        signal.throwIfAborted();
        const left = Math.min(x, border),
          bottom = Math.min(y, border);
        const w = Math.min(step, width - x),
          h = Math.min(step, height - y);
        const tw = left + Math.min(w + border, width - x);
        const th = bottom + Math.min(h + border, height - y);
        const tile = inputs(gpu, x - left, y - bottom, tw, th);
        const result = await model.denoise(tile, { signal, inputScale: 1 });
        signal.throwIfAborted();
        gl.activeTexture(gl.TEXTURE8);
        gl.bindTexture(gl.TEXTURE_2D, output);
        gl.pixelStorei(gl.UNPACK_ROW_LENGTH, tw);
        try {
          gl.texSubImage2D(
            gl.TEXTURE_2D,
            0,
            x,
            y,
            w,
            h,
            gl.RGBA,
            gl.FLOAT,
            result.output.data,
            4 * (bottom * tw + left),
          );
        } finally {
          gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
        }
        if (gl.getError() !== gl.NO_ERROR || gl.isContextLost())
          throw new Error("Не удалось записать результат OIDN.");
      }
    }
    gpu.filtered = output;
  } catch (reason) {
    gl.deleteTexture(output);
    throw reason;
  }
}

export async function loadFilter(signal: AbortSignal) {
  const weights = await fetch(new URL("./rt_hdr_alb_nrm.tza", import.meta.url), { signal });
  if (!weights.ok) throw new Error("Не удалось прочитать локальные веса OIDN.");
  const bytes = await weights.arrayBuffer();
  signal?.throwIfAborted();
  const model = await loadDenoiser(bytes, { hdr: true });
  return {
    filter: (gpu: PathGPU, signal: AbortSignal) => filter(model, gpu, signal),
    dispose: () => model.dispose(),
  };
}
