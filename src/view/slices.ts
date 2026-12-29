import * as THREE from "three";
import { chunkOrigin, EDGE, type Point, type VoxelVolume } from "../model/volume.ts";
import { quadBuffers, writeQuads } from "./surface.ts";

export type SliceMaterial = THREE.MeshLambertMaterial | THREE.MeshBasicMaterial;

// A checkerboard can expose over 50 million quads. Draw the same axis-aligned
// face planes and cut out unoccupied texels instead. A fixed stack of planes
// uses hardware clipping and depth testing even for an eye inside the volume.
function planes(size: Point) {
  const buffers = quadBuffers(2 * (size[0] + size[1] + size[2]));
  let count = 0;
  for (let axis = 0; axis < 3; axis++)
    for (let side = 0; side < 2; side++) {
      const quad = [0, 0, 0, axis * 2 + side, size[(axis + 1) % 3], size[(axis + 2) % 3], 0, 0];
      for (let i = 0; i < size[axis]; i++) {
        quad[axis] = side ? size[axis] - 1 - i : i;
        writeQuads(buffers, quad, count++);
      }
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(buffers.positions, 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(buffers.normals, 3));
  geo.setIndex(new THREE.BufferAttribute(buffers.indices, 1));
  return geo;
}

const coordinates = `
  varying vec3 vPoint;
  flat varying vec3 vStep;
`;
const cells: string = `
  uniform highp sampler2DArray voxelLayers;
  float indexAt(ivec3 cell) {
    if (any(lessThan(cell,ivec3(0))) || any(greaterThanEqual(cell,textureSize(voxelLayers,0))))
      return 0.0;
    return texelFetch(voxelLayers,cell,0).r;
  }
`;
// Match the two possible triangle diagonals in writeQuads. Neighbour shade
// comes from the plane just outside the face, including the diagonal cells.
const occlusion = `
  float filled(ivec3 p) {return float(indexAt(p)>0.0);}
  float cornerAO(float a,float b,ivec3 diagonal) {
    return a+b>1.5 ? 3.0 : a+b+filled(diagonal);
  }
  float faceAO(ivec3 outside) {
    ivec3 u=ivec3(abs(vStep.zxy)), v=ivec3(abs(vStep.yzx));
    float left=filled(outside-u), right=filled(outside+u);
    float down=filled(outside-v), up=filled(outside+v);
    vec4 shade=vec4(cornerAO(left,down,outside-u-v),cornerAO(right,down,outside+u-v),
                    cornerAO(right,up,outside+u+v),cornerAO(left,up,outside-u+v));
    vec2 uv=fract(vec2(dot(vPoint,vec3(u)),dot(vPoint,vec3(v))));
    if(shade.x+shade.z>shade.y+shade.w) {
      uv.x=1.0-uv.x;
      shade=shade.yxwz;
    }
    return dot(shade,vec4(1.0-max(uv.x,uv.y),max(uv.x-uv.y,0.0),
                          min(uv.x,uv.y),max(uv.y-uv.x,0.0)));
  }
`;

function clipped(base: SliceMaterial | THREE.MeshDepthMaterial, texture: THREE.DataArrayTexture) {
  const material = base.clone();
  const shaded = "voxelUniforms" in base.userData;
  // A distinct material per texture allows shared instances and shadow maps.
  // Keep selection tint and palette uniforms live when the UI changes them.
  if ("color" in material && "color" in base) material.color = base.color;
  material.customProgramCacheKey = () => "voxel-slices";
  material.onBeforeCompile = (shader, renderer) => {
    shader.uniforms.voxelLayers = { value: texture };
    shader.vertexShader =
      coordinates +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
      #include <begin_vertex>
      vPoint=position;
      vStep=normal;
    `,
      );
    shader.fragmentShader =
      coordinates +
      cells +
      (shaded ? occlusion : "") +
      shader.fragmentShader.replace(
        "void main() {",
        `void main() {
        ivec3 cell=ivec3(floor(vPoint-vStep*0.5));
        ivec3 outside=cell+ivec3(vStep);
        float index=indexAt(cell);
        if(index==0.0 || indexAt(outside)>0.0) discard;
      `,
      );
    if (shaded) base.onBeforeCompile(shader, renderer);
  };
  return material;
}

export class SliceStack {
  readonly texture;
  readonly mesh;
  readonly materials = new Map<SliceMaterial, THREE.Material>();
  private ready = false;
  private readonly data;
  constructor(volume: VoxelVolume, material: SliceMaterial) {
    const [w, h, d] = volume.size;
    this.data = new Uint8Array(w * h * d);
    this.texture = new THREE.DataArrayTexture(this.data, w, h, d);
    this.texture.format = THREE.RedFormat;
    this.texture.onUpdate = () => {
      this.ready = true;
    };
    const mesh = (this.mesh = new THREE.Mesh(planes(volume.size), this.variant(material)));
    mesh.customDepthMaterial = clipped(new THREE.MeshDepthMaterial(), this.texture);
    mesh.receiveShadow = mesh.castShadow = true;
    this.update(volume);
  }
  variant(material: SliceMaterial) {
    const cached = this.materials.get(material);
    if (cached) return cached;
    const variant = clipped(material, this.texture);
    this.materials.set(material, variant);
    return variant;
  }
  update(volume: VoxelVolume, changes?: ReadonlySet<number> | null) {
    const { texture, data } = this,
      { width: w, height: h } = texture.image;
    if (!changes) {
      volume.forEach((x, y, z, c) => {
        data[x + w * (y + h * z)] = c;
      });
    } else
      for (const key of changes) {
        const [a, b, c] = chunkOrigin(key);
        for (let z = c; z < Math.min(c + EDGE, volume.size[2]); z++) {
          for (let y = b; y < Math.min(b + EDGE, h); y++)
            for (let x = a; x < Math.min(a + EDGE, w); x++)
              data[x + w * (y + h * z)] = volume.get(x, y, z);
          if (this.ready) texture.addLayerUpdate(z);
        }
      }
    texture.needsUpdate = true;
  }
  restore() {
    this.ready = false;
    this.texture.clearLayerUpdates();
    this.texture.needsUpdate = true;
  }
  dispose() {
    this.texture.dispose();
    this.mesh.customDepthMaterial?.dispose();
    for (const material of this.materials.values()) material.dispose();
  }
}
