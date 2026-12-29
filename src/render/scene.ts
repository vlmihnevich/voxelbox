import { mapVec3, type Point, type Vec3, type VoxelWriter } from "../model/volume.ts";
import type { VoxelDocument } from "../model/document.ts";
import type { OrbitCamera } from "../view/camera.ts";
import { gridExtent, sparseGrid, visitVolume, type RenderVolume } from "./atlas.ts";
import { packSurface, isSurface } from "./isosurface.ts";
import {
  normalizeMaterial,
  lensAngles,
  emissionEnergy,
  supportsEmission,
  type RenderSettings,
} from "../model/materials.ts";

export type RenderCamera = Pick<OrbitCamera, "update" | "target">;
export type RenderView = ReturnType<typeof viewParameters>;
export type PackedScene = {
  size: Point;
  coarse: Point;
  atlasSize: Point;
  roots?: Point;
  tableSize?: Point;
  cells: Uint8Array;
  blocks: Uint8Array | Uint32Array;
  paged: boolean;
  marching?: boolean;
  lights: Float32Array;
  lightCount: number;
};

const linear = (x: number) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);

// The lighting control and the path tracer use the same world-space axes.
export function sunVector({ sunYaw, sunPitch }: Pick<RenderSettings, "sunYaw" | "sunPitch">): Vec3 {
  const yaw = (sunYaw * Math.PI) / 180;
  const pitch = (sunPitch * Math.PI) / 180;
  return [Math.cos(yaw) * Math.cos(pitch), Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch)];
}

export function linearRGB(rgb: number, inputGamma = 0) {
  return [rgb >> 16, (rgb >> 8) & 255, rgb & 255].map((x) =>
    inputGamma ? (x / 255) ** inputGamma : linear(x / 255),
  );
}

export function materialTable(doc: Pick<VoxelDocument, "materials" | "palette">, inputGamma = 0) {
  // One palette lookup per row. Keep all BRDF coefficients in linear space.
  const data = new Float32Array(256 * 4 * 4);
  for (let i = 1; i < 256; i++) {
    const m = normalizeMaterial(doc.materials?.[i]);
    const medium = [null, "absorb", "scatter", "emit", "sss"].indexOf(m.medium ?? null);
    data.set(
      [...linearRGB(doc.palette[i], inputGamma), supportsEmission(m) ? emissionEnergy(m) : 0],
      i * 4,
    );
    data.set(
      [m.metalness ?? 0, m.roughness ?? 0, m.type === "media" ? 1 : (m.transmission ?? 0), m.ior ?? 1],
      (256 + i) * 4,
    );
    data.set([m.density ?? 0, m.specular ?? 0, m.phase ?? 0, medium], (512 + i) * 4);
    data[(768 + i) * 4] = m.ldr ?? 0;
  }
  return data;
}

// Only the active emitter set and the transmissivity of adjacent materials
// affect which light faces are selectable. Other edits just replace 16 KiB.
export function emitterKey(table: Float32Array) {
  let emitters = "",
    transparent = "";
  for (let i = 1; i <= 255; i++) {
    if (table[i * 4 + 3] > 0 && !table[(512 + i) * 4 + 3]) emitters += String.fromCharCode(i);
    if (table[(256 + i) * 4 + 2] > 0) transparent += String.fromCharCode(i);
  }
  return emitters ? emitters + "\0" + transparent : "";
}

// Bound memory for rare scenes consisting entirely of lights. Large emitters
// still contribute via ordinary BSDF sampling when the direct sampler is off.
const MAX_LIGHT_FACES = 65536;
export function packScene(
  volume: RenderVolume,
  materials: Float32Array,
  settings: Pick<RenderSettings, "shape" | "sparseVolume">,
  max3D?: number,
): PackedScene {
  return isSurface(settings.shape)
    ? packSurface(volume, settings.sparseVolume, max3D)
    : packVolume(volume, materials, settings.sparseVolume, max3D);
}

