import { hasKey } from "../model/values.ts";
import { finiteCoordinates } from "../model/camera-data.ts";
import type { Vec3 } from "../model/volume.ts";
export type UV = [number, number];
type Texture = Pick<ImageData, "data" | "width" | "height">;
type Material = { tint?: number | null; texture?: Texture; map?: string };
type Face = [a: number, b: number, c: number, tint: number | null];
export type TexturedFace = [
  ...Face,
  texture: Texture,
  uvA: UV,
  uvB: UV,
  uvC: UV,
  normal: Vec3 | undefined,
];
export type Triangle = Face | TexturedFace;
export type Mesh = { vertices: Vec3[]; colors: (number | null)[]; triangles: Triangle[] };
import earcut from "../../node_modules/three/src/extras/lib/earcut.js";
import { assetName } from "./mesh-assets.ts";

function requireValid(ok: unknown, message = "Некорректная геометрия модели."): asserts ok {
  if (!ok) throw new Error(message);
}

function color(values: number[], normalized = true) {
  if (values.length < 3) return null;
  requireValid(values.every(Number.isFinite), "Некорректный цвет вершины.");
  const scale = normalized && Math.max(...values) <= 1 ? 255 : 1;
  return values.reduce((v, c) => (v << 8) | Math.min(255, Math.max(0, Math.round(c * scale))), 0);
}

function vertex(mesh: Mesh, coords: number[], rgb: number | null) {
  requireValid(finiteCoordinates(coords) && coords.every((n) => Math.abs(n) <= 1e15));
  requireValid(
    mesh.vertices.length < 1500000,
    "Больше 1,5 млн вершин. Упростите сетку перед импортом.",
  );
  mesh.vertices.push(coords);
  mesh.colors.push(rgb);
}

// Project onto the plane of largest signed area before triangulating concave
// polygons. Preserve indices so barycentric interpolation uses source colors.
function face(
  mesh: Mesh,
  ids: number[],
  tint: number | null,
  texture?: Texture,
  uv?: UV[],
  normal?: Vec3,
) {
  const { vertices, triangles } = mesh;
  requireValid(
    ids.length >= 3 &&
      ids.length <= 65536 &&
      ids.every((i) => Number.isInteger(i) && i >= 0 && i < vertices.length),
    "Грань ссылается на отсутствующую вершину.",
  );
  requireValid(
    triangles.length + ids.length - 2 <= 1000000,
    "Больше миллиона треугольников. Упростите сетку перед импортом.",
  );
  // Use polygon corners here. A shared position may have unrelated UVs on
  // two sides of a seam, even within one material.
  function emit(i: number, j: number, k: number) {
    if (texture && uv)
      triangles.push([ids[i], ids[j], ids[k], tint, texture, uv[i], uv[j], uv[k], normal]);
    else triangles.push([ids[i], ids[j], ids[k], tint]);
  }
  if (ids.length === 3) {
    emit(0, 1, 2);
    return;
  }
  const areas = [0, 0, 0];
  for (let i = 0; i < ids.length; i++) {
    const a = vertices[ids[i]],
      b = vertices[ids[(i + 1) % ids.length]];
    for (let k = 0; k < 3; k++) {
      const j = (k + 1) % 3;
      areas[k] += a[k] * b[j] - a[j] * b[k];
    }
  }
  const u = areas.map(Math.abs).indexOf(Math.max(...areas.map(Math.abs)));
  const coordinates: number[] = [];
  for (const id of ids) coordinates.push(vertices[id][u], vertices[id][(u + 1) % 3]);
  const order = earcut(coordinates);
  for (let i = 0; i < order.length; i += 3) emit(order[i], order[i + 1], order[i + 2]);
}

function index(ref: string, length: number) {
  const raw = Number(ref);
  return raw < 0 ? length + raw : raw - 1;
}

function vector(count: number, args: string[], size: 2): UV;
function vector(count: number, args: string[], size: 3): Vec3;
function vector(count: number, args: string[], size: number) {
  const v = args.slice(0, size).map(Number);
  requireValid(
    count < 1500000 && v.length === size && v.every((x) => Number.isFinite(x) && Math.abs(x) <= 1e9),
    "Проверьте координаты текстуры и нормали OBJ.",
  );
  return v;
}

// Avoid materializing a second array of all lines of a large mesh.
function* statements(source: string) {
  for (const [line] of source.matchAll(/[^\r\n]+/g)) {
    requireValid(line.length <= 4 * 1024 * 1024, "Слишком длинная строка OBJ или MTL.");
    const value = line.split("#", 1)[0].trim();
    if (value) yield value.split(/\s+/);
  }
}

