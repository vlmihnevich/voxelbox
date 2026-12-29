import type { VoxelDocument } from "../model/document.ts";
import { DataUtils } from "three";
import {
  MAX_ENVIRONMENT_BYTES,
  normalizeSettings,
  validateEnvironment,
  visitEnvironment,
  type EnvironmentSource,
} from "../model/materials.ts";

// RGBE uses an 8-bit shared exponent. A 128 KiB lookup table avoids three
// exponentiations and half-float conversions per pixel of a large panorama.
let halfTable: Uint16Array | undefined;
function channelTable() {
  if (halfTable) return halfTable;
  halfTable = new Uint16Array(65536);
  for (let e = 1; e < 256; e++) {
    const scale = 2 ** (e - 128) / 255;
    for (let i = 0; i < 256; i++)
      halfTable[(e << 8) + i] = DataUtils.toHalfFloat(Math.min(i * scale, 65504));
  }
  return halfTable;
}

export type EnvironmentImage = ReturnType<typeof decodeEnvironment>;
export function decodeEnvironment(input: unknown) {
  const source = validateEnvironment(input);
  const lut = channelTable();
  let width = 0,
    height = 0,
    data = new Uint16Array(),
    offset = 0;
  visitEnvironment(source, {
    start(w, h) {
      width = w;
      height = h;
      data = new Uint16Array(width * height * 4);
    },
    row(pixels, step, channel) {
      for (let x = 0; x < width; x++) {
        const p = x * step,
          exponent = pixels[p + 3 * channel] << 8;
        data[offset++] = lut[exponent + pixels[p]];
        data[offset++] = lut[exponent + pixels[p + channel]];
        data[offset++] = lut[exponent + pixels[p + 2 * channel]];
        data[offset++] = 0x3c00;
      }
    },
  });
  return { source, name: source.name, width, height, data };
}

export async function readEnvironment(file: File) {
  if (file.size > MAX_ENVIRONMENT_BYTES) throw new Error("Для окружения выберите файл HDR до 64 МиБ.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const name = file.name.split(/[\\/]/).at(-1);
  return decodeEnvironment({ name, bytes });
}

function equalSource(before: EnvironmentSource | null, next: EnvironmentSource | null) {
  if (before === next) return true;
  if (!before || !next || before.name !== next.name || before.bytes.length !== next.bytes.length)
    return false;
  for (let i = 0; i < next.bytes.length; i++) if (before.bytes[i] !== next.bytes[i]) return false;
  return true;
}

// Undo retains source bytes, never the much larger decoded GPU texture.
export function environmentChange(
  doc: Pick<VoxelDocument, "environment" | "render">,
  next: EnvironmentSource | null,
  reset = false,
) {
  const before = doc.environment ?? null;
  const settings = doc.render;
  // Selecting a file also selects its lighting. Removing it restores the
  // procedural sky without clearing the user's sky or IBL parameters.
  const mode = next ? "ibl" : "auto";
  const changeMode = mode !== (settings?.environmentMode ?? "auto");
  if (equalSource(before, next) && !changeMode && !(reset && Object.keys(settings ?? {}).length))
    return null;
  const after = reset
    ? {}
    : changeMode
      ? normalizeSettings({ ...settings, environmentMode: mode })
      : settings;
  return {
    shared: true,
    chunks: [],
    bytes: 256 + (before?.bytes.length ?? 0) + (next?.bytes.length ?? 0),
    redo() {
      doc.environment = next;
      if (settings !== after) doc.render = after;
    },
    undo() {
      doc.environment = before;
      if (settings !== after) doc.render = settings;
    },
  };
}
