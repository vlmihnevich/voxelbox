# MODEL-02 · Rotating a layer and a selection

In "Model" mode press **J** and choose **"Angle, °"**. From the keyboard, after J press Tab and ↓. The next Tab moves focus to the X field. Without a selection, the contents of the active layer are rotated. With a selection, the occupied cells inside it are rotated. The center of the gesture is in the middle of the original box.

| Where to click with the left button | What happens |
|---|---|
| Outer mint ring | Rotation in the screen plane. In the top view, moving from the right mark to the top one gives +90° around Z. |
| Colored X, Y or Z arc | Rotation around the shown model axis. In a view along the axis the arc becomes a circle. Edge-on it looks like segments with a gap at the center. |
| Free space inside the ring | Trackball. Drag the center to the right edge to turn the part facing you 90° to the right. Past the edge the point slides along the equator. |
| Letter X, Y or Z | Dragging right or up increases the corresponding numeric value. One pixel gives one degree. |

**Shift** sets a 5° step, **Shift+Alt** 15°. Snapping applies to the gesture angle. In a tilted view the fields may get fractional numbers. On hover the action name appears under the fields, and when moving along a ring, arc or sphere, the angle. RMB rotates the camera even over the gizmo. Shift+RMB pans the view, the wheel zooms.

**Ctrl+Z** and **Ctrl+Y** work in the draft. Losing pointer capture cancels the current drag. Esc and changing the frame or object close the draft. Enter applies the whole series as one command. A red ring and a disabled "Done" report an impossible rotation. Going out of bounds is checked against the occupied cells.

## How voxels are recalculated

The [gestures](../src/ui/rotation.ts) use the camera orientation and the angles at the moment of pressing. The quaternion of the new rotation is multiplied on the left of the original orientation. The [fields](../src/ui/manipulation.ts) show up to two decimal places. The draft keeps higher precision. Near the poles, one orientation may be described by different angle triples.

The [draft](../src/editor/manipulation.ts) stores the source fragment and a separate volume for display. The palette and materials are taken from the document. The [recalculation](../src/editor/rotation.ts) combines X, then Y, then Z into the matrix Rz Ry Rx. For each target cell center the inverse matrix gives one point in the source fragment. The index is taken from the cell containing it. For quarter-turn rotations an integer permutation of coordinates is enough. A dense index array for other angles is created once as needed, up to 16 MiB at 256³.

With an arbitrary orientation a thin detail may disappear or occupy several cells. A change in size parity shifts the center by up to half a cell along an axis. An empty result and a box projection over 256 on an axis are rejected. Existing voxels at the destination may be replaced. Undo restores their indices.

## Verification, December 28, 2026

- [Node](../test/rotation.test.js) checked all 64 combinations of quarter-turn rotations, single-axis values and every cell of a composite orientation against an independent calculation via quaternion. Rotations near the poles, a mask with overlap, materials, rejection at the boundary and preservation for repeat were checked.
- [Chromium](../test/browser/rotation.test.js) checked keyboard input, the ring and trackball, recovery on capture loss, the sequence Z +90° and X +60°, RMB, Esc, frame change and history. In the saved VBOX the coordinates and indices of two layers were verified.
- On "Lighthouse" the windows 1440×900, 1280×720, 390×844 and 320×640 were reviewed. In the narrow scene the camera buttons are arranged in two columns. Gestures were not checked on a physical tablet. Comparison with the running original program remains open.
- In Chromium with software WebGL 2 at 1440×900, 40 `pointermove` events per action were measured. Median and p95 for hovering across the ring diameter were 0.1 and 1.0 ms, for moving the trackball from the center 35 pixels right and 22 up 0.3 and 0.4 ms, for rotating the camera with RMB less than 0.1 and 0.1 ms. The measurement from capture to event bubbling at the window includes the synchronous handlers. It does not include the next WebGL frame or physical input latency.

The checks passed as part of 11 Node tests and 13 Chromium tests. For screenshots, run `npm run dev` in a neighboring terminal.

```sh
node --test test/manipulation.test.js test/rotation.test.js test/editor-architecture.test.js
node --test --test-concurrency=1 test/browser/rotation.test.js test/browser/manipulation.test.js test/browser/timeline.test.js
npm run inspect -- 1440x900 '#manipulate' key-Tab key-ArrowDown capture-rotation-desktop 1280x720 capture-rotation-small 390x844 capture-rotation-mobile 320x640 capture-rotation-mini
```
