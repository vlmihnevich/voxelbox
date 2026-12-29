import { mapVec3, type Vec3, type Point } from "../model/volume.ts";
import type { MeshVolume, MeshKind, MeshOptions } from "./mesh-profile.ts";

type FaceVisitor = (
  origin: Vec3,
  axis: number,
  side: number,
  w: number,
  h: number,
  color: number,
) => void;
export type MeshWriter = ReturnType<typeof writer>;
import { meshOptions } from "./mesh-profile.ts";
import { tilesFor, visitQuads } from "../view/surface.ts";

// Reuse the renderer's greedy surface extraction for regular models.
// World volumes may be larger and expose only get/forEach.
export function surface(volume: MeshVolume, emit: FaceVisitor) {
  if ("chunkKeys" in volume && "chunkCount" in volume && Math.max(...volume.size) <= 256) {
    for (const tile of tilesFor(volume)) visitQuads(volume, tile, emit);
    return;
  }
  volume.forEach((x, y, z, index) => {
    for (let axis = 0; axis < 3; axis++)
      for (const side of [-1, 1]) {
        const p: Vec3 = [x, y, z];
        p[axis] += side;
        if (volume.get(...p)) continue;
        if (side < 0) p[axis]++;
        emit(p, axis, side, 1, 1, index);
      }
  });
}

function cubes(volume: MeshVolume, emit: FaceVisitor) {
  volume.forEach((x, y, z, index) => {
    for (let axis = 0; axis < 3; axis++)
      for (const side of [-1, 1]) {
        const p: Vec3 = [x, y, z];
        if (side > 0) p[axis]++;
        emit(p, axis, side, 1, 1, index);
      }
  });
}

function writer() {
  const parts: string[] = [];
  let text = "",
    length = 0;
  return {
    add(line: string) {
      text += line + "\n";
      length += line.length + 1;
      if (length > 180 * 1024 * 1024)
        throw new Error("Геометрия слишком велика для текстового файла. Экспортируйте часть сцены.");
      if (text.length > 65536) {
        parts.push(text);
        text = "";
      }
    },
    flush() {
      return [...parts, text];
    },
  };
}

const channels = (rgb: number) => [rgb >> 16, (rgb >> 8) & 255, rgb & 255];
const body = (rgb: number) =>
  channels(rgb)
    .map((n) => Number((n / 255).toFixed(6)))
    .join(" ");

// OBJ vertex RGB follows the common v x y z r g b extension. The packaged
// option also emits a conventional usemtl/Kd pair for readers without RGB.
export function encodeSurface(
  volume: MeshVolume,
  palette: Uint32Array,
  format: "ply" | "obj" | "cubes",
  mtlName: string | null = null,
) {
  const ply = format === "ply";
  const vertices = writer(),
    faces = writer(),
    materials = writer();
  const colors = new Set<number>();
  let count = 0,
    active: number | undefined;
  if (!ply) {
    vertices.add("# Voxelbox Z-up");
    if (mtlName) vertices.add("mtllib " + mtlName);
  }
  const visit = format === "cubes" ? cubes : surface;
  if (format === "cubes" && volume.count > 150000)
    throw new Error("Для отдельных кубов выберите до 150 000 вокселей.");
  visit(volume, (origin, axis, side, w, h, color) => {
    const a = count * 4 + (ply ? 0 : 1);
    const u = (axis + 1) % 3,
      v = (axis + 2) % 3;
    const rgb = ply ? channels(palette[color]).join(" ") : body(palette[color]);
    if (format === "cubes" && count % 6 === 0) faces.add("o voxel_" + count / 6);
    for (let j = 0; j < 4; j++) {
      const p = [...origin];
      if (j === 1 || j === 2) p[u] += w;
      if (j >= 2) p[v] += h;
      vertices.add((ply ? "" : "v ") + p.join(" ") + " " + rgb);
    }
    if (mtlName && active !== color) {
      if (!colors.has(color)) {
        materials.add("newmtl voxel_" + color);
        materials.add("Kd " + rgb);
        colors.add(color);
      }
      faces.add("usemtl voxel_" + color);
      active = color;
    }
    const indices = side > 0 ? [a, a + 1, a + 2, a + 3] : [a, a + 3, a + 2, a + 1];
    faces.add((ply ? "4 " : "f ") + indices.join(" "));
    count++;
  });
  if (!count) throw new Error("В сцене нет видимых вокселей.");
  const header = ply
    ? [
        "ply",
        "format ascii 1.0",
        "comment Voxelbox Z-up",
        "element vertex " + count * 4,
        "property float x",
        "property float y",
        "property float z",
        "property uchar red",
        "property uchar green",
        "property uchar blue",
        "element face " + count,
        "property list uchar int vertex_indices",
        "end_header",
        "",
      ].join("\n")
    : "";
  return {
    count,
    data: new Blob([header, ...vertices.flush(), ...faces.flush()], { type: "text/plain" }),
    materials: mtllibBlob(mtlName, materials),
  };
}

