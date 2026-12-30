import type { FrameSize } from "../model/frame-size.ts";
import type { Project } from "../scene/project.ts";
import type { OrbitCamera } from "./camera.ts";
import type { BrushTool } from "../editor/brushes.ts";
import { mapVec3, type Point } from "../model/volume.ts";
import * as THREE from "three";
import { SceneMeshes, type WorldOptions } from "./world.ts";
import { Guides, type ViewSession, type Guide } from "./guides.ts";
import { Workplane } from "./workplane.ts";
import { TiledMesh, voxelMaterial, updatePalette } from "./mesh.ts";

export type ViewOptions = {
  grid: boolean;
  ground: boolean;
  frame: boolean;
  edges: boolean;
  shadow: boolean;
  wire: boolean;
  background: boolean;
  fade: boolean;
  ao: boolean;
  unlit: boolean;
  spacing: number;
  gridTint?: number;
  selectionTint?: number;
  edgeTint?: number;
  stageTint?: number;
};

function hasGeometry(object: THREE.Object3D): object is THREE.Mesh | THREE.Line {
  return object instanceof THREE.Mesh || object instanceof THREE.Line;
}

function isInstanced(object: THREE.Object3D): object is THREE.InstancedMesh {
  return object instanceof THREE.InstancedMesh;
}

