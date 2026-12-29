import type { Point } from "../model/volume.ts";
import type { SceneNode, SceneState } from "./graph.ts";
import type { Transform } from "./transform.ts";
type Branch = { node: SceneNode; count: number }[];
type Tree = ReturnType<typeof index>;
type Limits = { count: number; height: number };

// Дерево хранит уникальный id для каждой строки и каждого попадания луча.
// groupRef объединяет только содержимое. Поза, слой и имя корня остаются
// свойствами размещения. Вложенная ссылка начинает собственную ветку.
export const maxNodes = 100000;
export const maxDepth = 128;
export class GroupLinkError extends Error {}
const fail = (message: string): never => {
  throw new GroupLinkError(message);
};
const conflict = "У связанных групп разные правки. Измените одну ветку или сначала отвяжите группу.";
const cycle = "Группа не может содержать ссылку на себя.";
const overflow = "После раскрытия ссылок в сцене больше 100 000 узлов или превышена глубина 128.";

const sameVector = (a: Point, b: Point) => a === b || a.every((v, i) => v === b[i]);
const pose = (a: Transform, b: Transform) => sameVector(a.r, b.r) && sameVector(a.t, b.t);
const track = <K extends { frame: number }>(a: K[], b: K[], match: (a: K, b: K) => boolean) =>
  a === b || (a.length === b.length && a.every((k, i) => k.frame === b[i].frame && match(k, b[i])));
function localEquals(a: SceneNode, b: SceneNode) {
  return (
    a === b ||
    (a.name === b.name &&
      a.visible === b.visible &&
      a.locked === b.locked &&
      a.layer === b.layer &&
      a.model === b.model &&
      a.groupRef === b.groupRef &&
      pose(a, b) &&
      !!a.loopShape === !!b.loopShape &&
      !!a.loopTransform === !!b.loopTransform &&
      track(a.keys, b.keys, pose) &&
      track(a.shapes, b.shapes, (x, y) => x.model === y.model))
  );
}

function index(nodes: SceneNode[]) {
  const byId = new Map<string, SceneNode>(),
    children = new Map<string | null, SceneNode[]>(),
    groups = new Map<string, SceneNode[]>();
  for (const n of nodes) {
    byId.set(n.id, n);
    const siblings = children.get(n.parent);
    if (siblings) siblings.push(n);
    else children.set(n.parent, [n]);
    if (n.groupRef) {
      const instances = groups.get(n.groupRef);
      if (instances) instances.push(n);
      else groups.set(n.groupRef, [n]);
    }
  }
  const list = (id: string | null) => children.get(id) ?? [];
  // Упорядоченный обход до границы следующей ссылки. Сравнение не зависит
  // от номеров узлов и не требует сериализации всех кадров и потомков.
  const branches = new Map<string, Branch>();
  function branch(root: SceneNode) {
    const cached = branches.get(root.id);
    if (cached) return cached;
    const rows: Branch = [];
    const walk = (n: SceneNode) => {
      const nested = n.groupRef ? [] : list(n.id);
      rows.push({ node: n, count: nested.length });
      nested.forEach(walk);
    };
    list(root.id).forEach(walk);
    branches.set(root.id, rows);
    return rows;
  }
  return { byId, list, groups, branch };
}

function same(a: Branch, b: Branch) {
  return (
    a === b ||
    (a.length === b.length &&
      a.every(({ node, count }, i) => count === b[i].count && localEquals(node, b[i].node)))
  );
}

export function validateGroupLinks(nodes: SceneNode[]) {
  if (!nodes.some((n) => n.groupRef)) return;
  const { groups, branch } = index(nodes);
  for (const instances of groups.values()) {
    const first = branch(instances[0]);
    for (const item of instances) if (!same(first, branch(item))) fail(conflict);
  }
}

// Проверяем полный размер графа до создания копий. Даже небольшой граф
// общих определений может развернуться в миллионы вложенных экземпляров.
function measure(tree: Tree, masters: Map<string, SceneNode>) {
  const path = new Set<string>(),
    memo = new Map<string, Limits>();
  function size(node: SceneNode, depth: number): Limits {
    if (depth > maxDepth) fail(overflow);
    const ref = node.groupRef;
    if (ref && path.has(ref)) fail(cycle);
    const saved = ref && memo.get(ref);
    if (saved) {
      if (depth + saved.height > maxDepth) fail(overflow);
      return saved;
    }
    if (ref) path.add(ref);
    let count = 1,
      height = 0;
    for (const child of tree.list(ref ? (masters.get(ref) ?? fail(conflict)).id : node.id)) {
      const item = size(child, depth + 1);
      count += item.count;
      height = Math.max(height, 1 + item.height);
      if (count > maxNodes) fail(overflow);
    }
    const result = { count, height };
    if (ref) {
      path.delete(ref);
      memo.set(ref, result);
    }
    return result;
  }
  let count = 0;
  for (const root of tree.list(null)) {
    count += size(root, 0).count;
    if (count > maxNodes) fail(overflow);
  }
}

