import type { Project } from "./project.ts";
import type { SceneNode } from "./graph.ts";
import type { Timeline, ShapeKey, TransformKey } from "./frames.ts";
import { differs, lookup } from "./state.ts";
import { insertKey, moveKeys, shapeIndex, validFrame } from "./frames.ts";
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

// Edit one definition per shape and one pose per placement. Resolve all
// aliases against the previous snapshot before committing the new tracks.
function trackChanges(project: Project) {
  const models = new Map(project.state.models),
    shape = shapeIndex<SceneNode>(),
    updates = new Map<SceneNode, ShapeKey[]>(),
    poses = new Map<SceneNode, TransformKey[]>();
  function commit() {
    if (!updates.size && !poses.size) return false;
    const nodes = project.state.nodes.map((n) => {
      const keys = poses.get(n) ?? n.keys,
        shapes = (updates.size ? updates.get(shape(n)) : undefined) ?? n.shapes;
      return keys === n.keys && shapes === n.shapes ? n : { ...n, keys, shapes };
    });
    return project.commit({ nodes, models: retainedModels(models, nodes) });
  }
  return { models, shape, updates, poses, commit };
}

export function addFrame(project: Project, track: Track, frame = project.doc.frame) {
  if (!tracks.includes(track) || !validFrame(frame)) return false;
  const items = track === "keys" ? project.roots : project.leaves;
  if (!items.length || !items.every(unlocked)) return false;
  const { models, shape, updates, poses, commit } = trackChanges(project);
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
      poses.set(node, insertKey(node.keys, { frame, t, r }));
    } else {
      // Re-keying an existing frame must not detach a shared shape. A mixed
      // selection may still need new models for the unkeyed objects.
      const source = shape(node);
      if (updates.has(source) || node.shapes.some((key) => key.frame === frame)) continue;
      // Geometry frames are independently editable copies, sharing cold chunks.
      if (!it.doc) continue;
      const model = project.next("m");
      models.set(model, copyModel(it.doc));
      const key = { frame, model };
      updates.set(source, insertKey(node.shapes, key));
    }
  }
  return commit();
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
  const { models, shape, updates, poses, commit } = trackChanges(project);
  for (const node of project.state.nodes) {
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
          poses.set(node, result);
        } else {
          const source = shape(node);
          if (updates.has(source)) continue;
          let result = edit(node.shapes);
          if (!result) return false;
          if (action === "copy") {
            // Clone each new key once, even if several placements are selected.
            const existing = new Set(node.shapes);
            result = result.map((k) => {
              if (existing.has(k)) return k;
              const model = project.next("m");
              models.set(model, copyModel(lookup(models, k.model)));
              return { ...k, model };
            });
          }
          updates.set(source, result);
        }
      }
    }
  }
  return commit();
}
