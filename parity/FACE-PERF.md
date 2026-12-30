# PERF-06 · Extruding a wide face

[Initial ARCH-05 measurement](ARCH-05.md) · [Ledger](INDEX.md) · [Comparison with a full traversal](../test/face-perf.test.js) · [Gesture replay](../test/face-perf-bench.test.js)

December 29, 2026, Node.js 26.3.1. On a 256³ floor, the median time of the next step with mirror X dropped from 977.48 to **1.77 ms**. With a rectangular selection of the whole model it dropped from 428.49 to **1.65 ms**. This is the gesture computation time. Screen output and GPU work were not measured.

## What changed

[FaceColumns](../src/editor/face.ts) remembers the heights up to obstacles and the number of stopped columns. [FaceLayers](../src/editor/face-layers.ts) merges projections in the face plane by maximum height. When extruding, a new plane is checked against the source columns, the mask and the state of the target layer. After another column stops, the projections are updated. With reflection along the normal, one physical layer can occur twice. The second visit can increase the displayed depth, but cells already counted are not added a second time. Through projection along the axis keeps the previous first-visit rule.

[FaceDraft](../src/editor/extrusion.ts) keeps a summary for each depth passed. On the way back, the XYZ values, volume and bounds are taken from this summary. On release, planes first reached beyond the current depth are discarded. [Hover](../src/editor/face-hint.ts) checks the outermost planes and skips inner ones if they can no longer expand the bounds. For small gestures, showing temporary geometry remains, with the previous limit of 220,000 visits.

For a single color, [VoxelVolume.patchMask](../src/model/volume.ts) reads the bit mask by rows of 8³ blocks. Completely filled new blocks, when the width is a multiple of 32, share one immutable template until the first write. The command uses the standard history. An empty change does not create a command. When preserving different source colors, writing goes in the original visit order, since the result of mirror overlap depends on it.

## Measurements

The unchanged [ARCH-05 test](../test/arch05-face.test.js) raises the floor along +Z up to the middle of the model. The table gives the medians of the next three steps in milliseconds. At 64³ without a mirror, temporary geometry is created. At 256³, a thousand repeated hovers over the same face took 0.54 ms.

| Grid | Regular gesture | Mirror X | Mask |
|---|---:|---:|---:|
| 64³ | 7.25 | 0.12 | 11.22 |
| 128³ | 0.67 | 0.37 | 0.47 |
| 256³ | 2.74 | 1.77 | 1.65 |

A separate run at 256³ checks undo, then creates a new gesture, goes straight to depth 128, passes 129 and 130, returns to 129 and commits. The third mode leaves seven cells outside the mask at each edge along X and Y. Time is given in milliseconds. At depth 129 the first two modes add exactly 8,454,144 cells.

| Mode | First hover | New gesture | Straight to 128 | Return to 129 | Release | Undo |
|---|---:|---:|---:|---:|---:|---:|
| Mirror X | 24.19 | 9.59 | 63.45 | <0.01 | 19.16 | 1.82 |
| Rectangular mask | 16.27 | 8.00 | 77.20 | <0.01 | 19.19 | 1.63 |
| Mirror X and partial mask | 20.36 | 7.42 | 68.76 | <0.01 | 24.52 | 1.67 |

The bit mask on the maximum model takes 2 MiB. The two height tables take 256 KiB in total, the plane depth table another 512 bytes. There are no more than 257 summaries. On release after returning, a copy of the mask may be needed. The measured peak RSS of the whole Node process over the three modes was 180 MiB, including the runner, the source model, columns, temporary objects and history. At the end of the mirror measurement all ArrayBuffers of the process took 5.63 MiB before writing and 8.63 MiB after.

The first big cursor jump still requires checking all new layers. Through projection along the normal can affect the whole volume on the first step. When creating a selection after a backward pass, the mask is copied and trimmed. The single-color write speedup does not apply to multicolor face preservation. Measurements from one machine do not set a guaranteed frame time.

## Verification and reproduction

In 384 reproducible scenes, eight gesture positions per scene were checked. The control traversal collects each record into a separate mask. All bits, distance, volume and bounds of the gesture and hover are compared. Checked: both signs of each axis, obstacles on two layers, masks inside and outside, reflections, through projections, adding, removing, painting and selecting. Additional checks cover reversing the movement direction, preserving shades, a locked layer during selection, cancel, Undo/Redo, updating the hint after clearing the selection, partial blocks and independence of copies after writing. The focused set passed 58 of 58 checks.

```sh
node --test test/{face-perf,face-perf-bench,face-drag,arch05-face,editor-architecture,brushes,editor,core,project,layers,integrity}.test.js
ARCH05_BENCH=1 node --test test/arch05-face.test.js
FACE_PERF_BENCH=1 node --expose-gc --test test/face-perf-bench.test.js
```