function denseGrid(size: Point) {
  const coarse = mapVec3(size, (n) => Math.ceil(n / 8));
  const blocks = new Uint8Array(coarse[0] * coarse[1] * coarse[2]);
  const cells = new Uint8Array(size[0] * size[1] * size[2]);
  return { size, coarse, blocks, cells, atlasSize: size, paged: false };
}

export function packVolume(
  volume: RenderVolume,
  materials: Float32Array,
  sparse = false,
  max3D?: number,
): PackedScene {
  const [nx, ny] = volume.size;
  const atlas = gridExtent(volume.size) > 256 || sparse ? sparseGrid(volume, false, max3D) : null;
  const grid = atlas?.grid ?? denseGrid(volume.size);
  const { coarse, cells, blocks } = grid;
  const faces: number[] = [];
  let overflow = false;
  const add: VoxelWriter = (x, y, z, index) => {
    if (atlas) cells[atlas.offset(x, y, z)] = index;
    else {
      cells[x + nx * (y + ny * z)] = index;
      blocks[(x >> 3) + coarse[0] * ((y >> 3) + coarse[1] * (z >> 3))] = 1;
    }
    if (overflow || !materials[index * 4 + 3] || materials[(512 + index) * 4 + 3]) return;
    const cell: Vec3 = [x, y, z];
    for (let dir = 0; dir < 6; dir++) {
      const axis = dir >> 1,
        step = dir % 2 ? 1 : -1;
      cell[axis] += step;
      const neighbor = volume.get(...cell);
      cell[axis] -= step;
      if (neighbor && !materials[(256 + neighbor) * 4 + 2]) continue;
      if (faces.length >= MAX_LIGHT_FACES * 4) {
        overflow = true;
        faces.length = 0;
        return;
      }
      faces.push(x, y, z, index * 8 + dir);
    }
  };
  visitVolume(volume, add);
  const lightCount = faces.length / 4;
  const lights = new Float32Array(Math.max(1, Math.ceil(lightCount / 256)) * 256 * 4);
  lights.set(faces);
  return { ...grid, lights, lightCount };
}

// THREE's projection matrix includes off-centre orthographic framing, camera
// zoom and perspective field of view. The shader uses the same camera basis.
export function viewParameters(
  camera: RenderCamera,
  width: number,
  height: number,
  size: Point,
  projection: RenderSettings["projection"],
  settings?: RenderSettings,
) {
  const view = camera.update(width, height);
  const world = view.matrixWorld.elements;
  const proj = view.projectionMatrix.elements;
  const orthographic = "isOrthographicCamera" in view && view.isOrthographicCamera;
  if (projection === "vox") projection = orthographic ? "camera" : "perspective";
  const right: Vec3 = [world[0], world[1], world[2]];
  const up: Vec3 = [world[4], world[5], world[6]];
  const forward: Vec3 = [-world[8], -world[9], -world[10]];
  const eye: Vec3 = [world[12], world[13], world[14]];
  let distance = forward.reduce((sum, n, i) => sum + (camera.target[i] - eye[i]) * n, 0);
  if (orthographic) {
    // The raster camera may sit thousands of units away. Bring its ray plane
    // close to the box to avoid float precision loss on near-parallel rays.
    const scaled = settings
      ? [settings.scaleX, settings.scaleY, settings.scaleZ].map((n, i) => size[i] * Math.max(1, n))
      : size;
    const orthoDistance =
      projection === "camera"
        ? 2 + Math.hypot(...scaled) + Math.hypot(...camera.target)
        : Math.max(1, 2 / proj[5]);
    for (let i = 0; i < 3; i++) eye[i] += forward[i] * (distance - orthoDistance);
    distance = orthoDistance;
  }
  const lens = lensAngles[projection];
  const lensAngle = (Math.min(lens.max, settings?.fov ?? lens.initial) * Math.PI) / 180;
  const tangent = projection === "perspective" ? Math.tan(lensAngle / 2) : 0;
  const frustum: [number, number, number, number] =
    projection === "perspective"
      ? [(tangent * width) / height, tangent, 0, 0]
      : [
          1 / proj[0],
          1 / proj[5],
          orthographic ? -proj[12] : proj[8],
          orthographic ? -proj[13] : proj[9],
        ];
  return {
    right,
    up,
    forward,
    eye,
    distance,
    orthographic: orthographic && projection === "camera",
    frustum,
    lensAngle,
  };
}

