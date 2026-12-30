import type { Project } from "../../scene/project.ts";
import type { VoxelDocument } from "../../model/document.ts";
import { translate } from "./locale.ts";

// Only the original labels in a bundled example belong to the catalog.
// Never change serialized project data or translate a user's own layer names.
type Named = { name: string };
const examples = new WeakMap<Named, string>();
const paletteRows = new WeakMap<VoxelDocument, readonly string[]>();
export function markDefaultName(record: Named) {
  examples.set(record, record.name);
}
export function markExample(project: Project) {
  const { nodes, layers, models } = project.state;
  const notes = project.doc.notes.slice();
  for (const record of [...nodes, ...layers]) markDefaultName(record);
  for (const model of models.values()) {
    for (const layer of model.layers) markDefaultName(layer);
    if (notes.length) paletteRows.set(model, notes);
  }
  return project;
}
export function exampleLabel(record: Named) {
  return examples.get(record) === record.name;
}

// Text inputs and palette notes are intentionally outside the DOM translator.
export function displayName(record: Named) {
  return exampleLabel(record) ? translate(record.name) : record.name;
}
export function displayNote(model: VoxelDocument, index: number) {
  const note = model.notes?.[index] ?? "";
  return note && paletteRows.get(model)?.[index] === note ? translate(note) : note;
}
