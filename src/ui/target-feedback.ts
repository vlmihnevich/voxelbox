import type { OrbitCamera } from "../view/camera.ts";
import type { Guide } from "../view/guides.ts";
import { $, parent } from "./controls.ts";

// The occupied face belongs to another layer. Outline the real surface,
// without suggesting that the current brush could write to the wrong owner.
export function targetFeedback(canvas: HTMLCanvasElement) {
  const ns = "http://www.w3.org/2000/svg";
  const edge = document.createElementNS(ns, "svg"),
    face = document.createElementNS(ns, "path");
  edge.id = "blocked-face";
  edge.setAttribute("aria-hidden", "true");
  edge.style.display = "none";
  edge.append(face);
  parent(canvas).append(edge);
  const label = $("pointer-context");
  return (guide?: Guide, camera?: OrbitCamera) => {
    const target = guide?.blocked;
    const message = guide?.extrusion
      ? "Отпустите, чтобы применить · Esc — отмена"
      : target?.message || guide?.directionHint || "";
    if (label.textContent !== message) label.textContent = message;
    if (label.hidden === !!message) label.hidden = !message;
    if (!target?.normal || !target.cell || !camera) {
      if (edge.style.display !== "none") edge.style.display = "none";
      return;
    }
    const { normal, cell } = target;
    const a = normal.findIndex(Boolean);
    if (a < 0) {
      edge.style.display = "none";
      return;
    }
    const u = (a + 1) % 3,
      v = (a + 2) % 3;
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    const m = camera.matrix(w, h).elements;
    const point = [...cell];
    point[a] += Number(normal[a] > 0);
    function corner(i: number, j: number) {
      point[u] = cell[u] + i;
      point[v] = cell[v] + j;
      const [x, y, z] = point;
      const q = m[3] * x + m[7] * y + m[11] * z + m[15];
      if (q <= 1e-6) return null;
      return [
        w * 0.5 * (1 + (m[0] * x + m[4] * y + m[8] * z + m[12]) / q),
        h * 0.5 * (1 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / q),
      ];
    }
    const points = [corner(0, 0), corner(1, 0), corner(1, 1), corner(0, 1)];
    if (points.some((p) => !p)) {
      edge.style.display = "none";
      return;
    }
    const path = "M" + points.join("L") + "Z";
    if (face.getAttribute("d") !== path) face.setAttribute("d", path);
    edge.style.display = "";
  };
}
