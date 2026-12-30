# Working view performance · PERF-01 and PERF-03

[Ledger](INDEX.md) · [Architecture and separate core measurements](ARCHITECTURE.md)

December 28, 2026. The regular model view and the world scene were checked. WebGL 2 rasterization with MSAA, PCF shadows and corner occlusion is used. In modeling mode there is no frame accumulation, no random sampling and no import of path tracing modules.

## PERF-03. From pointer to pixel in the full editor

**Most of the latency after releasing the brush is waiting for a frame.** In a control run, of 17.5 ms, 14.0 ms passed from the end of event handling to entering `draw`. The handler itself took 0.3 ms. During a continuous stroke, movement events already arrived near the start of a frame. In this run the median full response to movement during a stroke was 2.5 ms.

The [benchmark](../test/latency.bench.mjs) is run with `node test/latency.bench.mjs`. Used: Chromium 153.0.8010.12, ANGLE Metal on an Apple M5 Pro, a 1366×768 window and an 861×692 canvas with the usual panels and settings. On the original lighthouse, 4 warm-ups and 40 measurements were made for each action. Hover, rotation and stroke go from the center with a step of 4 pixels right and 2 down. A single click in the center alternates with undo. Press and release may land in the same frame, so their times are not added.

The measurement starts when the browser delivers the event. Input includes synchronous handlers, waiting includes other browser work before the scheduled frame starts. The "Frame" column covers the `draw` function, including issuing WebGL commands. Reading one pixel at the center via `readPixels` synchronizes execution. Delivery time from the device, page compositing and display on the monitor were not measured. Timer resolution is 0.1 ms. For stages, medians in ms are given; for full time, the median, p95 and maximum of the final run.

| Action | Input | Waiting | Frame | Readback | Total, median / p95 / max |
|---|---:|---:|---:|---:|---:|
| Hover | 0.0 | 0.0 | 0.2 | 1.2 | 1.5 / 1.8 / 2.0 |
| Rotation | 0.1 | 0.0 | 0.2 | 1.4 | 1.7 / 1.9 / 2.1 |
| Continuous stroke | 0.1 | 0.0 | 0.9 | 1.4 | 2.5 / 3.6 / 3.8 |
| Press | 0.1 | 14.3 | 1.6 | 1.6 | 17.6 / 18.8 / 19.2 |
| Release | 0.3 | 14.0 | 1.6 | 1.6 | 17.5 / 18.7 / 19.1 |

### What tracing showed

Before the fix, on each of 36 hovers, writing `#position.textContent` replaced a child node of the coordinates line. Immediately after, reading `clientWidth` in [Viewport.draw](../src/view/viewport.ts) triggered a synchronous style and layout recalculation. Medians in the Chromium trace were 0.71 and 0.13 ms, with 1.13 ms for the whole application draw function. Now the [editor](../src/app.ts) keeps the text node and changes its data only when coordinates change, after reading the canvas sizes. The hint and coordinates are updated in the same frame.

The `Performance.getMetrics` counters also include calculations deferred by the browser after the pixel readback. Over 44 hovers, the number of style recalculations dropped from 44 to 0, layouts from 44 to 35. Over 44 brush movements, the same figures changed from 44 to 0 and from 44 to 33. On rotation, updating the orientation axes remains, and the number of style recalculations dropped from 89 to 46. Panels, image quality and frame scheduling did not change.

In the first pair of runs, the median time of the `draw` function itself dropped from 1.2 to 0.3 ms on hover, and from 1.9 to 0.9 ms on stroke. In three runs after the fix, the style counters for hover and stroke stayed at zero. Full time varied, including due to driver waiting. The median was 1.5–3.2 ms on hover, 2.5–4.9 ms on stroke, 17.5–18.7 ms on release. The longest response was 6.8 ms on stroke and 19.6 ms on release. In a separate repeat of the [QA-06 scenario](ARTIST.md) with 20 measurements, release took 20.1 / 21.1 ms before the change and 18.8 / 19.4 ms after it. These figures depend on when the event is sent relative to the frame.