export function parseOBJ(
  text: string,
  mtl = "",
  textures: ReadonlyMap<string, Texture> | null = null,
  libraryName = "",
) {
  const mesh: Mesh = { vertices: [], colors: [], triangles: [] };
  const materials = new Map<string, Material>();
  const uv: UV[] = [],
    normals: Vec3[] = [];
  let current: Material | undefined;
  for (const [op, ...args] of statements(mtl)) {
    if (op === "newmtl") {
      current = {};
      materials.set(args.join(" "), current);
    }
    if (op === "Kd" && current) current.tint = color(args.slice(0, 3).map(Number));
    if (op === "map_Kd" && current && textures) current.map = args.join(" ");
  }
  let material: Material | undefined;
  for (const [op, ...args] of statements(text.replace(/\\\r?\n/g, " "))) {
    if (op === "v") {
      const values = args.map(Number);
      vertex(mesh, values.slice(0, 3), color(values.slice(3, 6)));
    } else if (op === "vt" && textures) uv.push(vector(uv.length, args, 2));
    else if (op === "vn" && textures) normals.push(vector(normals.length, args, 3));
    else if (op === "mtllib" && textures?.size && libraryName) {
      requireValid(
        assetName(args.join(" ")) === assetName(libraryName),
        "Имя выбранного MTL не совпадает с mtllib в OBJ.",
      );
    } else if (op === "usemtl") material = materials.get(args.join(" "));
    else if (op === "f") {
      requireValid(args.length <= 65536, "Слишком большая грань OBJ.");
      const positions = args.map((ref) => index(ref.split("/", 1)[0], mesh.vertices.length));
      if (material?.map != null && positions.every((i) => mesh.colors[i] == null)) {
        if (!material.texture) {
          const name = assetName(material.map);
          requireValid(
            /\.png$/i.test(name) && !material.map.startsWith("-"),
            "Поддерживается только map_Kd с локальным PNG без параметров.",
          );
          const texture = textures?.get(name);
          requireValid(texture, "Выберите вместе с OBJ и MTL файл текстуры " + name + ".");
          material.texture = texture;
        }
        const corners = args.map((ref) => uv[index(ref.split("/", 2)[1], uv.length)]);
        requireValid(corners.every(Boolean), "Грань OBJ ссылается на отсутствующую координату UV.");
        const normal = normals[index(args[0].split("/", 3)[2], normals.length)];
        face(mesh, positions, material.tint ?? null, material.texture, corners, normal);
      } else face(mesh, positions, material?.tint ?? null);
    }
  }
  requireValid(mesh.vertices.length > 0, "OBJ не содержит вершин.");
  return mesh;
}

const numeric = {
  char: "Int8",
  int8: "Int8",
  uchar: "Uint8",
  uint8: "Uint8",
  short: "Int16",
  int16: "Int16",
  ushort: "Uint16",
  uint16: "Uint16",
  int: "Int32",
  int32: "Int32",
  uint: "Uint32",
  uint32: "Uint32",
  float: "Float32",
  float32: "Float32",
  double: "Float64",
  float64: "Float64",
} as const;

type Numeric = keyof typeof numeric;
type Element = {
  name: string;
  count: number;
  props: { name: string; type: Numeric; length: Numeric | false }[];
};
export function parsePLY(bytes: Uint8Array) {
  const mesh: Mesh = { vertices: [], colors: [], triangles: [] };
  const decoder = new TextDecoder("latin1");
  const start = decoder.decode(bytes.subarray(0, 65536));
  const end = /^end_header[ \t]*\r?\n/m.exec(start);
  requireValid(end && /^ply\r?\n/.test(start), "Отсутствует заголовок PLY.");
  let cursor = end.index + end[0].length,
    format = "";
  const elements: Element[] = [];
  for (const line of start.slice(0, end.index).split(/\r?\n/)) {
    const [op, ...tokens] = line.trim().split(/\s+/);
    if (op === "format") format = tokens[0];
    if (op === "element") {
      const count = Number(tokens[1]);
      requireValid(
        Number.isInteger(count) && count >= 0 && count <= 1500000,
        "Недопустимое число элементов PLY.",
      );
      elements.push({ name: tokens[0], count, props: [] });
    }
    if (op === "property") {
      const list = tokens[0] === "list";
      const [type, name] = list ? tokens.slice(2) : tokens;
      const length = list && tokens[1];
      requireValid(
        elements.length && hasKey(numeric, type) && (length === false || hasKey(numeric, length)),
      );
      elements[elements.length - 1].props.push({ name, type, length });
    }
  }
  requireValid(
    ["ascii", "binary_little_endian", "binary_big_endian"].includes(format),
    "Неизвестный формат PLY.",
  );
  const binary = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const ascii =
    format === "ascii" ? new TextDecoder().decode(bytes.subarray(cursor)).matchAll(/\S+/g) : null;
  function read(type: Numeric) {
    if (ascii) {
      const value = Number(ascii.next().value?.[0]);
      requireValid(Number.isFinite(value), "Некорректные данные ASCII PLY.");
      return value;
    }
    const num = numeric[type];
    const value = binary[`get${num}`](cursor, format === "binary_little_endian");
    cursor += Number(num.replace(/\D/g, "")) / 8;
    return value;
  }
  for (const { name, count, props } of elements) {
    const isFloat = props.some((p) => p.name === "red" && numeric[p.type].startsWith("Float"));
    const row = new Map<string, number | number[]>();
    function scalar(key: string) {
      const value = row.get(key);
      requireValid(typeof value === "number");
      return value;
    }
    for (let i = 0; i < count; i++) {
      for (const p of props) {
        if (!p.length) row.set(p.name, read(p.type));
        else {
          const length = read(p.length);
          requireValid(Number.isInteger(length) && length >= 0 && length <= 65536);
          row.set(
            p.name,
            Array.from({ length }, () => read(p.type)),
          );
        }
      }
      const tint = row.has("red")
        ? color([scalar("red"), scalar("green"), scalar("blue")], isFloat)
        : null;
      if (name === "vertex") vertex(mesh, [scalar("x"), scalar("y"), scalar("z")], tint);
      if (name === "face") {
        const ids = row.get("vertex_indices") ?? row.get("vertex_index");
        requireValid(Array.isArray(ids));
        face(mesh, ids, tint);
      }
    }
  }
  requireValid(mesh.vertices.length > 0, "PLY не содержит вершин.");
  return mesh;
}
