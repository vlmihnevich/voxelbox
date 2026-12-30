// Orthographic inspector of small, recorded results. Fits both sides to
// the same bounds before projecting visible voxel faces onto two canvases.
const components = [0, 1, 2];
const dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
const corners = (lo, hi) =>
  Array.from({ length: 8 }, (_, mask) => components.map((i) => ((mask >> i) & 1 ? hi[i] : lo[i])));
function shade(color, brightness) {
  return (
    "#" +
    [16, 8, 0]
      .map((n) =>
        Math.round(((color >> n) & 255) * brightness)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}
function bounds(a, b) {
  const min = [0, 0, 0],
    max = [1, 1, 1];
  for (const model of [a, b]) {
    for (const p of model.points)
      for (const i of components) {
        min[i] = Math.min(min[i], p[i]);
        max[i] = Math.max(max[i], p[i] + 1);
      }
    if (model.size) model.size.split("×").forEach((n, i) => (max[i] = Math.max(max[i], Number(n))));
  }
  return { min, max };
}
const lookup = (model) => new Map(model.points.map((p) => [p.slice(0, 3).join(), p[3]]));
export function inspector(canvases) {
  const defaults = [-1.05, 0.47];
  let [yaw, pitch] = defaults;
  let row,
    extent,
    maps,
    drag,
    contrast = false,
    request = 0;
  function redraw() {
    request = 0;
    if (!row) return;
    const C = Math.cos(yaw),
      S = Math.sin(yaw),
      s = Math.sin(pitch),
      c = Math.cos(pitch);
    const horizontal = [-S, C, 0],
      vertical = [C * s, S * s, -c],
      ray = [C * c, S * c, s];
    const { min, max } = extent;
    const box = corners(min, max);
    const span = (axis) => {
      const coords = box.map((p) => dot(p, axis)),
        low = Math.min(...coords),
        high = Math.max(...coords);
      return [high - low, (high + low) / 2];
    };
    const [w, cx] = span(horizontal),
      [h, cy] = span(vertical);
    const scale =
      Math.min(...canvases.flatMap((el) => [(el.clientWidth - 22) / w, (el.clientHeight - 22) / h])) *
      0.93;
    for (const [side, el] of canvases.entries()) {
      const model = side === 0 ? row.a : row.b;
      const ctx = el.getContext("2d");
      const width = el.clientWidth,
        height = el.clientHeight,
        ratio = Math.min(2, devicePixelRatio);
      el.width = Math.round(width * ratio);
      el.height = Math.round(height * ratio);
      ctx.scale(ratio, ratio);
      const pt = (p) => [
        width / 2 + (dot(p, horizontal) - cx) * scale,
        height / 2 + (dot(p, vertical) - cy) * scale,
      ];
      const line = (a, b, color) => {
        ctx.beginPath();
        ctx.moveTo(...pt(a));
        ctx.lineTo(...pt(b));
        ctx.strokeStyle = color;
        ctx.stroke();
      };
      const end = model.size ? model.size.split("×").map(Number) : max;
      ctx.lineWidth = 0.8;
      for (let x = min[0]; x <= end[0]; x++) line([x, min[1], min[2]], [x, end[1], min[2]], "#343943");
      for (let y = min[1]; y <= end[1]; y++) line([min[0], y, min[2]], [end[0], y, min[2]], "#343943");
      if (model.size) {
        ctx.setLineDash([3, 3]);
        const cage = corners(min, end);
        for (let j = 0; j < cage.length; j++)
          for (const k of [1, 2, 4]) if (!(j & k)) line(cage[j], cage[j + k], "#48505b");
        ctx.setLineDash([]);
      }
      const other = maps[1 - side],
        here = maps[side];
      const visible = [];
      for (const point of model.points) {
        const position = point.slice(0, 3);
        const index = point[3],
          counterpart = other.get(position.join());
        const changed = counterpart === undefined ? 1 : counterpart !== index ? 2 : 0;
        const color = contrast ? [0x556270, 0xff9651, 0xbf92ff][changed] : model.colors[index];
        for (const axis of components) {
          if (Math.abs(ray[axis]) < 1e-6) continue;
          const neighbor = position.slice();
          neighbor[axis] += Math.sign(ray[axis]);
          if (here.has(neighbor.join())) continue;
          const base = position.slice();
          if (ray[axis] > 0) base[axis]++;
          const u = (axis + 1) % 3,
            v = (axis + 2) % 3;
          const polygon = [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
          ].map(([i, j]) => {
            const q = base.slice();
            q[u] += i;
            q[v] += j;
            return pt(q);
          });
          const depth = dot(base, ray) + 0.5 * (ray[u] + ray[v]);
          visible.push({ depth, polygon, fill: shade(color, [0.72, 0.88, 1][axis]) });
        }
      }
      visible.sort((p, q) => p.depth - q.depth);
      ctx.lineJoin = "round";
      ctx.lineWidth = 0.7;
      for (const { polygon, fill } of visible) {
        ctx.beginPath();
        ctx.moveTo(...polygon[0]);
        for (let k = 1; k < 4; k++) ctx.lineTo(...polygon[k]);
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.strokeStyle = fill;
        ctx.stroke();
        if (scale > 7) {
          ctx.lineWidth = 0.65;
          ctx.strokeStyle = "#0b10202f";
          ctx.stroke();
          ctx.lineWidth = 0.7;
        }
      }
      if (!model.points.length || row.delta.palette.length) {
        const text = row.delta.palette.length
          ? "Color 79   #" + model.colors[79].toString(16).padStart(6, "0").toUpperCase()
          : model.objects
            ? "All hidden"
            : "Empty";
        ctx.font = "500 12px Golos, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const x = width / 2,
          y = row.delta.palette.length ? height - 21 : height / 2;
        const bar = ctx.measureText(text).width + 28;
        ctx.fillStyle = "#15171cf5";
        ctx.fillRect(x - bar / 2, y - 14, bar, 28);
        if (row.delta.palette.length) {
          ctx.fillStyle = shade(model.colors[79], 1);
          ctx.fillRect(x - bar / 2, y - 14, bar, 5);
        }
        ctx.fillStyle = "#e3e5ea";
        ctx.fillText(text, x, y + 2);
      }
    }
  }
  function schedule() {
    if (!request) request = requestAnimationFrame(redraw);
  }
  function rotate(dx, dy) {
    yaw -= dx;
    pitch = Math.min(1.52, Math.max(0.045, pitch + dy));
    schedule();
  }
  const observer = new ResizeObserver(schedule);
  for (const canvas of canvases) {
    observer.observe(canvas);
    canvas.onpointerdown = (e) => {
      if (e.button !== 0) return;
      canvas.setPointerCapture(e.pointerId);
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    };
    canvas.onpointermove = (e) => {
      if (drag?.id !== e.pointerId) return;
      rotate((e.clientX - drag.x) * 0.012, (e.clientY - drag.y) * 0.012);
      drag.x = e.clientX;
      drag.y = e.clientY;
    };
    canvas.onlostpointercapture = () => {
      drag = undefined;
    };
    canvas.onkeydown = (e) => {
      if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return;
      e.preventDefault();
      e.stopPropagation();
      rotate(
        e.key === "ArrowLeft" ? -0.16 : e.key === "ArrowRight" ? 0.16 : 0,
        e.key === "ArrowUp" ? 0.1 : e.key === "ArrowDown" ? -0.1 : 0,
      );
    };
  }
  return {
    show(item) {
      row = item;
      extent = bounds(item.a, item.b);
      maps = [lookup(item.a), lookup(item.b)];
      schedule();
    },
    reset() {
      [yaw, pitch] = defaults;
      schedule();
    },
    highlight(active) {
      contrast = active;
      schedule();
    },
  };
}
