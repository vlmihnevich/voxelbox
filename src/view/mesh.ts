import type { ViewOptions } from "./viewport.ts";
import * as THREE from "three";
import { changedChunksBetween, type VoxelDocument } from "../model/document.ts";
import { VoxelVolume } from "../model/volume.ts";
import { emissionEnergy, type Materials } from "../model/materials.ts";
import { SliceStack, type SliceMaterial } from "./slices.ts";
import { packedTile, quadBuffers, tilesFor, writeQuads, type QuadBuffers } from "./surface.ts";

export function voxelMaterial() {
  const atlas = new THREE.DataTexture(new Uint8Array(256 * 4), 256, 1, THREE.RGBAFormat);
  atlas.colorSpace = THREE.SRGBColorSpace;
  const uniforms = {
    paletteMap: { value: atlas },
    gridStyle: { value: 0 },
    edgeTint: { value: new THREE.Color(0x151a22) },
    exposureAO: { value: 1 },
    unlit: { value: 0 },
  };
  const material = Object.assign(new THREE.MeshLambertMaterial(), {
    userData: { voxelUniforms: uniforms },
  });
  // Index and two-bit corner occlusion are attributes. Editing a swatch only
  // updates the 1 KiB palette texture, independent of the number of faces.
  material.onBeforeCompile = (shader) => {
    for (const [name, uniform] of Object.entries(uniforms)) shader.uniforms[name] = uniform;
    const slices = "voxelLayers" in shader.uniforms;
    const varyings = slices
      ? "uniform sampler2D paletteMap; uniform float exposureAO;"
      : "varying vec3 vPoint; varying vec3 vVoxelColor; varying vec3 vFace; varying float vGlow;";
    if (!slices)
      shader.vertexShader =
        varyings +
        `
      attribute vec2 voxel;
      uniform sampler2D paletteMap;
      uniform float exposureAO;
    ` +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          `
      #include <begin_vertex>
      vPoint = position;
      vFace = abs(normal);
      vec4 ink = texture2D(paletteMap, vec2((voxel.x + 0.5)/256.0, 0.5));
      vVoxelColor = ink.rgb * (1.0 - voxel.y * 0.155 * exposureAO);
      vGlow = ink.a;
    `,
        );
    shader.fragmentShader =
      varyings +
      "uniform vec3 edgeTint; uniform float gridStyle; uniform float unlit;\n" +
      shader.fragmentShader
        .replace(
          "#include <color_fragment>",
          `
        #include <color_fragment>
        ${
          slices
            ? `
          vec3 vFace=abs(vStep);
          float ao=exposureAO>0.5 ? faceAO(outside) : 0.0;
          vec4 ink=texture2D(paletteMap,vec2((index*255.0+0.5)/256.0,0.5));
          vec3 vVoxelColor=ink.rgb * (1.0-ao*0.155);
          float vGlow=ink.a;
        `
            : ""
        }
        diffuseColor.rgb *= vVoxelColor;
      `,
        )
        .replace(
          "#include <opaque_fragment>",
          `
        // Keep emissive indices legible under the studio lighting without
        // any stochastic or screen-space light transport in the editor.
        outgoingLight = mix(outgoingLight + vVoxelColor * vGlow * (0.64 + 0.72*vVoxelColor), vVoxelColor, unlit);
        if (gridStyle > 0.5) {
          vec3 px = abs(fract(vPoint + 0.5) - 0.5) / max(fwidth(vPoint), vec3(.0001));
          px += vFace * 10000.0;
          float edge = smoothstep(.13, .94, min(px.x, min(px.y,px.z)));
          if (gridStyle > 1.5 && edge > .8) discard;
          outgoingLight = mix(edgeTint, outgoingLight, mix(.39,1.0,edge));
        }
        #include <opaque_fragment>
      `,
        );
  };
  return material;
}