export async function encodeMarching(volume: MeshVolume, palette: Uint32Array) {
  const { visitTriangles } = await import("./mesh-isosurface.ts");
  const points = writer(),
    faces = writer();
  let count = 0;
  visitTriangles(volume, (a, b, c, color) => {
    const rgb = channels(palette[color]).join(" ");
    for (const p of [a, b, c]) points.add(p.join(" ") + " " + rgb);
    const i = count++ * 3;
    faces.add("3 " + i + " " + (i + 1) + " " + (i + 2));
  });
  if (!count) throw new Error("В сцене нет видимых вокселей.");
  const header = [
    "ply",
    "format ascii 1.0",
    "comment Voxelbox MC Z-up",
    "element vertex " + count * 3,
    "property float x",
    "property float y",
    "property float z",
    "property uchar red",
    "property uchar green",
    "property uchar blue",
    "element face " + count,
    "property list uchar int vertex_indices",
    "end_header",
    "",
  ].join("\n");
  return new Blob([header, ...points.flush(), ...faces.flush()], { type: "text/plain" });
}

function mtllibBlob(name: string | null, materials: MeshWriter) {
  return name ? new Blob(materials.flush(), { type: "text/plain" }) : null;
}

export function encodeXYZ(volume: MeshVolume, palette: Uint32Array) {
  const lines = writer();
  if (!volume.count) throw new Error("В сцене нет видимых вокселей.");
  volume.forEach((x, y, z, index) => lines.add([x, y, z, ...channels(palette[index])].join(" ")));
  return new Blob(lines.flush(), { type: "text/plain" });
}

// Interchange profiles use palette UVs (OBJ) or byte RGBs (PLY).
// Keep the editor's older Z-up, vertex RGB and plain XYZ paths independent.
export async function encodeMeshProfile(
  kind: MeshKind,
  volume: MeshVolume,
  palette: Uint32Array,
  options: Partial<MeshOptions> = {},
): Promise<{ data: Blob; materials?: Blob }> {
  const opts = meshOptions(kind, volume, options);
  if (!volume.count) throw Error("В сцене нет видимых вокселей.");
  const rotate = ([x, y, z]: Point): Vec3 => (opts.axis === "XYZ" ? [x, y, z] : [x, z, -y]);
  const position = (p: Point) =>
    rotate(mapVec3(p, (n, i) => Number(((n + opts.origin[i]) * opts.scale).toPrecision(12)))).join(" ");
  const points = writer(),
    faces = writer();
  if (kind === "obj") {
    const { writeObj } = await import("./mesh-obj.ts");
    return writeObj({ volume, opts, points, faces, position, rotate, surface });
  }
  const colors = Array.from(palette, (rgb) => channels(rgb).join(" "));
  let vertices = 0,
    polygons = 0;
  function vertex(p: Point, index: number) {
    points.add(position(p) + " " + colors[index]);
    return vertices++;
  }
  function polygon(ids: number[]) {
    faces.add(ids.length + " " + (opts.cw ? ids.reverse() : ids).join(" "));
    polygons++;
  }
  if (kind === "mc") {
    const { colorTriangles } = await import("./mesh-color-mc.ts");
    colorTriangles(volume, (a, b, c, color) =>
      polygon([vertex(a, color), vertex(b, color), vertex(c, color)]),
    );
  } else if (kind === "xyz") {
    volume.forEach((x, y, z, color) =>
      vertex(
        mapVec3([x, y, z], (n, i) => n + opts.offset[i]),
        color,
      ),
    );
  } else if (kind === "cubes") {
    if (volume.count > 150000) throw Error("Для отдельных кубов выберите до 150 000 вокселей.");
    const inset = opts.margin / 2;
    volume.forEach((x, y, z, color) => {
      const start = vertices;
      for (let i = 0; i < 8; i++)
        vertex(
          mapVec3([x, y, z], (n, a) => n + (i & (1 << a) ? 1 - inset : inset)),
          color,
        );
      for (const face of cubeFaces) polygon(face.map((i) => start + i));
    });
  } else {
    surface(volume, (origin, axis, side, w, h, color) => {
      const u = (axis + 1) % 3,
        v = (axis + 2) % 3;
      for (let i = 0; i < w; i++)
        for (let j = 0; j < h; j++) {
          const start = vertices;
          for (const corner of side > 0 ? [0, 1, 3, 2] : [0, 2, 3, 1]) {
            const point: Vec3 = [...origin];
            point[u] += i + (corner & 1);
            point[v] += j + (corner >> 1);
            vertex(point, color);
          }
          polygon([start, start + 1, start + 2, start + 3]);
        }
    });
  }
  const header = [
    "ply",
    "format ascii 1.0",
    "element vertex " + vertices,
    "property float x",
    "property float y",
    "property float z",
    "property uchar red",
    "property uchar green",
    "property uchar blue",
    ...(polygons ? ["element face " + polygons, "property list uchar int vertex_index"] : []),
    "end_header",
    "",
  ].join("\n");
  return { data: new Blob([header, ...points.flush(), ...faces.flush()], { type: "text/plain" }) };
}

const cubeFaces = [
  [0, 4, 6, 2],
  [1, 3, 7, 5],
  [0, 1, 5, 4],
  [2, 6, 7, 3],
  [0, 2, 3, 1],
  [4, 5, 7, 6],
];
