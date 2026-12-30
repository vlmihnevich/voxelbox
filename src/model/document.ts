import { names } from "./names.ts";
import { VoxelVolume, type Point, type Vec3 } from "./volume.ts";
import { studioPalette } from "./palette.ts";
import type { EnvironmentSource, Materials, RenderSettings } from "./materials.ts";

export type Projection = "ortho" | "perspective" | "free";
export type CameraSnapshot = {
  target: Vec3;
  yaw: number;
  pitch: number;
  roll: number;
  extent: number;
  zoom: number;
  projection: Projection;
  fov: number;
  fitByHeight?: boolean;
};

export type Layer = {
  name: string;
  volume: VoxelVolume;
  visible: boolean;
  locked: boolean;
};

export function layer(name: string, volume: VoxelVolume): Layer {
  return { name, volume, visible: true, locked: false };
}

// Temporary documents have one editable layer and share all the others.
// Remember their provenance outside the serializable project. Returning to
// the original must also remove the last preview's changes after Escape.
type Preview = { base: VoxelDocument; revision: number; chunks: Set<number> };
type RevisionSource = Pick<VoxelDocument, "changedChunks" | "revision">;
const previews = new WeakMap<RevisionSource, Preview>();
export function changedChunksBetween(
  current: RevisionSource,
  previous: RevisionSource | null | undefined,
  revision: number,
) {
  if (!previous) return null;
  if (current === previous) return current.changedChunks(revision);
  const a = previews.get(previous),
    b = previews.get(current);
  if ((a?.base ?? previous) !== (b?.base ?? current)) return null;
  const base = b?.base ?? current;
  if (b && base.revision !== b.revision) return null;
  const result = base.changedChunks(a?.revision ?? revision);
  if (!result) return null;
  if (a) for (const key of a.chunks) result.add(key);
  if (b) for (const key of b.chunks) result.add(key);
  return result;
}

export class VoxelDocument {
  #composite: VoxelVolume | undefined;
  #pending = new Set<number>();
  #changes = new Map<number, number[]>();
  size: Point;
  layers: Layer[];
  palette: Uint32Array;
  materials: Materials;
  render: Partial<RenderSettings>;
  environment: EnvironmentSource | null;
  revision: number;

  // Bound to the shared resources when this model joins a scene.
  declare cameras?: Record<string, CameraSnapshot>;
  declare notes?: string[];
  declare colorOrder?: readonly number[];

  constructor(volume = new VoxelVolume(), palette: Uint32Array = studioPalette()) {
    this.size = volume.size;
    this.layers = [layer(names().layer + " 1", volume)];
    this.palette = palette;
    this.materials = {};
    this.render = {};
    this.environment = null;
    this.revision = 0;
  }

  previewLayer(source: Layer) {
    if (!this.layers.includes(source)) throw Error("Слой не принадлежит текущей модели.");
    const active = { ...source, volume: source.volume.clone() };
    const doc = new VoxelDocument(active.volume, this.palette);
    doc.materials = this.materials;
    doc.layers = this.layers.map((l) => (l === source ? active : l));
    if (this.#composite && this.#composite !== source.volume)
      doc.#composite = this.visibleVolume.clone();
    previews.set(doc, { base: this, revision: this.revision, chunks: new Set<number>() });
    return { doc, active };
  }

  // Undefined means a structural change. [] advances the revision without
  // invalidating geometry (e.g. rename, lock or a render setting).
  invalidate(chunks?: Iterable<number>) {
    const keys = chunks == null ? null : Array.from(chunks);
    this.revision++;
    if (!keys) {
      previews.delete(this);
      this.#changes.clear();
      this.#composite = undefined;
      this.#pending.clear();
    } else {
      const preview = previews.get(this);
      if (preview) for (const key of keys) preview.chunks.add(key);
      this.#changes.set(this.revision, keys);
      this.#changes.delete(this.revision - 64);
      if (this.#composite) for (const key of keys) this.#pending.add(key);
    }
  }

  // Viewports can skip revisions when several events occur in one frame.
  // null requires a rebuild. An empty Set needs no new geometry.
  changedChunks(sinceRevision: number) {
    if (
      !Number.isInteger(sinceRevision) ||
      sinceRevision < 0 ||
      sinceRevision > this.revision ||
      sinceRevision < this.revision - 64
    )
      return null;
    const keys = new Set<number>();
    for (let i = sinceRevision + 1; i <= this.revision; i++) {
      const changes = this.#changes.get(i);
      if (!changes) return null;
      for (const key of changes) keys.add(key);
    }
    return keys;
  }

  // Bottom to top. Rendering, picking and export read the same composition.
  get visibleVolume() {
    if (!this.#composite || this.#pending.size) {
      const visible = this.layers.filter((l) => l.visible).map((l) => l.volume);
      if (visible.length === 1) this.#composite = visible[0];
      else if (!this.#composite) {
        this.#composite = new VoxelVolume(this.size);
        this.#composite.compose(visible);
      } else this.#composite.compose(visible, this.#pending);
      this.#pending.clear();
    }
    return this.#composite;
  }
  owner(cell: Point) {
    return this.layers.findLast((l) => l.visible && l.volume.get(...cell));
  }
}
