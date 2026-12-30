import type { ViewOptions } from "./viewport.ts";
import * as THREE from "three";
import { changedChunksBetween, type VoxelDocument } from "../model/document.ts";
import { chunkOrigin, type Point } from "../model/volume.ts";

// Draw the inside of the model bounds. Back-face rendering automatically
// picks the exit walls of each camera ray, including the ceiling from below.
// The bottom is already drawn by the ground plane with its contact shadow.
const wallsVertex = `
  uniform vec3 size;
  varying vec2 ground;
  void main() {
    vec3 cell = (position + 0.5) * size;
    ground = abs(normal.x) > 0.5 ? cell.yz : abs(normal.y) > 0.5 ? cell.xz : cell.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`;
const vertex = `
  uniform vec2 extent;
  uniform float pad;
  varying vec2 ground;
  void main() {
    ground = uv * (extent + 2.0*pad) - pad;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`;
// Derivatives keep lines a stable width and suppress sub-pixel levels.
const gridLines = `
  uniform float spacing;
  uniform vec3 gridColor;
  varying vec2 ground;

  float lines(vec2 width,float stepSize,float px) {
    vec2 dist=abs(fract(ground/stepSize+0.5)-0.5)*stepSize/width;
    vec2 cover=1.0-smoothstep(vec2(px-.45),vec2(px+.45),dist);
    cover*=smoothstep(1.35,5.5,stepSize/width);
    return max(cover.x,cover.y);
  }

  float strength(vec2 pixel) {
    float fine=lines(pixel,spacing,.38);
    float bold=lines(pixel,spacing*8.,.50);
    float large=lines(pixel,spacing*64.,.64);
    return max(fine*.20,max(bold*.30,large*.40));
  }
`;
const fragment = `
  ${gridLines}
  uniform vec2 extent;
  uniform float pad;
  uniform float hasGrid, hasFloor, hasContact, isWorld;
  uniform vec3 floorColor, edgeColor;
  uniform sampler2D contact;
  void main() {
    vec2 pixel=max(fwidth(ground),vec2(.00001));
    vec2 nearest=min(ground,extent-ground);
    float edge=min(nearest.x/pixel.x,nearest.y/pixel.y);
    float outside=length(min(nearest,vec2(0.)));
    float fade=1.-smoothstep(0.,pad,outside);
    float within=smoothstep(-.55,.55,edge);
    vec2 uv=(ground+6.)/(extent+12.);
    float shade=hasContact>.5?texture2D(contact,uv).r:0.;
    float boundary=(1.-smoothstep(.1,1.,abs(edge)))*(1.-isWorld);
    float corners=1.-smoothstep(6.,9.,max(nearest.x/pixel.x,nearest.y/pixel.y));
    float grid=max(strength(pixel)*mix(.2*isWorld,1.,within),boundary*.48);
    grid=grid*hasGrid*fade;
    float outline=boundary*corners*hasGrid;
    float floorTint=hasFloor*.12*fade;
    float dark=shade*.72*hasFloor;
    float alpha=grid+floorTint*(1.-grid);
    vec3 color=mix(floorColor,gridColor,grid/max(.0001,alpha));
    color=mix(color,edgeColor,outline);
    alpha+=outline*(1.-alpha);
    float result=dark+alpha*(1.-dark);
    color=mix(color,vec3(.006,.012,.021),dark/max(.0001,result));
    gl_FragColor=vec4(color,result);
    #include <colorspace_fragment>
  }
`;

function blur(data: Uint8Array, temp: Uint8Array, w: number, h: number, r: number) {
  const stride = 2 * r + 1;
  for (let y = 0; y < h; y++) {
    let sum = 0;
    for (let x = -r; x < w; x++) {
      if (x + r < w) sum += data[y * w + x + r];
      if (x - r - 1 >= 0) sum -= data[y * w + x - r - 1];
      if (x >= 0) temp[y * w + x] = sum / stride;
    }
  }
  for (let x = 0; x < w; x++) {
    let sum = 0;
    for (let y = -r; y < h; y++) {
      if (y + r < h) sum += temp[(y + r) * w + x];
      if (y - r - 1 >= 0) sum -= temp[(y - r - 1) * w + x];
      if (y >= 0) data[y * w + x] = sum / stride;
    }
  }
}

