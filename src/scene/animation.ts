import type { Project } from "./project.ts";
import type { SceneNode } from "./graph.ts";
import type { VoxelDocument } from "../model/document.ts";
import type { Timeline, ShapeKey, TransformKey } from "./frames.ts";
import { differs, lookup } from "./state.ts";
import { insertKey, moveKeys, validFrame } from "./frames.ts";
import { copyModel } from "./graph.ts";
import { retainedModels, unlocked } from "./objects.ts";

export const tracks = ["keys", "shapes"] as const;
export type Track = (typeof tracks)[number];
export type FrameChange = {
  action: "delete" | "reverse" | "copy" | "move";
  delta?: number;
  frames: ReadonlySet<number>;
  local?: boolean;
  track?: Track;
};
export function updateTimeline(project: Project, patch: Partial<Timeline>) {
  const timeline = { ...project.state.timeline, ...patch };
  if (
    !validFrame(timeline.start) ||
    !validFrame(timeline.end) ||
    timeline.start > timeline.end ||
    !Number.isInteger(timeline.fps) ||
    timeline.fps < 1 ||
    timeline.fps > 120
  )
    return false;
  if (!differs(project.state.timeline, patch)) return false;
  const changed = project.commit({ timeline });
  if (changed) project.setFrame(Math.min(timeline.end, Math.max(timeline.start, project.doc.frame)));
  return changed;
}
export function keyFrames(project: Project, local = false) {
  const relevant = local ? project.selected.map((it) => it.node) : project.state.nodes;
  const frames = new Map<number, Set<Track>>();
  for (const node of relevant)
    for (const track of tracks)
      for (const key of node[track]) {
        const channels = frames.get(key.frame);
        if (channels) channels.add(track);
        else frames.set(key.frame, new Set([track]));
      }
  return frames;
}

export function hasCurrentFrame(project: Project, track: Track) {
  const targets = track === "keys" ? project.roots : project.leaves;
  return (
    targets.length > 0 &&
    targets.every(({ node }) => node[track].some((key) => key.frame === project.doc.frame))
  );
}

export function addFrame(project: Project, track: Track, frame = project.doc.frame) {
  if (!tracks.includes(track) || !validFrame(frame)) return false;
  const items = track === "keys" ? project.roots : project.leaves;
  if (!items.length || !items.every(unlocked)) return false;
  const models = new Map(project.state.models),
    updates = new Map<string, SceneNode>();
  const copies = new Map<VoxelDocument, string>();
  for (const it of items) {
    const node = it.node;
    if (track === "keys") {
      const { r, t } = it.local;
      if (
        node.keys.some(
          (k) =>
            k.frame === frame && k.t.every((n, i) => n === t[i]) && k.r.every((n, i) => n === r[i]),
        )
      )
        continue;
      updates.set(node.id, { ...node, keys: insertKey(node.keys, { frame, t, r }) });
    } else {
      // Re-keying an existing frame must not detach a shared shape. A mixed
      // selection may still need new models for the unkeyed objects.
      if (node.shapes.some((key) => key.frame === frame)) continue;
      // Geometry frames are independently editable copies, sharing cold chunks.
      if (!it.doc) continue;
      let model = copies.get(it.doc);
      if (!model) {
        model = project.next("m");
        copies.set(it.doc, model);
        models.set(model, copyModel(it.doc));
      }
      const key = { frame, model };
      updates.set(node.id, { ...node, shapes: insertKey(node.shapes, key) });
    }
  }
  if (!updates.size) return false;
  const nodes = project.state.nodes.map((n) => updates.get(n.id) ?? n);
  return project.commit({ nodes, models: retainedModels(models, nodes) });
}

export function changeFrames(project: Project, options: FrameChange) {
  const { action, delta = 0, frames, local, track } = options;
  if (
    !frames?.size ||
    !["delete", "reverse", "copy", "move"].includes(action) ||
    !Number.isInteger(delta) ||
    (track && !tracks.includes(track))
  )
    return false;
  for (const frame of frames) if (!validFrame(frame)) return false;
  const min = Math.min(...frames),
    max = Math.max(...frames);
  if ((action === "move" && !delta) || (action === "reverse" && min === max)) return false;
  function edit<K extends ShapeKey | TransformKey>(keys: K[]): K[] | null {
    if (action === "delete") return keys.filter((k) => !frames.has(k.frame));
    if (action === "reverse") {
      const result = keys
        .map((k) => (frames.has(k.frame) ? { ...k, frame: max + min - k.frame } : k))
        .sort((a, b) => a.frame - b.frame);
      return result.some((k, i) => i && result[i - 1].frame === k.frame) ? null : result;
    }
    return moveKeys(keys, frames, delta, action === "copy");
  }
  let changed = false;
  const nodes: SceneNode[] = [],
    clones = new Map<string, string>(),
    models = new Map(project.state.models);
  for (const node of project.state.nodes) {
    let next = node;
    if (!local || project.selection.has(node.id)) {
      for (const key of track ? [track] : tracks) {
        const keys = node[key];
        if (
          !keys.some((k) => frames.has(k.frame) && (action !== "reverse" || 2 * k.frame !== min + max))
        )
          continue;
        if (lookup(project.graph.byId, node.id).locked) return false;
        if (key === "keys") {
          const result = edit(node.keys);
          if (!result) return false;
          next = { ...next, keys: result };
        } else {
          let result = edit(node.shapes);
          if (!result) return false;
          if (action === "copy") {
            // Copies at the same frame share one cloned document, independent of the source.
            const existing = new Set(node.shapes);
            result = result.map((k) => {
              if (existing.has(k)) return k;
              const tag = JSON.stringify([k.frame, k.model]);
              let model = clones.get(tag);
              if (!model) {
                model = project.next("m");
                models.set(model, copyModel(lookup(models, k.model)));
                clones.set(tag, model);
              }
              return { ...k, model };
            });
          }
          next = { ...next, shapes: result };
        }
        changed = true;
      }
    }
    nodes.push(next);
  }
  return changed && project.commit({ nodes, models: retainedModels(models, nodes) });
}
