# MODEL-03 · Pattern and crop on the scene

In "Model" mode, press **J** and choose "Pattern" or "Bounds". There is also a button next to the model dimensions for entering "Bounds". From the keyboard, after J press Tab, choose the mode with the arrows and Tab to the X, Y and Z fields.

The solution relies on the [official MagicaVoxel changelog](https://ephtracy.github.io/mv_main.html). Version 0.99.5.1 describes two grab points of the Live Crop arrow, 0.99.6.2 describes mirroring, intervals and cropping of repeats in Wrap. The anchoring formulas and the design of the Voxelbox panel are described below. Comparison with the running original application remains open.

| Action | Result |
|---|---|
| Drag the **lettered tip** | The whole box moves along the axis, keeping its size. The numbers in the "Start" row set the coordinates of the lower corner. |
| Drag the **shaft** | The size along the axis changes. The top row of XYZ fields sets it in voxels from 1 to 256. |
| Hold **Shift** while grabbing the shaft | Both faces travel the same distance in opposite directions. A move by one cell changes the size by two. The "Both ways" checkbox keeps the symmetric mode for later changes. |
| Drag with the right button, even on the arrow itself | The camera rotates. Shift with the right button pans the view, the wheel changes the zoom. When an axis points into the camera, it is easier to enter an exact number. |
| Press **Ctrl+Z** or **Ctrl+Y** | Undo and redo inside the draft restore size, start, intervals, mirror axes and symmetry. Losing pointer capture returns the state before the current gesture. |
| Press **Enter** or **Esc** | Enter applies the series of edits as one command. Esc, changing frame or object cancel the draft. Without a change of voxels or bounds, no step is added to the project history. |

## Pattern

The source is the mask or the contents of the available active layer. "Repeat" still sets the number of full copies. In "Pattern", set the final size. The last fragment is cut off where the box ends. A size smaller than the source cuts out part of the shape. Moving the box changes which part of the pattern is inside it. To move the drawing itself there is "Move".

- "Interval" sets an empty gap from 0 to 255 cells separately for X, Y and Z. The "Mirror" buttons independently flip every second copy along the chosen axes. The source copy keeps its orientation when expanding both ways.
- For example, select three adjacent voxels with indices 10, 20 and 30. Enable mirror X, set the X interval to 1, size X to 10 and "Both ways". If there is enough room at the edges, you get **30 20 10 · 10 20 30 · 30 20**. The dots denote gaps. The last copy contains two voxels.
- On applying, the original selected cells are replaced with the result. Outside the source, gaps and empty places of the pattern leave the layer contents alone. Occupied cells of a copy may cover other cells of the same layer. Undo restores their indices. A box going outside the model volume and a completely empty result block applying.

## Bounds

Cropping changes **all layers**. The shaft moves the positive face. To crop from the other side, change the size and move the start. A negative start coordinate adds empty space before the model. With the size kept, shifting the start by +2 along X turns the old coordinate 11 into the new 9.

While the draft is open, visible voxels outside the box disappear and return on expansion, in the original camera coordinates. The new origin applies after confirmation. If there are voxels of open layers beyond the boundary, a dialog lists the first four affected layers and the number of the others. "Cancel" in the dialog returns to editing the box.

A hidden layer keeps all voxels, even if it is not visible in the composite. If the box cuts off at least one of them, "Done" is unavailable. For a filled locked layer, any shift of the start is also forbidden. Reducing empty margins without a shift is allowed.

## Implementation and checking

The [computation](../src/editor/wrap-crop.ts) maps output coordinates to source cells for each axis. The repeat number is obtained by rounding down relative to the start of the source, including when moving in the negative direction. The [draft](../src/editor/manipulation.ts) recalculates the pattern from the source fragment. For cropping, a separate copy of the visible composite is used. Only the 8³ blocks whose slice boundary changed are updated. The source layers are changed by a single [resize command](../src/editor/layers.ts). [Pointer capture](../src/ui/manipulation.ts), [arrow zones and fields](../src/ui/wrap-crop.ts), [layout](../src/ui/wrap-crop.css).

- [Node](../test/wrap-crop.test.js) checked period signs, independent mirror axes, a dense fragment, repeat protection, hidden and locked layers, changing the start without changing the size and 18 box positions on intersecting layers. In a set with the editor, rotation and architecture, 28 checks passed.
- [Chromium](../test/browser/wrap-crop.test.js) checked moving and symmetric cropping with the mouse, pattern setup by mask, refusing a crop, the right button, Esc, frame change, indices of both layers after reading VBOX and reachability of elements at 320×640. A joint run with the former gestures, rotation and timeline passed 29 checks. Frames of 390×844, 1280×720 and 1440×900 were also reviewed. A physical phone was not checked.
- On "Beacon" in Chromium with software WebGL 2 at 1440×900, 40 mouse movements each were recorded. The median and p95 from capturing the event to its bubbling to the window when decreasing Z were 0.1 and 0.2 ms. On hover and camera rotation the median was below the 0.1 ms timer resolution, p95 was 0.1 ms. This is synchronous handling time, the next WebGL frame and input latency are not covered by the measurement.

```sh
node --test test/editor.test.js test/manipulation.test.js test/rotation.test.js test/wrap-crop.test.js test/editor-architecture.test.js
node --test --test-concurrency=1 test/browser/wrap-crop.test.js test/browser/rotation.test.js test/browser/manipulation.test.js test/browser/editing.test.js test/browser/qa-gestures.test.js test/browser/timeline.test.js
```