export type VoxelMaterial = ReturnType<typeof voxelMaterial>;
export function updatePalette(
  material: VoxelMaterial,
  palette: Uint32Array,
  options: Partial<ViewOptions>,
  materials?: Materials,
) {
  const { paletteMap, gridStyle, exposureAO, unlit } = material.userData.voxelUniforms;
  const map = paletteMap.value,
    data = map.image.data;
  if (!data) throw new Error("У текстуры палитры нет данных.");
  let changed = !map.version;
  for (let i = 1; i < 256; i++) {
    const c = palette[i],
      j = i * 4;
    const surface = materials?.[i];
    const emission = surface ? emissionEnergy(surface) : 0;
    const glow = emission > 0 ? Math.round((255 * emission) / (emission + 2)) : 0;
    if (
      data[j] !== c >> 16 ||
      data[j + 1] !== ((c >> 8) & 255) ||
      data[j + 2] !== (c & 255) ||
      data[j + 3] !== glow
    ) {
      data[j] = c >> 16;
      data[j + 1] = c >> 8;
      data[j + 2] = c;
      data[j + 3] = glow;
      changed = true;
    }
  }
  if (changed) map.needsUpdate = true;
  material.userData.voxelUniforms.edgeTint.value.setHex(options.edgeTint ?? 0x151a22);
  gridStyle.value = options.wire ? 2 : options.edges ? 1 : 0;
  exposureAO.value = options.ao ? 1 : 0;
  unlit.value = options.unlit ? 1 : 0;
}
function geometry(data: QuadBuffers) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(data.positions, 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(data.normals, 3));
  geo.setAttribute("voxel", new THREE.BufferAttribute(data.colors, 2));
  geo.setIndex(new THREE.BufferAttribute(data.indices, 1));
  return geo;
}

