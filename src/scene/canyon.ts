import type { CameraSnapshot } from "../model/document.ts";
import { buildWorld } from "./canyon/world.ts";
import { terrain } from "./canyon/terrain.ts";
import { falls } from "./canyon/water.ts";
import { garden, openCavern } from "./canyon/cavern.ts";
import { nature } from "./canyon/nature.ts";
import { people } from "./canyon/people.ts";
import { sky } from "./canyon/sky.ts";

export const canyon = {
  id: "Canyon",
  name: "Каньон семи песков",
  create(plan: "overview" | "detail" = "overview") {
    const world = buildWorld();
    const { data, c } = world;
    const land = terrain(c);
    openCavern(land);
    const stone = world.canvas("land", "Каньон", "Каньон");
    land.paint(stone);
    stone.finish();
    falls(world, land);
    garden(world, land);
    people(world, land);
    nature(world, land);
    sky(world, land);
    const home: CameraSnapshot = {
      target: [0, -10, 330],
      zoom: 1.45,
      extent: 2048,
      yaw: -1.12,
      pitch: 0.62,
      roll: 0,
      projection: "ortho",
      fov: 36,
    };
    const detail: CameraSnapshot = { ...home, target: [-120, 40, 260], zoom: 2.15, pitch: 0.56 };
    const lagoon: CameraSnapshot = {
      ...home,
      target: [600, -690, 165],
      zoom: 3.1,
      yaw: -0.86,
      pitch: 0.17,
      projection: "perspective",
      fov: 40,
    };
    const gorge: CameraSnapshot = {
      ...lagoon,
      target: [60, -160, 215],
      zoom: 2.2,
      yaw: -1.2,
      pitch: 0.2,
      fov: 50,
    };
    data.cameras = { 0: home, 1: detail, 2: lagoon, 3: gorge };
    data.render = {
      groundColor: 0x443835,
      groundGloss: 0,
      sunYaw: -28,
      sunPitch: 34,
      sunPower: 2.9,
      sunSize: 5,
      sunColor: 0xffcf94,
      skyColor: 0xa99bc4,
      horizon: 0xffc48a,
      skyPower: 1.05,
      exposure: -0.2,
      contrast: 1.05,
      saturation: 0.86,
      denoise: 0.6,
      bloom: 0.2,
      threshold: 1.1,
      radius: 14,
      vignette: 0.2,
      bounces: 14,
      scatterDepth: 15,
    };
    return {
      data,
      view: {
        id: data.nodes.find((n) => n.name === "Экспедиционный джип")?.id ?? data.nodes[1].id,
        mode: "world" as const,
        color: c.coral[1],
        camera: plan === "detail" ? detail : home,
      },
    };
  },
};