### Checking the result of gestures

Each of 44 single clicks in the demo changed the counter from 40,129 to 40,130, and each stroke along the given path added 22 cells. One undo returned the original model and cleared the changed flag. In an empty 32³ grid, a stroke of 10 movements filled all 24 cells from X = 4 to X = 27. A separate series of 24 clicks with no artificial pause and no pixel readback gave 24 voxels and 24 independent undo steps. The coordinates of both ends of the stroke and the coordinate output when switching to the world were checked. No lost clicks or page errors were found.

## How to reproduce

From the project root with Chromium for Playwright installed, you can run the whole set or give individual names. The `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` variable sets the path to the Chromium executable.

```sh
npm run bench:graphics
npm run bench:browser -- --hardware
npm run bench:browser
npm run bench:graphics -- checker128 checker256 selected256
npm run bench:browser -- --hardware checker128 checker256 selected256
npm run bench:browser -- --smoke checker128
node --test test/graphics.test.js test/surface.test.js test/editor-architecture.test.js
node --test test/browser/graphics.test.js
VOXELBOX_TEST_HARDWARE=1 node --test test/browser/graphics.test.js
npm run test:e2e
```

The [scenarios](../test/graphics.fixtures.mjs) are shared by [Node](../test/graphics.bench.mjs) and [Chromium](../test/graphics.browser.mjs). The JSON lines contain names, initial time, number of batches, buffer volume, and median and p95 in milliseconds. The first eight names in the table below are in the standard set. For the exact order of this run, pass all 11 names in a row after `--`. The `--smoke` flag in the browser does one frame without warm-up, `--shape` leaves only the shape change.

- `demo` opens the original seven-layer lighthouse. `world` arranges 144 objects on a 12 × 12 grid. They reference 18 different stepped models of 32³. Editing changes all eight instances of one model.
- `sparse` contains one cell every 16 positions along each axis, 512 or 4096 cells in total. `dense` is completely filled with one color.
- `mixed` alternates 254 indices and leaves an empty cell inside each 8³ block. `mixed256` has 32,768 cavities. `selected256` repeats this case with a rectangular selection of the whole layer and highlighting.
- `checker` fills exactly half of the cells by the parity of the coordinate sum. At 256³ this is 8,388,608 separate cubes.
- `hover` builds a camera ray and finds a voxel or a scene object. In a model, on a miss the cursor keeps moving on the base. `rotate` turns the camera. `edit` changes the index of one cell, `shape` alternates erasing and restoring it. For cubes, the middle of the top surface at a chunk junction is chosen. After each operation the resulting index is checked.

## CPU and memory

macOS arm64, Apple M5 Pro, Node.js 26.3.1, `--expose-gc`. The first frame includes building surfaces and updating the view after creating the model. Each further series contains 128 measurements after 8 warm-up steps. The time includes the action and updating the mesh, hints and matrices. OS input, DOM panels and GPU are not included.

