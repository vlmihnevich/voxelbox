import { isList } from "../model/values.ts";
import type { VoxDictionary } from "../model/materials.ts";
import type { SceneData, SceneNode } from "../scene/graph.ts";
import { check } from "./vox-binary.ts";

export const animated = (node: SceneNode) => node.keys.length > 0 || node.shapes.length > 0;

export function rateNoteConflict(notes?: readonly string[]) {
  if (!isList(notes)) return "Включите передачу заметок.";
  if (notes.length > 32) return "В проекте больше 32 заметок. MagicaVoxel сохраняет только первые 32.";
  if (notes.length === 32 && notes[31] !== "")
    return "Заметка 32 занята. Её текст сохранится без изменений.";
  return "";
}

// At most 15 ASCII bytes. Pack the two integers in radix 33 and multiply by
// an odd constant modulo 2^16, so distinct valid pairs have distinct checks.
function signature(fps: number, count: number) {
  const check = ((fps * 33 + count) * 40503) & 0xffff;
  return `VB1F${fps}N${count}#${check.toString(16).padStart(4, "0")}`;
}

export function withRateNote({
  nodes,
  notes,
  timeline,
}: Pick<SceneData, "nodes" | "timeline"> & { notes?: string[] }) {
  check(nodes.some(animated), "Для переноса частоты нужны ключи анимации.");
  const reason = rateNoteConflict(notes);
  check(!reason && notes, reason);
  const copy = notes.slice();
  while (copy.length < 32) copy.push("");
  copy[31] = signature(timeline.fps, notes.length);
  return copy;
}

// Only touch the decoder's private NOTE array. MagicaVoxel drops custom META
// keys. Voxelbox keeps an explicit witness to distinguish verbatim user text.
export function readRateNote(notes: string[], meta?: VoxDictionary) {
  if (notes.length !== 32) return;
  const marker = notes[31];
  if (meta?._vb_rate_note != null ? meta._vb_rate_note !== marker : meta?._vb_fps != null) return;
  const match = /^VB1F(\d{1,3})N(\d{1,2})#[0-9a-f]{4}$/.exec(marker);
  if (!match) return;
  const fps = Number(match[1]),
    count = Number(match[2]);
  if (fps < 1 || fps > 120 || count > 32 || marker !== signature(fps, count)) return;
  notes[31] = "";
  // Retain edits in the padding, including whitespace and intermediate blanks.
  while (notes.length > count && notes.at(-1) === "") notes.pop();
  return fps;
}
