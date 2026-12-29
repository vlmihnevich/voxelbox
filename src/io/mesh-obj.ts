import type { MeshOptions, MeshVolume } from "./mesh-profile.ts";
import type { MeshWriter, surface } from "./mesh-write.ts";
import type { Vec3, Point } from "../model/volume.ts";
type Rect = [x: number, y: number, width: number, height: number, color: number];
type ObjInput = {
  volume: MeshVolume;
  opts: MeshOptions;
  points: MeshWriter;
  faces: MeshWriter;
  position: (p: Point) => string;
  rotate: (p: Point) => Vec3;
  surface: typeof surface;
};
import earcut from "../../node_modules/three/src/extras/lib/earcut.js";

const material = [
  "newmtl palette",
  "illum 1",
  "Ka 0.000 0.000 0.000",
  "Kd 1.000 1.000 1.000",
  "Ks 0.000 0.000 0.000",
  "map_Kd model.png",
  "",
].join("\n");

// The renderer stops merging at tile and ambient occlusion boundaries.
// The textured surface needs only the palette index and outward normal.
function mergeRuns(rects: Rect[], byWidth: boolean) {
  const [x, y, w, h] = byWidth ? [0, 1, 2, 3] : [1, 0, 3, 2];
  rects.sort((a, b) => a[y] - b[y] || a[h] - b[h] || a[x] - b[x]);
  let length = 0;
  for (const rect of rects) {
    const prev = rects[length - 1];
    if (
      prev &&
      prev[y] === rect[y] &&
      prev[h] === rect[h] &&
      prev[4] === rect[4] &&
      prev[x] + prev[w] === rect[x]
    )
      prev[w] += rect[w];
    else rects[length++] = rect;
  }
  rects.length = length;
}

export function writeObj({ volume, opts, points, faces, position, rotate, surface }: ObjInput) {
  const planes = new Map<number, Rect[]>();
  let total = 0;
  surface(volume, (p, axis, side, w, h, color) => {
    const key = 6 * p[axis] + 2 * axis + Number(side > 0);
    const x = p[(axis + 1) % 3],
      y = p[(axis + 2) % 3];
    let rects = planes.get(key);
    if (!rects) planes.set(key, (rects = []));
    if (opts.merge) rects.push([x, y, w, h, color]);
    else
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) rects.push([x + i, y + j, 1, 1, color]);
    total += opts.merge ? 1 : w * h;
    if (total > 1000000)
      throw Error("Больше миллиона участков поверхности OBJ. Экспортируйте объекты частями.");
  });
  const corners = new Set<number>();
  const pitch = volume.size[0] + 1,
    stride = pitch * (volume.size[1] + 1);
  const id = ([x, y, z]: Point) => x + pitch * y + stride * z;
  const at = (key: number, x: number, y: number) => {
    const axis = Math.floor((key % 6) / 2),
      p: Vec3 = [0, 0, 0];
    p[axis] = Math.floor(key / 6);
    p[(axis + 1) % 3] = x;
    p[(axis + 2) % 3] = y;
    return p;
  };
  if (opts.merge)
    for (const [key, rects] of planes) {
      mergeRuns(rects, true);
      mergeRuns(rects, false);
      for (const [x, y, w, h] of rects) {
        corners.add(id(at(key, x, y)));
        corners.add(id(at(key, x + w, y)));
        corners.add(id(at(key, x, y + h)));
        corners.add(id(at(key, x + w, y + h)));
      }
    }
  points.add("# Voxelbox axis=" + opts.axis + " scale=" + opts.scale);
  points.add("o model");
  points.add("mtllib model.mtl");
  points.add("usemtl palette");
  for (let i = 0; i < 6; i++) {
    const normal: Vec3 = [0, 0, 0];
    normal[i >> 1] = i % 2 ? 1 : -1;
    points.add("vn " + rotate(normal).join(" "));
  }
  const uv = new Map<number, number>();
  let count = 0;
  for (const [key, rects] of planes) {
    const normal = 1 + (key % 6);
    const indices = new Map<number, number>();
    for (const [x, y, w, h, color] of rects) {
      if (!uv.has(color)) {
        uv.set(color, uv.size + 1);
        points.add("vt " + (color - 0.5) / 256 + " 0.5");
      }
      const refs: string[] = [],
        coords: number[] = [];
      let knot = 0;
      function point(a: number, b: number, required: boolean) {
        const p = at(key, a, b),
          k = id(p);
        if (!required && !corners.has(k)) return;
        if (!indices.has(k)) {
          indices.set(k, ++count);
          points.add("v " + position(p));
        }
        if (!required) knot = refs.length;
        refs.push(indices.get(k) + "/" + uv.get(color) + "/" + normal);
        coords.push(a, b);
      }
      // Include adjacent corners on long edges to avoid T-junctions.
      for (let i = 0; i < w; i++) point(x + i, y, !i);
      for (let i = 0; i < h; i++) point(x + w, y + i, !i);
      for (let i = 0; i < w; i++) point(x + w - i, y + h, !i);
      for (let i = 0; i < h; i++) point(x, y + h - i, !i);
      const order =
        refs.length === 4
          ? [0, 1, 3, 3, 1, 2]
          : refs.length === 5
            ? [0, 1, 2, 0, 2, 3, 0, 3, 4].map((i) => (i + knot) % 5)
            : earcut(coords);
      for (let i = 0; i < order.length; i += 3) {
        const triangle = order.slice(i, i + 3).map((j) => refs[j]);
        if ((key % 2 === 0) !== opts.cw) triangle.reverse();
        faces.add("f " + triangle.join(" "));
      }
    }
  }
  return {
    data: new Blob([...points.flush(), ...faces.flush()], { type: "text/plain" }),
    materials: new Blob([material], { type: "text/plain" }),
  };
}