// Изменения нескольких размещений допустимы только при одинаковом результате.
// Удалять последнюю модель нельзя даже при косвенном удалении через ссылку.
export function syncGroupLinks(before: SceneState, after: SceneState, nextId: () => string) {
  if (before.nodes === after.nodes || !after.nodes.some((n) => n.groupRef)) return;
  const now = index(after.nodes),
    old = index(before.nodes),
    masters = new Map<string, SceneNode>(),
    edited = new Set<string>();
  let changed = false;
  for (const [ref, instances] of now.groups) {
    const edits: SceneNode[] = [];
    for (const n of instances) {
      const prior = old.byId.get(n.id);
      if (prior?.groupRef === ref && !same(now.branch(n), old.branch(prior))) {
        edits.push(n);
        edited.add(n.id);
      }
    }
    const master = edits[0] ?? instances[0];
    masters.set(ref, master);
    for (const n of instances) {
      if (same(now.branch(n), now.branch(master))) continue;
      // Новая ссылка, созданная одновременно с правкой, может ещё содержать
      // предыдущий снимок. Любое третье состояние было бы потерей данных.
      const prior = old.byId.get(n.id) ?? old.byId.get(master.id);
      if (!edits.length || prior?.groupRef !== ref || !same(now.branch(n), old.branch(prior)))
        fail(conflict);
      changed = true;
    }
  }
  if (!changed) return;
  measure(now, masters);
  const nodes: SceneNode[] = [],
    used = new Set<string>();
  function fresh() {
    let id: string;
    do id = nextId();
    while (now.byId.has(id) || used.has(id));
    return id;
  }
  function emit(source: SceneNode, parent: string | null, correspondence?: Map<string, string>) {
    const id = correspondence ? (correspondence.get(source.id) ?? fresh()) : source.id;
    if (used.has(id)) fail(conflict);
    used.add(id);
    const current = now.byId.get(id);
    const placed =
      current && current.parent === parent && localEquals(current, source)
        ? current
        : { ...source, id, parent };
    nodes.push(placed);
    let definition = source;
    if (source.groupRef) {
      const master = masters.get(source.groupRef) ?? fail(conflict);
      if (current?.groupRef === source.groupRef && same(now.branch(master), now.branch(current))) {
        definition = current;
        correspondence = undefined;
      } else {
        definition = master;
        const pairs = new Map<string, string>();
        correspondence = pairs;
        const a = old.byId.get(master.id),
          b = old.byId.get(id);
        if (a?.groupRef === source.groupRef && b?.groupRef === source.groupRef) {
          // Пары из предыдущего снимка сохраняют номера узлов и при
          // перемещении, и при перестановке, и при новой группировке.
          const targets = old.branch(b);
          old.branch(a).forEach(({ node }, i) => pairs.set(node.id, targets[i].node.id));
        }
      }
    }
    for (const child of now.list(definition.id)) emit(child, id, correspondence);
  }
  for (const root of now.list(null)) emit(root, null);
  // Правка вложенной ссылки в одном размещении не должна тихо исчезнуть
  // при удалении той же ветки через другое размещение её родителя.
  for (const n of after.nodes)
    if (!used.has(n.id)) {
      const prior = old.byId.get(n.id);
      if (!prior || edited.has(n.id) || prior.parent !== n.parent || !localEquals(prior, n))
        fail(conflict);
    }
  if (!nodes.some((n) => n.model !== null)) fail("В сцене должна остаться хотя бы одна модель.");
  // Оставляем нетронутыми модели без размещений, которые уже присутствовали
  // во входном файле. Чистим только те, что потеряли последнюю ссылку сейчас.
  const stale = new Set<string>();
  for (const n of after.nodes) {
    if (n.model) stale.add(n.model);
    for (const k of n.shapes) stale.add(k.model);
  }
  for (const n of nodes) {
    if (n.model) stale.delete(n.model);
    for (const k of n.shapes) stale.delete(k.model);
  }
  if (stale.size) after.models = new Map([...after.models].filter(([id]) => !stale.has(id)));
  after.nodes = nodes;
}
