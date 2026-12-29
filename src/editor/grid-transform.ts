import {
  mapVec3,
  validSize,
  VoxelVolume,
  type Bounds,
  type Point,
  type Vec3,
  type VoxelWriter,
} from "../model/volume.ts";
import { batch, propertyChange, type Command } from "./history.ts";
import { Mask, selected, visitOccupied } from "./mask.ts";
import { extent, occupiedBounds } from "./region.ts";
import type { EditorSession } from "./session.ts";

type Operation =
  | { kind: "half" }
  | { kind: "rotate"; axis: number; turns: number }
  | { kind: "angle"; axis: number; degrees: number }
  | { kind: "flip" | "mirror" | "diagonal"; axis: number }
  | { kind: "shear"; axis: number; first: number; second: number }
  | { kind: "scale" | "repeat"; factors: Point };
type Plan = { size: Point; write: (set: VoxelWriter) => void };

// Prefer the first occupied sample of each 2³ block in XYZ storage
// order, even across chunk boundaries. The priority buffer is at most 2 MiB.
export function halve(source: VoxelVolume, low: Point, span: Point, origin: Point, set: VoxelWriter) {
  const priority = new Uint8Array(span[0] * span[1] * span[2]);
  source.forEach((x, y, z, index) => {
    x -= low[0];
    y -= low[1];
    z -= low[2];
    const i = x >> 1,
      j = y >> 1,
      k = z >> 1;
    const at = i + span[0] * (j + span[1] * k);
    const rank = 8 - ((x & 1) + 2 * (y & 1) + 4 * (z & 1));
    if (rank > priority[at]) {
      priority[at] = rank;
      set(i + origin[0], j + origin[1], k + origin[2], index);
    }
  });
}

// Store a short lookup per axis so repeated tiles can be written directly
// into the final volume, without building any intermediate copies.
function resizeContent(source: VoxelVolume, box: Bounds, repeat: boolean, factors: Point): Plan | null {
  if (!factors.every((n) => Number.isFinite(n) && n > 0 && (!repeat || Number.isInteger(n))))
    return null;
  const old = extent(box);
  const span = mapVec3(old, (n, i) => Math.max(1, Math.round(n * factors[i])));
  if (!validSize(span)) return null;
  const size = mapVec3(source.size, (n, i) => Math.max(n, span[i]));
  const origin = mapVec3(box.min, (n, i) =>
    Math.max(0, Math.min(size[i] - span[i], n + Math.ceil((old[i] - span[i]) / 2))),
  );
  const [xs, ys, zs] = old.map((width, i) => {
    const table = Array.from({ length: width }, (): number[] => []);
    for (let j = 0; j < span[i]; j++) {
      const index = repeat ? j % width : Math.floor((j * width) / span[i]);
      table[index].push(origin[i] + j);
    }
    return table;
  });
  const [a, b, c] = box.min;
  return {
    size,
    write: (set) =>
      source.forEach((x, y, z, color) => {
        for (const k of zs[z - c])
          for (const j of ys[y - b]) for (const i of xs[x - a]) set(i, j, k, color);
      }),
  };
}

function rotateContent(source: VoxelVolume, box: Bounds, axis: number, degrees: number): Plan | null {
  if (!Number.isFinite(degrees)) return null;
  const angle = ((degrees % 360) * Math.PI) / 180;
  const cos = degrees % 90 ? Math.cos(angle) : Math.round(Math.cos(angle));
  const sin = degrees % 90 ? Math.sin(angle) : Math.round(Math.sin(angle));
  const a = (axis + 1) % 3,
    b = (axis + 2) % 3;
  const span = extent(box);
  const center = mapVec3(box.min, (n, i) => (n + box.max[i]) / 2);
  const width = Math.abs(span[a] * cos) + Math.abs(span[b] * sin);
  const height = Math.abs(span[a] * sin) + Math.abs(span[b] * cos);
  const size = source.size;
  // Inverse lookup around the occupied centre keeps even axes halfway
  // between cells. Test the full footprint so a rotated corner cannot vanish.
  return {
    size,
    write(set) {
      const p: Vec3 = [0, 0, 0];
      for (let j = Math.ceil(center[b] - height / 2); j <= center[b] + height / 2; j++)
        for (let i = Math.ceil(center[a] - width / 2); i <= center[a] + width / 2; i++) {
          const u = i - center[a],
            v = j - center[b];
          p[a] = Math.floor(center[a] + cos * u + sin * v + 0.5);
          p[b] = Math.floor(center[b] - sin * u + cos * v + 0.5);
          if (p[a] < box.min[a] || p[a] > box.max[a] || p[b] < box.min[b] || p[b] > box.max[b])
            continue;
          for (let k = box.min[axis]; k <= box.max[axis]; k++) {
            p[axis] = k;
            const color = source.get(...p);
            if (!color) continue;
            if (axis === 0) set(k, i, j, color);
            if (axis === 1) set(j, k, i, color);
            if (axis === 2) set(i, j, k, color);
          }
        }
    },
  };
}