| Scenario | Build, ms | Hover | Rotate | Repaint | Shape, median / p95 | View, MiB | Buffers, MiB |
|---|---:|---:|---:|---:|---:|---:|---:|
| demo | 13.8 | 0.021 | 0.005 | 0.261 | 0.248 / 0.266 | 1.03 | 0.61 |
| sparse128 | 5.4 | 0.040 | 0.007 | 0.068 | 0.072 / 0.099 | 0.39 | 0.16 |
| dense128 | 4.6 | 0.016 | 0.006 | 0.034 | 0.470 / 0.525 | 0.18 | 0.02 |
| sparse256 | 36.9 | 0.058 | 0.006 | 0.066 | 0.085 / 0.099 | 2.87 | 1.31 |
| dense256 | 14.9 | 0.027 | 0.008 | 0.031 | 0.447 / 0.487 | 0.73 | 0.08 |
| mixed128 | 74.9 | 0.013 | 0.003 | 0.518 | 1.180 / 1.676 | 7.69 | 6.56 |
| mixed256 | 570.6 | 0.021 | 0.007 | 0.518 | 0.830 / 0.924 | 37.30 | 31.50 |
| world | 20.3 | 0.096 | 0.025 | 0.167 | 0.171 / 0.183 | 2.51 | 1.53 |
| checker128 | 60.1 | 0.014 | 0.003 | 0.016 | 0.015 / 0.018 | 2.12 | 2.04 |
| checker256 | 127.8 | 0.014 | 0.004 | 0.025 | 0.014 / 0.023 | 16.12 | 16.07 |
| selected256 | 1424.7 | 0.035 | 0.010 | 1.228 | 1.788 / 2.167 | 75.81 | 42.08 |

"View" is the difference of `heapUsed + arrayBuffers` after garbage collection before and after the first frame, including caches. "Buffers" is the part of this value counted over unique attribute and index arrays and the slice texture. One geometry of eight instances is counted once. Actual video memory, tab memory and peak memory of temporary operations may be higher. The model itself and the environment before the first frame of `mixed256` took another 25.51 MiB.

## Hardware WebGL

Chromium 153.0.8010.12, ANGLE Metal Renderer Apple M5 Pro. In the browser, a separate instance of the standard Viewport, 512 × 384 canvas, scale 1, 1536² shadow map. For each operation, 3 warm-up frames and 20 measurements. Reading a pixel via `readPixels` synchronizes execution. The action time until the pixel is returned is shown, including driver waiting. The `submit` field in JSON ends right after commands are issued. The measurements do not include the monitor output loop, mouse events, updating other panels or network latency.

| Scenario | First frame, ms | Draw calls with shadows before → after | Hover | Rotate | Repaint before → after | Shape, median / p95 |
|---|---:|---:|---:|---:|---:|---:|
| demo | 22.6 | 81 → 9 | 1.0 | 0.7 | 1.3 → 1.0 | 1.0 / 1.1 |
| sparse128 | 8.8 | 1023 → 19 | 0.5 | 0.5 | 2.6 → 0.7 | 0.7 / 0.8 |
| dense128 | 4.8 | 595 → 19 | 0.5 | 0.4 | 2.4 → 0.6 | 1.1 / 1.5 |
| sparse256 | 51.3 | 8168 → 131 | 0.9 | 0.8 | 16.3 → 1.0 | 1.2 / 2.6 |
| dense256 | 19.4 | 2701 → 115 | 0.9 | 0.6 | 5.8 → 0.8 | 1.1 / 2.5 |
| mixed128 | 88.8 | 1027 → 19 | 2.0 | 1.3 | 4.7 → 2.3 | 4.7 / 5.8 |
| mixed256 | 657.0 | 8191 → 131 | 1.8 | 1.6 | 21.4 → 2.7 | 4.4 / 4.9 |
| world | 20.6 | 2259 → 291 | 1.3 | 1.2 | 6.6 → 1.6 | 1.9 / 2.4 |
| checker128 | 88.9 | 5 | 1.4 | 0.9 | 1.8 | 1.6 / 2.0 |
| checker256 | 162.5 | 5 | 0.9 | 1.0 | 3.6 | 2.9 / 3.2 |
| selected256 | 1360.1 | 196 | 3.4 | 3.1 | 4.8 | 7.2 / 10.8 |

"Before" refers to the original raster with separate geometry for each 16³ chunk. For example, `mixed256` took 59.88 MiB in Node, of which 45.00 MiB in arrays. For the two checkerboard volumes, the original mesh was not built in full because of the estimated memory consumption. For full highlighting and shape change there is no original series.

## What changed in the working view

