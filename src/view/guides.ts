import type { ViewOptions } from "./viewport.ts";
import {
  mapVec3,
  VoxelVolume,
  type Vec3,
  type Point,
  type Bounds,
  type Voxel,
} from "../model/volume.ts";
import type { BrushTool } from "../editor/brushes.ts";
import type { EditorSession } from "../editor/session.ts";
import type { FaceMeasure } from "../editor/extrusion.ts";
import * as THREE from "three";
import { bounds, fits, visitFragment, type Fragment } from "../editor/region.ts";
import { previewInstances } from "./preview-cells.ts";
import { TiledMesh, updatePalette, voxelMaterial } from "./mesh.ts";

export type ViewSession = Pick<EditorSession, "doc" | "active"> &
  Partial<Pick<EditorSession, "selection" | "selectionVolume" | "anchor" | "placement">>;
export type Guide = {
  clean?: boolean;
  box?: Bounds | null;
  range?: Bounds | null;
  cells?: Voxel[];
  faceHover?: boolean;
  hideCursor?: boolean;
  extrusion?: FaceMeasure & { solid: number | null; headOn: boolean; limited: boolean };
  refusal?: string;
  directionHint?: string;
  blocked?: { message: string } & ({ cell: Vec3; normal: Vec3 } | { cell?: never; normal?: never });
};

const cube = new THREE.BoxGeometry(1, 1, 1);
const edgeGeometry = new THREE.EdgesGeometry(cube);
const accent = 0x90efda,
  cyan = 0x66e5c6,
  danger = 0xff695d;
const matrix = new THREE.Matrix4(),
  color = new THREE.Color();
function outline(tint: number, opacity = 1, depthTest = false) {
  const material = new THREE.LineBasicMaterial({
    color: tint,
    transparent: true,
    opacity,
    depthTest,
    depthWrite: false,
  });
  const wire = new THREE.LineSegments(edgeGeometry, material);
  wire.renderOrder = 8;
  wire.visible = false;
  return wire;
}
export function setBox(wire: THREE.Object3D, box?: Bounds | null) {
  wire.visible = Boolean(box);
  if (!box) return;
  const size = mapVec3(box.max, (n, i) => n - box.min[i] + 1);
  wire.scale.set(...size);
  wire.position.set(...mapVec3(box.min, (n, i) => n + size[i] / 2));
}

function previewMesh(material: THREE.MeshBasicMaterial, capacity: number) {
  const mesh = new THREE.InstancedMesh(cube, material, capacity);
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  return mesh;
}

function disableShadow(group: THREE.Group) {
  for (const mesh of group.children) {
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.renderOrder = 4;
  }
}

