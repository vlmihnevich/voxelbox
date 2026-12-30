# Comparison with MagicaVoxel 0.99.7.2 Win64

[Repeat comparison after fixes](ITERATION.md) · [Colored glass panes](GAP-13.md)

[Additional check of actions and palette](REF-06.md) · [Links and animation](QA-13.md) · [Static copies](QA-14.md) · [New frames with glass](REF-07.md) · [What remains](GAPS.md)

[Scenarios and boundaries](COVERAGE.md) · [Extrusion](EXTRUSION-QA.md) · [VOX exchange](VOX.md) · [Compare frames](../out/Comparison.html) · [Ledger](INDEX.md)

The checks of December 28–29, 2026 were run with the [official 0.99.7.2 release](https://github.com/ephtracy/ephtracy.github.io/releases/tag/0.99.7). The [version changelog](https://ephtracy.github.io/mv_main.html), the [VOX structure](https://github.com/ephtracy/voxel-model/blob/master/MagicaVoxel-file-format-vox.txt) and the [scene extensions](https://github.com/ephtracy/voxel-model/blob/master/MagicaVoxel-file-format-vox-extension.txt) were used as references. We looked at the interface, command results, the contents of exported files and PNGs. No decompilation was used. The application, its examples, dictionaries and shaders are not part of Voxelbox.

## Where to reproduce

A temporary Linux amd64 container with Wine, Xvfb 1440 × 900 and Mesa llvmpipe was used. It has no access to the network or to the computer's display. The root file system is read-only. Writes in the container go to temporary file systems. The [Dockerfile](../test/reference/Dockerfile) installs system packages. The [launch script](../test/reference/box.mjs) takes the official ZIP locally and verifies the SHA-256 before launch. Key and coordinate automation acts only in the test window.

The image of the interface itself in Wine may contain squares in place of Cyrillic characters. Saved UTF-8 strings were checked separately in the files. Passing in this environment does not guarantee the same controls, frame rate and drivers on Windows or macOS.

Repeating from scratch requires Docker, the original Win64 ZIP, Node and the models prepared in the out directory. In the terminal, the variables MVZIP and MVROOT set the path to the ZIP and the path to the already unpacked folder for external tests, respectively.

```sh
npm run examples
docker build --platform linux/amd64 -t voxelbox-reference:bookworm test/reference
node test/reference/box.mjs start "$MVZIP"
node test/reference/box.mjs open Harbor
node test/reference/box.mjs status
node test/reference/box.mjs screenshot /private/tmp/voxelbox-check.png
```

Before the next commands, wait for the editor window to appear in the virtual display snapshot. The saveas command requires a new name. The get path inside the container is limited to subdirectories of the test distribution. The last command removes the temporary container along with the changes in its memory, so extract copies before stopping.

```sh
node test/reference/box.mjs saveas NativeHarbor.vox
node test/reference/box.mjs get vox/NativeHarbor.vox /private/tmp/NativeHarbor.vox
node test/reference/compare.mjs out/Harbor.vox /private/tmp/NativeHarbor.vox
node test/reference/box.mjs stop
```

## Exchange result

The following pairs have already been obtained through Save As. Checking them does not require launching the original.

```sh
node test/reference/compare.mjs out/Harbor.vox out/Harbor-Resaved.vox
node test/reference/compare.mjs out/Harbor-24.vox out/Harbor-24-Resaved.vox
```

| Control | What is checked | Observation |
|---|---|---|
| [Beacon](../out/Beacon.vox) → VOX 200 | Sizes, indexed palette and cell coordinates | All 40,129 occupied cells matched |
| [Harbor](../out/Harbor.vox) → [Save As](../out/Harbor-Resaved.vox) | Local shapes, references, world groups, keys, layer labels and cameras | 11 model definitions with 42,459 cells, 10 placements and 2 groups. 1,920 positions and shapes on frames 0–191. Two camera angles and nine author notes. After Voxelbox service fields are removed, it assumes 12 fps instead of 24 |
| [Harbor with tempo](../out/Harbor-24.vox) → [Save As](../out/Harbor-24-Resaved.vox) | The same scene, the rate written in free note 32 | On reading back, 24 fps, nine author notes and the same 1,920 positions. [Conditions and note protection](ANIM-09.md) |
| Linked from the [control scenes](../test/reference/fixtures.mjs) | Two placements of a linked group, one object outside it, shared geometry and a local loop | Five instances of one model, 170 poses on 34 frames |
| TXT | Render, camera, five setting variants, including notes, arguments and materials | [Two-way check](COMPONENTS.md). For ACES, the original −0.76 EV was read after a native re-save as −0.75999934 EV |

42,459 is the sum over geometry definitions, including the bird shapes on different frames. The world counter shows the instances visible on the current frame. So the numbers may differ on the first frame. The script separately compares the correspondence of shared references, voxel data, order, visibility, material types, emission power, transforms, cameras and a number of light fields. A tolerance for rounded floating-point fields is provided in the [comparison code](../test/reference/compare.mjs).

### Fixes after opening in the real program

- A third-party reader could successfully open an export in which MagicaVoxel showed two empty groups. The order in which nodes are written now agrees with their numbers, including shared subtrees.
- Private data of the source shape and transform was moved out of fields that the old export took for neutral ones. The new writer uses `_vb_t`, `_vb_r` and `_vb_id`. For backward compatibility, reading of the old names is kept.
- On transform repeats, a single `_loop` flag turned out to be insufficient. The repeats are expanded into keys over the needed segment. An external editor may erase the markers of such keys. The position within the checked range stays the same, the editable track may be longer after re-saving.
- When cameras are transferred, all ten slots are written, including empty ones. Otherwise, unmentioned slots in the original could keep the camera angles of another project. In orthography, `_frustum` sets half the visible height. The view direction, roll and focus are checked on specific saved values in the [command checks](../test/native-camera.test.js).

Extended VBOX data includes local layers, attached resources and editor states. For further edits, keep the VBOX along with the exchange file.

## Actions in the world

The [Boxes scene](../test/reference/fixtures.mjs) contains three 8³ cubes. West and East are on the Sides layer, Centre on the Middle layer. The camera looks from −Y, 32 units are visible in height. In the control window the scene area is 610 × 381. The [browser test](../test/browser/world-native.test.js) recalculates coordinates from the working area size and uses ordinary mouse events.

| Action | Check of the Save As result |
|---|---|
| Box from (382, 301) to (573, 440) and a shift along Z by 4 | West moved up. Only the edge of Centre fell into the box |
| Small box from (585, 352) to (620, 388) and a shift along Z by 2 | Centre moved up, although the box did not cover the whole cube |
| Selecting the Sides layer, `osel_layer 0`, then a shift along X by 2 | Positions (−11, 0, 8), (0, 0, 6), (15, 0, 4) |
| Shift and dragging the Z axis on a fresh source | A second West appeared at (−13, 0, 10), its model is the same reference as the first |
| Ctrl and moving West onto Centre, then Ctrl + Shift and moving East onto West | West is at (−1, −8, 3), the linked copy of East at (0, −16, 5). The objects touch surfaces. In Voxelbox this is a setting of the MagicaVoxel profile |

Seven control files are checked by [world-check.mjs](../test/reference/world-check.mjs). To repeat, create the sources with `node test/reference/fixtures.mjs /private/tmp/voxelbox-controls`, transfer them with `box.mjs put`, open them with `load`, set view 1 and use the commands `drag x0 y0 x1 y1 [Shift_L|Control_L|Control_L+Shift_L]` and `command 'omove z 4'`. The names of the intermediate files and the order of operations are given in world-check. The source file is reopened before the Shift check and before the Ctrl check.

## Shaders

In the original, the standard 32³ model was cleared before each run. The active palette cell held index 79. For each name, the `xs` command was run with explicit default values, then Save As to a separate VOX. The left column of the table lists the file names for repeat checks, without the .vox extension.

| Name | Command in the original | Occupied in the original | Mismatches on Metal | Mismatches on SwiftShader |
|---|---|---:|---:|---:|
| ShGear | `xs gear 6 0.5` | 11,392 | 0 | 0 |
| ShMandelbulb | `xs mandelbulb 3` | 6,264 | 0 | 4 |
| ShPoly | `xs poly 3 0` | 10,624 | 0 | 0 |
| ShRound | `xs round 5` | 31,000 | 0 | 0 |
| ShSphere | `xs sphere` | 17,256 | 0 | 0 |
| ShStair | `xs stair 1 1 1 0` | 1,024 | 0 | 0 |
| ShTorus | `xs torus 3` | 2,936 | 0 | 0 |

The [script](../test/reference/shader-diff.mjs) compares all 229,376 indices, including zeros. In software WebGL, mandelbulb was missing cells (26, 4, 11), (26, 27, 11), (26, 6, 12), (26, 25, 12). The choice of GLSL implementation and rounding near the fractal boundary matter. We do not substitute special values for this model into the program. The PROBES variable sets the folder with the obtained files.

```sh
node test/reference/shader-diff.mjs "$MVROOT/shader" "$PROBES" 79 --hardware --exact
node test/reference/shader-diff.mjs "$MVROOT/shader" "$PROBES" 79
```

## Light and image

Both camera angles were captured in both programs from one natively saved scene. The boat position and wing shape correspond to frame zero. Size 960 × 800, 64 samples per pixel, without a noise filter or correction outside the editors. The `npm run capture:comparison` command reproduces the Voxelbox side. The [interactive comparison](../out/Comparison.html) shows a wipe slider, a difference amplified 4 times and numeric RGB probes at the same pixel. The metrics are computed on the original values before amplification.

| Angle | Original | Voxelbox | Mean absolute channel difference, 0–255 | Median over pixels | 95th percentile |
|---|---|---|---:|---:|---:|
| 1 · orthography | [PNG](../out/Harbor-MagicaVoxel.png) | [PNG](../out/Harbor-Voxelbox.png) | 1.812 | 0.67 | 8.00 |
| 2 · perspective, 26° | [PNG](../out/Perspective-MagicaVoxel.png) | [PNG](../out/Perspective-Voxelbox.png) | 1.661 | 0.67 | 7.33 |

For each point, the three absolute channel differences are averaged first. The median and 95th percentile are obtained from this array. A separate measurement of the root-mean-square error over all channels gives 4.692 for the first angle and 4.517 for the second.

Three more synthetic models were used for calibration. On a rod, shadow direction and surface brightness were compared. On a gray scale, the central pixels of all 16 steps were compared at two gamma values. On a uniform plane, brightness falloff from center to edge was checked at ten points. The [WebGL tests](../test/browser/native-light.test.js) use numbers measured in the original. The [OIDN check](OIDN.md) compares the filter with a multi-sample frame of the same Voxelbox render. This is a separate check of filter quality.

## Additional checks of fog and lens

A 64 × 64 plane is lit by a white sky, its own color is #CCCCCC. Gamma 1, exposure 0 EV, linear display, without vignette or bloom. The camera radius is 100 cells, the distance to the surface 99. In rCAM the working view angle is 36°, in the rOBJ lens block the angle is 45°. In a 960 × 800 PNG the left boundary of the plane is between X 167 and 168. The Voxelbox perspective projection with the VOX lens angle reproduces this coordinate. When switching to the orthographic camera, its coverage height applies.

In the original editor, after accumulating 128 samples, 31 × 31 mean areas were taken at the center and outside the plane. The [browser test](../test/browser/native-fog.test.js) checks the same areas on a reduced 120 × 100 control scene with 96 samples. Before the fix, a reflected ray lit the plane directly from the sky even in fully absorbing fog. Now, with positive density, sky light arrives through scattering in the medium. Transparency and the backdrop were checked separately.

| Fog | Plane, original → Metal | Background, original → Metal |
|---|---|---|
| Off | 204 → 204 | 255 → 255 |
| Absorbing, 5 | 0 → 0 | 0 → 0 |
| #808080, 1 | 101.38 → 101.28 | 126.21 → 126.33 |
| #808080, 5 | 101.28 → 101.10 | 121.87 → 122.04 |
| #808080, 20 | 111.28 → 111.12 | 119.50 → 119.33 |
| #808080, 100 | 123.14 → 123.33 | 123.17 → 123.39 |
| White, 5 | 201.70 → 201.41 | 242.73 → 243.08 |
| #FF8020, 5 | (201.70 · 101.28 · 25.31) → (201.41 · 101.10 · 25.23) | (242.73 · 121.87 · 30.41) → (243.08 · 122.04 · 30.51) |

An early snapshot taken on switching to colored fog caught an unfinished draw. The table gives the repeat after accumulation finished. Two camera angles and synthetic samples do not guarantee that the algorithms are equal on all scenes. A pixel-level match of complex glass, multiple scattering, highlights on a moving camera and different GPU implementations is not established.

## Image acceptance condition

By the user's decision of December 29, a render deviation of up to **5%** is allowed. For a pair of frames of the same size, we take the mean absolute difference of the three channels over all pixels and divide by 255. A single pixel may differ more. Frame size, motion direction, voxel positions, masks and file integrity are checked independently. The tolerance does not apply to them.

| Harbor angle | Difference on the 0–255 scale | Difference in percent | Result |
|---|---:|---:|---|
| Orthography | 1.81159 | 0.71% | Within 5% |
| Perspective 26° | 1.66084 | 0.65% | Within 5% |

After the migration, both Voxelbox frames were obtained again with the same result. The [comparison](../out/Comparison.html) computes the value from the two PNGs when the camera is switched. The slider, switching to one editor's frame and displaying the ×4 difference do not change the calculation. The comparison describes two projections of one scene at the given sample count. It does not set an upper bound on the error for all materials and any lighting.

## Additional export checks

After light calibration, a second isolated Win64 copy was run with the same restrictions. It was used to check local camera steps, animation scale, block editing and mask behavior. Exports of our own models were compared by [oriented faces and indices](MESH.md), [texture read-back](OBJ-IMPORT.md) and [sprite pixels](EXCHANGE.md). After the check, the container was stopped and the temporary image removed.