- The [surface traversal](../src/view/surface.ts) keeps a step of 16³ and a one-cell halo. In a completely filled model, the colors of the six outer walls are read. With a single voxel in a chunk, the six neighbors and corners are checked right away. Export uses the same traversal without depending on WebGL.
- [Batches](../src/view/mesh.ts) combine up to 4 × 4 × 4 chunks into one WebGL call. In the cache each face takes 8 bytes. Vertex coordinates are stored in Uint16, including the value 256. On change, unchanged chunks are preserved. If the number of faces does not change, the changed range is passed to the GPU buffer. Otherwise the affected batch is rebuilt. Old geometry is freed.
- The [scene](../src/view/world.ts) shares geometry between linked instances. The [cursor](../src/view/guides.ts) updates only the affected matrices and colors during movement. On [context restore](../src/view/viewport.ts), the whole set of slices is re-uploaded and shadows are updated.
- A source gets up to 1,048,576 quads of the regular mesh. The estimate for simultaneously stored geometry and packed chunk arrays is up to 76 MiB in steady state. If the threshold is exceeded during computation, the expanded arrays of the new mesh are not created. The frame switches to [raster slices](../src/view/slices.ts). After a large erase to fewer than 87,382 occupied cells, or on full invalidation, the choice of representation is reconsidered.
- For each of the three axes, pairs of planes are built for both face orientations. The fragment shader reads the cell index and the neighbor along the normal from an array of textures. Empty and inner faces are discarded. Visibility is determined by the depth buffer. Colors, shadows, corner occlusion and the grid are preserved. An edit of an 8³ block, after the first upload, updates up to eight texture layers. Regular antialiasing of inner boundaries obtained by discarding fragments may differ from that of separate triangle edges.
- The 256³ checkerboard model has 50,331,648 open faces. The old format would need 80 bytes per face, that is 3.75 GiB just for JavaScript arrays, not counting driver copies. Now 1536 quads and one-byte cell indices take 16.07 MiB. The limit applies to a unique model, highlighting and preview separately. There is no overall tab memory limit for an arbitrary number of different models.

## Software rasterization

Chromium 153.0.8010.12, ANGLE Vulkan SwiftShader Device LLVM 10.0.0 on the same computer. The environment is determined by `WEBGL_debug_renderer_info`. The `--hardware` flag requires confirmation of a hardware context. The table shows milliseconds until the pixel is returned. For the "Shape" column, a separate `npm run bench:browser -- --shape` series was run at the original camera angle.

| Scenario | Hover | Rotate | Repaint before → after | Shape, median / p95 |
|---|---:|---:|---:|---:|
| demo | 9.1 | 8.9 | 13.8 → 12.7 | 13.1 / 13.5 |
| sparse128 | 4.0 | 4.0 | 18.2 → 5.9 | 6.5 / 6.9 |
| dense128 | 2.2 | 2.1 | 11.5 → 3.7 | 4.6 / 5.1 |
| sparse256 | 21.2 | 21.0 | 131.1 → 26.7 | 28.2 / 30.0 |
| dense256 | 3.5 | 3.3 | 42.1 → 5.3 | 6.0 / 6.4 |
| mixed128 | 80.8 | 80.2 | 114.2 → 110.8 | 122.6 / 142.1 |
| mixed256 | 398.8 | 395.0 | 553.1 → 524.1 | 518.5 / 524.8 |
| world | 170.1 | 169.5 | 242.3 → 223.9 | 208.3 / 212.3 |
| checker128 | 101.2 | 94.7 | 182.4 | 214.9 / 221.1 |
| checker256 | 229.0 | 225.9 | 395.3 | 426.5 / 452.6 |

On SwiftShader a large number of triangles and overlapping slices is still expensive. For `mixed256`, issuing commands on repaint took 1.1 ms, the full wait for the pixel 524.1 ms. On Metal the corresponding medians were 1.0 and 2.7 ms. On the hardware configuration, what remains slow is the initial build of a multicolor model with small cavities and the first construction of its full highlighting. The measurements depend on window size, driver, load and model.