function planTransform(source: VoxelVolume, masked: boolean, op: Operation): Plan | null {
  const box = occupiedBounds([source]);
  if (!box) return null;
  if (op.kind === "half") {
    const old = extent(box);
    const span = mapVec3(old, (n) => Math.ceil(n / 2));
    const origin = mapVec3(box.min, (n, i) => n + Math.ceil((old[i] - span[i]) / 2));
    return { size: source.size, write: (set) => halve(source, box.min, span, origin, set) };
  }
  if (op.kind === "scale" || op.kind === "repeat")
    return resizeContent(source, box, op.kind === "repeat", op.factors);
  if (!("axis" in op) || ![0, 1, 2].includes(op.axis)) return null;
  const { axis } = op;
  if (op.kind === "angle") return rotateContent(source, box, axis, op.degrees);

  const a = (axis + 1) % 3,
    b = (axis + 2) % 3;
  const size: Vec3 = [...source.size];
  const local = masked && (op.kind === "flip" || op.kind === "rotate");
  const origin: Point = local ? box.min : [0, 0, 0];
  const span = local ? extent(box) : source.size;
  const turns = op.kind === "rotate" ? ((op.turns % 4) + 4) % 4 : 0;
  if (!Number.isInteger(turns) || (op.kind === "rotate" && !turns)) return null;
  if (op.kind === "diagonal") size[a] = size[b] = Math.max(span[a], span[b]);
  if (turns % 2 && !masked) [size[a], size[b]] = [size[b], size[a]];
  return {
    size,
    write(set) {
      const p: Vec3 = [0, 0, 0];
      source.forEach((x, y, z, color) => {
        p[0] = x;
        p[1] = y;
        p[2] = z;
        const u = p[a] - origin[a],
          v = p[b] - origin[b];
        if (op.kind === "shear") {
          p[a] += Math.round(p[axis] * op.first);
          p[b] += Math.round(p[axis] * op.second);
        } else if (op.kind === "rotate") {
          p[a] = origin[a] + (turns === 1 ? span[b] - 1 - v : turns === 2 ? span[a] - 1 - u : v);
          p[b] = origin[b] + (turns === 1 ? u : turns === 2 ? span[b] - 1 - v : span[a] - 1 - u);
        } else if (op.kind === "diagonal") {
          if (u < v) return;
          if (u > v) set(x, y, z, color);
          p[a] = origin[a] + v;
          p[b] = origin[b] + u;
        } else {
          const opposite = 2 * origin[axis] + span[axis] - 1 - p[axis];
          if (op.kind === "mirror") {
            if (p[axis] > opposite) return;
            if (p[axis] < opposite) set(x, y, z, color);
          }
          p[axis] = opposite;
        }
        set(p[0], p[1], p[2], color);
      });
    },
  };
}

export function transformGrid(s: EditorSession, op: Operation) {
  if (!s.editable || s.placement) return false;
  const { doc, active, selection } = s;
  // The viewport projection is monochrome. Keep palette indices here.
  const source = selection ? new VoxelVolume(doc.size) : active.volume;
  if (selection)
    visitOccupied(active.volume, selection, (x, y, z, color) => source.set(x, y, z, color));
  const plan = planTransform(source, !!selection, op);
  if (!plan) return false;
  const { size } = plan;
  const resized = size.some((v, i) => v !== doc.size[i]);
  if (resized && doc.layers.some((layer) => layer.locked && layer.volume.count)) return false;
  const [a, b, c] = mapVec3(size, (v, i) => (v >> 1) - (doc.size[i] >> 1));
  const changes: (Command | null)[] = [];
  let bytes = 0,
    overflow = false;
  const nextMask = selection && new Mask(size);
  for (const layer of doc.layers) {
    if (layer !== active && !resized) continue;
    const next = new VoxelVolume(size);
    // Other layers, including hidden ones, stay in world coordinates.
    if (layer !== active || selection)
      layer.volume.forEach((x, y, z, index) => {
        if (layer === active && selected(selection, x, y, z)) return;
        if (!next.contains(x + a, y + b, z + c)) overflow = true;
        else next.set(x + a, y + b, z + c, index);
      });
    if (layer === active) {
      let written = false;
      plan.write((x, y, z, color) => {
        if (!next.contains(x, y, z)) {
          overflow = true;
          return;
        }
        written = true;
        next.set(x, y, z, color);
        nextMask?.add(x, y, z);
      });
      if (!written || next.sameCells(layer.volume)) return false;
    }
    if (overflow) return false;
    changes.push(propertyChange(layer, "volume", next));
    bytes += Math.max(layer.volume.allocatedChunks, next.allocatedChunks) * 608;
  }
  if (resized) changes.push(propertyChange(doc, "size", Object.freeze(size)));
  const command = batch(changes);
  if (!command) return false;
  command.bytes = bytes;
  if (!s.execute(command)) return false;
  s.setSelection(nextMask?.selection() ?? null);
  return true;
}