## PERF-07 · Visible surface and release in the browser

The [gesture benchmark](../test/face-gesture.bench.mjs) opens a project with a 256³ floor in Chromium 153.0.8010.12 on an Apple M5 Pro with ANGLE Metal. Canvas size 1010 × 696. The brush goes to depth 108, makes 40 steps forward and 40 back, then adds 7,077,888 cells. The counters are checked while holding and after release. One Undo restores the original voxel count and the clean document state.

The table gives Lead's original measurement and a repeat after the changes, in milliseconds. For movement the median was used; for release and the jump there was one event in each mode. Full time includes waiting for the frame and reading from WebGL.

| Stage | Regular before | Regular after | Mirror X before | Mirror X after |
|---|---:|---:|---:|---:|
| Press, full frame | 45.8 | 23.5 | 48.5 | 22.9 |
| Steps 2–4, drawing | 32.4 | 5.9 | 3.8 | 3.6 |
| Jump from 4 to 108, full frame | 22.2 | 22.7 | 34.0 | 37.1 |
| Forward movement, full frame | 5.2 | 4.0 | 5.6 | 3.0 |
| Backward movement, full frame | 4.8 | 2.1 | 1.6 | 1.8 |
| Release, handler | 303.4 | 20.5 | 23.2 | 19.9 |
| Release, drawing | 119.3 | 33.3 | 110.8 | 26.7 |
| Release, full frame | 427.4 | **58.4** | 138.2 | **50.3** |

On forward movement, the 95th percentile of full time was 4.4 ms without a mirror and 3.4 ms with a mirror. The bulk write and the first big jump with a mirror can still take several frames. A separate standard `npm run bench:latency` run gave medians of 2.3 ms on hover, 4.5 on drawing, 2.2 on rotation, 18.0 on press and 17.8 on release. In five groups of 40 measurements there were no events longer than 33.3 ms. The checks of fast clicks and 24 undos passed.

### How the shape is checked

- [Column writing](../src/editor/face-bits.ts) uses the already measured heights for large simple single-color additions and removals. When the box volume equals the number of unique changes, whole rows are filled. Full blocks can be removed in one operation on deletion. The history receives the same single command as before.
- The [temporary surface](../src/view/guides.ts) consists of six planes and uses the model material with its palette, cell size, lighting and shadows. The [draft](../src/editor/extrusion.ts) allows it for a proven single-color rectangular addition with no active mask and no through projections. For a simple face the threshold is 16,384 cells. For a wide mirrored face the base area is also taken into account. The [reflection check](../src/editor/face-layers.ts) rules out intersection with other visible layers. Hidden layers do not interfere. After a backward pass to a free depth the surface appears again.
- The [Viewport](../src/view/viewport.ts) updates the shadow map when the surface changes or disappears, including clean export and switching to world mode. During the gesture the source geometry stays in place. Local corner occlusion at junctions with external objects and contact with the floor are finally recomputed on write. For holes, mixed colors and other unsuitable shapes, temporary geometry within the budget, or the exact box and counters, are kept.
- [Tile building](../src/view/surface.ts) traverses, for a completely filled tile, only the outer planes with neighboring cells for corner occlusion. After a change of at least 2048 blocks of a dense volume, the [raster mesh](../src/view/mesh.ts) checks whether the volume of the whole model's bounding box matches the cell count. If the check passed, the outer walls can be built immediately, including partial tiles. Color stays individual for each cell. Small edits and sparse models do not require a global bounds search.

### Accuracy and reproduction

[Five new checks](../test/face-perf-solid.test.js) cover six directions, both operations, uneven obstacles, partial rows, layer overlaps, source colors, copies, cancel and comparison of the packed geometry with a regular traversal down to corner occlusion. In total, 71 checks passed in the focused set.

The [comparison in the browser](../test/face-perf.browser.mjs) in Chromium with Metal and SwiftShader gave the same result. At depth 2, 24 of 24 surface control points matched. With a mirror at depth 52, 23 of 24 matched. The tolerance is four levels per RGB channel. The comparison covers the top and both visible sides, without requiring a byte-for-byte match of the whole picture with hints. A clean PNG taken while holding matched the original byte for byte twice, including shadows. The comparison after Escape and after Undo also passed.

```sh
node --test test/{face-perf,face-perf-bench,face-perf-solid,face-drag,arch05-face,surface,graphics,editor-architecture,brushes,editor,core,project,layers,integrity}.test.js
node --test test/face-perf.browser.mjs
FACE_METAL=1 node --test test/face-perf.browser.mjs
node test/face-gesture.bench.mjs
npm run bench:latency
```