## Input latency in the latest layout

Command `npm run bench:latency`, Chromium 153, Apple M5 Pro, ANGLE Metal, 1366 × 768 window, 1010 × 696 working canvas. After four warm-ups, 40 events per action were counted. Timed from the mouse event to reading a control pixel after the frame. Monitor response time and the path to the OS event are not included.

| Action | Median, ms | 95th percentile, ms | Maximum, ms |
|---|---:|---:|---:|
| Hover | 2.2 | 6.1 | 7.3 |
| Rotation | 2.4 | 4.9 | 5.1 |
| Continuous stroke | 4.0 | 8.5 | 11.0 |
| Press on a single click | 17.4 | 19.7 | 29.6 |
| Release on a single click | 17.2 | 19.5 | 29.5 |

A series of 24 fast clicks and 24 undo steps was checked separately. For [layer extrusion](FACE-PERF.md), the full path to the frame on mouse release was checked in `npm run bench:face`. For 7,077,888 added cells it took 58.4 ms instead of 427.4 ms. Returning and undoing added no steps. [Reading](FILE-PERF.md) and [writing](SAVE-PERF.md) of large documents are measured separately. The time of a background 128³ auto-copy grew by about 4 ms, while the maximum interface pause shrank from 17.5 to 4.8 ms.

## Quality control

[Node tests](../test/graphics.test.js) check the 16³ and 64³ boundaries, a vertex at coordinate 256, color and AO, reversibility of an edit, partial uploads, buffer release, representation switching, shared instance geometry and the cursor range. The [browser test](../test/browser/graphics.test.js) checks six views, the color under the cursor, consistency with picking when surfaces coincide in both orders, occlusion by the selection, undo and forced WebGL restore after an edit. A repeated frame on an unchanged model is identical, and path tracing modules are not requested.

In the control run, 123 Node tests and 39 end-to-end Chromium tests passed. A separate check of the raster view passed on Metal and SwiftShader. On Metal, six 640 × 480 PNGs before and after the change of the regular mesh matched byte for byte for the lighthouse and the scene of 144 objects. The comparison included the face grid and flat color. The baseline images were used locally and are not in the repository.

## Repeat after the TypeScript migration

December 29, 2026, Chromium 153.0.8010.12, ANGLE Metal, Apple M5 Pro. 1366 × 768 window, 1010 × 696 canvas. The path from the event to pixel availability after drawing is measured, including waiting for the frame and the control readback. The time until the physical screen update was not measured.

| Gesture | Median, ms | 95th percentile, ms | Maximum, ms |
|---|---:|---:|---:|
| Hover over the lighthouse | 1.6 | 1.7 | 1.8 |
| Rotation | 1.6 | 1.7 | 1.9 |
| Brush movement | 2.5 | 3.5 | 3.8 |
| Extruding a 256 × 256 floor | 3.9 | 4.6 | 4.9 |
| Returning the face to the start | 2.5 | 2.7 | 2.7 |
| Extrusion with mirror X | 3.6 | 3.8 | 4.0 |
| Backward pass with mirror X | 1.6 | 1.8 | 2.0 |

There were 40 measurements per row. For a regular stroke, 24 fast clicks and 24 separate Undo steps were additionally checked without errors. Confirming a large face took 53.8 ms without a mirror and 54.3 ms with it. Going straight to a large depth took 26.0 and 41.7 ms respectively. These are single measurements. The confirmation time of a large edit exceeds the budget of one frame at 60 Hz.

Reproduce via `npm run bench:latency` and `npm run bench:face`. The [movement check](../test/latency.bench.mjs) and the [wide face check](../test/face-gesture.bench.mjs) use the running editor and mouse events. Additional analysis: [PERF-06](FACE-PERF.md).
