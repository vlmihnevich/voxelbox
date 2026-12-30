import type { Project } from "../../scene/project.ts";

// Only the original labels in a bundled example belong to the catalog.
// Never change serialized project data or translate a user's own layer names.
const examples = new WeakMap<{ name: string }, string>();
export function markExample(project: Project) {
  const { nodes, layers, models } = project.state;
  for (const record of [...nodes, ...layers]) examples.set(record, record.name);
  for (const model of models.values())
    for (const layer of model.layers) examples.set(layer, layer.name);
  return project;
}
export function exampleLabel(record: { name: string }) {
  return examples.get(record) === record.name;
}
