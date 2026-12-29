import type { Layer } from "../model/document.ts";
import type { VoxelVolume } from "../model/volume.ts";
import { required } from "./controls.ts";
import { identity } from "../scene/transform.ts";
import { projectPixels } from "../view/project-preview.ts";
import { thumbnail } from "../view/thumbnail.ts";

type Preview = { layer: Layer; dirty: boolean; visible: boolean; palette?: Uint32Array };

// Drawing a stroke only invalidates previews. Project visible layers in idle
// time after input settles, never from a render or pointer callback.
export function layerPreviews(list: HTMLElement) {
  const records = new WeakMap<HTMLCanvasElement, Preview>();
  const queue = new Set<HTMLCanvasElement>();
  let waiting = false,
    updated = 0;

  function draw(canvas: HTMLCanvasElement, volume: VoxelVolume, palette: Uint32Array) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!volume.count) return;
    const doc = { visibleVolume: volume, palette };
    // Avoid a full scan for the tight bounds of very large volumes.
    if (volume.count > 65536) {
      thumbnail(doc, canvas);
      return;
    }
    const graph = { visible: [{ doc, matrix: identity() }] };
    const image = projectPixels({ graph, doc }, canvas.width, canvas.height);
    if (!image) return;
    const { data, width, height } = image;
    ctx.putImageData(new ImageData(data, width, height), 0, 0);
  }

  function flush() {
    waiting = false;
    if (!queue.size) return;
    if (performance.now() - updated < 64) return plan();
    const started = performance.now();
    for (const canvas of queue) {
      queue.delete(canvas);
      const record = records.get(canvas);
      if (!canvas.isConnected || !record?.visible || !record.palette) continue;
      draw(canvas, record.layer.volume, record.palette);
      record.dirty = false;
      if (performance.now() - started >= 3) break;
    }
    plan();
  }

  function plan() {
    if (waiting || !queue.size) return;
    waiting = true;
    const remaining = 64 - (performance.now() - updated);
    if (remaining > 0) setTimeout(flush, Math.ceil(remaining));
    else if (typeof window.requestIdleCallback === "function")
      requestIdleCallback(flush, { timeout: 36 });
    else setTimeout(flush, 16);
  }
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!(target instanceof HTMLCanvasElement)) continue;
        const record = records.get(target);
        if (!record) continue;
        record.visible = isIntersecting;
        if (isIntersecting && record.dirty) queue.add(target);
        else queue.delete(target);
      }
      plan();
    },
    { root: list },
  );

  return {
    watch(canvas: HTMLCanvasElement, layer: Layer) {
      canvas.width = 44;
      canvas.height = 36;
      canvas.setAttribute("aria-hidden", "true");
      records.set(canvas, { layer, dirty: true, visible: false });
    },
    update(canvas: HTMLCanvasElement, palette: Uint32Array) {
      const record = required(records.get(canvas));
      record.palette = palette;
      record.dirty = true;
      if (record.visible) {
        queue.add(canvas);
        updated = performance.now();
        plan();
      }
    },
    reset() {
      observer.disconnect();
      queue.clear();
      for (const canvas of list.querySelectorAll<HTMLCanvasElement>(".layer-preview")) {
        required(records.get(canvas)).visible = false;
        observer.observe(canvas);
      }
    },
  };
}
