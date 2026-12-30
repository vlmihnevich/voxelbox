// Loaded only for a movie export. Timestamps come from the timeline, never
// from render time. The encoder can therefore take seconds per frame.
import {
  BufferTarget,
  CanvasSource,
  Mp4OutputFormat,
  Output,
  QUALITY_HIGH,
  WebMOutputFormat,
  canEncodeVideo,
} from "mediabunny";
import type { FrameSize } from "../model/frame-size.ts";

export type VideoFormat = "mp4" | "webm";
export type Movie = { format: VideoFormat; size: FrameSize; fps: number };
const codec = (format: VideoFormat) => (format === "mp4" ? "avc" : "vp9");

export async function supported({ format, size, fps }: Movie) {
  if (typeof VideoEncoder === "undefined" || typeof VideoFrame === "undefined") return false;
  return canEncodeVideo(codec(format), { ...size, frameRate: fps, quality: QUALITY_HIGH });
}

export async function beginMovie(spec: Movie) {
  const { format, size, fps } = spec;
  if (!(await supported(spec)))
    throw Error(
      "Недоступен кодировщик " +
        format.toUpperCase() +
        ". Выберите другой формат или сохраните кадры в ZIP.",
    );
  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;
  const context = canvas.getContext("2d", { alpha: false });
  if (!context) throw Error("Не удалось подготовить кадр видео.");
  const source = new CanvasSource(canvas, {
    codec: codec(format),
    quality: QUALITY_HIGH,
    keyFrameInterval: 2,
  });
  const target = new BufferTarget();
  const output = new Output({
    format: format === "mp4" ? new Mp4OutputFormat({ fastStart: "in-memory" }) : new WebMOutputFormat(),
    target,
  });
  output.addVideoTrack(source, { frameRate: fps });
  await output.start();
  return {
    async add(index: number, image: Blob) {
      const bitmap = await createImageBitmap(image);
      try {
        if (bitmap.width !== size.width || bitmap.height !== size.height)
          throw Error("Изменился размер кадра. Проверьте параметры экспорта.");
        context.fillStyle = "#263141";
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(bitmap, 0, 0);
      } finally {
        bitmap.close();
      }
      await source.add(index / fps, 1 / fps);
    },
    async finish() {
      await output.finalize();
      const bytes = target.buffer;
      if (!bytes?.byteLength) throw Error("Кодировщик не вернул видео.");
      return new Blob([bytes], { type: "video/" + format });
    },
    async abort() {
      if (output.state === "started") await output.cancel();
    },
  };
}
