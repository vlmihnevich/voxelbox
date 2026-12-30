# MagicaVoxel coverage

The comparison target is [MagicaVoxel 0.99.7.2, the log of features and changes](https://ephtracy.github.io/mv_main.html). Additional references are the [interface dictionary](https://raw.githubusercontent.com/ephtracy/voxel-model/master/language/english/dict.txt), the [VOX structure](https://github.com/ephtracy/voxel-model/blob/master/MagicaVoxel-file-format-vox.txt), and the [VOX scene, frames and materials](https://github.com/ephtracy/voxel-model/blob/master/MagicaVoxel-file-format-vox-extension.txt). Older entries and the dictionary may describe previous behavior. The mere presence of a button does not prove parity.

## Verified after the fixes

[Current results](ITERATION.md) and [confirmed limitations](GAP-05.md). In the updated editor, independence and shared animation of instances, mask restoration, grid operations and assemblies were checked. The [comparison](../out/Actions.html) contains both runs. The [three glass blocks](GAP-13.md) pass the 5% tolerance at 64 and 256 samples.

## State before the fixes

On version `34731ab` an [independent audit](GAPS.md) revealed 13 groups of differences. Before working with someone else's VOX, [regular copies](QA-14.md) and [animated instances](QA-13.md) are especially important. When working with a mask, check the deletion target. The [glass render check](REF-07.md) has two cases exceeding the accepted 5% tolerance. The table below keeps the results of the previous cycle and the limits of each trial.

## State at the first acceptance

The release is fit for working with multilayer models, scenes and animation in the browser. The [controls audit](QA-11.md) and the [TypeScript check](TS-REVIEW.md) describe defects as of the respective run. The related changes went into the controlled version. To interpret a result, it is important to distinguish checking an action in Voxelbox, independent reading of a file and performing the same actions in the original. Each check has its own scope.

| Feature | What was checked | Evidence and remaining limits |
|---|---|---|
| Model and layers | Active and multiple selection, locks, visibility, shift, merge, move, actual color in VBOX after undo | [Artist scenarios](../test/browser/targets.test.js). [Merging separated layers](MERGE.md) keeps the visible composition or reports a conflict. A stack inside one model is a Voxelbox extension. VOX receives the visible composition |
| Bounds and extrusion | Both projections, roll, six normals, XYZ and volume hints, reverse drag, mirrors, masks, obstacles | [Check](EXTRUSION-QA.md). In the original a click layer is added at the start. In Voxelbox this is a [separate setting](../test/browser/extrusion.test.js) |
| Mask and transforms | Volume, screen box, lasso, connectivity, index, brush, combination rules, keeping the mask when undoing a repaint, rotation about three axes and trackball, repeats and cropping | [Gestures](UX.md), [block and volume box](BOX-GIZMO.md), [rotation](ROTATION.md), [repeat windows](WRAP.md), [T/R/G/I key control](../test/browser/magic-profile.test.js) |
| Workspace | Separation of action and shape, pinned layer list, contextual mask bar, separate absolute and relative coordinates, zoom and focus | [Measurements](DESIGN-04.md) and [failure and layout check](DESIGN-06.md). Touch input was checked in emulation |
| World | Objects, world layers, groups, links, library, masks, boolean operations, selection by center crossing and moving onto a surface, copying with animation | [Native Boxes saves](NATIVE.md) and [mouse checks](../test/browser/world-native.test.js). Ctrl and Shift are configured separately for each layout |
| Color and materials | 255 indices, several swatches, custom labels, group adjustment, all-materials mode, four slots of built-in palettes, permutation, history, palette and material exchange | [Palette](PALETTE.md), [TXT](COMPONENTS.md) and [light parameters](RENDER-PROFILES.md). The program has its own initial palette |
| Animation | Shapes and poses, repeats on tracks, shared and local range, shifting and reversing keys, protective key when editing an intermediate frame, ZIP and frame sheet | [The bay](../out/Harbor.vbox), [orbit](../out/Harbor.mp4), [24 frames/s](ANIM-09.md). All 1,920 poses were checked. [Key repeat and fixed axes](ANIM-10.md) were checked separately. With a regular Save As in the original, the frame rate may disappear |
| Commands and GLSL | 136 commands, 192 distinct binding names in F1, arguments, autocompletion, rollback of failed batches, shaders in a worker, interactive region editing, mask, library | [Commands](COMMANDS.md), [brushes](BRUSH-COMMANDS.md), [render tasks](CAPTURE-COMMANDS.md), [menu prefixes](COMMAND-ALIASES.md). In the [comparison of seven generators](NATIVE.md) all 229,376 cells matched on Metal. On SwiftShader 4 differ |
| Files | VBOX 1/2, VOX 150/200, camera and keys, writing, recovery, autosave queue, joint palette when adding a scene, and five TXT | [25 external VOX](VOX.md), [Win64](NATIVE.md), [writing](SAVE-PERF.md), [repeat import protection](../test/browser/reopen-file.test.js). The source program may discard unsupported service fields |
| Export and import | PNG, JPEG, sheet, ZIP, voxelization, OBJ/MTL, PLY, QB, XRAW, SLAB6, XYZ, sprites, slices and isosurfaces | [Format table](EXCHANGE.md). [OBJ with UV and PNG](OBJ-IMPORT.md) and [five mesh variants](MESH.md). OBJ transfers the surface. SLAB6 has limited color precision |
| Modes and rendering | A clean raster view in model and world, F2 invokes a separate path tracer. Sun, HDR, volume, optics, materials, transparency, accumulation, OIDN and tiled photo | [Comparison of two view angles](../out/Comparison.html). Mean absolute difference 0.71% and 0.65% with a 5% tolerance. [OIDN](OIDN.md) requires WebGPU. Full optical match of complex materials has not been established |
| Large scenes | A distant object beyond 2048, all six shapes, extreme coordinates and selection, emergency switch at the limit and recovery | [Sparse grid](SPARSE.md). Up to 8192 per axis with additional limits on addresses, path and GPU memory |
| Architecture | Lazy loading, no cycles and no DOM in the core, a single history, local block edits, failure without a false write and preservation of active work | [Strict TypeScript](TYPESCRIPT.md), [ARCH-05](ARCH-05.md), [boundaries](ARCHITECTURE.md), [mouse measurements](PERFORMANCE.md), [graph test](../test/editor-architecture.test.js) |

## Initial state

The source version had a single volume with raster display, an orthographic camera, single clicks, a shared palette with 16 visible indices, a layer stack, an inclusive region by two corners, copying and moving with preview. The internal project version 1 stored layers, the VOX 150 profile only one flat model. The initial 11 tests passed.

## Acceptance scenarios

| ID | What to verify in the editor |
|---|---|
| EDIT-01 | Isolate, select several and lock layers. Repaint all occupied cells in one undo, keep the empty space. For an irregular mask, change only the given shape. Rotate, mirror, shift and repeat. |
| BR-01 | Drag a continuous stroke, increase the radius, draw a line without holes, extrude a visible face. Check mirrors, stamp, geometry, fill, undo and going past the edges. |
| BR-02 | Select an adjacent region, a color, a box through depth and an arbitrary outline. Add and subtract masks. Move to the boundary with undo. |
| VIEW-01 | Project and pick the same voxel in any projection. Rotation does not change the model, path tracing accumulation is off. |
| PAL-01 | Select several indices, change the group, build a gradient, transfer the palette. Identical RGB does not merge different indices. |
| IO-01 | Replace, save, restore. Cancelling an open and a write error do not lose work. An old document opens. |
| IO-02 | In both directions preserve axes, margins, visibility, nesting, model references, materials, key frames. Distinguish flat and scene export. |
| IO-03 | Read sprites and geometry, check dimensions and color on output in 2D and 3D. |
| WORLD-01 | Enter a model and return to the scene, change a linked copy, break the link. Check order, grouping, visibility, selection, transforms and alignment. |
| WORLD-02 | Unite, intersect and subtract models. Save and apply a repeatable fragment. |
| ANIM-01 | Create and change geometry and position keys, check the range, moving and repeating frames. Save the sequence. |
| GEN-01 | Fill cavities, obtain a shell, mask an area, apply a repeatable transform and roll back. |
| RT-01 | Turn on path tracing, check lighting changes from the sun and emission, reflection and refraction, accumulation reset, transparency and PNG output. Return to the model without grain or unfinished computations. |
| PERF-01 | Dense and sparse grid, a series of short edits, layers and view changes. Compare with the cost of a full pass. |

## Limits of the evidence

Verification is limited to the described configurations. Possible differences remain in numerical rendering methods, smoothing during resampling and the behavior of third-party GLSL programs. Working with browser folders depends on File System API support and permissions. The catalog and settings are stored in the current profile, the original's on-disk file layout is not used. Opening was checked via Wine with the real Win64 program. A separate check on a physical touch device and a sufficient sample of independent artists were not done.

The task list in the [index](INDEX.md) reflects operational results, fixes and audits. The number of closed rows is not a statistical estimate of parity. Current commands and acceptance results are collected in [QA.md](QA.md).
