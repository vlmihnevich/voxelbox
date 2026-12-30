import { locale } from "./i18n/locale.ts";
import { parent } from "./controls.ts";
import type { FaceMeasure } from "../editor/extrusion.ts";
import type { Vec2 } from "../view/projected-motion.ts";
import type { NormalDrag } from "../view/normal-drag.ts";

// Project the drag axis onto the canvas. The arrow shows a direction before
// movement, then its tip follows the snapped end of the actual extrusion.
export function faceGuide(canvas: HTMLCanvasElement) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.id = "face-guide";
  svg.setAttribute("aria-hidden", "true");
  svg.style.cssText =
    "pointer-events:none;position:absolute;inset:0;width:100%;height:100%;z-index:2;display:none;filter:drop-shadow(0 1px 2px #101621b3)";
  const group = document.createElementNS("http://www.w3.org/2000/svg", "g");
  // The axis can have exactly the same colour as the painted face.
  // A dark keyline keeps the direction visible on a red, green or blue model.
  group.setAttribute("stroke", "#10151c");
  group.setAttribute("stroke-linejoin", "round");
  group.innerHTML = `
    <line stroke-width="4" stroke-dasharray="4 3"/>
    <line stroke="currentColor" stroke-width="2" stroke-dasharray="4 3"/>
    <circle r="3.2" fill="currentColor"/>
    <path d="M-9 -5 1 0 -9 5Z" fill="currentColor"/>`;
  svg.append(group);
  parent(canvas).append(svg);
  const [edge, line, , arrow] = group.children;
  return (
    start?: Vec2,
    projector?: NormalDrag,
    measure?: Pick<FaceMeasure, "axis" | "distance" | "tool">,
  ) => {
    if (!start || !measure || !projector) {
      if (svg.style.display !== "none") svg.style.display = "none";
      return;
    }
    const { distance, axis, tool } = measure;
    const sign = tool === "add" ? 1 : -1;
    const [dx, dy] = projector.direction;
    const angle = (Math.atan2(dy * sign, dx * sign) * 180) / Math.PI;
    const travel = Math.abs(projector.offset(sign * distance));
    const end = distance && travel >= 14 ? Math.min(5000, travel) : 26;
    svg.style.display = "";
    group.setAttribute("opacity", distance ? "1" : ".92");
    group.style.color = "var(--" + "xyz"[axis] + ")";
    group.setAttribute("transform", "translate(" + start.join(" ") + ") rotate(" + angle + ")");
    edge.setAttribute("x2", String(end - 8));
    line.setAttribute("x2", String(end - 8));
    arrow.setAttribute("transform", "translate(" + end + " 0)");
  };
}

export function faceSummary({ delta, tool, count }: FaceMeasure) {
  const label = { add: "Выдавлено", erase: "Убрано", paint: "Окрашено", select: "Выделено" }[tool];
  const offsets = delta.map((n, i) => "XYZ"[i] + " " + (n > 0 ? "+" : "") + n).join("  ");
  return label + " · " + offsets + " · " + count.toLocaleString(locale()) + " вокс.";
}
