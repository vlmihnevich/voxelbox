# Handbook and contextual help

[Table of contents](http://127.0.0.1:4187/docs) · [Short recording in two themes](../out/guide/index.html) · [Render lessons](http://127.0.0.1:4187/docs/recipes) · [Offline version](../out/Voxelbox.html#/docs)

## Try it on the "Face" brush

1. In the editor, choose **View → What’s this?** and click the **Face** brush. The other way is to hover over the brush and press **Shift + F1**. Keyboard focus also works on an active field. **F1** without a modifier opens the console.
2. In the [article](http://127.0.0.1:4187/docs/extrude?section=part-1&control=face) the command name is highlighted. Click the key next to the name. A bindings window opens with the chosen action. In the Voxelbox profile the default binding is G, in MagicaVoxel it is F.
3. The **Back to lesson** button returns to the same place. If you rebind the key, the new value appears in the article and in search. In the [table of standard shortcuts](http://127.0.0.1:4187/docs/shortcuts) you can check the default profiles separately.
4. Click the [underlined name](../out/GuideKeys.png) to find the tool on the canvas. To search by command name, menu path or shortcut, use **Ctrl + K** or **⌘ K** in the handbook.

The same way you can find [saturation](../out/GuideStep.png) and the [export command](../out/GuideMenu.png). A link to an item opens the menu and puts the pointer on the right row. To save, export or delete, the user presses the command themselves. If a field depends on another setting, the hint explains how to open it. For example, [width](http://127.0.0.1:4187/docs/render?section=part-2&control=rt-width) is available when a frame size is set.

## Two ways to take a lesson

Click **Open with settings** if you need the result for experiments. **Start walkthrough** opens a fresh example and points to the live interface elements. The hint arrows page through the steps. Ctrl + Enter goes forward, Ctrl + Shift + Enter goes back. On a Mac ⌘ works. **Back to lesson** returns to the current field in the text. Esc closes the hint.

Switching between help and the current project keeps the document and undo history. Replacing the scene with a training example goes through the standard check for unsaved changes. Some fields have availability conditions. For example, the button for working with selected voxels requires a selection. In that case the link shows the required action. On a phone the parameters may be in another tab.

## Filming in the editor

[Choosing aspect ratios and duration](http://127.0.0.1:4187/docs/video) lets you see one scene in different frames and open it with the chosen frame rate. In render mode, click the [current resolution](../out/Formats.png). In a compact window use **Frame → Image → Formats**. For recording there is a **Video** button next to PNG and **Export → Video and animation…** outside render mode.

| Lesson | Scene and technique | Final file |
| --- | --- | --- |
| [Monochrome shipyard](http://127.0.0.1:4187/docs/recipes/monochrome) | [Orbital shipyard](../out/tutorials/monochrome.vbox), 48° from −112° to −64° | [5 s · 1080 × 1080](../out/tutorials/monochrome.mp4) |
| [Tower by the waterfall](http://127.0.0.1:4187/docs/recipes/waterfall) | [Waterfall tower](../out/tutorials/waterfall.vbox), reverse move from −82° to −110° | [5 s · 1080 × 1920](../out/tutorials/waterfall.mp4) |
| [Smooth orbit](http://127.0.0.1:4187/docs/recipes/orbit) | The bay, 360°, object keys during the orbit | [8 s · 1920 × 1080](../out/tutorials/orbit.mp4) |
| [Passing express trains](http://127.0.0.1:4187/docs/recipes/trains) | Neon meridian, static camera, two trains | [10 s · 1440 × 1080](../out/tutorials/trains.mp4) |
| [Under the bridge arch](http://127.0.0.1:4187/docs/recipes/viaduct) | Cloud citadel, low angle and a wide 2:1 frame | [6 s · 2048 × 1024](../out/tutorials/viaduct.webm) |
| [Airship over the city](http://127.0.0.1:4187/docs/recipes/airship) | Neon meridian, camera and airship move at the same time | [10 s · 1080 × 1350](../out/tutorials/airship.mp4) |

All six clips were recorded in the editor at 24 frames/s without sound. The trains were shot in the raster view. The other five use path tracing, 24 samples per pixel and a 90° shutter. [The catalog](../out/tutorials/index.html) has MP4, WebM and VBOX for each example. Downscaled copies are prepared for playback in articles. VBOX stores the camera and processing. Duration, angle and direction belong to the export session. The button in the article lets you reproduce them in one step.

The [other lessons](../out/RenderLessons.png) cover light, shadows, depth of field, the alpha channel, panorama, form evaluation and dealing with noise. On seven comparisons a slider opens two versions of one frame. In the [panorama](http://127.0.0.1:4187/docs/recipes/panorama), the mouse, finger or arrow keys turn the view. The **Unwrapped** button shows the source spherical image.

MP4 (H.264) and WebM (VP9) depend on local WebCodecs encoders. The editor checks support for the chosen parameters before starting. If a format is unavailable, choose another one or PNG in ZIP. Transparency needs PNG. Long videos require memory for the encoded file. For a large series of frames, supported browsers offer streaming ZIP writing to disk.

## Design references

In [Adobe Photoshop Discover](https://helpx.adobe.com/uk/photoshop/desktop/get-started/learn-the-basics/access-discover-panel.html), search ties together tool materials, practice and help. In the [instructions for creating a Photoshop tutorial](https://helpx.adobe.com/tutorial-builder/user-guide/photoshop-tutorial-builder/-ps--create-a-tutorial.html), the author specifies a particular panel, tool or menu command for each step. The [Blender manual](https://docs.blender.org/manual/en/latest/getting_started/help.html) offers a reverse jump from the element under the pointer. In Voxelbox the jumps work locally and respect the current key profile.

## Language and interface screenshots

The flag in the editor toolbar and handbook header shows the selected language. Open the [render article](https://vlmihnevich.github.io/voxelbox/#/docs/render) and choose a different language. The illustration, commands, search and hints follow your choice. The gesture and key-binding videos have English and Russian recordings. Other languages use the English clips with translated instructions.

When changing a source article, update the [dictionaries](../src/ui/i18n/) and check the whole paragraph. A link, bold emphasis and code split a sentence into fragments. Read the sentence together with the button label and the assigned key. Console commands, codecs, size order and file paths keep their original spelling.

To recapture the editor in a chosen language, run `npm run capture:manual -- --locale=de`. `en`, `es`, `fr`, `zh-CN` and `ko` work the same way. Without the parameter, the command updates the Russian images and page snapshots in `out/`. In each locale the snapshots show the gallery, camera settings, initial scene, palette, selection, render and materials. Clean scene images are shared.

## Maintenance and checks

- [Article sources](../docs/ru) are checked at build time. An internal link looks like `[Camera](camera.md)`, a link to a real element like `[Face](#ui-face)`. Special links work in the built handbook. Raw HTML, external addresses and arbitrary commands from a user file are not allowed. Menu and key identifiers are taken from the editor catalog.
- [React Router](../src/ui/manual/index.tsx) serves `/docs`, `/docs/:slug`, `/docs/recipes`, `/docs/recipes/:slug` and `/docs/videos`. GitHub Pages and the offline editor put these routes after `#`. You can read a chapter without starting WebGL. Returning to an open editor preserves the scene and undo history.
- [Sequences](../src/ui/manual/workshops.ts) contain only target identifiers. [Interface navigation](../src/ui/coach/targets.ts) opens the needed panel. The [pointer](../src/ui/coach/indicator.ts) tracks sizes and scrolling. Choosing a link via URL only opens the article.
- `npm run test:guides` checks 27 sequences, all targets of interface links and jumps to bindings in both profiles. Some elements appear only in the corresponding mode. `npm run test:offline` checks links, seven languages, playback and recording from a file without a server.
- `npm run capture:stills`, `npm run capture:movies`, `npm run gallery:movies` and `npm run capture:manual` refresh the stills, clips and screenshots. For the walkthroughs, run `npm run capture:gesture -- --ru` and `npm run capture:guide -- --ru` first. Repeat both commands without `-- --ru` to generate the English versions for the public galleries. The captures need hardware-accelerated Chromium, FFmpeg, ffprobe, cwebp and the Playwright video encoder. Playwright omits the system cursor, so the recordings draw a pointer at the actual mouse coordinates.