export function focusDepth(settings: RenderSettings, view: RenderView) {
  return settings.focusLocked ? settings.focusDistance : Math.max(0.01, view.distance + settings.focus);
}

export function resolution(settings: RenderSettings, w: number, h: number) {
  let width = settings.sizeMode === "custom" ? settings.width : w * settings.scale;
  let height = settings.sizeMode === "custom" ? settings.height : h * settings.scale;
  // Two 32-bit float RGBA images can consume considerable GPU memory.
  const scale = Math.min(1, 4096 / Math.max(width, height), Math.sqrt(8388608 / (width * height)));
  return [width, height].map((value) => Math.max(1, Math.round(value * scale)));
}

export const displayKeys = new Set([
  "sparseVolume", // Texture layout has no effect on accumulated radiance.
  "samples",
  "tone",
  "exposure",
  "saturation",
  "gamma",
  "contrast",
  "vignette",
  "denoise",
  "guided",
  "bloomEnabled",
  "bloom",
  "threshold",
  "radius",
  "bloomAspect",
]);

export function pathKey(settings: RenderSettings, view: RenderView, width: number, height: number) {
  return JSON.stringify([
    view,
    width,
    height,
    (Object.keys(settings) as (keyof RenderSettings)[])
      .filter((k) => !displayKeys.has(k))
      .sort()
      .map((k) => [k, settings[k]]),
  ]);
}

// Inverse of the shader's pinhole ray, in CSS pixels. Explicit image sizes
// use object-fit: contain, so clicks in the letterbox have no scene ray.
export function imageRay(
  x: number,
  y: number,
  canvas: Pick<HTMLCanvasElement, "clientWidth" | "clientHeight">,
  view: RenderView,
  width: number,
  height: number,
  projection: RenderSettings["projection"],
) {
  const { clientWidth: w, clientHeight: h } = canvas;
  const scale = Math.min(w / width, h / height);
  const u = (2 * x - w) / (width * scale);
  const v = (h - 2 * y) / (height * scale);
  if (Math.abs(u) > 1 || Math.abs(v) > 1 || !scale) return null;
  const { forward, right, up, eye, orthographic, frustum, lensAngle } = view;
  const origin: Vec3 = [...eye];
  let a = (u + frustum[2]) * frustum[0],
    b = (v + frustum[3]) * frustum[1],
    c = 1;
  if (projection === "panorama") {
    const latitude = (v * lensAngle) / 4;
    a = Math.cos(latitude) * Math.sin((u * lensAngle) / 2);
    b = Math.sin(latitude);
    c = Math.cos(latitude) * Math.cos((u * lensAngle) / 2);
  } else if (projection === "stereo") {
    const tangent = Math.tan(lensAngle / 4);
    const q = ((u * width) / height) * tangent,
      r = v * tangent;
    a = 2 * q;
    b = 2 * r;
    c = 1 - q * q - r * r;
  } else if (projection === "fisheye") {
    const length = Math.min(width, height);
    const q = (u * width) / length,
      r = (v * height) / length;
    const radius = Math.hypot(q, r);
    if (radius > 1) return null;
    const theta = (radius * lensAngle) / 2;
    a = radius ? (q * Math.sin(theta)) / radius : 0;
    b = radius ? (r * Math.sin(theta)) / radius : 0;
    c = Math.cos(theta);
  } else if (orthographic) {
    for (let i = 0; i < 3; i++) origin[i] += right[i] * a + up[i] * b;
    a = b = 0;
  }
  const d = mapVec3(forward, (n, i) => n * c + right[i] * a + up[i] * b);
  const length = Math.hypot(...d);
  const direction = mapVec3(d, (n) => n / length);
  const axial = direction.reduce((s, n, i) => s + n * forward[i], 0);
  return {
    origin,
    direction,
    focusFactor: ["camera", "vox", "perspective"].includes(projection) ? axial : 1,
  };
}