// A WebGL draw joins up to 4³ tiles. Only changed 16³ tiles are remeshed.
// Neighbouring tiles are checked for visibility/AO changes before uploading.
function equal(a: Uint8Array | null, b: Uint8Array | null) {
  if (a === b) return true;
  if (!a || !b || a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

type Batch = {
  mesh: THREE.Mesh;
  tiles: Map<number, Uint8Array>;
  dirty: Set<number>;
  offsets: Map<number, number>;
  buffers?: QuadBuffers;
  resize: boolean;
};
function upload(batch: Batch) {
  const { tiles, dirty, mesh } = batch;
  if (!batch.resize && batch.buffers) {
    const geo = mesh.geometry;
    for (const key of dirty) {
      const start = batch.offsets.get(key),
        data = tiles.get(key);
      if (!data || start === undefined) throw new Error("Повреждён кэш геометрии.");
      writeQuads(batch.buffers, data, start);
      for (const attr of [...Object.values(geo.attributes), geo.index]) {
        if (!(attr instanceof THREE.BufferAttribute)) continue;
        const width = attr === geo.index ? 6 : attr.itemSize * 4;
        // An offscreen batch may not upload for many frames. Keep one range.
        const range = attr.updateRanges[0],
          first = start * width,
          end = first + (data.length / 8) * width;
        if (range) {
          const last = Math.max(end, range.start + range.count);
          range.start = Math.min(first, range.start);
          range.count = last - range.start;
        } else attr.addUpdateRange(first, end - first);
        attr.needsUpdate = true;
      }
    }
    geo.boundingSphere = null;
    geo.boundingBox = null;
  } else {
    let faces = 0;
    batch.offsets.clear();
    for (const [key, data] of tiles) {
      batch.offsets.set(key, faces);
      faces += data.length / 8;
    }
    batch.buffers = quadBuffers(faces);
    for (const [key, data] of tiles) writeQuads(batch.buffers, data, batch.offsets.get(key));
    mesh.geometry.dispose();
    mesh.geometry = geometry(batch.buffers);
  }
  batch.resize = false;
  dirty.clear();
}

// At most 76 MiB of packed tiles and expanded vertex/index arrays per source.
// Check this before allocating any large GPU buffers.
export const QUAD_LIMIT = 1024 * 1024;

// A large slab may end between tiles. Prove the whole model is a solid
// cuboid once, so the last partial row can use the outer-wall mesher too.
// Avoid a global bounds query for normal brush edits and sparse volumes.
function solidBounds(volume: VoxelVolume, changes: ReadonlySet<number> | null) {
  if (
    !changes ||
    changes.size < 2048 ||
    volume.count < 400 * volume.allocatedChunks ||
    !volume.count ||
    volume.count === volume.size[0] * volume.size[1] * volume.size[2]
  )
    return null;
  const box = VoxelVolume.occupiedBounds([volume]);
  if (!box) return null;
  const [w, h, d] = box.max.map((n, i) => n - box.min[i] + 1);
  return volume.count === w * h * d ? box : null;
}

export class TiledMesh<M extends SliceMaterial = VoxelMaterial> extends THREE.Group {
  declare children: THREE.Mesh[];
  readonly material: M;
  readonly tiles = new Map<number, Batch>();
  slices: SliceStack | null = null;
  private doc: VoxelDocument | null = null;
  quads = 0;
  revision = -1;
  rebuilds = 0;
  constructor(material: M) {
    super();
    this.material = material;
  }
  override dispose() {
    this.slices?.dispose();
    this.slices = null;
    this.doc = null;
    this.revision = -1;
    for (const mesh of this.children) mesh.geometry.dispose();
    this.quads = 0;
    this.tiles.clear();
    this.clear();
  }
  updateDocument(doc: VoxelDocument) {
    if (doc === this.doc && this.revision === doc.revision) return false;
    const changes = changedChunksBetween(doc, this.doc, this.revision);
    if (changes?.size !== 0) this.updateVolume(doc.visibleVolume, changes);
    this.revision = doc.revision;
    this.doc = doc;
    return changes?.size !== 0;
  }
  updateVolume(volume: VoxelVolume, changes: ReadonlySet<number> | null = null) {
    // A large erase may leave a sparse model. Use hysteresis to avoid
    // oscillating between representations on consecutive brush strokes.
    if (this.slices && volume.count * 6 < QUAD_LIMIT / 2) changes = null;
    if (!changes) this.dispose();
    if (this.slices) {
      this.slices.update(volume, changes);
      return;
    }
    const touched = new Map<number, Batch>();
    const solid = solidBounds(volume, changes);
    for (const key of tilesFor(volume, changes)) {
      const id = key & 0xccc;
      let batch = this.tiles.get(id);
      const before = batch?.tiles.get(key) ?? null,
        data = packedTile(volume, key, solid);
      if (equal(before, data)) continue;
      if (!batch) {
        const mesh = new THREE.Mesh(new THREE.BufferGeometry(), this.material);
        mesh.receiveShadow = mesh.castShadow = true;
        this.add(mesh);
        batch = {
          mesh,
          tiles: new Map<number, Uint8Array>(),
          dirty: new Set<number>(),
          offsets: new Map<number, number>(),
          resize: true,
        };
        this.tiles.set(id, batch);
      }
      this.quads += ((data?.length ?? 0) - (before?.length ?? 0)) / 8;
      if (this.quads > QUAD_LIMIT) {
        this.dispose();
        this.slices = new SliceStack(volume, this.material);
        this.add(this.slices.mesh);
        return;
      }
      if (data) batch.tiles.set(key, data);
      else batch.tiles.delete(key);
      if (before?.length !== data?.length) batch.resize = true;
      batch.dirty.add(key);
      touched.set(id, batch);
      this.rebuilds++;
    }
    for (const [id, batch] of touched) {
      if (batch.tiles.size) upload(batch);
      else {
        batch.mesh.geometry.dispose();
        this.remove(batch.mesh);
        this.tiles.delete(id);
      }
    }
  }
}
