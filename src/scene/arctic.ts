import type { CameraSnapshot } from "../model/document.ts";
import { buildWorld } from "./arctic/world.ts";
import { terrain } from "./arctic/land.ts";
import { sea } from "./arctic/sea.ts";
import { cave } from "./arctic/cave.ts";
import { people } from "./arctic/people.ts";
import { nature } from "./arctic/nature.ts";
import { sky } from "./arctic/sky.ts";

export const arctic = {
  id: "Arctic",
  name: "Арктика синего льда",
  create(plan: "overview" | "detail" = "overview") {
    const world = buildWorld();
    const { data, c } = world;
    const land = terrain(c);
    const ground = world.canvas("land", "Ледник", "Ледник и горы");
    land.paint(ground);
    ground.finish();
    sea(world, land);
    cave(world, land);
    people(world, land);
    nature(world, land);
    sky(world);
    const home: CameraSnapshot = {
      target: [-50, -190, 330],
      zoom: 1.42,
      extent: 2048,
      yaw: -1.12,
      pitch: 0.56,
      roll: 0,
      projection: "ortho",
      fov: 36,
    };
    const detail: CameraSnapshot = { ...home, target: [260, -560, 200], zoom: 2.35, pitch: 0.5 };
    const aquarium: CameraSnapshot = {
      ...home,
      target: [330, -960, 235],
      zoom: 3.9,
      yaw: -1.25,
      pitch: 0.16,
      projection: "perspective",
      fov: 42,
    };
    const grotto: CameraSnapshot = {
      ...aquarium,
      target: [-390, -900, 215],
      zoom: 4.5,
      yaw: -1.4,
      pitch: 0.08,
    };
    data.cameras = { 0: home, 1: detail, 2: aquarium, 3: grotto };
    data.render = {
      groundColor: 0x1b2540,
      groundGloss: 0,
      groundFade: 0.3,
      sunYaw: -152,
      sunPitch: 24,
      sunPower: 3.4,
      sunSize: 4,
      sunColor: 0xffc193,
      skyColor: 0x7f9fdc,
      horizon: 0xf2b8b4,
      skyPower: 0.85,
      exposure: -0.42,
      contrast: 1.05,
      saturation: 1.02,
      denoise: 0.6,
      bloom: 0.22,
      threshold: 1.1,
      radius: 16,
      vignette: 0.2,
      bounces: 20,
      specularDepth: 20,
      scatterDepth: 15,
    };
    return {
      data,
      view: {
        id: data.nodes.find((n) => n.name === "Ледокол")?.id ?? data.nodes[1].id,
        mode: "world" as const,
        color: c.ice[4],
        camera: plan === "detail" ? detail : home,
      },
    };
  },
};
