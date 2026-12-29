import { isList, isRecord } from "../model/values.ts";
import { validSize } from "../model/volume.ts";
import { filterActions, type FilterOptions, type FilterData, type FilterBytes } from "./filters.ts";
import type { ShaderOptions } from "./filters-shader.ts";

function bytes(value: unknown): value is FilterBytes {
  return value instanceof Uint8Array && value.buffer instanceof ArrayBuffer;
}

function snapshot(value: unknown): value is FilterData {
  if (!isRecord(value) || !validSize(value.size)) return false;
  const [w, h, d] = value.size;
  const { source, mask } = value;
  return (
    bytes(source) &&
    source.length === w * h * d &&
    (mask === null || (bytes(mask) && mask.length === source.length))
  );
}

const finite = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);
const flags = (value: unknown) =>
  value === undefined ||
  (isList(value) && value.length === 3 && [0, 1, 2].every((i) => typeof value[i] === "boolean"));

function settings(value: unknown): value is FilterOptions | ShaderOptions {
  if (!isRecord(value)) return false;
  const { action, color, iterations, seed } = value;
  if (
    !finite(color) ||
    !Number.isInteger(color) ||
    color < 1 ||
    color > 255 ||
    (iterations !== undefined && !Number.isInteger(iterations)) ||
    (seed !== undefined && !finite(seed))
  )
    return false;
  if (action === "shader") {
    const { args, code, origin, palette, indices, frame, frameCount } = value;
    return (
      typeof code === "string" &&
      (args === undefined || (isList(args) && args.length <= 16 && Array.from(args).every(finite))) &&
      flags(value.mirror) &&
      flags(value.axes) &&
      (origin === undefined ||
        (isList(origin) && origin.length === 3 && [0, 1, 2].every((i) => finite(origin[i])))) &&
      (palette === undefined || (palette instanceof Uint32Array && palette.length === 256)) &&
      (indices === undefined ||
        (isList(indices) &&
          indices.length <= 256 &&
          Array.from(indices).every((i) => finite(i) && Number.isInteger(i) && i >= 0 && i <= 255))) &&
      (frame === undefined || finite(frame)) &&
      (frameCount === undefined || finite(frameCount))
    );
  }
  const { operation, scale, amount, neighbors } = value;
  return (
    filterActions.some((name) => name === action) &&
    (operation === undefined ||
      operation === "add" ||
      operation === "erase" ||
      operation === "replace" ||
      operation === "paint") &&
    (scale === undefined || (finite(scale) && scale > 0)) &&
    (amount === undefined || finite(amount)) &&
    (neighbors === undefined || neighbors === 6 || neighbors === 26)
  );
}

export function readFilterRequest(message: unknown) {
  const invalid = "Некорректные данные или параметры фильтра.";
  if (!isRecord(message) || !isRecord(message.data)) throw Error(invalid);
  // Standalone shader tools omit the mask for a complete volume. Bring both
  // wire formats to the editor's single representation without copying cells.
  const raw = message.data;
  const data = raw.mask === undefined ? { ...raw, mask: null } : raw;
  if (!snapshot(data) || !settings(message.options)) throw Error(invalid);
  return { data, options: message.options };
}

// The owning snapshot checks the expected number of cells and document revision.
export function readFilterResult(message: unknown) {
  if (isRecord(message)) {
    if (typeof message.error === "string") throw Error(message.error);
    const { before, after } = message;
    if (bytes(before) && bytes(after) && before.length === after.length) return { before, after };
  }
  throw Error("Некорректный ответ фильтра.");
}
