# Voxelbox acceptance

**December 30, 2026 · example gallery**

[Gallery](http://127.0.0.1:4187/#examples) · [Project archive](../out/Examples.zip) · [Per-object comparison and viewpoints](EXAMPLES.md)

504 unit and file checks and 247 Chromium scenarios passed with no skips. After adding a direct link to the gallery, three example scenarios and launch from the unpacked archive were checked again. Type checking and formatting passed.

For the six new scenes, independent generation, choice of working layer and color, saving of two viewpoints and geometry transfer from the background thread were checked. [File checks](../test/examples.test.js) passed on all six additional MagicaVoxel Win64 0.99.7.2 saves. The comparison accounts for overlaps of 56 layers, the objects' own sizes in VOX and the cyclic notation of camera azimuth.

[Interface checks](../test/browser/examples.test.js) include declining to replace a project with edits, cancel during assembly, a late reply from the background thread, reopening the original example after saving your own copy, and captions in a 320 × 568 window. In WebKit, Firefox and Chromium, opening the close-up, toggling visibility of the "Amber veins" layer and undoing the operation were checked. The offline bundle opens in a separate temporary directory with the network disabled.

**December 29, 2026 · right panel**

[Overview of five tabs](../out/Inspector.png) · [Measurements and review](DESIGN-12.md) · [Working with light and frame](RENDER.md) · [Module boundaries](RENDER-ARCH.md)

491 core and file format checks and 244 browser scenarios passed with no skips. The browser set includes five [settings scenarios](../test/browser/render-inspector.test.js) and four [material and world scenarios](../test/browser/material-inspector.test.js). All 87 schema keys, cancelling sphere movement, keyboard, frame setup, transitions between sections and accessibility of the last row are checked. For long numbers the test compares the actual text width with the space available in the field. On a phone, touch emulation in Chromium was checked.

In a separate [WebKit, Firefox and Chromium run](../test/browserqa.mjs) the schema menu, changing sun elevation with an arrow, undo, the four tabs and PNG before and after WebGL context restoration were checked. In each engine the decoded pixels of the 192 × 128 control frame were preserved unchanged. In the [Metal test](../test/render-photo-metal.mjs) all rows of a 12,000 × 12,000 PNG were read and 100,000 samples were confirmed on a separate 1 × 1 frame. In the [WebGPU test](../test/oidn-metal.mjs) the OIDN filter reduced the RGB root mean square error from 11.90 to 3.64 relative to an image with 256 samples.

**December 29, 2026 · acceptance of fixes**

[Current check](ITERATION.md) · [New interface](DESIGN-09.md) · [Action comparison](../out/Actions.html) · [Render](GAP-13.md) · [Repeat VOX](verification.zip)

Both launch variants, from a local server and from the offline HTML with the network disabled, produced byte-identical 79 VOX files. On 79 MagicaVoxel saves the contents were compared by the established criteria. This is a separate check; the service data format differs between the two editors.

At the end of the second cycle, **491 of 491** unit and file checks and **235 of 235** browser scenarios passed with no skips. The set was run in Chromium with local control files and hardware render in the Metal scenarios. Both versions of the interactive report, the history, the offline HTML and ZIP extraction into an empty folder were additionally checked.

In the first common series, three scenarios accessed old, permanently present buttons. Now commands are available through the action registry, and menu rows exist only while shown. The call points of the checks were fixed, keeping the synchronous cancel and reopen scenario. Separately, overflow of the shader dialog caused by a long name was eliminated. A repeat of the whole series passed.

In "Bay" two seagulls have different tracks using three shared wing images in opposite order. The file holds 11 geometry chunks with 42,459 cells. After reading a native MagicaVoxel save there are 14 separately editable documents with 11 data sets before the first edit. The [bundle test](../test/portable.mjs) separately checks the physical chunks before and after rewriting and independence of edits. After separating these concepts, the graph, link and format tests passed again.

To repeat the extended run, specify the control file directories from the instructions below and set the environment variables `VOXELBOX_METAL=1` and `VOXELBOX_TEST_HARDWARE=1`. For the next interface run you can use two parallel processes.

```sh
node --import ./scripts/ts-register.mjs --test --test-concurrency=2 test/browser/*.test.js test/editor-browser.mjs
npm run release
npm run test:release
npm run test:audit
npm run test:offline
npm run test:ledger
```

## State before the fixes at event 1214

See [priorities from the comparison](GAPS.md). [Independent trials](QA-13.md) and the [copy check](QA-14.md) revealed three data risks. In the [series of 79 pairs](REF-06.md) there are four controls without edits and 55 differences. [Two glass checks](REF-07.md) exceeded the tolerance. The archived examples can be reproduced after a build with `npm run test:audit`.

In the repeat run, 389 of 389 unit and file tests and **211 of 211 Chromium scenarios** were checked with control models connected, `VOXELBOX_METAL=1` and `VOXELBOX_TEST_HARDWARE=1`. There are no skipped or cancelled tests. Comparison with the original has separate criteria. The editor's own tests may confirm behavior that differs from MagicaVoxel.

From the portable ZIP, going to deletion playback and back to the log, opening documents, video, render and history export were checked. On the first opening of the large comparison, an early click could get ahead of the handler loading. After the fix, the order was checked with six quick openings. A separate browser test went through the 86 available VOX pairs, rotation, filters, widths from 320 to 1440 pixels and loading of the source archive. Error codes, test files and the handoff order are recorded in the [index](INDEX.md).

## Previous cycle at event 1153

At the time of the first acceptance 159 tasks had been accepted, and the [log](INDEX.md) had 1,153 events with handoffs, returns and results. The [TypeScript sources](../out/Voxelbox-source.zip) build from a clean directory.


[Offline editor](../out/Voxelbox.html) · [Bundle](../out/Voxelbox.zip) · [Gesture example](../out/gestures/Extrusion.mp4) · [Two viewpoints](../out/Comparison.html) · [History](../out/History.html) · [Scenario matrix](COVERAGE.md)

Project tasks are collected in a [single log](INDEX.md). Acceptance applies to the checked scenarios. The number of closed tasks cannot be converted into a percentage of functional equivalence. Checking command names, performing an action and comparing the result with another application give different kinds of confirmation.

## Latest changes for the artist

| Action | How to check | What is confirmed |
|---|---|---|
| Extrude a surface | On the starting lighthouse A → G, take the right end face of the flag and move along the arrow. In the MagicaVoxel profile, T → F. | Before release you see X +4, Y 0, Z 0 and +8 voxels. In VBOX the number of occupied cells changes from 40,129 to 40,137. Undo returns the original state. [Six faces and both camera views](EXTRUSION-QA.md). |
| Select the layer under the pointer | Shift + Alt + click on the tower's red stripe. If the layer is another or protected, drag without selecting. | The owner's name and the way to switch are visible. Refusal does not create an Undo entry. [Gesture design](DESIGN-06.md). |
| Fix a box | B → "Edit bounds". Drag the square at the end of an axis, then the arrow. Press Ctrl/⌘ + Z, then Enter. | Side and position change separately. During editing only the last draft step is undone. After applying, the whole box is undone. [Scenarios](BOX-GIZMO.md). |
| Paint a layer | Select layers with Shift or Ctrl/⌘. Press "Whole layer" or the button with the layer count. | Occupied cells change. Empty space is kept. For an action only in the selected area there is a separate button. [Merge rules](MERGE.md). |
| Apply a material to all indices | F2 → "Material" → "All". Look through the palette, then turn "All" off. | A ×255 mark is visible on the tab, the original swatch selection is kept. One Undo step reverts the change. [Working with color](PALETTE.md). |
| Open a textured mesh | Enter `o obj` in F1, save the ZIP and drag it back into the editor. | No remote resources are requested. Color is determined from the local PNG and UV. Packed palettes of 255 colors keep indices. [Conversion limits](OBJ-IMPORT.md). |

## What was checked and on what

The rig is macOS ARM64, Apple M5 Pro, Node.js 26.3.1, TypeScript 7.1.2, Chromium 153 with software WebGL and Metal. Firefox 162 and WebKit 27.2 were checked separately. In all three engines, in the test of layers, clean working view, tracing and context restoration, the 192 × 128 PNG contained 176 opaque pixels. Chromium touch emulation was checked. A physical tablet and Apple Pencil were not checked.

| Check | Result |
|---|---|
| [Strict TypeScript](TYPESCRIPT.md) | The compiler checks all application modules. Additional analysis covered 18,263 declarations and 71,946 expressions. No explicit or inferred `any` types, double-cast workarounds or disabled diagnostics were found. |
| Unit and file checks with local samples | 389 of 389. Includes negative analyzer tests, both VBOX versions, VOX, brushes, masks, frames, Worker, geometry formats and sprites. |
| Chromium interface | A repeat full run passed 210 of 210 scenarios. No skipped or cancelled tests. Includes both JPEG, hotkeys, frame panel, touch emulation, OBJ import with palette and working with direct TypeScript loading. |
| Offline version | A separate run without network, import and save, background write, HDR, F2 switching, log playback and comparison of two frames. In the unpacked bundle 33 files were checked, including a manifest with SHA-256 sums. Videos are available from local disk and with seeking support on a server. |
| Clean install | The sources were extracted into an empty folder, then dependencies installed from the lock file with `npm ci --ignore-scripts`. The editor build and history matched byte for byte. Repacking the sources produced an identical ZIP. All 389 checks with local samples also passed on this install. |
| WebGPU and OIDN | 4 of 4. In the control frame the RGB root mean square error relative to 256 samples dropped from 11.90 to 3.64. The filter runs on request. [Dependencies, weights and licenses](OIDN.md). |
| Hardware run on Metal | 11 of 11. 49 rays over large distances, all six surface variants, recovery after a size error, fog, capture control and the match between draft and confirmed box were checked. For a 12,000 × 12,000 photo with one sample, 12,000 rows were read and checksums verified. A separate test performed 100,000 passes at 1 × 1. |
| Scene exchange | Read-back of 25 external VOX files, 1,642,740 occupied cells. The third-party C++ reader ogt_vox checked 25 files and 7 more controls. [Two configurations and rounding rules](VOX.md). |
| Check in [MagicaVoxel 0.99.7.2 Win64](https://github.com/ephtracy/ephtracy.github.io/releases/tag/0.99.7) | Real opening and Save As under Wine. In the animation 42,459 cells, 11 models, two cameras and all 1,920 poses in 192 frames were confirmed. Preservation of 24 frames/s speed was checked in the [profile with a mark](ANIM-09.md). [Method and files](NATIVE.md). |
| Commands and shaders | 136 top-level commands and 192 `set` fields. 108 verbs in use and all 192 binding names were checked against the original configuration. For seven external shaders 229,376 cells matched on Metal. In software SwiftShader four cells differ in one fractal. [F1](COMMANDS.md) and [methodology](NATIVE.md). |
| OBJ, PLY and PNG export | For Unit and Duo ten geometry exports were compared. Voxelization returned all five occupied cells with correct colors. [Geometry](MESH.md) and [additional control images](EXCHANGE.md). |

### Render tolerance

For each point the absolute differences of the RGB channels are compared. The sum is divided by the number of pixels, three channels and 255. The tolerance is **5% for a frame on average**. Transparency, voxel positions and the Undo result have separate checks. On identical 960 × 800 frames, 64 samples per pixel, without processing outside both editors, **0.71%** in orthographic and **0.65%** in 26° perspective were obtained. The [interactive comparison](../out/Comparison.html) recalculates the values from PNG. The "Model" and "World" working modes use rasterization only.

### What was returned for fixing

- The new volume selection checkbox at 1024 × 600 blocked access to the lower part of two buttons. It was moved to the heading. A repeat run checked touches and element edges without automatic scrolling.
- Type checking revealed rejection of old IndexedDB entries without optional fields, failure to restore a far camera and acceptance of an invalid layer color. [Check](TS-REVIEW.md) and [regressions](../test/workspace-validation.test.js).
- When a voxel shader without a mask field is requested, the previous meaning "the whole volume" had to be kept. The [adapter](../src/editor/filter-messages.ts) handles both variants, still checking sizes and types. Seven external programs were run again.
- In the first common series on TypeScript 208 of 209 scenarios passed. The JPEG test stopped on an eight-second timeout before the first layer appeared, before the export action. In a separate repeat both JPEG scenarios passed. The check conditions and wait limit were kept. In the second full series 210 of 210 scenarios passed in 13 min 57 s. A ready palettes scenario was added to it. During the check the old shader input format was separately improved. Its handler was then re-checked on all seven external programs, in seven browser scenarios of F1 and the working brush, and in the offline build.

## Responsiveness check

On the same M5 Pro, moving the pointer over a wide 256 × 256 face, the median update was 3.9 ms. With the X mirror enabled, 3.6 ms. Confirming this large change took about 54 ms. An ordinary stroke on the lighthouse is 2.5 ms median. [Results and measurement limits](PERFORMANCE.md).

## Repeat

```sh
npm ci
npx playwright install chromium
npm run check:style
npm test
npm run test:e2e
npm run release
npm run test:offline
npm run test:release
node scripts/flow.mjs --check
```

An ordinary run uses the data available in the repository. For the extended comparison set `VOXELBOX_REFERENCE_09972` with the path to the unpacked distribution and `VOXELBOX_CONTROL_DIR` with the results of the [mesh](MESH.md), [sprite](EXCHANGE.md) and [OBJ with palette](OBJ-IMPORT.md) checks prepared in it. FFmpeg is needed to recalculate PNG. These resources can be left unconnected for everyday development. [External shader comparison](NATIVE.md), [other browsers](BROWSERS.md) and [large scene control](SPARSE.md) are run separately.

## Limit of acceptance

Figures from two cameras do not extend to all materials, lighting methods and video cards. Complex variants of lighting, sampling and arbitrary third-party GLSL may behave differently. Palette 1 in Voxelbox is our own; you can load your own set. Browser catalogs and disk access depend on the chosen browser. For a project with hidden layers, overlaps, a library and HDR, save VBOX. For exchange with MagicaVoxel use VOX and take into account the [format losses](VOX.md).
