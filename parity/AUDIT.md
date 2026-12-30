# Independent acceptance of Voxelbox

> This is a snapshot as of the time of the check. For the current state, open the [scenario matrix](COVERAGE.md), the [final acceptance](QA.md) and the [MagicaVoxel comparison](NATIVE.md).

[QA-03 ledger](INDEX.md) · [Criteria](COVERAGE.md) · [VOX exchange](VOX.md) · [Render](RENDER.md)

**Conclusion as of the check on December 28, 2026.** End-to-end scenarios of modeling, layers, scene, recovery, animation and path tracing passed in Chromium. Seven functional defects from the initial run were closed by repeat checks. Full parity with MagicaVoxel 0.99.7.2 remains open. Where an additional check is needed is stated below.

## What was checked and how

The tests were run on macOS arm64, Node.js 26.3.1 and local Chromium via [Playwright](../test/browser/launch.js) with WebGL 2 and SwiftShader. For comparison, 19 text descriptions of panels from `config/ui`, the `config/hotkey.txt` layout and 15 files from `vox` in the [MagicaVoxel 0.99.7.2 distribution](https://ephtracy.github.io/) were used. The hints give a list of actions and modifiers. Among the 528 hint fields there were 449 distinct strings, including labels and repeats for different modes. A coverage percentage cannot be derived from their number.

The original Win64 application was not launched in this check. The art materials and resources of the distribution are not included in the project. To repeat the latest run, specify the path to the unpacked folder with the `vox` directory.

| Check | Command | Result of the control run |
|---|---|---|
| Editor and exchange modules | `npm test` | 104 of 104, entry #260 |
| Actions in Chromium | `npm run test:e2e` | 35 of 35 in 129 s, entry #260 |
| QA acceptance checks in Node | `node --test test/qa-scene.test.js test/qa-lasso.test.js` | Grouping, ungrouping, a complex contour in two projections |
| QA acceptance checks in the browser | `node --test --test-concurrency=1 test/browser/qa*.test.js` | Move, locks, history, saving, palette, floor and scene bounds |
| All distribution examples | `VOXELBOX_REFERENCE_09972=/path/to/folder node --test test/qa-reference.test.js` | 15 files, 44 models, 648,267 occupied cells |

The [example check](../test/qa-reference.test.js) compares the result of reading VOX with the result of writing and re-reading the internal project. It checks sizes, coordinates and indices of all cells, palette, layers, the full structure of nodes and keys, timeline, notes, cameras and the already converted render and material parameters. At the VOX reading stage, ambient light and optics are converted approximately. An independent geometry check with another reader is described in [VOX.md](VOX.md).

## Regressions found before the fixes

P1 means broken integrity of the work or a blocked ordinary gesture. P2 means incorrect display, message or action with an available workaround. Each row passed a repeat test on the common build.

| Priority | Reproduction | What the test checks after the fix |
|---|---|---|
| P1 | Place a voxel, drag with Ctrl, press Esc before releasing the mouse, keep moving. Twice there was an access to an already cancelled fragment. | [Gestures](../test/browser/qa-gestures.test.js) · the next stroke works, two undos return an empty saved document. |
| P1 | In the world, lock and unlock an object, open the model, undo the unlock. Previously the next stroke went through the lock. | [Gestures](../test/browser/qa-gestures.test.js) · the cell count stays zero, redo is available. |
| P2 | In an unchanged scene, call "Show all" and sorting of a single layer. A sign of changes appeared. | [Gestures](../test/browser/qa-gestures.test.js) · the history is empty. |
| P1 | Two objects at X=0 and X=10. The first moves from 0 to 2 over four frames. After grouping, rounding shifted frames 1 and 3. | [Scene](../test/qa-scene.test.js) · before and after grouping the coordinates are 0, 0, 1, 1, 2. |
| P1 | Ungroup an object with a local parent loop 0, 0, 5. Previously the motion froze after the third frame. | [Scene](../test/qa-scene.test.js) · the loop and undo keep all checked positions. |
| P2 | Capture a scene with the floor grid, then raise the object and the camera by eight cells. The PNGs matched, the floor followed the object. | [World](../test/browser/qa-world.test.js) · the grid projection changes, F2 returns to the world. The [shadow check](../test/browser/render.test.js) measures the shadow detachment. |
| P2 | Open the render of a scene with objects at X=0 and X=70,000. An unhandled error arose while building the combined volume. | [World](../test/browser/qa-world.test.js) · the user sees a message about the limit, returning to the world keeps 32 voxels and a clean document. |

## Integrity and reversibility

- [Project](../test/browser/qa-project.test.js). While the closing of the file stream is delayed, a layer is added. The saved snapshot contains two layers, the open work three. Undo returns the saved-state indicator, redo marks the document as changed again. After the IndexedDB transaction completes and a reload, three layers, the selected layer and color, both extreme coordinates, the lock flag, visibility and material are restored. The write stream is simulated in this test. Actual reading of the restored project is checked against the downloaded file.
- [Palette](../test/browser/qa-project.test.js). Two identical RGB values with indices 1 and 255 are written into a 256 × 1 × 1 model. Only 255 emits light. Ctrl-dragging swaps indices and material on all layers, including hidden and locked ones. File contents are checked after the swap, undo and redo.
- [Editing](../test/browser/editing.test.js) and [workspace](../test/browser/workspace.test.js). Stroke, box through depth, subtraction, lasso, move between layers, group recolor and protection against going out of bounds. The actual number and position of voxels is checked. On 1280 × 720 and 390 × 844 snapshots, color selection, layers and the working view are accessible. The layer list requires scrolling at these heights. In a narrow panel long names are truncated, the full name is available in the edit field.
- [Render](../test/browser/render.test.js). The path-tracing module is not loaded into the model and world at startup. Checked: accumulation, pause, restart, leaving to working mode, saving a PNG with transparency, lighting changes from materials, comparison of the original and processed snapshots, six shape variants and tiled output.

## Selection and brush speed

The single-run control measurements in Node include only mask computation or traversal of writes. Mesh building, DOM work, screen refresh rate and input latency are not included. For draw and memory measurements, see PERF-01 in the [ledger](INDEX.md).

| Scenario | Before | After | Control |
|---|---:|---:|---|
| Lasso 64³ | 1041 ms | 9 ms | 206,592 cells |
| Lasso 96³ | 3625 ms | 25 ms | 694,272 cells |
| Box 96³ | 20 ms | 20 ms | 884,736 cells |
| Mirrored line of diameter 64 | 79 ms | 14 ms | The number of write calls dropped from 8,650,752 to 618,552 |

For the lasso, a filled cube is projected entirely from above into an 800 × 800 square. The contour consists of 192 vertices, equally spaced by angle, of a circle of radius 400 centered at (400, 400). An [independent test](../test/qa-lasso.test.js) also checks self-intersections, repeated vertices, fractional coordinates and going outside the window. For the line, a 256³ grid, points (32, 128, 0) and (39, 128, 0), a cubic brush of radius 31 with an even diameter and three mirrors were used.

## What still separates it from full parity

The list records the boundaries of the check performed. Separate tasks for later changes were handed to the lead developer. After the control run, the developer reported moving camera slots to world coordinates and keeping separate camera angles for model and world. The next acceptance should check both transitions, project saving and rCAM export from a shifted and rotated model.

| Reference area | Confirmed | Conditions for additional acceptance |
|---|---|---|
| Model, `m_brush.ui` and `m_edit.ui` | Continuous stroke, contour, region selection, mirrors, masks, transformations and stamp. | Compare scale, repeat and rotation by mouse with a temporary preview, two-sided Shift mode, angle constraint, Enter and Esc. MODEL-01. |
| Scene, `o_edit.ui` and `o_layer.ui` | Hierarchy, references, independent copies, locks, axis moves and boolean operations. | Check choosing subtraction operands, changing the repeat step along three axes, patterns and insertion into the active group. Check the camera coordinate system when switching between world and model. |
| Keyboard, `hotkey.txt` | Profiles, search, binding conflicts, saving and reset, main modeling commands. | Compare X and K with the left button, Ctrl+6, Ctrl+Shift+P, slot selection with the numeric keypad, Ctrl+H, Ctrl+Shift+T and M/N/P in the world. In the browser some shortcuts may be intercepted by the system. UX-04. |
| Files, `top.ui` and `file.ui` | Import, reopening, refusal on replacement, cancelled write and IndexedDB recovery. | Check separate management of the project list and trash, import and export of components, recovery of only models and colors from a damaged scene. LIB-01 and IO-05. |
| Exchange and shaders | Geometry and palette of the examples, reading of series and sprites, export of scene and frames. | Check reopening in MagicaVoxel itself, external settings and shader arguments, numeric match of the result. See [formats](EXCHANGE.md) and [commands](COMMANDS.md). |
| Six `r_*.ui` render panels | Image changes from materials, lighting, optics, samples and post-processing. | Compare identical scenes in both applications with fixed cameras. Approximations remain in scattering, denoising, material picking at silhouettes, memory and resolution limits. See [limitations](RENDER.md). |
| Responsiveness | Two bottlenecks were sped up. Stability of our own control masks is confirmed. | Measure pointer-to-display latency on the same hardware and compare with the external application. No separate run was done for a tablet, touch input and other browsers. |
