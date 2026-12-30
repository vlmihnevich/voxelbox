import { hasKey } from "../model/values.ts";
// A shared 24-unit grid keeps the hand-drawn tools legible at small sizes.
const cube = "M12 2 21 7V17L12 22 3 17V7ZM3 7l9 5 9-5M12 12v10";
const eye = "M2 12Q12 -2 22 12 12 26 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0";
const corners = "M3 9V4h5m8 0h5v5m0 6v5h-5M8 20H3v-5";
const paths = {
  cube,
  eye,
  globe: "M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0M2 12h20M12 2C6 7 6 17 12 22C18 17 18 7 12 2Z",
  book: "M12 5Q7 2 2 4v15q5-2 10 1 5-3 10-1V4q-5-2-10 1Zm0 0v15",
  terminal: "M4 5l7 7-7 7m8 0h8",
  sun: "M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4",
  aperture:
    "M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0M6 4l6 10M2 13h11M7 21l6-10M18 20l-6-10M22 11H11M17 3l-6 10",
  document: "M5 2.5h9l5.5 5.5v13.5H5ZM14 2.5V8h5.5",
  "mouse-left": "M12 2a7 7 0 0 0-7 7v6a7 7 0 0 0 14 0V9a7 7 0 0 0-7-7ZM5 10h14M12 2v8M7.5 8l2-3v3",
  "mouse-right": "M12 2a7 7 0 0 0-7 7v6a7 7 0 0 0 14 0V9a7 7 0 0 0-7-7ZM5 10h14M12 2v8m2.5-2V5l2 3Z",
  "mouse-middle": "M12 2a7 7 0 0 0-7 7v6a7 7 0 0 0 14 0V9a7 7 0 0 0-7-7ZM11 6h2v5h-2Z",
  "mouse-scroll": "M12 2a7 7 0 0 0-7 7v6a7 7 0 0 0 14 0V9a7 7 0 0 0-7-7ZM9 9l3-3 3 3m-6 6 3 3 3-3",
  cut: "M8 16 20 3M8 8l12 13M8 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM8 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  paste: "M8 5H5v16h14V5h-3M8 3h8v4H8ZM9 12h6m-6 4h4",
  duplicate: "M9 9h12v12H9ZM4 15H3V3h12v2m-3 10h6m-3-3v6",
  shape: "M5 4h14v16H5ZM5 8l4-4m-4 9 9-9M5 18 19 4M8 20 19 9m-6 11 6-6",
  modifiers: "M5 5h14L12 12Zm0 14h14l-7-7Z",
  chevronRight: "m9 6 6 6-6 6",
  film: "M2 4h20v16H2Zm5 0v16M17 4v16M2 9h5m10 0h5M2 15h5m10 0h5",
  first: "M5 5v14m14-14L9 12l10 7Z",
  last: "M19 5v14M5 5l10 7-10 7Z",
  prev: "m15 5-7 7 7 7",
  next: "m9 5 7 7-7 7",
  nextkey: "M5 4v16M9 12l6-6 6 6-6 6Z",
  prevkey: "M19 4v16M3 12l6-6 6 6-6 6Z",
  play: "M6 4v16l13-8Z",
  pause: "M6 5h3v14H6Zm9 0h3v14h-3Z",
  keyframe: "M12 2 22 12 12 22 2 12ZM8 12h8m-4-4v8",
  export: "M4 15v5h16v-5M12 3v12m-5-7 5-5 5 5",
  download: "M4 15v5h16v-5M12 2v13m-5-5 5 5 5-5",
  more: "M5 11a1 1 0 1 0 0 2 1 1 0 1 0 0-2M12 11a1 1 0 1 0 0 2 1 1 0 1 0 0-2M19 11a1 1 0 1 0 0 2 1 1 0 1 0 0-2",
  rename: "M4 15 16 3a2 2 0 0 1 3 0l2 2a2 2 0 0 1 0 3L9 20l-6 1ZM14 5l5 5",
  sortName: "M6 4v16m-4-4 4 4 4-4M11 5h10m-10 5h7m-5 5h3",
  link: "M9 15l6-6M7 11l-2 2a4.25 4.25 0 0 0 6 6l2-2M11 7l2-2a4.25 4.25 0 0 1 6 6l-2 2",
  unlink: "M7 11l-2 2a4.25 4.25 0 0 0 6 6l2-2M11 7l2-2a4.25 4.25 0 0 1 6 6l-2 2M3 3l18 18",
  filter: "M3 5h18l-7 8v5l-4 2v-7Z",
  gradient: "M3 5h18v14H3Zm3 0v14M9 5v14m5-14v14",
  hidden:
    "M3 3l18 18M5.8 7.5A19 19 0 0 0 2 12q5.7 8 13 6M10 5.3q6.2-1.5 12 6.7l-2.8 3.4M10 10a3 3 0 0 0 4 4",
  lock: "M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 5v2",
  unlock: "M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0m-4 8v2",
  menu: "M3 6h18M3 12h18M3 18h18",
  chevron: "m6 9 6 6 6-6",
  close: "M6 6l12 12M6 18 18 6",
  plus: "M5 12h14M12 5v14",
  new: "M14 3H5v18h14V8zM14 3v5h5m-10 6h6m-3-3v6",
  open: "M3 19V5h7l2 3h8v3M3 19l3-8h16l-3 8Z",
  history: "M3 4v6h6M3 10a9 9 0 1 1 .6 6M12 7v6l3 2",
  save: "M3 3h14l4 4v14H3ZM8 3v6h8V3M7 21v-7h10v7",
  "save-as": "M10 21H3V3h13l5 5M7 3v6h8V3m-3 15 7-7 3 3-7 7h-3Z",
  image: "M3 4h18v16H3ZM3 18l5-5 3 3 5-6 5 5M9 9a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0",
  mesh: cube + "M3 7l9 15 9-15H3ZM12 2v10",
  layers: "M12 3 22 8 12 13 2 8ZM2 12l10 5 10-5M2 16l10 5 10-5",
  "layer-paint":
    "M11 3 20 7.5 11 12 2 7.5ZM2 12l9 4.5 3-1.5M2 16.5l9 4.5 3-1.5M19 12s-3 4-3 6a3 3 0 0 0 6 0c0-2-3-6-3-6Z",
  world:
    "M12 2l6 3v6l-6 3-6-3V5ZM6 5l6 3 6-3M12 8v6M6 10l-4 3v5l5 3 5-3v-4M2 13l5 3v5m0-5 5-2M18 10l4 3v5l-5 3-5-3m10-5-5 3v5m0-5-5-2",
  render: "M7 7l2-3h6l2 3h4v13H3V7ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
  undo: "M9 4 3 10l6 6M3 10h10q8 0 8 9",
  redo: "M15 4l6 6-6 6m6-6H11q-8 0-8 9",
  help: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2c-1 1-2 1-2 3m0 3h.1",
  sliders: "M3 6h3m4 0h11M3 12h11m4 0h3M3 18h5m4 0h9M6 4h4v4H6Zm8 6h4v4h-4Zm-6 6h4v4H8Z",
  add: "M14 19l-4 2-8-4V8l8-4 7 4v3M2 8l8 4 7-4M10 12v9m5-6h7m-3.5-3.5v7",
  eraser: "M3 14 14 3l7 7-10 10H9ZM8 9l7 7m-4 4h10",
  brush: "M8 13C12 7 19 2 21 3c1 2-4 9-10 13M8 13q-4-1-4 4l-2 3q10 2 9-4Z",
  pipette: "M12 6l6 6m-4-4 4-5a2 2 0 1 1 3 3l-5 4m-3-3L4 16l-1 5 5-1 9-9",
  marquee: "M6 4H3v3m0 3v4m0 3v3h3m4 0h4m4 0h3v-3m0-3v-4m0-3V4h-3m-4 0h-4",
  line: "M3 16h5v5H3ZM16 3h5v5h-5ZM8 16l8-8",
  box: "M2 8h14v12H2zM2 8l6-5h14v12l-6 5M16 8l6-5",
  sphere: "M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0M12 2C3 3 3 21 12 22M2 12c0 6 20 6 20 0",
  ellipse: "M21 8a10 6-30 1 1-18 8 10 6-30 1 1 18-8Z",
  cylinder: "M4 6a8 3.5 0 1 1 16 0 8 3.5 0 1 1-16 0Zm0 0v12a8 3.5 0 0 0 16 0V6",
  face: "M2 15l10 5 10-5-6-3M2 15l6-3M12 15V3M7 8l5-5 5 5",
  fill: "M3 12l9-9 8 8-9 9ZM7 2l7 7M4 12h15m2 3s-2 3-2 4a2 2 0 1 0 4 0c0-1-2-4-2-4Z",
  stamp: "M4 18v-3q0-3 5-3c3-1-4-10 3-10s0 9 3 10q5 0 5 3v3Zm2 3h12",
  lasso: "M5 14c-10-8 16-16 17-6 .4 6-8 9-13 8M9 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0M8 19q4 5 9 1",
  connected: "M4 4h6v6H4Zm10 10h6v6h-6ZM7 10v7h7m0-10h4m-2-2v4",
  replace: "M5 5h14v14H5Z",
  union: "M3 3h12v6h6v12H9v-6H3ZM9 9v2m0-2h2m4 4v2h-2",
  subtract: "M3 3h12v6H9v6H3Zm6 15v3h3m5 0h4v-4m0-4V9h-3",
  intersect: "M9 9h6v6H9ZM3 7V3h4m5 0h3v2m-12 7v3h2m4 4v2h3m5 0h4v-4m0-4V9h-2",
  expand: "M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5M4 4l6 6m10 10-6-6M4 20l6-6M20 4l-6 6",
  shrink: "M4 4l6 6V5m0 5H5m15 10-6-6v5m0-5h5M4 20l6-6v5m0-5H5M20 4l-6 6V5m0 5h5",
  move: "M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3m14-6 3 3-3 3",
  repeat: "M3 11V6h17l-4-4m4 4-4 4m5 3v5H4l4 4m-4-4 4-4",
  resize: "M3 9V3h18v18h-6M3 13h8v8H3Zm8 0 6-6m-4 0h4v4",
  rotate: "M4 4v6h6M4 10a8.5 8.5 0 1 1 .7 6",
  flip: "M2 18 8 6v12Zm20 0L16 6v12ZM12 2v3m0 4v6m0 4v3",
  focus: corners + "M8 8h8v8H8Z",
  grid: "M4 4h16v16H4Zm5 0v16m6 0V4M4 9h16m0 6H4",
  edges: cube + "M3 12l9 5 9-5M8 10v9m8-9v9M8 5l9 4m-1-4-9 4",
  ground: "M2 12l10-5 10 5-10 5ZM2 16l10 5 10-5",
  shadow: "M13 8a5.5 5.5 0 1 1-11 0 5.5 5.5 0 1 1 11 0M6 16h12l4 5H10ZM12 16l4 5",
  copy: "M8 8h12v13H8ZM4 16H3V3h12v1",
  merge: "M3 3h6v5H3Zm12 0h6v5h-6ZM8 16h8v5H8ZM6 8v4h12V8m-6 4v4",
  trash: "M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7",
  up: "m5 15 7-7 7 7",
  down: "m5 9 7 7 7-7",
  solo: corners + "M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
};
export type IconName = keyof typeof paths;
export function icon(name: string) {
  if (!hasKey(paths, name)) throw Error("Не найден значок " + name);
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.classList.add("icon");
  svg.dataset.glyph = name;
  const path = document.createElementNS(ns, "path");
  path.setAttribute("d", paths[name]);
  svg.append(path);
  return svg;
}
export function installIcons() {
  for (const node of document.querySelectorAll<HTMLElement>("i[data-icon]"))
    if (node.dataset.icon) node.replaceWith(icon(node.dataset.icon));
}
