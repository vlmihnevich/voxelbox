# Voxelbox

Build voxel models, animate a scene and export images and videos in a WebGL 2 browser. Work in the interactive viewport and switch to path tracing with **F2**. Projects stay on your device.

**[Open the editor](https://vlmihnevich.github.io/voxelbox/)** · **[User guide](https://vlmihnevich.github.io/voxelbox/#/docs)** · [Example gallery](https://vlmihnevich.github.io/voxelbox/#examples) · [По-русски](README.ru.md)

[Download the offline editor](https://github.com/vlmihnevich/voxelbox/raw/refs/heads/main/out/Voxelbox.zip) · [TypeScript sources](https://github.com/vlmihnevich/voxelbox/raw/refs/heads/main/out/Voxelbox-source.zip) · [Animated bay](out/Harbor.vbox) · [Run a build](https://github.com/vlmihnevich/voxelbox/actions/workflows/pages.yml)

[Task ledger](parity/INDEX.md) · [comparison results and remaining differences](parity/ITERATION.md) · [material and light checks](parity/GAP-13.md)

Open the following reports from a local checkout. The [MagicaVoxel comparison](out/Comparison.html), [actions on saved models](out/Actions.html), [ledger playback](out/History.html), [extrusion on video](out/gestures/index.html), [contextual help demo](out/guide/index.html) and [video catalog](out/tutorials/index.html) are interactive HTML files.

[![Modeling mode](out/Editor.png)](https://vlmihnevich.github.io/voxelbox/)

## Editor and guide language

Click the [flag in the top bar](out/Languages.png) of the editor or guide. You can also change the language in the **Appearance** window. English, Russian, Spanish, French, German, Simplified Chinese and Korean are available. The first launch is in English.

Language changes take effect immediately. Suggested filenames for built-in examples follow the language. Files opened from disk and custom layer names retain their spelling. The browser remembers your choice when local storage is available. The offline edition includes the dictionaries and a companion media folder. The translations were prepared with a language model and partly proofread by hand.

## Camera controls

Drag the [view cube](out/Camera.png) at the top right to orbit. Click a face, an edge or a corner to snap to a view. Below the cube, click the camera icon for settings, click **Orthographic** to switch projection or open the arrow menu for **Top**, **Bottom**, **Isometric** and the other views.

## Learn on a live scene

**[Guide](https://vlmihnevich.github.io/voxelbox/#/docs)** · [Video examples](https://vlmihnevich.github.io/voxelbox/#/docs/videos) · [14 render lessons](https://vlmihnevich.github.io/voxelbox/#/docs/recipes) · [Choose a size and duration](https://vlmihnevich.github.io/voxelbox/#/docs/video)

Point at a tool, menu item or field and press **Shift + F1**. With the mouse, choose **View → What’s this?** and click the element you want to know about. In an article, click a [command name](out/GuideKeys.png) to [find it in the editor](out/GuideStep.png). Clicking the key next to it opens its binding. The guide follows your profile, platform and custom bindings. Inside the guide, **Ctrl/⌘ + K** finds an article, command or shortcut.

**Start walkthrough** opens a tutorial project with hints on the working panels. **Back to lesson** returns you to the same place in the text. To get a finished scene with its lighting and camera, choose **Open with settings**. Every lesson has a reference frame or video and [setup instructions](parity/HANDBOOK.md).

In the renderer, click the [resolution](out/Formats.png) to choose a frame. Click [Video](out/Video.png) next to PNG, or choose **Export → Video and animation…**. MP4 and WebM are recorded without sound if the browser has the required encoder. For editing and transparency, export PNG frames in a ZIP.

### Video in six aspect ratios

[Watch in the guide and download MP4, WebM or VBOX](https://vlmihnevich.github.io/voxelbox/#/docs/videos)

| Example | Aspect ratio | Size | Duration |
| --- | --- | --- | --- |
| [Bay flyover](out/tutorials/orbit.mp4) | 16:9 | 1920 × 1080 | 8 s |
| [Monochrome shipyard](out/tutorials/monochrome.mp4) | 1:1 | 1080 × 1080 | 5 s |
| [Tower by the waterfall](out/tutorials/waterfall.mp4) | 9:16 | 1080 × 1920 | 5 s |
| [Under the bridge arch](out/tutorials/viaduct.webm) | 2:1 | 2048 × 1024 | 6 s |
| [Airship over the city](out/tutorials/airship.mp4) | 4:5 | 1080 × 1350 | 10 s |
| [Passing express trains](out/tutorials/trains.mp4) | 4:3 | 1440 × 1080 | 10 s |

In the [video planner](https://vlmihnevich.github.io/voxelbox/#/docs/video?format=full-hd&container=webm&seconds=6&fps=24), frame size, container and duration are chosen independently. The offline guide uses preview copies in its adjacent `media/` folder. The originals and projects are stored separately in `out/tutorials/`. Open `index.html` there to switch between MP4 and WebM without a server. To edit a scene, choose **File → Open…** and select the VBOX file next to the video. **Open with settings** in the guide also carries the recording settings into the editor.

## Twelve editable examples

In **File → Examples…**, choose an [overview or a close-up](out/ExampleGallery.png). "Citadel of Clouds" and "Neon Meridian" span 1024 cells on each axis, including air. Their first frames fill 35.7 million and 44.9 million positions. In **World** mode, orbit the scene and edit its objects. Press **F2** to path trace it.

[![A mountain archipelago and a city with two express trains](out/Worlds.png)](https://vlmihnevich.github.io/voxelbox/#/docs/worlds)

[See four views of each world](https://vlmihnevich.github.io/voxelbox/#/docs/worlds) · [Both worlds in VBOX and VOX](out/Worlds.zip) · [Trains in motion](out/tutorials/trains.mp4) · [Geometry and measurements](parity/SCALE.md)

"Canyon of Seven Sands" and "Arctic of Blue Ice" are four times larger, 2048 × 2048 × 1024 cells each, with 12.9 million and 26.7 million filled positions. Path trace them with **F2** to see dust, glass and water. [Open the canyon](https://vlmihnevich.github.io/voxelbox/#examples/canyon) · [Open the Arctic](https://vlmihnevich.github.io/voxelbox/#examples/arctic)

Every example has its own link. Opening one from the gallery puts its address in the browser bar, ready to share. Add `?view=2`, `3` or `4` for another camera, for example [`#examples/arctic?view=3`](https://vlmihnevich.github.io/voxelbox/#examples/arctic?view=3).

The gallery also has "Lighthouse", "Bay" and six dioramas with separate layers and materials. In "Heart of the Marsh", try turning off the "Amber veins" layer.

[![Six dioramas for Voxelbox](out/Examples.png)](parity/EXAMPLES.md)

**[Open the gallery](https://vlmihnevich.github.io/voxelbox/#examples)** · [Download all six in VBOX and VOX](out/Examples.zip) · [Close-ups](out/Examples-Detail.png) · [Individual files and the MagicaVoxel check](parity/EXAMPLES.md)

[File](out/Menu.png), **Import**, [Export](out/Export.png) and **View** open separately. To reach them from the keyboard, press F10 and use the arrow keys. On a phone, tap the menu button on the left and choose a section in the top row. **View → Appearance** has [themes and accents](out/Appearance.png), and you can select the MagicaVoxel profile in [keyboard shortcuts](out/Shortcuts.png).

In the MagicaVoxel profile, Esc cancels a gesture but keeps a finished selection. Ctrl/⌘ + D clears the mask. **Delete with no selection clears the active layer.** One undo step restores both the voxels and the mask. In the Voxelbox profile, Esc still clears the selection.

## GitHub Pages

Open [Deploy Voxelbox to GitHub Pages](https://github.com/vlmihnevich/voxelbox/actions/workflows/pages.yml), click **Run workflow**, select **main** and start the build. The workflow runs the type checks, unit tests and a Chromium smoke test before deploying.

Leave **Publish the verified gh-pages snapshot** unchecked for a fresh build. Select it only to publish the prebuilt copy in the `gh-pages` branch. That option uses a separate queue and skips compilation.

To test the site locally, run `npm run build:pages`, install Chromium with `npx playwright install chromium --only-shell` and run `npm run test:pages`. The static build lives in `dist/pages/`. Direct links such as [Video examples](https://vlmihnevich.github.io/voxelbox/#/docs/videos) work in a project subdirectory.

## Running locally

For offline use, extract the entire ZIP and open `Voxelbox.html`. Keep the `media/` folder next to the HTML file. Some browsers restrict storage and file access for local pages. Use a server there. The project library and automatic backups are tied to the address and browser profile, so save important work to an external file.

To run from source, you need npm and a recent Node.js. This build was tested on Node.js 26.3.1. The npm commands use Node's built-in TypeScript support, or an esbuild loader on Node.js versions with `module.register`.

```sh
npm ci
npm run dev
```

- The [editor](http://127.0.0.1:4187/), [guide](http://127.0.0.1:4187/docs) and [live development history](http://127.0.0.1:4187/parity/) are then available on your computer. Set the `PORT` variable to change the port.
- `npm run worlds` creates the large projects, checks models and motion after exchange, and writes the [worlds archive](out/Worlds.zip). `npm run bench:worlds` measures raster frames and path tracing setup in hardware-accelerated Chromium.
- `npm run capture:movies` records the examples in the real editor. `npm run gallery:movies` builds the offline catalog, and `npm run test:movies` checks the videos and tutorial projects. Recording needs hardware-accelerated Chromium with WebCodecs, FFmpeg, ffprobe and cwebp. [How settings and playback work](parity/VIDEO.md).
- `npm run test:guides` goes through the walkthroughs and checks element links and key bindings in both profiles. To capture illustrations or edit the [articles](docs/ru), which are written in Russian and translated through the dictionaries, see the [build guide](parity/HANDBOOK.md).
- `npm run build` creates the offline editor, a [history snapshot](out/History.html) and an [action comparison](out/Actions.html) from the [original](parity/measurements.zip) and [repeat](parity/verification.zip) runs. If the reference PNG and VOX files are present, it also builds a [viewer for nine render pairs](out/Comparison.html). The path tracer loads when you enter **Render**. The additional denoising model is activated on request. All resources are supplied locally.
- All application code in `src/` is written in [strict TypeScript](parity/TYPESCRIPT.md). `npm run typecheck` checks types, property access, calls and other expressions. Source modules load directly. The camera no longer needs a separate compilation step.
- `npm run examples` builds the [dioramas](src/model/examples/index.ts), [lighthouse](src/model/beacon.ts) and [bay](src/scene/harbor.ts) from source. `npm run capture:examples` renders the gallery images with the editor's path tracer and needs hardware-accelerated Chromium. The finished covers are already included in the sources.
- `npm run release` builds the [portable bundle](out/Voxelbox.zip) with ready-made demos and verifies its files by SHA-256. `npm run test:release` opens it from an empty temporary folder in hardware-accelerated Chromium with no network.
- `npm run source` packs only the sources, tests with reference data, scripts, ledger and configuration. When working from the source archive, run `npm ci` and `npm run build`. Finished videos, original reference frames and demo models are not added to `out/`. They are available in the working project and in the portable bundle.

## Try it in a few minutes

1. The editor starts with an editable lighthouse made of seven layers. For a blank canvas, choose **File → New project…** and set three dimensions from 1 to 256. Place a voxel on the floor with the left button, then drag the brush. The right button orbits the view, the middle button or Shift with the right button pans, and the wheel zooms.
2. In drawing mode, press **Shift + Alt + LMB** on a part to select its layer. If another layer is active, hover over the part and look at the label below. If you try to change that part, the layer name and the way to select it appear above the scene. In the layer list, Shift selects a range and Ctrl/⌘ adds or removes one layer. **Whole layer** recolors every occupied cell. With two layers selected, the button reads **2 layers**.
3. Press **M**. Outline an area with the marquee or lasso through the full depth. For a volume, specify two corners and adjust Z if needed. Color selection tells indices apart even if their RGB values match. Shift adds, and Shift + Alt subtracts. Ctrl/⌘ with dragging moves the selection or the selected layers. Ctrl/⌘ + Shift allows two axes. Ctrl/⌘ + Shift + Alt pulls along the normal. **Paint** below the scene is limited to the selection. Undoing a recolor keeps the mask.
4. **J** opens the manipulator in the scene. Drag a handle, enter exact values or change the transform type. Enter applies the draft, and Esc restores the original state. While rotating, Shift snaps to 5° and Shift + Alt to 15°. Pasting from the clipboard also waits for confirmation. The ΔX, ΔY and ΔZ fields set a relative offset. For absolute coordinates, choose **Set position** and specify the corner of the fragment.

   The **B** box brush has an [**Edit bounds**](parity/BOX-GIZMO.md) checkbox. The square at the end of an arrow changes one side, while the arrow itself moves the whole box. Shift adjusts both sides symmetrically. While the bounds are open, Ctrl/⌘ + Z undoes a bounds edit. Enter applies the whole box in one step.

5. With the canvas focused, **Tab** switches between the model and the world. Create an instance by dragging with Shift. Double-click to enter it and change a detail. Both references show the updated geometry. **Unlink** separates them. In the MagicaVoxel profile, Ctrl moves an object onto another object's face, and dragging an axis with Shift creates a linked copy. These settings are under **Camera settings → Control → Object control**.
6. **F2** turns on path tracing. Entering from the world renders the whole scene, and entering from a model renders the current model. In the [right panel](out/Inspector.png), drag the sun sphere to aim the light. For fine control, hold Shift from the start of the gesture. Alt + click picks a material, and **All** on the **Material** tab enables bulk editing. **Effects** has local OIDN denoising on WebGPU. **PNG** saves the current result. The 6 key takes a regular PNG snapshot, and Shift + 6 opens JPEG export. Pressing F2 again returns to the working view.
7. Open the [bay](out/Harbor.vbox) with **File → Open…** or drop the file onto the editor. Shift + Space starts the animation. The gull has several wing shapes, and the sailboat has position keys. The timeline lets you set a range, edit keys and export frames.
8. **Ctrl/⌘ + S** saves the project. Ctrl/⌘ + Z undoes a whole stroke or operation, and Ctrl/⌘ + Shift + Z redoes it. A colored dot next to the file name means there are unsaved changes.

### Checking extrusion

In the Voxelbox profile, press **A**, then **G**. In the MagicaVoxel profile, use **T**, then **F**. On the lighthouse, grab the end face of the red flag and drag along the arrow. The readout **X +4, Y 0, Z 0, +8 vox.** means that two rows each grew by four cells. Orbit the camera with the right button. The arrow changes its on-screen direction together with the face.

Release to apply a single step. Returning to the start gives zero. Esc cancels the gesture. A plain click uses **Click depth**. When looking exactly along the normal, drag up to add and down to erase. If you need an extra row at the start of a drag, turn on **Brush settings → Include clicked layer**. [See it in action](out/gestures/Extrusion.mp4) · [Detailed check](parity/EXTRUSION-QA.md).

The **?** button opens command search and key bindings. The Voxelbox layout is the default. For the familiar T/R/G, V/F/B/L/C/P and M/N keys and 1/2/3 mirrors, choose the **MagicaVoxel** profile. The browser intercepts some shortcuts. On a touchscreen, a short tap applies the tool, and a two-finger gesture pans and zooms the view. For a continuous stroke, turn on **Draw with your finger**.

On the **Palette** tab, drag the **H** slider below the full color grid. On the lighthouse, the roof and the tower stripes change color. Pressing Escape before you release cancels the edit. In **World** mode, **Recolor layer** changes the occupied cells of every visible model on that layer. If only one of two linked models is on the layer, the command isolates it, and undo restores the link. In the tree menu, **Resize to voxels** trims empty margins from several objects at once without moving their contents.

[![A scene with a sailboat and gulls](out/World.png)](out/Harbor.vbox)

## Workflows and formats

| Task | Where to look |
|---|---|
| Layers, tools, views, keys and drafts | [Workspace](parity/UX.md), [composition](parity/DESIGN-02.md), [layout check](parity/DESIGN-04.md), [behavior when an action is blocked](parity/DESIGN-06.md) and [merging layers](parity/MERGE.md) |
| Precise rotation, repetition and boundary settings | [Ring and trackball](parity/ROTATION.md) · [Pattern and crop](parity/WRAP.md) |
| Multiple colors, gradients, HSV and materials | [Palette](parity/PALETTE.md) |
| Objects, groups, stamps, Boolean operations | [World](parity/WORLD.md) and [scene model](parity/SCENE.md) |
| Keys, sprite import, loops and export | [Timeline](parity/TIMELINE.md) |
| Light settings, optics, materials and photos | [Right panel](parity/DESIGN-12.md) · [Path tracing](parity/RENDER.md) · [Sparse packing](parity/SPARSE.md) · [OIDN](parity/OIDN.md) |
| F1 command line, filters, GLSL | [Commands](parity/COMMANDS.md) · [Brushes](parity/BRUSH-COMMANDS.md) · [GLSL library](parity/SHADERS.md) |
| Finding projects, backups, history and trash | [Local library](parity/PROJECTS.md) |
| Project, materials, camera, palette, recovering saved data | [Components](parity/COMPONENTS.md) |
| Adding all or part of an external project | [Scene import](parity/IMPORT-SCENE.md) |
| VOX 150 and 200, layers, references and keys | [Binary format](parity/VOX.md) · [Win64 check](parity/NATIVE.md) |
| OBJ, PLY, QB, XRAW, SLAB6, sprites, slices, XYZ | [Overview](parity/EXCHANGE.md) · [MagicaVoxel profile](parity/MESH.md) · [Textured OBJ](parity/OBJ-IMPORT.md) |

**Keep your master file in `.vbox`.** It preserves hidden and covered voxels in local layers, the world graph, palette, materials, camera, keys and stamp library. Older version 1 projects can also be opened. [Beacon.vox](out/Beacon.vox) shows flat VOX 150 exchange. [Harbor.vox](out/Harbor.vox) carries objects, groups, world layers and keys in VOX 200. In VOX, the local layers of each model are flattened to the visible composition. Some lighting settings are transferred approximately.

To exchange animation after saving again in the original application, use **Export → VOX settings… → Maintain frame rate in note 32**. It uses the last note if it is free. In a standard VOX file, MagicaVoxel may remove the frame rate from META. [Verified 24 fps VOX](out/Harbor-24.vox) · [Exchange conditions](parity/ANIM-09.md).

For an OBJ with a texture palette, choose **Export → Other formats… → Surface · OBJ → Profile → MagicaVoxel**, or type `o obj` in F1. Save the ZIP with the OBJ, MTL and PNG. You can drop it straight back into the editor. Scale, axis and face splitting settings are listed in the [Win64 comparison](parity/MESH.md).

[![The render interface. The link opens a finished frame with 1024 samples per pixel](out/Renderer.png)](out/Harbor.png)

## Development and testing

```sh
npm test
npx playwright install chromium
npm run test:e2e
npm run build
npm run test:audit
npm run test:offline
node scripts/flow.mjs --check
```

To use your own Chromium, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`. The page tests start a temporary server on a free local port. The multi-engine suite is described [separately](parity/BROWSERS.md). Reference measurements and reproducible models are in the [performance report](parity/PERFORMANCE.md).

- [Dependency diagram, commands and memory](parity/ARCHITECTURE.md). Separate tests check the boundaries between model, session and scene, the absence of the DOM in the core, and lazy loading of the path tracer.
- [TypeScript migration](parity/TYPESCRIPT.md) and [independent review](parity/TS-REVIEW.md).
- [Native checks in MagicaVoxel](parity/NATIVE.md), [large faces](parity/FACE-PERF.md), and [reading](parity/FILE-PERF.md) and [saving](parity/SAVE-PERF.md) in a background thread. For tests on Metal, use `npm run bench:face`, `npm run bench:latency`, `npm run test:oidn` and `node --test test/render-photo-metal.mjs`.
- [Task and event index](parity/INDEX.md) and [handoff process](parity/WORKFLOW.md). To restore the state after event 100, run `node scripts/flow.mjs --at 100`.
- [Acceptance results](parity/QA.md), [scenario matrix](parity/COVERAGE.md) and [product recheck](parity/QA-11.md). The reference is [MagicaVoxel 0.99.7.2](https://ephtracy.github.io/mv_main.html). Acceptance applies to specific actions and measurements. A full match in every configuration has not been established.

The [original prototype specifications](specs/README.md) are kept as a record of the previous stage.

Flag artwork comes from [flag-icons](https://github.com/lipis/flag-icons) under the [MIT license](scripts/licenses/flag-icons.txt).