// Store only the bottom eight levels of the model. The texture is independent
// of the camera and material, and changes above that slab leave it untouched.
export class Footprint {
  readonly w;
  readonly h;
  readonly floor;
  readonly temp;
  readonly pixels;
  private doc?: VoxelDocument;
  private revision = -1;
  constructor(w: number, h: number) {
    this.w = w + 12;
    this.h = h + 12;
    const n = this.w * this.h;
    this.floor = new Uint8Array(n);
    this.temp = new Uint8Array(n);
    this.pixels = new Uint8Array(n);
  }
  update(doc: VoxelDocument) {
    if (doc === this.doc && this.revision === doc.revision) return false;
    const changes = changedChunksBetween(doc, this.doc, this.revision);
    this.doc = doc;
    this.revision = doc.revision;
    if (changes && ![...changes].some((k) => k < 1024)) return false;
    const { w, h, floor, pixels, temp } = this;
    const v = doc.visibleVolume;
    const add = (x: number, y: number, z: number) => {
      const i = x + 6 + w * (y + 6);
      floor[i] = Math.max(floor[i], 255 - z * 34);
    };
    if (changes) {
      for (const key of changes) {
        if (key >= 1024) continue;
        const [x, y] = chunkOrigin(key);
        for (let j = y; j < Math.min(h - 12, y + 8); j++)
          floor.fill(0, (j + 6) * w + x + 6, (j + 6) * w + Math.min(w - 12, x + 8) + 6);
        if (v.chunkCount(key)) v.forEach(add, { min: [x, y, 0], max: [x + 7, y + 7, 7] });
      }
    } else {
      floor.fill(0);
      v.forEach(add, { min: [0, 0, 0], max: [w - 13, h - 13, Math.min(doc.size[2] - 1, 7)] });
    }
    pixels.set(floor);
    blur(pixels, temp, w, h, 2);
    blur(pixels, temp, w, h, 3);
    return true;
  }
}

export class Workplane extends THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> {
  readonly uniforms;
  readonly walls;
  private gridColor = "#9baac1";
  foot?: Footprint;
  constructor() {
    const contact = new THREE.DataTexture(new Uint8Array([0]), 1, 1, THREE.RedFormat);
    contact.magFilter = contact.minFilter = THREE.LinearFilter;
    contact.needsUpdate = true;
    const uniforms = {
      extent: { value: new THREE.Vector2() },
      pad: { value: 0 },
      spacing: { value: 1 },
      hasFloor: { value: 1 },
      hasGrid: { value: 1 },
      hasContact: { value: 0 },
      isWorld: { value: 0 },
      gridColor: { value: new THREE.Color() },
      floorColor: { value: new THREE.Color() },
      edgeColor: { value: new THREE.Color() },
      contact: { value: contact },
    };
    const material = new THREE.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      transparent: true,
      depthWrite: false,
      uniforms,
    });
    super(new THREE.PlaneGeometry(1, 1), material);
    this.uniforms = uniforms;
    const geometry = new THREE.BoxGeometry();
    const size = { value: new THREE.Vector3() };
    // BoxGeometry orders its faces +X, -X, +Y, -Y, +Z, -Z.
    geometry.setDrawRange(0, 5 * 6);
    this.walls = new THREE.Mesh(
      geometry,
      new THREE.ShaderMaterial({
        uniforms: {
          size,
          spacing: uniforms.spacing,
          gridColor: uniforms.gridColor,
        },
        vertexShader: wallsVertex,
        fragmentShader: `
          ${gridLines}
          void main() {
            gl_FragColor=vec4(gridColor,strength(max(fwidth(ground),vec2(.00001))));
            #include <colorspace_fragment>
          }
        `,
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false,
      }),
    );
    size.value = this.walls.scale;
    this.frustumCulled = false;
    this.renderOrder = 0;
  }
  setLayout(
    size: Point,
    origin: Point,
    world: boolean,
    theme: { grid: string; floor: string; edge: string },
  ) {
    const u = this.uniforms;
    const [x, y] = size,
      pad = Math.max(6, Math.max(x, y) * 0.16);
    this.position.set(origin[0] + x / 2, origin[1] + y / 2, -0.014);
    this.walls.position.set(origin[0] + x / 2, origin[1] + y / 2, origin[2] + size[2] / 2);
    this.walls.scale.set(...size);
    this.scale.set(x + 2 * pad, y + 2 * pad, 1);
    u.extent.value.set(x, y);
    u.pad.value = pad;
    u.isWorld.value = Number(world);
    u.floorColor.value.set(theme.floor);
    u.edgeColor.value.set(theme.edge);
    u.gridColor.value.set(theme.grid);
    this.gridColor = theme.grid;
    if (!world && (!this.foot || this.foot.w !== x + 12 || this.foot.h !== y + 12)) {
      const tex = u.contact.value;
      tex.dispose();
      this.foot = new Footprint(x, y);
      tex.image = { width: x + 12, height: y + 12, data: this.foot.pixels };
    }
  }
  update(options: ViewOptions, doc: VoxelDocument | null, clean = false) {
    const u = this.uniforms;
    const shadow = options.shadow && options.ground && !!doc;
    u.hasFloor.value = Number(options.ground && !clean);
    u.hasGrid.value = Number(options.grid && !clean);
    u.hasContact.value = Number(shadow && !clean);
    u.spacing.value = options.spacing;
    u.gridColor.value.set(options.gridTint ?? this.gridColor);
    this.visible = !!(u.hasFloor.value || u.hasGrid.value);
    this.walls.visible = !!doc && !!u.hasGrid.value;
    if (shadow && !clean && this.foot?.update(doc)) u.contact.value.needsUpdate = true;
  }
}
