# Voxelbox editor architecture

[Current menu and theme design](DESIGN-09.md) · [Updated reference exchange](GAP-02.md) · [Transform verification](GAP-05.md)

[Work index](INDEX.md) · [Scene contract](SCENE.md) · [VOX exchange](VOX.md) · [Command line](COMMANDS.md) · [Interface scenarios](UX.md)

## Who owns the data

| Module | Responsibility | Boundary |
|---|---|---|
| [VoxelVolume](../src/model/volume.ts) | Palette indices, occupied cells and 8³ blocks. | Integer Z-up grid with each axis from 1 to 256 long. Empty blocks are freed. |
| [VoxelDocument](../src/model/document.ts) | Local layers of one model, references to shared resources and a revision number. | The topmost visible layer with an occupied cell determines color and owner. DDA traversal, view and export use one composition. |
| [EditorSession](../src/editor/session.ts) | Active layer, selected layers, selection, preview, clipboard and operations on the model. | Changing tool, navigation, copying and changing the selection are not written to history. |
| [Project](../src/scene/project.ts) | World scene state, objects, model references, groups, animation and a single history. | One model document can have several instances. For a separate edit, an independent copy is created, sharing unchanged blocks. |
| [History](../src/editor/history.ts) | The command owner, its application, undo, redo and the saved state. | One user action forms one step. A project can be edited from several sessions. |
| [View](../src/view/viewport.ts) | Raster geometry, camera, shadows, grid and hints. | Reads the composition and changes by blocks. Path tracing computations run in a separate mode. |
| [Interface](../src/app.ts) | Input routing, active mode, frame, panel synchronization. | The binary codec and the command core work without DOM and Three.js. |
| [Saving](../src/io/project.ts) | Project codecs and conversion of scenes into portable snapshots. | The file dialog is separated from data parsing. VOX carries the visible composition of each model. The original local layers are saved in the project. |

Project resources include the palette, materials, render settings, the original HDR panorama bytes, cameras and captions. The project links them with all model documents. Geometry is stored independently of these resources. Index 0 means an empty cell. Changing the shade at one index preserves neighboring indices with the same RGB.

## The path of one edit

1. Input tells the session the target and the form of the action. Bounds, visibility, lock and the mask application rule are checked. For a group repaint and shift, all selected layers are checked before the first of them is changed.
2. `volume.patch(writer)` copies only the affected blocks, keeping the previous values. Repeated writes to one coordinate are taken into account in call order. An error leaves the original volume as it was. If the resulting bytes did not change, there is no command.
3. `session.execute(command)` applies the command. Inside `beginStroke()`, each part is immediately available for viewing. `endStroke()` saves the initial and final versions of each block of one model. `endStroke(true)` restores the original values and keeps the redo branch.
4. The document receives `invalidate(chunks)`. A list of keys means a local change, an empty list leaves the geometry as before, the absence of a list requires a full recomputation. Within 64 revisions, `changedChunks(since)` returns the union of the keys. Beyond that boundary or after a structure change, `null` is returned.
5. When reading `visibleVolume`, the changed blocks of the composition are recomputed. If only one layer is visible, its volume is used directly. The [raster mesh](../src/view/surface.ts) builds surfaces in 16³ chunks with neighboring cells for seams and occlusion. The palette is stored separately in a texture. [Highlighting](../src/view/guides.ts) and the counter use the common `selectionVolume` projection.
6. `Journal` remembers the original owner of each command. On undo from another mode, the owner's document is corrected. The `(owner, method, command)` callback fires after the change and accepts `execute`, `undo`, `redo` or `cancel`. Its job in the project is to notify the scene of an edit of a nested model.
7. Saving takes `current` before handing the bytes to the browser. After a successful write, exactly this command becomes `saved`. If there were other edits during the write, the changes flag remains. After undo, a new meaningful command clears the redo branch.

History keeps up to 256 steps. An additional threshold of 96 MiB applies to the estimated cost of commands. At least one last step stays reversible. This is not a tab memory limit. The copy buffer, the active stroke, filters, the scene and the GPU may use additional memory.

## Selection, layers and transforms

- [Layers](../src/editor/layers.ts) are stored bottom to top. The active layer is always part of the selection. `selectLayer` accepts a replace, toggle or range mode. `solo` remembers the original visibility. `recolorLayer` assigns an index to all occupied cells of the selected layers. `mergeLayers` merges them or joins a single active one with the layer below.
- A rectangle `{min,max}` includes both bounds and empty space. An arbitrary [mask](../src/editor/mask.ts) adds one bit per cell and supports union, difference and intersection. Searching for a connected region uses a queue with 6 or 26 neighbors. Selection by index, inversion and growth act on occupied cells.
- The [clipboard](../src/editor/region.ts) holds a snapshot of relative coordinates and indices. For fragments larger than 4096 cells, packing at 4 bytes per record is used. The preview check takes into account only the bounds of occupied cells. A move first clears the source in a draft, then writes the destination. Empty spaces of the fragment preserve the cells under them.
- [Transforms](../src/editor/transform.ts) are performed relative to the minimum corner of the box. A quarter turn swaps axes. Scaling uses the nearest cell, repeat includes the original instance. An occupied cell going out of bounds blocks the operation.
- Size fitting takes hidden layers into account. Shrinking with data loss requires explicit cropping. A change that crops or displaces protected voxels is rejected.

