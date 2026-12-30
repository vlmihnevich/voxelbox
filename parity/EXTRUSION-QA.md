# QA-07 · Face extrusion

[Two view angles and return to zero](../out/gestures/index.html) · [Current frame](../out/gestures/Extrusion.png) · [256³ performance](FACE-PERF.md)

## Final check

Ten scenarios passed in Chromium, including six orientations, both projections, roll, return to zero, deletion, mask, obstacle and an example gesture from a real project. The arrow shows the direction before pressing. The outline is visible even on a surface of the same color. Almost along the normal, a vertical gesture is used. The numbers show the world direction in model coordinates and the change in cell count. Deletion has a negative volume. A color change counts the voxels actually repainted.

For a 6³ control cube in MagicaVoxel, F + T and a 4-cell drag added 5 rows. The result was 396 voxels. In Voxelbox by default four steps add four rows, 360 in total. Turning on "Brush settings → Include clicked layer" gives 396. This is a deliberate difference in the default setting. Without the extra row, returning to zero changes neither geometry nor history.

[Screen coordinates](../src/view/projected-motion.ts) for faces and the world manipulator use a shared perspective computation. The [face checks](../test/face-drag.test.js) have more than 4,900 back-projections in six directions, and the [move checks](../test/world-drag.test.js) another 1,152 exact results at various rolls, angles and depths. The mouse was checked in the browser, touch in emulation.

## How to reproduce on the lighthouse

1. Open the starting project at a window size of 1280 × 720. Leave the camera and the "Light and gallery" layer as they are.
2. Click "Face" or press G. Grab the right end face of the red flag on the lighthouse. For the lower cell of the end face, the surface center in model coordinates is (31, 40.5, 64.5).
3. Drag right and slightly down along the flag, in the on-screen +X direction. While holding the button, wait for the values X +4, Y 0, Z 0 and release.
4. Save the project. The two rows of the flag must grow by four cells each. The new voxels have X from 31 to 34, Y 40, Z 64 or 65 and color 25. One undo step returns the original flag.

Before the fix, moving 20.13 pixels right and 7.32 down in the original layout gave only two cells with X 31. The file had 40,131 voxels instead of the expected 40,137. The canvas showed a size of 1 × 1 × 2.

## Control model

The [Playwright scenarios](../test/browser/extrusion.test.js) are run from the project root with `node --test test/browser/extrusion.test.js`. An isolated Chromium loads the project through the regular file open field. The initial model is a cube of 216 voxels with coordinates from 13 to 18 inclusive on each axis. The cube material has index 1, the brush 37. For perspective, camera tilt, roll and a 74° field of view are set. Each pair of mouse points is obtained by projecting two points of the model with a known offset. Control coordinates and colors are computed from the bounds of the expected rectangular block.

Before the fix, on the +X face with a tilted camera in orthographic projection, the results were as follows.

| Movement from point (19, 15.25, 16.5) | On canvas | Voxels in the saved file | Expected |
| --- | --- | ---: | ---: |
| Right and down by 4 along X | Size 1 × 6 × 6 | 252 | 360 |
| Left and up by −4 along X, "Add" tool | Size 2 × 6 × 6 | 288 | 216 |

The view strictly from below also revealed an extra layer. When moving up by four cells, the canvas showed a size of 6 × 6 × 5.

## Results of the first BR-04 and BR-05 integration

On December 29, 2026, 9 of 9 scenarios passed in Chromium with WebGL via SwiftShader. The run took 35 seconds. Events 585, 590, 591, 593 and 594 are recorded in the [ledger](INDEX.md). Visible values during movement and coordinates with colors from the downloaded `.vbox` files were checked.

| Scenario | Readings and result |
| --- | --- |
| Orthographic, faces +X, −Y and +Z | +4, −4 or +4 on the chosen axis, zeros on the others. 144 voxels added each time, total 360. One undo step returns 216. |
| Perspective, faces −X, +Y and −Z | −4, +4 or −4 on the chosen axis. When moving right along −X the sign is negative. The total on each face is 360. |
| Movement across the axis, inward when adding or back to the start | All readings are zero. There is no undo step, the file stays clean. Esc during extrusion keeps the original 216 cells. The next click adds the set three layers. |
| Erasing from face −Y | Zero when moving outward. Nine cells inward shows Y +6 and −216 vox. Returning to four cells gives Y +4 and −144 vox. 72 remained in the file. |
| Strictly from below | Up by four cells gives Z −4 and +144 vox. Down by three cells when erasing gives Z +3 and −108 vox. |
| Model edge | Seven layers requested, two fit before the edge. Z +2 and +72 vox shown, 288 saved. |
| Obstacle on another layer | Seven layers requested, two fit before the wall. X +2 and +72 vox shown, all cells of the locked layer preserved. |
| Brush selection | Returning to the start keeps the previous mask of 36 cells. After deletion only the previously selected top face disappeared. |
| Lighthouse flag | During the gesture X +4, Y 0, Z 0 and +8 vox. On return, four zeros. After extruding again and releasing, the readings disappear. 40,137 voxels in the project. All seven layers were checked, only the eight specified cells changed. |

The results refer to the working view of the first integration on a computer, before the panel layout was replaced. A mouse was used for the gesture.
