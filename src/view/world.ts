import type { Project } from "../scene/project.ts";
import type { ModelEntry } from "../scene/graph.ts";
import type { VoxelDocument } from "../model/document.ts";
import type { Bounds } from "../model/volume.ts";
import type { ViewOptions } from "./viewport.ts";
import * as THREE from "three";
import { TiledMesh, voxelMaterial, updatePalette, type VoxelMaterial } from "./mesh.ts";
import { compose, inverse, sub, type Transform } from "../scene/transform.ts";
import { setBox } from "./guides.ts";

type Instance = THREE.Group & {
  source?: VoxelDocument;
  surface?: VoxelMaterial;
  transform?: Transform;
};
export type WorldPreview =
  | { matrix: Transform; ids: ReadonlySet<string>; ghosts?: never; boxes?: never }
  | { matrix?: Transform; ids?: never; ghosts: Pick<ModelEntry, "doc" | "matrix">[]; boxes: Bounds[] };
export type WorldOptions = {
  local?: boolean;
  preview?: WorldPreview | null;
  clean?: boolean;
  palette?: Uint32Array;
};

function setMatrix(target: THREE.Object3D, { t, r }: Transform) {
  const m = target.matrix.identity().elements;
  m[0] = m[5] = m[10] = 0;
  for (let i = 0; i < 3; i++) {
    m[(Math.abs(r[i]) - 1) * 4 + i] = Math.sign(r[i]);
    m[12 + i] = t[i];
  }
  target.matrixAutoUpdate = false;
  target.matrixWorldNeedsUpdate = true;
}

const boxEdges = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1));
const selectMaterial = new THREE.LineBasicMaterial({
  color: 0xffb454,
  depthTest: false,
  transparent: true,
  opacity: 0.9,
});
const groupMaterial = new THREE.LineBasicMaterial({
  color: 0x58dcd0,
  depthTest: false,
  transparent: true,
  opacity: 0.9,
});
const previewMaterial = new THREE.LineBasicMaterial({
  color: 0x95ceff,
  depthTest: false,
  transparent: true,
  opacity: 0.72,
});

// One geometry cache per referenced document. Instances own a transform, not
// a second set of vertex buffers. An edit updates every linked placement.
export class SceneMeshes extends THREE.Group {
  readonly sources = new Map<VoxelDocument, TiledMesh>();
  readonly instances = new Map<string | number, Instance>();
  private boxes: THREE.LineSegments<THREE.EdgesGeometry, THREE.LineBasicMaterial>[] = [];
  readonly material;
  readonly faded;
  constructor() {
    super();
    this.material = voxelMaterial();
    this.faded = voxelMaterial();
    Object.assign(this.faded, { transparent: true, opacity: 0.33, depthWrite: false });
  }
  override dispose() {
    for (const mesh of this.sources.values()) mesh.dispose();
    this.sources.clear();
    this.instances.clear();
    this.boxes = [];
    this.clear();
  }
  updateProject(
    project: Project,
    options: ViewOptions,
    { local = false, preview, clean = false, palette = project.doc.palette }: WorldOptions = {},
  ) {
    const visible = project.graph.visible;
    const active = local ? project.active : null;
    const parent = active ? inverse(active.matrix) : null;
    const ghosts = (!local && !clean && preview?.ghosts) || [];
    const fade = local && options.fade !== false;
    if (!fade) updatePalette(this.material, palette, options, project.doc.materials);
    if (fade || ghosts.length) updatePalette(this.faded, palette, options, project.doc.materials);
    const used = new Set<VoxelDocument>(),
      updated = new Set<VoxelDocument>(),
      nodes = new Set<string | number>();
    let changed = false;
    for (let order = 0; order < visible.length + ghosts.length; order++) {
      const ghost = order >= visible.length;
      const entry = ghost ? ghosts[order - visible.length] : visible[order];
      const material = fade || ghost ? this.faded : this.material;
      if (entry === active || (local && !options.background)) continue;
      const { doc } = entry;
      let source = this.sources.get(doc);
      if (!source) {
        source = new TiledMesh(this.material);
        this.sources.set(doc, source);
      }
      if (!used.has(doc)) {
        if (source.updateDocument(doc)) updated.add(doc);
        used.add(doc);
      }
      // Идентификаторы сцены — строки. Числовые места черновика переиспользуют
      // буферы исходных моделей и не затрагивают отбрасываемые ими тени.
      const id = ghost ? order - visible.length : visible[order].node.id;
      nodes.add(id);
      let group = this.instances.get(id);
      if (!group) {
        group = new THREE.Group();
        this.add(group);
        this.instances.set(id, group);
      }
      group.renderOrder = order;
      if (group.source !== doc || updated.has(doc) || group.surface !== material) {
        group.clear();
        for (const tile of source.children) {
          const mesh = new THREE.Mesh(tile.geometry, source.slices?.variant(material) ?? material);
          mesh.customDepthMaterial = tile.customDepthMaterial;
          mesh.receiveShadow = mesh.castShadow = !local && !ghost;
          group.add(mesh);
        }
        group.source = doc;
        group.surface = material;
        if (!ghost) changed = true;
      }
      let m = parent ? compose(parent, entry.matrix) : entry.matrix;
      if (typeof id === "string" && preview?.ids?.has(id)) m = compose(preview.matrix, m);
      if (group.transform !== m) {
        setMatrix(group, m);
        group.transform = m;
        if (!ghost) changed = true;
      }
    }
    for (const [id, group] of this.instances)
      if (!nodes.has(id)) {
        this.remove(group);
        this.instances.delete(id);
        if (typeof id === "string") changed = true;
      }
    for (const [doc, source] of this.sources)
      if (!used.has(doc)) {
        source.dispose();
        this.sources.delete(doc);
      }
    let count = 0;
    const outline = (box: Bounds, material: THREE.LineBasicMaterial) => {
      const wire = this.boxes[count] ?? new THREE.LineSegments(boxEdges, selectMaterial);
      if (!this.boxes[count]) {
        wire.renderOrder = 9;
        this.boxes.push(wire);
        this.add(wire);
      }
      wire.material = material;
      setBox(wire, box);
      count++;
      return wire;
    };
    if (!local && !clean)
      for (const item of project.roots) {
        if (!item.visible) continue;
        const wire = outline(item.box, item.doc ? selectMaterial : groupMaterial);
        if (preview?.ids?.has(item.node.id)) {
          const offset = sub(preview.matrix.t, [0, 0, 0]);
          wire.position.add(new THREE.Vector3(...offset));
        }
      }
    if (!local && !clean && preview?.boxes)
      for (const box of preview.boxes) outline(box, previewMaterial);
    for (let i = count; i < this.boxes.length; i++) this.boxes[i].visible = false;
    return changed;
  }
}