## Filters and GLSL

The [operations panel](../src/ui/modifiers.ts) passes a dense layer snapshot and the mask to a [separate thread](../src/editor/filters-worker.ts). [Cavity filling](../src/editor/filters.ts) takes into account air access through the six faces. To obtain a shell, the difference between the original shape and the erosion result is kept. Generators have reproducible scale and seed parameters.

[Shaders](../src/editor/filters-shader.ts) are compiled as GLSL ES 3.00 on an OffscreenCanvas with WebGL 2. The interface partially matches the [Shader Reference](https://thebitcave.gitbook.io/magicavoxel-resources/shaders/shader-reference) and the [description of arguments and cell centers](https://github.com/lachlanmcdonald/magicavoxel-shaders/wiki/Shaders-in-MagicaVoxel). The function `float map(vec3 v)` computes the index at the cell center. The `voxel` input reads the previous pass. Supported are 16 numeric arguments, up to 64 passes, mirror, size, color selection through `color_sel`, reading `palette`, frame number, pass number and a reproducible random vector. `iAxis` passes the selected axes. For a local region, `iOrigin` reports its start. Some `arg` comments generate numeric fields. There is no passing of the program as JavaScript. Up to 15 seconds are allotted for one computation. Aborting stops the worker; shader availability and speed depend on the browser and GPU.

At the moment of publication, the session, layer, revision, selection and editability are checked. A stale result is discarded. A successful result adds one command. An empty result, an error and a cancel keep the document.

## Core measurements

Commands `node --expose-gc test/editor.bench.mjs` and `node --expose-gc test/editor.bench.mjs 256`. macOS arm64, Apple M5 Pro, Node.js 26.3.1, December 28, 2026. At the bottom is a dense layer or one cell every 16 positions along each axis. On top, one cell is alternately added and erased. Each step checks the color and the number of visible voxels. The first eight iterations are excluded. Then 512 local steps, 64 full recomputations and 256 undo and redo pairs are measured.

| Volume | Voxels | Locally, median / p95, ms | With full invalidation, median / p95, ms | Undo + redo, median, ms | Memory with history, MiB |
|---|---:|---:|---:|---:|---:|
| 128³ | 512 | 0.0020 / 0.0065 | 0.0433 / 0.1011 | 0.0017 | 1.00 |
| 128³ | 2,097,152 | 0.0015 / 0.0028 | 0.2168 / 0.3159 | 0.0017 | 3.41 |
| 256³ | 4,096 | 0.0020 / 0.0080 | 0.2341 / 0.4074 | 0.0016 | 3.81 |
| 256³ | 16,777,216 | 0.0018 / 0.0069 | 2.5341 / 2.7542 | 0.0019 | 23.84 |

Memory is estimated by the difference of `heapUsed + arrayBuffers` after garbage collection. The time reflects the cost of core operations. Browser input, surface building and GPU work are measured separately. On a dense 128³ mask, the first projection computation took 35.94 ms. The median of 300 subsequent queries after single-point edits was 0.0085 ms.

Regressions are checked with the commands `npm test` and `node --test test/editor-browser.mjs`. Checking filters in the browser requires Chromium and Playwright. The VOX run with real samples is described in [VOX.md](VOX.md).

### Checking linked frames and import · ARCH-03

- On a frame that inherits a shape, `Project` creates a draft. The first stroke combines the block edits and the creation of a key for all placements of a linked group into one step. On cancel or a null result, `Journal` calls `discardDraft`. The selection and the redo branch are preserved. A scene snapshot with an already removed key is rejected. Copying a sparse set of frames preserves the references of neighboring keys.
- Rearranging the palette updates the draft's indices together with the source model. If Undo removed a key, the reference buffer takes into account whether this model took part in the rearrangement. Importing shared settings updates the draft revision without rebuilding geometry.
- The computation of free indices on import compares the scene revision before and after reading all layers. This protects against missing a color if it was removed and brought back through Undo between read portions. Adding a scene keeps the HDR of the current project. Checks with saving and reopening are collected in [eight scenarios](../test/integrity.test.js).

In `VoxelVolume.clone()`, copies share the block table until the first write. On the same M5 Pro in Node.js 26.3.1, for one dense 256³ layer with a shape key on frame 0, 128 transitions were measured after eight warm-ups. The median of `setFrame` and getting the session dropped from 1.149 to 0.0035 ms. In a separate run, one voxel was changed after each transition, then undo was performed outside the measurement. The first write with the table split took 1.067 ms, the whole transition with the write 1.076 ms versus the previous 1.145 ms. Drawing and input are not included in the measurement.

## Gesture boundary and reversibility

[Projection](../src/view/projected-motion.ts) computes the screen direction of each axis at the grab point. The inverse transform takes perspective division into account, including with camera roll and rotation. The [face](../src/view/normal-drag.ts) fixes the starting point, normal and direction until release. The [world manipulator](../src/ui/world-gizmo.ts) uses the same calculation at the center of the whole group being moved. An operation on objects checks visibility and locks before copying.

The [face draft](../src/editor/extrusion.ts) works with an unchanged revision, mask and active layer. A regular surface is built from column heights; mirrors and limiters are combined into a bit mask. Confirmation uses the same set of coordinates. A large solid single-color addition has simple raster geometry; for a complex shape with a large volume, a box is shown. Numbers and bounds are exact in both cases. The [measurements](FACE-PERF.md) separate height computation, GPU data building and full latency.

The [F1 command check](../src/ui/console-checkpoint.ts) compares only structural data and affected models. For layer snapshots, tables of non-empty blocks are split. The comparison first checks the identity of the table and of individual blocks. A palette change without geometry uses 256 positions. Returning to the original values does not destroy Redo. Tool state is published after a successful command. On an error after changing a shared resource and creating a temporary key, the draft is restored together with the selection.

Reading and writing use a [single limit](../src/io/volume-budget.ts) of 16,384 layers and 262,144 blocks across the whole project, including stamps. If a project exceeds these bounds, writing is rejected before the file stream is created. Reopening the import window revokes the previous computation. A late close event of the previous window does not reset the new form. See the [regression](../test/browser/reopen-file.test.js).

## Module review outcome

The main dependency direction is `scene → editor → model`. The scene uses history and model sessions. Lower levels do not import the scene, UI, Three.js or file dialogs. The [console command](../src/ui/console-commands.ts) dispatcher was moved into UI, since it calls operations on models, scene objects and the camera in one place. F1 input, text history and suggestions are separated from the dispatcher.

The check `node --test test/editor-architecture.test.js` builds a graph of static imports and re-exports with Node's standard ES module parser. It tracks violations of the dependency direction, early loading of path tracing from `app.ts`, inclusion of worker threads in the startup graph and codec dependencies on the interface. For the core, direct DOM access and dynamic imports with string paths are additionally checked. Paths computed at run time require a separate review. Direct TypeScript imports are accounted for in the check. The esbuild compiler strips types without executing code. The check traverses static import cycles and does not allow OIDN to get into the loading of the working view. The [ARCH-05 review result](ARCH-05.md) is accompanied by regressions and a chain of subsequent fixes.

| Module | Risk and recommendation |
|---|---|
| Model, masks and history | With edits of single cells, watch the number of replaced blocks. Compare the peak memory of a full selection, the clipboard and the next filter at 256³. History size is estimated approximately. |
| World and frames | Keep a single document for linked instances. Check undo after changing the active frame, deletion of the last reference and preservation of the shape until the first key. The global timeline repeat is separate from the two local loops. |
| Raster view | The number of open faces in a checkerboard volume is substantially higher than in a solid block of the same size. When checking the GPU, also measure models with small cavities, multicolor surfaces and selection highlighting. Watch the release of old geometry and that the overlay order matches ray picking. |
| UI and import | [Exchange dialogs](../src/ui/exchange.ts) prepare a new document before replacing the project. OBJ and PLY reading is moved to a separate worker. The QB, XRAW, SLAB6 and XYZ formats are loaded on demand. Since SLAB6 and MagicaVoxel share the .vox extension, it is important to tell signatures apart. For large archives, check the volume of unpacked data and correct stopping on cancel. |
| External formats | Mesh export reuses the clean surface traversal from `view/surface.ts`. Opening large VOX and VBOX files and encoding large VBOX files run in separate threads. [Read measurements](FILE-PERF.md) and [write measurements](SAVE-PERF.md) separate total duration and input latency. Layer composition after opening remains on the main thread. |
| Render | Entry through a dynamic import of `ui/render.ts`. On leaving the mode, check that accumulation stops and export is aborted; on camera or material change, that the result is reset. The CPU measurements from the table above do not predict video memory consumption. |
| Console and filters | Keep an explicit dictionary of allowed actions. New asynchronous operations must check the owner of the result and its revision. Commands of one batch require a full rollback on invalid input. |

## Sources and strict typing

All application modules are in `src` with the `.ts` extension. The base types of [points and rectangular bounds](../src/model/volume.ts), [layers and camera](../src/model/document.ts) and [scene nodes](../src/scene/graph.ts) are defined where the data is created. The [shell](../src/app.ts) combines dependencies through [EditorContext](../src/ui/context.ts). Controllers receive the parts of the context they need. Declaration imports use `import type`. The render controller's annotations do not load the executable module.

The [TypeScript rules](TYPESCRIPT.md) describe the compiler, checking of implicitly inferred types, input boundaries, end-to-end tests and resource loading. The [independent review](TS-REVIEW.md) documents the failures found. [These checks](../test/workspace-validation.test.js) protect backward compatibility and the distinction between documents and component sets.
