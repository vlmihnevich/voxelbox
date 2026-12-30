import type { CameraSnapshot } from "../model/document.ts";
import { buildWorld } from "./highlands/world.ts";
import { geology } from "./highlands/land.ts";
import { palace } from "./highlands/palace.ts";
import { districts } from "./highlands/districts.ts";
import { fleet } from "./highlands/fleet.ts";
import { crossings } from "./highlands/crossings.ts";
import { cascades } from "./highlands/cascades.ts";

export const highlands = {
  id: "Highlands",
  name: "Цитадель облаков",
  create(plan: "overview" | "detail" = "overview") {
    const world = buildWorld();
    geology(world);
    palace(world);
    cascades(world);
    districts(world);
    crossings(world);
    const active = fleet(world);
    const { data, c } = world;
    const home: CameraSnapshot = {
      target: [0, 0, 410],
      zoom: 0.95,
      extent: 1024,
      yaw: -1.12,
      pitch: 0.46,
      roll: 0,
      projection: "ortho",
      fov: 36,
    };
    const detail: CameraSnapshot = {
      ...home,
      target: [-60, 50, 625],
      zoom: 1.53,
      yaw: -1.33,
      pitch: 0.32,
    };
    const port: CameraSnapshot = {
      ...home,
      target: [-18, -273, 150],
      zoom: 2.25,
      yaw: -1.19,
      pitch: 0.24,
      projection: "perspective",
      fov: 38,
    };
    const zeppelin: CameraSnapshot = {
      ...home,
      target: [-190, -66, 749],
      zoom: 2.27,
      yaw: -1.16,
      pitch: 0.23,
      projection: "perspective",
      fov: 37,
    };
    data.cameras = { 0: home, 1: detail, 2: port, 3: zeppelin };
    data.render = {
      groundColor: 0x38455b,
      groundGloss: 0,
      sunYaw: -125,
      sunPitch: 43,
      sunPower: 1.85,
      sunSize: 7,
      sunColor: 0xffebc1,
      skyColor: 0xabcfff,
      skyPower: 1.03,
      horizon: 0xffe5c4,
      exposure: -0.74,
      contrast: 1.03,
      saturation: 0.9,
      fog: 0.000047,
      fogColor: 0xcee4e9,
      denoise: 0.59,
      bloom: 0.13,
      threshold: 1.2,
      radius: 14,
      vignette: 0.17,
      bounces: 15,
      scatterDepth: 10,
    };
    return {
      data,
      view: {
        id: active.id,
        mode: "world" as const,
        color: c.gold,
        camera: plan === "detail" ? detail : home,
      },
    };
  },
};
