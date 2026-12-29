import type { EditorSession } from "../editor/session.ts";
import type { VoxelDocument } from "../model/document.ts";
import type { Project } from "../scene/project.ts";
import { isList, isRecord } from "../model/values.ts";
import type { ParsedCommand, ScopedCommand, Scope } from "./console-context.ts";
import { requireValue } from "./console-values.ts";
import { paletteCheckpoint } from "./console-palette.ts";

// The scene graph is persistent. Compare changed records only. Never traverse
// the actual document, a WebGL resource or an arbitrary palette data source.
function sameRecord(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (!a || !b || typeof a !== "object" || typeof b !== "object") return false;
  if (isList(a)) return isList(b) && a.length === b.length && a.every((v, i) => sameRecord(v, b[i]));
  if (!isRecord(a) || !isRecord(b)) return false;
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every((k) => Object.hasOwn(b, k) && sameRecord(a[k], b[k]))
  );
}

function modelCheckpoint(doc: VoxelDocument) {
  const layers = doc.layers.map(({ name, visible, locked, volume }) => ({
    name,
    visible,
    locked,
    volume: volume.clone(),
  }));
  return () =>
    layers.length === doc.layers.length &&
    layers.every((a, i) => {
      const b = doc.layers[i];
      return (
        a.name === b.name &&
        a.visible === b.visible &&
        a.locked === b.locked &&
        a.volume.sameCells(b.volume)
      );
    });
}

function sceneCheckpoint(p: Project, commands: ParsedCommand[]) {
  const before = p.state;
  // World transforms replace nodes, never model bytes. World paint is the
  // exception and can mutate a shared, already existing document in place.
  const inspectCells = commands.some(({ name, args }) => name === "object" && args[0] === "paint");
  const models = Array.from(before.models, ([id, doc]) => ({
    id,
    doc,
    revision: doc.revision,
    unchanged: inspectCells ? modelCheckpoint(doc) : null,
  }));
  return () => {
    const state = p.state;
    return (
      before.patterns === state.patterns &&
      models.length === state.models.size &&
      sameRecord(before.nodes, state.nodes) &&
      sameRecord(before.layers, state.layers) &&
      sameRecord(before.timeline, state.timeline) &&
      models.every(
        ({ id, doc, revision, unchanged }) =>
          doc === state.models.get(id) && (revision === doc.revision || unchanged?.()),
      )
    );
  };
}

// Used once per multi-command line, never on pointer motion or single edits.
// The palette-only path needs a fixed 256-slot snapshot and no voxel copies.
export function commandCheckpoint(
  session: EditorSession,
  project: Project | undefined,
  commands: ScopedCommand[],
  scope: (c: ScopedCommand) => Scope,
) {
  if (commands.length < 2) return null;
  const resources = paletteCheckpoint(session.doc);
  if (commands.some((c) => scope(c) === "scene")) {
    requireValue(project, "Сцена недоступна.");
    const unchanged = sceneCheckpoint(project, commands);
    return () => resources() && unchanged();
  }
  if (
    commands.every(
      (c) => scope(c) === "shared" || ["pal", "pal_sel", "color", "rgb", "pal_add"].includes(c.name),
    )
  )
    return resources;
  const unchanged = modelCheckpoint(session.doc);
  return () => resources() && unchanged();
}
