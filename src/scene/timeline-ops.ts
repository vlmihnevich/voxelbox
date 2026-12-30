import { names } from "../model/names.ts";
import type { VoxelDocument } from "../model/document.ts";
import type { Transform } from "./transform.ts";
import type { Track } from "./animation.ts";
import type { ModelNode, ModelEntry, SceneNode } from "./graph.ts";
import type { TransformKey } from "./frames.ts";

export type AnimationFrame = { doc: VoxelDocument; pose?: Transform };
import { initialData } from "./graph.ts";
import { transformAt, shapeAt, shapeIndex, validFrame } from "./frames.ts";
import { retainedModels, unlocked } from "./objects.ts";
import { Project } from "./project.ts";

function check(condition: unknown, message: string): asserts condition {
  if (!condition) throw Error(message);
}
function sequence(nodes: ModelNode[], start: number, step: number, transforms: boolean) {
  const end = start + step * (nodes.length - 1);
  check(
    validFrame(start) && validFrame(end) && Number.isInteger(step) && step > 0,
    "Диапазон анимации выходит за пределы 0–360.",
  );
  const shapes = nodes.map(({ model }, i) => ({ frame: start + i * step, model }));
  const keys: TransformKey[] = transforms
    ? nodes.map(({ t, r }, i) => ({ frame: start + i * step, t: [...t], r: [...r] }))
    : [];
  return { end, node: { ...nodes[0], shapes, keys } };
}

// Selection order defines frame order. Restrict packing to siblings so their
// local coordinates refer to one space and no animated ancestor is discarded.
export function packModels(
  p: Project,
  { start = p.state.timeline.start, step = 1, transforms = true } = {},
) {
  const items = p.selected;
  check(
    items.length > 1 && items.every((it): it is ModelEntry => !!it.doc && unlocked(it) && it.visible),
    "Выберите несколько видимых моделей без блокировок.",
  );
  const first = items[0].node;
  check(
    items.every(({ node }) => node.parent === first.parent && !node.keys.length && !node.shapes.length),
    "Нужны статичные объекты одного уровня с общим родителем.",
  );
  const { node, end } = sequence(
    items.map((it) => it.node),
    start,
    step,
    transforms,
  );
  const nodes = p.state.nodes
    .filter((n) => n === first || !p.selection.has(n.id))
    .map((n) => (n === first ? node : n));
  const timeline = { ...p.state.timeline, start, end };
  const done = p.commit({ nodes, timeline }, [node.id], node.id);
  if (done) p.setFrame(start);
  return done;
}

export function unpackModels(p: Project) {
  const it = p.selected[0];
  check(
    p.selected.length === 1 && it.doc && unlocked(it) && it.visible,
    "Выберите одну видимую модель без блокировки.",
  );
  const { node } = it;
  const frames = new Set([...node.keys, ...node.shapes].map((k) => k.frame));
  check(frames.size, "В этой модели нет ключей.");
  if (!frames.has(0)) frames.add(0);
  const split = [...frames]
    .sort((a, b) => a - b)
    .map((frame, i) => {
      const pose = transformAt(node, frame, p.state.timeline.interpolate);
      return {
        ...node,
        ...pose,
        id: i ? p.next("n") : node.id,
        name: node.name.slice(0, 2030) + " · " + String(frame).padStart(3, "0"),
        model: shapeAt(node, frame),
        keys: [],
        shapes: [],
        loopTransform: false,
        loopShape: false,
      };
    });
  const nodes = p.state.nodes.flatMap((n) => (n === node ? split : [n]));
  const models = retainedModels(p.state.models, nodes);
  return p.commit(
    { nodes, models },
    split.map((n) => n.id),
    split[0].id,
  );
}

export function channelTargets(p: Project, track: Track) {
  const collection = track === "keys" ? p.roots : p.leaves;
  return collection.filter((item) => item.node[track].length);
}

export function loopChannel(p: Project, track: Track, loop: boolean) {
  if (!["keys", "shapes"].includes(track) || typeof loop !== "boolean") return false;
  const property = track === "keys" ? "loopTransform" : "loopShape";
  const targets = channelTargets(p, track);
  if (!targets.every(unlocked)) return false;
  const channel = track === "shapes" ? shapeIndex<SceneNode>() : (n: SceneNode) => n;
  const nodes = new Set(targets.map((it) => channel(it.node)).filter((n) => !!n[property] !== loop));
  return (
    nodes.size > 0 &&
    p.commit({
      nodes: p.state.nodes.map((n) => (nodes.has(channel(n)) ? { ...n, [property]: loop } : n)),
    })
  );
}

// Incoming models already reference one common colour table.
export function animatedProject(
  frames: AnimationFrame[],
  { name = names().animation, fps = 12, step = 1 } = {},
) {
  check(frames.length > 0, "Не переданы кадры анимации.");
  const data = initialData(frames[0].doc, name);
  const base = data.nodes[0];
  const records = frames.map(({ doc, pose }, i): ModelNode => {
    const model = "m" + (i + 1);
    data.models.set(model, doc);
    return { ...base, model, t: pose?.t ?? [0, 0, Math.floor(doc.size[2] / 2)], r: pose?.r ?? base.r };
  });
  const { node, end } = sequence(
    records,
    0,
    step,
    frames.some((f) => !!f.pose),
  );
  data.nodes = [node];
  data.timeline = { ...data.timeline, end, fps };
  return new Project(data);
}
