import type { Progressive } from "./progressive.ts";
import { Zlib } from "three/examples/jsm/libs/fflate.module.js";
import { PathGPU } from "./gpu.ts";
import { packScene, viewParameters, type RenderCamera } from "./scene.ts";

const crc = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let v = i;
  for (let j = 0; j < 8; j++) v = (v >>> 1) ^ (v & 1 ? 0xedb88320 : 0);
  crc[i] = v;
}

function chunk(type: "IHDR" | "IDAT" | "IEND", data: Uint8Array) {
  const bytes = new Uint8Array(data.length + 12);
  const view = new DataView(bytes.buffer);
  view.setUint32(0, data.length);
  bytes.set(new TextEncoder().encode(type), 4);
  bytes.set(data, 8);
  let sum = 0xffffffff;
  for (let i = 4; i < data.length + 8; i++) sum = crc[(sum ^ bytes[i]) & 255] ^ (sum >>> 8);
  view.setUint32(data.length + 8, ~sum);
  return bytes;
}

// Feed complete bands in PNG scanline order. No full-resolution canvas or
// uncompressed full-frame allocation is needed, even for a 12000² photo.
export function pngStream(width: number, height: number) {
  const header = new Uint8Array(13);
  const view = new DataView(header.buffer);
  view.setUint32(0, width);
  view.setUint32(4, height);
  header.set([8, 6], 8);
  const parts = [Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10), chunk("IHDR", header)];
  const zlib = new Zlib({ level: 3 }, (bytes) => {
    if (bytes.length) parts.push(chunk("IDAT", bytes));
  });
  let rows = 0;
  return {
    write(band: Uint8Array) {
      const stride = 4 * width + 1;
      rows += band.length / stride;
      if (!Number.isInteger(rows) || rows > height) throw new Error("Неверное число строк PNG.");
      // Horizontal differencing reduces file size on gradients and flat areas.
      for (let i = 0; i < band.length; i += stride) {
        for (let j = i + stride - 1; j > i + 4; j--) band[j] -= band[j - 4];
        band[i] = 1;
      }
      zlib.push(band, rows === height);
    },
    finish() {
      if (rows !== height) throw new Error("Не все строки PNG готовы.");
      return new Blob([...parts, chunk("IEND", new Uint8Array())], { type: "image/png" });
    },
  };
}

const nextFrame = () => new Promise<number>((resolve) => requestAnimationFrame(resolve));

export async function photo(
  engine: Progressive,
  camera: RenderCamera,
  signal: AbortSignal,
  progress: (value: number, filtering?: boolean) => void,
) {
  const settings = { ...engine.settings };
  if (engine.filterAuto === false) settings.denoise = 0;
  const { width, height, samples } = settings;
  const view = viewParameters(camera, width, height, engine.volume.size, settings.projection, settings);
  const canvas = document.createElement("canvas");
  const gpu = new PathGPU(canvas);
  const png = pngStream(width, height);
  const stride = 4 * width + 1;
  const oidn = engine.filterAuto !== false && engine.useOIDN;
  const stepX = oidn ? 576 : 768,
    stepY = 384;
  const blur = settings.denoise > 0 ? (settings.guided ? 2 : 1) : 0;
  // Match every spiral tap in glow(). Only the centre of the overscanned
  // tile is copied into the output. This also works for stretched bloom.
  const radius = settings.bloomEnabled && settings.bloom > 0 ? settings.radius * 2 : 0;
  // Keep each photo tile on the same 16-pixel pooling grid as the
  // interactive frame. The extra border covers the model's receptive field.
  const halo = (n: number) =>
    oidn ? Math.max(96, 16 * Math.ceil(n / 16)) : Math.max(blur, Math.ceil(n));
  const haloX = halo(radius * settings.bloomAspect);
  const haloY = halo(radius);
  const total = width * height * samples;
  let done = 0;
  try {
    gpu.upload(packScene(engine.volume, engine.materials, settings, gpu.max3D), engine.materials);
    if (engine.environment) gpu.environment(engine.environment);
    for (let top = 0; top < height; top += stepY) {
      const h = Math.min(stepY, height - top);
      const band = new Uint8Array(stride * h);
      const y = height - top - h;
      for (let x = 0; x < width; x += stepX) {
        signal.throwIfAborted();
        const w = Math.min(stepX, width - x);
        const left = Math.min(haloX, x),
          bottom = Math.min(haloY + (oidn ? y % 16 : 0), y);
        const tw = w + left + Math.min(haloX, width - x - w),
          th = h + bottom + Math.min(haloY, top);
        gpu.reset(settings, view, tw, th, false, {
          size: [width, height],
          origin: [x - left, y - bottom],
        });
        const batch = Math.min(samples > 4096 ? 256 : 16, Math.max(1, Math.floor(380000 / (tw * th))));
        while (gpu.samples < samples) {
          const target = Math.min(samples, gpu.samples + batch);
          while (gpu.samples < target) gpu.tile();
          gpu.fence();
          do {
            await nextFrame();
            signal.throwIfAborted();
            if (gpu.gl.isContextLost()) throw new Error("Контекст WebGL потерян во время съёмки.");
          } while (gpu.busy);
          progress((done + w * h * target) / total);
        }
        if (oidn) {
          progress((done + w * h * samples) / total, true);
          try {
            await engine.filterFrame(gpu, signal);
          } catch (error) {
            if (!signal.aborted) engine.disableOIDN(error);
            throw error;
          }
          signal.throwIfAborted();
        }
        gpu.show(settings);
        const pixels = new Uint8Array(w * h * 4);
        const gl = gpu.gl;
        gl.readPixels(left, bottom, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
        if (gl.getError() !== gl.NO_ERROR) throw new Error("Не удалось прочитать фрагмент кадра.");
        for (let j = 0; j < h; j++)
          band.set(pixels.subarray(4 * w * j, 4 * w * (j + 1)), (h - j - 1) * stride + 1 + 4 * x);
        done += w * h * samples;
      }
      png.write(band);
    }
    return png.finish();
  } finally {
    gpu.dispose();
    gpu.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
