# Large worlds · SCALE-01–03

[Open eight view angles and the lesson](http://127.0.0.1:4187/docs/worlds) · [View angle sheet](../out/Worlds.png) · [Download both projects, VBOX and VOX 200](../out/Worlds.zip) · [Express train motion](../out/tutorials/trains.mp4)

In **File → Examples…**, the first two covers load editable scenes. For a close-up, switch the view angle above the covers. The article on large worlds lets you open any of the four cameras of each project. Inside a project, click the camera icon, choose "View 1" through "View 4" and click **Restore**.

| At frame 0 | [Citadel of Clouds](../out/worlds/Highlands.vbox) | [Neon Meridian](../out/worlds/Metropolis.vbox) |
| --- | ---: | ---: |
| Extents of occupied positions | 1024 × 1024 × 1024 | 1024 × 1024 × 1024 |
| Voxels in source models | 4,975,609 | 4,519,470 |
| Voxels of placed objects, including overlaps | 36,427,383 | 44,866,117 |
| Occupied positions after union | 35,700,502 | 44,866,117 |
| Models / objects / groups / world layers | 43 / 348 / 26 / 10 | 40 / 587 / 17 / 7 |
| 8³ blocks | 122,710 | 124,196 |
| Atlas and address table volume, MiB | 67.9375 | 68.6875 |
| Data texture depth | 959 | 971 |
| VBOX project, bytes | 23,273,477 | 16,436,924 |
| VOX exchange, bytes | [19,954,573](../out/worlds/Highlands.vox) | [18,205,623](../out/worlds/Metropolis.vox) |

A 1024³ grid holds 1,073,741,824 positions counting air. The check finds voxels on each of the six outermost planes. The cover shows the number of occupied positions. The editor counter still sums the volumes of all visible instances, which explains the difference of 726,881 cells for the citadel. The upper limit of a single model remains 256 along each axis.

## What to look at

- In the [citadel](../out/worlds/Highlands.png), go from the [palace domes](../out/worlds/Highlands-Detail.png) to the [bridge over the port](../out/worlds/Highlands-View3.png). Turn off the "Clouds" layer and bring it back with undo. On the [upper tier](../out/worlds/Highlands-View4.png), select the airship. In the ["Architectural model"](http://127.0.0.1:4187/docs/recipes/relief) lesson, compare the lighting of regular materials with the single-color channel.
- In the [city](../out/worlds/Metropolis.png), first open the [station](../out/worlds/Metropolis-Detail.png). Shift + Space starts and stops playback. At frames 18 and 19 the train centers swap places along X, moving on two parallel tracks. The [camera above the canal](../out/worlds/Metropolis-View3.png) shows the scale of the tower. [View 4](../out/worlds/Metropolis-View4.png) shows the airship. For a ten-second loop at 24 frames/s, frames 0–239 are recorded. At control frame 240 the positions match the start.
- For exchange, the [release script](../scripts/worlds.mjs) writes computed positions into the animated VOX and transfers the frame rate through a free palette note. After reading both versions, local voxels, palette, instances and matrices on all frames are compared. This is a check of the Voxelbox codecs. It does not confirm resaving these two particular worlds in MagicaVoxel.

## Measurements

On an Apple M5 Pro in Chromium 153.0.8010.12 with ANGLE Metal, the working window is 1024 × 768, with regular geometry and shadows on. The `npm run bench:worlds` command warms up 4 frames, then measures 40. After each frame one pixel is read back to wait for the GPU. The first frame time includes mesh preparation. This is a canvas measurement, without the cost of redrawing the object tree, mouse events and monitor synchronization.

| Operation, ms | Citadel | Meridian |
| --- | ---: | ---: |
| Project construction and validation | 148.3 | 117.8 |
| First raster frame | 491.2 | 242.8 |
| Rotation, median / p95 | 7.7 / 8.1 | 6.1 / 6.3 |
| Vehicle motion, median / p95 | — | 8.3 / 8.7 |
| Previous volume build + packing for tracing | 854.6 + 393.5 | 983.4 + 627.1 |
| After switching to blocks | 280.8 + 85.6 | 118.3 + 121.2 |

The last two rows show a one-off measurement of scene preparation in two versions. Light computation, sample accumulation and video encoding are not included in these numbers. Rotating the working camera uses the shared instance geometry. For tracing, the [builder](../src/scene/volume.ts) copies whole blocks if the position is aligned, and accounts for overlap order, rotations and mirroring. For offsets between blocks the per-element path is kept. The [test](../test/worlds.test.js) computes an independent result cell by cell, compares color indices with the atlas and checks all 48 axis transforms.

The full computation requires a graphics card with a sufficient 3D texture limit. For these two worlds 1024 per side is enough in cube mode. The data budget is 64 MiB, addressing is counted separately. Isosurfaces have higher requirements for the number of pages. If the scene does not fit after edits, hide individual layers. Reducing the picture size cuts the cost of pixel processing, while the geometry stays the same.

## References and reproduction

For the relationship between architecture and landscape, the interview with [Mari MadMaraca about creating a mountain in MagicaVoxel](https://80.lv/articles/creating-a-voxel-mountain-in-magicavoxel) was used. The second reference is the city light and color in [Neon City, Meg Wayne](https://www.behance.net/gallery/54936247/Neon-City). Among technical publications, a useful example is [editing large voxel scenes in work from TU Delft](https://publications.graphics.tudelft.nl/papers/13). The models and view angles were created specifically for Voxelbox. They are built from the code of the [mountain world](../src/scene/highlands.ts) and the [city](../src/scene/metropolis.ts). No network is needed to open them.

- `npm run worlds` generates both sets, checks the geometry and writes the ZIP.
- `npm run capture:examples -- Highlands Metropolis` shoots eight 1440 × 1080 PNGs at 192 samples per pixel. `npm run capture:examples -- --sheets` assembles the combined sheet when the other demos are present.
- `npm run capture:lessons -- trains` records video from the editor. Hardware Chromium, FFmpeg and ffprobe are used for filming.