export class Guides extends THREE.Group {
  readonly solid;
  readonly frame;
  readonly box;
  readonly cursor;
  readonly highlight;
  readonly ghost;
  preview: ReturnType<typeof previewMesh>;
  private solidRange?: Bounds | null;
  private fragment: Fragment | undefined;
  private mask: VoxelVolume | null = null;
  private revision = -1;
  private face: Guide | undefined;
  constructor(modelMaterial = voxelMaterial()) {
    super();
    const slab = cube.clone();
    slab.setAttribute("voxel", new THREE.BufferAttribute(new Uint8Array(24 * 2), 2));
    this.solid = new THREE.Mesh(slab, modelMaterial);
    this.solid.visible = false;
    this.solid.castShadow = this.solid.receiveShadow = true;
    this.add(this.solid);
    this.frame = outline(0x939baa, 0.29, true);
    this.box = outline(cyan);
    this.cursor = outline(accent);
    this.highlight = new TiledMesh(
      new THREE.MeshBasicMaterial({
        color: cyan,
        transparent: true,
        opacity: 0.32,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );
    const ghostMaterial = voxelMaterial();
    Object.assign(ghostMaterial, {
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      depthTest: false,
    });
    this.ghost = new TiledMesh(ghostMaterial);
    const previewMaterial = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0.51,
      depthWrite: false,
      depthTest: false,
    });
    this.preview = previewMesh(previewMaterial, 4096);
    this.add(this.frame, this.box, this.cursor, this.ghost, this.highlight, this.preview);
  }
  // The voxel material computes grid edges in model space. Updating the
  // 24 vertices in that space preserves the same one-cell spacing at 256³.
  updateSolid(extrusion?: Guide["extrusion"] | null) {
    const next = extrusion?.solid ? extrusion.range : null;
    if (this.solidRange === next) return false;
    this.solidRange = next;
    this.solid.visible = !!next;
    if (!next || !extrusion?.solid) return true;
    const geometry = this.solid.geometry;
    const { position, voxel } = geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      for (let a = 0; a < 3; a++) {
        const j = i * 3 + a;
        position.array[j] = cube.attributes.position.array[j] > 0 ? next.max[a] + 1 : next.min[a];
      }
      voxel.setX(i, extrusion.solid);
    }
    position.needsUpdate = voxel.needsUpdate = true;
    geometry.boundingSphere = geometry.boundingBox = null;
    return true;
  }
  update(
    session: ViewSession,
    hover: Point | null | undefined,
    tool: BrushTool,
    index: number,
    options: ViewOptions,
    guide: Guide = {},
  ) {
    const { doc, selection, anchor, placement } = session;
    const { size, palette } = doc;
    setBox(this.frame, options.frame ? { min: [0, 0, 0], max: mapVec3(size, (n) => n - 1) } : null);
    let box: Bounds | null | undefined = guide.box ?? selection;
    if (anchor) box = bounds(anchor, hover ?? anchor);
    const valid = placement && fits(session.active.volume, placement.fragment, placement.origin);
    this.ghost.visible = Boolean(placement?.origin.every(Number.isInteger));
    if (this.ghost.visible && placement) {
      const { fragment, origin } = placement;
      if (this.fragment !== fragment) {
        const volume = new VoxelVolume(fragment.size);
        visitFragment(fragment, (x, y, z, c) => volume.set(x, y, z, c));
        this.ghost.updateVolume(volume);
        disableShadow(this.ghost);
        this.fragment = fragment;
      }
      updatePalette(this.ghost.material, palette, options, doc.materials);
      this.ghost.position.set(...origin);
      box = { min: origin, max: mapVec3(origin, (n, i) => n + fragment.size[i] - 1) };
    } else if (this.fragment) {
      this.fragment = undefined;
      this.ghost.dispose();
    }
    const selectedTint = options.selectionTint ?? cyan;
    this.highlight.material.color.setHex(selectedTint);
    this.box.material.color.setHex(placement && !valid ? danger : selectedTint);
    setBox(this.box, box);
    const selected = placement ? null : (session.selectionVolume ?? null);
    if (this.mask !== selected || (selected && this.revision !== doc.revision)) {
      const changes = this.mask === selected ? doc.changedChunks(this.revision) : null;
      if (!selected) this.highlight.dispose();
      else if (!changes || changes.size) {
        this.highlight.updateVolume(selected, changes);
        disableShadow(this.highlight);
      }
      this.mask = selected;
      this.revision = doc.revision;
    }
    const cursor = !placement && !guide.hideCursor ? hover : null;
    const tint = tool === "erase" ? danger : tool === "select" ? cyan : accent;
    this.cursor.material.color.setHex(tint);
    setBox(this.cursor, cursor ? (guide.range ?? bounds(cursor, cursor)) : null);
    const points: readonly Voxel[] = guide.cells ?? (cursor ? [[...cursor, index]] : []);
    const count = Math.min(previewInstances, points.length);
    if (count > this.preview.instanceMatrix.count) {
      const old = this.preview;
      this.preview = previewMesh(old.material, 2 ** Math.ceil(Math.log2(count)));
      this.remove(old);
      this.add(this.preview);
      old.dispose();
    }
    const mesh = this.preview;
    mesh.count = count;
    mesh.visible = mesh.count > 0;
    if (guide.faceHover && this.face === guide) return;
    this.face = guide.faceHover ? guide : undefined;
    for (let i = 0; i < mesh.count; i++) {
      const [x, y, z, c] = points[i];
      mesh.setMatrixAt(i, matrix.makeTranslation(x + 0.5, y + 0.5, z + 0.5));
      mesh.setColorAt(
        i,
        color.setHex(tool === "erase" || tool === "select" ? tint : palette[c || index]),
      );
    }
    if (mesh.count) {
      for (const attribute of [mesh.instanceMatrix, mesh.instanceColor]) {
        if (!attribute) continue;
        attribute.clearUpdateRanges();
        attribute.addUpdateRange(0, mesh.count * attribute.itemSize);
        attribute.needsUpdate = true;
      }
    }
  }
}
