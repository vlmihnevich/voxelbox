import type { CameraSnapshot } from "../model/document.ts";
import { district } from "./metropolis/district.ts";
import { buildings } from "./metropolis/blocks.ts";
import { waterfront } from "./metropolis/port.ts";
import { transit } from "./metropolis/transit.ts";
import { meridian } from "./metropolis/meridian.ts";

export const metropolis = {
  id: "Metropolis",
  name: "Неоновый меридиан",
  create(plan: "overview" | "detail" = "overview") {
    const city = district();
    buildings(city);
    meridian(city);
    const active = transit(city);
    waterfront(city);
    const data = city.scene;
    // Orthographic views frame the whole city or the express terminal.
    // The elevated service and water-level camera positions must stay
    // clear of the moving vehicles, even on a narrow viewport.
    const overview: CameraSnapshot = {
      target: [10, -2, 352],
      yaw: -1.06,
      pitch: 0.54,
      roll: 0,
      extent: 1024,
      zoom: 0.916,
      projection: "ortho",
      fov: 36,
    };
    const perspective = { ...overview, projection: "perspective", fitByHeight: true } as const;
    data.cameras = {
      0: overview,
      1: { ...overview, target: [-78, -119, 154], yaw: -1.12, pitch: 0.53, zoom: 2.21 },
      2: { ...perspective, target: [-35, -67, 242], yaw: -1.44, pitch: -0.417, fov: 80, zoom: 2.13 },
      3: { ...perspective, target: [-71, 88, 644], yaw: -1.925, pitch: 0.54, fov: 46, zoom: 1.6 },
    };
    return {
      data,
      view: {
        id: active.id,
        mode: "world" as const,
        color: city.c.red,
        camera: data.cameras[plan === "detail" ? 1 : 0],
      },
    };
  },
};
