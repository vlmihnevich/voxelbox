# Timeline

Opened with the film strip button in the header or the "Timeline" item in the "File" menu. The contextual keyframe editor is available through the ellipsis and the right button on the timeline. The sliders next to the frame number open range settings and frame transfer. On a narrow screen some buttons are in these menus.

## Channels

On an in-between frame of an animated object a hint appears. The first stroke with a changed result creates its own shape key. Before the first write the geometry shares memory with the previous shape. Undo restores both parts of the operation, including the absence of the key. A zero gesture, a cancelled stroke, a palette change and material selection do not create a key. For a local loop the hint warns about a possible period change. Changing the frame closes an unfinished transformation.

The amber diamond is position and rotation, the turquoise square is the model. **K** and the "Keyframe" button record geometry in the model and position in the world. In the keyframe editor the channel to record can be chosen explicitly. A model key creates an independently editable snapshot of the layers. A position key uses the object's local space. Before the first key the base state applies. Between keys the previous model is kept, and for position keys coordinate interpolation with rounding to cells can be enabled. Rotations switch at the keys themselves. Autokey applies to object movements.

- Drag the slider or type the current frame as a number. Comma and period go to the previous and next frame. Ctrl/⌘ with these keys goes to the nearest key, adding Shift, to the first or last. With the timeline open, **F5** records and **F6** deletes the key of the current frame.
- A click on a marker selects the frame, Shift selects a range. Ctrl/⌘ changes the set of selected frames. Drag a marker to move it, hold Ctrl/⌘ or Ctrl/⌘+Shift to copy. Esc cancels the move. If one of the keys would land in an occupied channel cell, the whole operation is rejected.
- "All" shows the keys of the whole scene. "Selection" limits display and group changes to the selected objects. The channel filter allows changing position separately from geometry. Through the ellipsis you can select all keys, invert, deselect, shift by a number of frames, copy, reverse and delete.
- Drag the edges of the bar to change the playback range. To extend it, show the whole timeline or enter numbers in settings. Project time is from 0 to 360 inclusive, the rate from 1 to 120 frames/s. **Shift+Space** starts or pauses preview. The display rate depends on the scene and device. Export processes frames separately.
- Changes to keys and range parameters are reversible with history commands. Current time, playback, timeline zoom and marker selection do not add steps.

## Exchange

- In World, select static objects of one level with a common parent. In the timeline settings press "Objects to animation". The order follows the selection. Specify the start frame, the step and whether to keep original positions. The operation replaces the selected objects with one model with keys. Locked and hidden objects and nested sequences are rejected.
- "Keys to objects" creates static objects at the moments of geometry and position keys, including the initial zero frame. Reuse of a model stays linked. No additional objects are created between keys. Undo restores the whole animation.
- "File" → "Animation frames…" opens a set of single static VOX or VBOX files, or one sheet or several PNG, JPEG and WebP images. Images are sorted by name with numeric comparison. A single sheet is read by rows, left to right and top to bottom. An alpha channel threshold, vertical sprite position and reverse order are available. Image frame size is up to 256×256, the input sprites must match after scaling. One set holds up to 256 sprites or 361 models.
- Import creates a new project. If the frames together exceed 255 colors and materials, the editor warns that shades will be merged. On cancel the current project stays open. Camera, render settings and notes are taken from the first frame.
- "Export animation" passes the range chosen in settings to the export module. The buttons on the timeline and in settings open the same dialog.

## Checks

For shooting, choose the clean working view or path tracing. The source can be project keys or an orbit of up to 3600 frames. Scene motion can be played while the camera rotates at the same time. For a full turn the initial viewpoint is not duplicated at the end. A partial arc with several frames includes both ends. The amount of blur for a traced orbit is set by a shutter angle from 0 to 360°. In browsers with file writing to disk, the ZIP can be output frame by frame.

The [Bay](../out/Harbor.vbox) example contains 192 frames at 24 frames per second. Open it and press **8** to restore the saved close-up. The [orbit](../out/Harbor.mp4) was created from 192 PNGs of 960 × 960 with 64 samples and a 90° shutter. The [capture.mjs](../scripts/capture.mjs) script reproduces the actions through editor elements. H.264 compression was done separately.

`node --test test/timeline-ops.test.js` covers cyclic packing and unpacking with undo, rejection of invalid sets and a shared palette on index conflicts. `node --test test/browser/timeline.test.js` covers independence of frame contents, shifting, copying, reversing and preservation of original keys on conflict, local and global display, pause, range, sprite and model import, the export dialog and interface sizes. The reference for gestures and shortcuts was checked against the configuration files of the 0.99.7.2 distribution. There is no separate playback time for different objects. All objects show the same project frame.

The settings contain two independent local loops for selected objects. "Position and rotation" repeats transform keys, "Model" repeats geometry keys. The loop bounds are the outermost keys of the channel, inclusive. For channels without keys and for locked objects the toggles are unavailable. Objects with different settings show a mixed state. Whole scene playback uses the common range and a separate repeat option. A local loop can be removed with undo without changing the global repeat.