// Raster-only editing pipeline. No accumulation, random samples or ray-tracer
// modules. Camera-only frames share the geometry and the light's shadow map.
export class Viewport {
  readonly canvas;
  readonly renderer;
  readonly options: ViewOptions;
  readonly scene;
  readonly model;
  readonly world;
  readonly guides;
  readonly grid;
  readonly floor;
  readonly sun;
  private width = 0;
  private outputSize: FrameSize | undefined;
  private height = 0;
  private layout = "";
  private lastCamera?: THREE.Camera;
  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    const renderer = this.renderer;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    this.options = {
      grid: true,
      ground: true,
      frame: true,
      edges: false,
      shadow: true,
      wire: false,
      background: true,
      fade: true,
      ao: true,
      unlit: false,
      spacing: 1,
    };
    this.scene = new THREE.Scene();
    this.model = new TiledMesh(voxelMaterial());
    this.world = new SceneMeshes();
    this.guides = new Guides(this.model.material);
    this.grid = new Workplane();
    this.floor = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.ShadowMaterial({ color: 0x0b1627, opacity: 0.23, depthWrite: false }),
    );
    this.floor.renderOrder = 1;
    this.floor.receiveShadow = true;
    this.sun = new THREE.DirectionalLight(0xfff1dc, 2.5);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1536, 1536);
    this.sun.shadow.bias = -0.00016;
    this.sun.shadow.radius = 3.2;
    this.sun.shadow.normalBias = 0.035;
    const fill = new THREE.DirectionalLight(0xccdeff, 0.63);
    fill.position.set(4, 2, 3);
    const sky = new THREE.HemisphereLight(0xe9efff, 0xffdeb1, 1.48);
    sky.position.set(0, 0, 1);
    this.scene.add(
      this.sun,
      this.sun.target,
      fill,
      sky,
      this.model,
      this.guides,
      this.grid,
      this.grid.walls,
      this.floor,
      this.world,
    );
    // Geometry and material disposal listeners belong to a particular GL
    // context. Release their bindings while it is still lost, before Three
    // installs new caches. The CPU-side buffers remain available for upload.
    canvas.addEventListener("webglcontextlost", () => {
      const resources = new Set<{ dispose(): void }>([this.grid.uniforms.contact.value]);
      for (const material of [
        this.model.material,
        this.guides.ghost.material,
        this.world.material,
        this.world.faded,
      ])
        resources.add(material.userData.voxelUniforms.paletteMap.value);
      this.scene.traverse((object) => {
        if (!hasGeometry(object)) return;
        resources.add(object.geometry);
        if (isInstanced(object)) resources.add(object);
        if (object.customDepthMaterial) resources.add(object.customDepthMaterial);
        const materials: THREE.Material[] = Array.isArray(object.material)
          ? object.material
          : [object.material];
        for (const material of materials) resources.add(material);
      });
      for (const source of [
        this.model,
        this.guides.ghost,
        this.guides.highlight,
        ...this.world.sources.values(),
      ])
        if (source.slices) resources.add(source.slices.texture);
      for (const resource of resources) resource.dispose();
      this.sun.shadow.map?.dispose();
      this.sun.shadow.map = null;
    });
    // Three reinitializes the GL state before this listener runs. Refill all
    // layers, including those hidden at the time of a context restoration.
    canvas.addEventListener("webglcontextrestored", () => {
      for (const source of [
        this.model,
        this.guides.ghost,
        this.guides.highlight,
        ...this.world.sources.values(),
      ])
        source.slices?.restore();
      renderer.shadowMap.needsUpdate = true;
      if (this.lastCamera) renderer.render(this.scene, this.lastCamera);
    });
  }
  resize(w: number, h: number) {
    if (this.outputSize) return;
    if (this.width === w && this.height === h) return;
    this.renderer.setSize(w, h, false);
    this.width = w;
    this.height = h;
  }
  // Capture at the requested aspect ratio even on a Retina display. The
  // canvas CSS size and the editor's normal pixel ratio remain unchanged.
  withOutputSize<T>(size: FrameSize | undefined, capture: () => T) {
    if (!size) return capture();
    const ratio = this.renderer.getPixelRatio();
    this.outputSize = size;
    try {
      this.renderer.setDrawingBufferSize(size.width, size.height, 1);
      return capture();
    } finally {
      this.outputSize = undefined;
      this.renderer.setDrawingBufferSize(this.width, this.height, ratio);
    }
  }
  setup(size: Point, origin: Point = [0, 0, 0], world = false) {
    const key = [...size, ...origin, this.options.spacing, this.options.gridTint, world].join();
    if (key === this.layout) return;
    this.layout = key;
    const style = getComputedStyle(this.canvas.parentElement ?? this.canvas);
    const theme = {
      grid: style.getPropertyValue("--canvas-grid").trim() || "#9baac1",
      floor: style.getPropertyValue("--canvas-floor").trim() || "#4b5666",
      edge: style.getPropertyValue("--canvas-edge").trim() || "#b1bfd0",
    };
    this.guides.frame.material.color.set(theme.edge);
    this.grid.setLayout(size, origin, world, theme);
    this.floor.scale.set(size[0] * 2.1, size[1] * 2.1, 1);
    this.floor.position.set(origin[0] + size[0] / 2, origin[1] + size[1] / 2, -0.035);
    const sun = this.sun,
      radius = Math.hypot(...size) * 0.56;
    sun.target.position.set(...mapVec3(size, (n, i) => origin[i] + n / 2));
    sun.position
      .copy(sun.target.position)
      .addScaledVector(new THREE.Vector3(-0.59, -0.84, 1.38), radius * 2);
    Object.assign(sun.shadow.camera, {
      left: -radius,
      right: radius,
      top: radius,
      bottom: -radius,
      near: 0.05,
      far: radius * 6,
    });
    sun.shadow.camera.updateProjectionMatrix();
    this.renderer.shadowMap.needsUpdate = true;
  }
  drawWorld(
    camera: OrbitCamera,
    project: Project,
    { preview = null, clean = false, palette = project.doc.palette }: WorldOptions = {},
  ) {
    const w = this.outputSize?.width ?? this.canvas.clientWidth,
      h = this.outputSize?.height ?? this.canvas.clientHeight;
    if (!w || !h) return;
    this.resize(w, h);
    const options = this.options;
    const box = project.graph.box;
    const margin = Math.max(6, Math.ceil(Math.max(...project.doc.size) * 0.15));
    const size = mapVec3(project.doc.size, (v, i) => (i === 2 ? v : v + margin * 2));
    this.setup(size, [box.min[0] - margin, box.min[1] - margin, box.min[2]], true);
    this.grid.update(options, null, clean);
    this.floor.visible = options.ground && options.shadow;
    this.model.visible = this.guides.visible = false;
    this.world.visible = true;
    const changed = this.world.updateProject(project, options, { preview, clean, palette });
    if (this.guides.updateSolid(null) || changed || this.sun.castShadow !== options.shadow) {
      this.sun.castShadow = options.shadow;
      this.renderer.shadowMap.needsUpdate = true;
    }
    this.lastCamera = camera.update(w, h);
    this.renderer.render(this.scene, this.lastCamera);
  }
  draw(
    camera: OrbitCamera,
    session: ViewSession,
    hover: Point | null | undefined,
    tool: BrushTool,
    active: number,
    guide: Guide = {},
    project?: Project,
    palette?: Uint32Array,
  ) {
    const w = this.outputSize?.width ?? this.canvas.clientWidth,
      h = this.outputSize?.height ?? this.canvas.clientHeight;
    if (!w || !h) return;
    this.resize(w, h);
    const { doc } = session,
      options = this.options;
    this.setup(doc.size);
    this.model.visible = true;
    this.world.visible = Boolean(project && options.background && project.graph.visible.length > 1);
    if (this.world.visible && project)
      this.world.updateProject(project, options, {
        local: true,
        palette: palette ?? project.doc.palette,
      });
    this.grid.update(options, doc, guide.clean);
    this.floor.visible = options.ground && options.shadow;
    const rebuild = this.model.updateDocument(doc);
    updatePalette(this.model.material, palette ?? doc.palette, options, doc.materials);
    const slabChanged = this.guides.updateSolid(guide.clean ? null : guide.extrusion);
    if (this.sun.castShadow !== options.shadow || rebuild || slabChanged) {
      this.sun.castShadow = options.shadow;
      this.renderer.shadowMap.needsUpdate = true;
    }
    this.guides.visible = !guide.clean;
    if (!guide.clean) this.guides.update(session, hover, tool, active, options, guide);

    this.lastCamera = camera.update(w, h);
    this.renderer.render(this.scene, this.lastCamera);
  }
}
