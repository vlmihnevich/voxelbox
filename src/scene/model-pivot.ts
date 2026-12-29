import type { VoxelDocument } from "../model/document.ts";
import type { Point } from "../model/volume.ts";
import type { Project } from "./project.ts";
import { propertyChange } from "../editor/history.ts";
import { point, vector, type Transform } from "./transform.ts";

// Cropping changes local coordinates. Each instance needs the same local
// correction, rotated into its own parent space at every transform key.
export function adjustModelPivot(project: Project, model: VoxelDocument, delta: Point) {
  const state = project.state;
  const nodes = state.nodes.slice();
  let changed = false;
  const offset = (pose: Transform) => point(pose, delta);
  for (const [i, node] of nodes.entries()) {
    if (!node.model) continue;
    const base = state.models.get(node.model) === model;
    if (!base && !node.shapes.some((key) => state.models.get(key.model) === model)) continue;

    // A pose shared with other shape frames cannot be moved independently.
    // Leave those tracks (and uncommitted draft shapes) untouched.
    if (!base || node.shapes.some((key) => state.models.get(key.model) !== model)) return null;
    if (project.graph.byId.get(node.id)?.locked) return null;
    const t = offset(node);
    const keys = node.keys.map((key) => ({ ...key, t: offset(key) }));
    if (!vector(t) || !keys.every((key) => vector(key.t))) return null;
    nodes[i] = { ...node, t, keys };
    changed = true;
  }
  if (!changed) return null;
  const command = propertyChange(project.doc, "state", { ...state, nodes });
  if (command) command.bytes = 256 + nodes.length * 8;
  return command;
}
