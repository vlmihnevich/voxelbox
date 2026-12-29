const round = (n) => Number(n.toFixed(2));
export function summary(values) {
  const sorted = values.toSorted((a, b) => a - b);
  return [0.5, 0.95, 1].map((q) => round(sorted[Math.ceil(q * sorted.length) - 1]));
}

export function instrument() {
  const canvas = document.querySelector("#viewport");
  const gl = canvas.getContext("webgl2");
  const ext = gl.getExtension("WEBGL_debug_renderer_info");
  const renderer = gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
  const pixel = new Uint8Array(4);
  const probe = (window.probe = { mode: "", results: [], pending: [] });
  const starts = new WeakMap();
  for (const type of ["pointermove", "pointerdown", "pointerup"]) {
    window.addEventListener(
      type,
      (event) => {
        if (probe.mode && event.target === canvas && event.isTrusted)
          starts.set(event, performance.now());
      },
      true,
    );
    window.addEventListener(type, (event) => {
      const start = starts.get(event);
      if (start === undefined) return;
      const mode = probe.mode;
      if (mode === "click" ? type === "pointermove" : type !== "pointermove") return;
      probe.pending.push({ op: mode === "click" ? type : mode, start, handled: performance.now() });
    });
  }
  // Several input events may share one draw. Read once, only after the real
  // application callback, even when a frame was queued before pointerup.
  const raf = window.requestAnimationFrame.bind(window);
  let frame = 0;
  window.requestAnimationFrame = (callback) => {
    if (callback.name !== "draw") return raf(callback);
    return raf((t) => {
      const begin = performance.now();
      callback(t);
      const end = performance.now();
      if (!probe.pending.length) return;
      gl.readPixels(canvas.width >> 1, canvas.height >> 1, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      const done = performance.now();
      frame++;
      for (const { op, start, handled } of probe.pending.splice(0)) {
        probe.results.push({
          op,
          frame,
          input: handled - start,
          wait: begin - handled,
          draw: end - begin,
          read: done - end,
          total: done - start,
        });
      }
    });
  };
  return { renderer, canvas: [canvas.width, canvas.height] };
}
