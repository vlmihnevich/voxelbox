import { beacon, beaconColor, beaconView } from "../model/beacon.ts";
import { examples, type Example } from "../model/examples/index.ts";
import type { CameraSnapshot } from "../model/document.ts";
import type { Point } from "../model/volume.ts";
import { initialData, type SceneData } from "./graph.ts";
import { modelTransform, point } from "./transform.ts";
import { harbor } from "./harbor.ts";
import { arctic } from "./arctic.ts";
import { canyon } from "./canyon.ts";
import { highlands } from "./highlands.ts";
import { metropolis } from "./metropolis.ts";

// Both the gallery worker and the downloadable files build the same scene.
// Keep camera data independent of the browser renderer and its Three.js scene.
type ExampleView = {
  camera: CameraSnapshot;
  color: number;
  mode?: "world";
  id?: string;
  layer?: number;
  demo?: boolean;
};
type ProjectExample = {
  id: string;
  name: string;
  scale?: WorldScale;
  create(plan?: ExamplePlan): { data: SceneData; view: ExampleView };
};
export type WorldScale = { size: Point; occupied: number; objects: number };

export type ExamplePlan = "overview" | "detail";

function cameraFor(size: Point, view: Example["view"]): CameraSnapshot {
  return {
    target: [...view.target],
    yaw: view.yaw ?? -Math.PI * 0.304,
    pitch: view.pitch ?? 0.54,
    roll: 0,
    extent: Math.max(...size),
    zoom: view.zoom,
    projection: "ortho",
    fov: 36,
  };
}

function drawing(example: Example): ProjectExample {
  const { id, name, color } = example;
  return {
    id,
    name,
    create(plan = "overview") {
      const doc = example.create();
      const data = initialData(doc, name);
      const camera = cameraFor(doc.size, example.view);
      const detail = cameraFor(doc.size, example.detail);
      const layer = doc.layers.findIndex((item) => item.name === example.layer);
      if (layer < 0) throw Error("Нет рабочего слоя в примере «" + name + "».");
      // The saved editor view is local, but named slots use world coordinates.
      const matrix = modelTransform(data.nodes[0], doc.size);
      data.cameras[0] = { ...camera, target: point(matrix, camera.target) };
      data.cameras[1] = { ...detail, target: point(matrix, detail.target) };
      return { data, view: { color, layer, demo: true, camera: plan === "detail" ? detail : camera } };
    },
  };
}

export const lighthouse: ProjectExample = {
  id: "Beacon",
  name: "Маяк",
  create(plan = "overview") {
    const doc = beacon();
    const camera = cameraFor(
      doc.size,
      plan === "detail" ? { target: [26, 40, 48], zoom: 2.15, yaw: -1.06, pitch: 0.36 } : beaconView(),
    );
    return { data: initialData(doc, "Маяк"), view: { color: beaconColor, demo: true, camera } };
  },
};

export const port: ProjectExample = {
  id: "Harbor",
  name: "Бухта",
  create(plan = "overview") {
    const source = beacon();
    const data = harbor(source, cameraFor(source.size, beaconView()));
    // Leave room for the world toolbar. Slot 1 retains the square framing.
    return {
      data,
      view: {
        id: "n-boat",
        mode: "world",
        color: 51,
        camera:
          plan === "detail"
            ? cameraFor(source.size, { target: [6, -17, 12], zoom: 1.94, yaw: -1.2, pitch: 0.34 })
            : { ...data.cameras[0], zoom: 0.94 },
      },
    };
  },
};

export const dioramas = examples.map(drawing);
// A lightweight first-frame summary. The regression test rebuilds the
// occupied bounds and removes overlaps independently of these labels.
export const largeWorlds = [
  { ...canyon, scale: { size: [2048, 2048, 1024], occupied: 12889426, objects: 884 } },
  { ...arctic, scale: { size: [2048, 2048, 1024], occupied: 26743956, objects: 1957 } },
  { ...highlands, scale: { size: [1024, 1024, 1024], occupied: 35700502, objects: 348 } },
  { ...metropolis, scale: { size: [1024, 1024, 1024], occupied: 44866117, objects: 587 } },
] satisfies ProjectExample[];
export const gallery: ProjectExample[] = [...largeWorlds, ...dioramas, lighthouse, port];
