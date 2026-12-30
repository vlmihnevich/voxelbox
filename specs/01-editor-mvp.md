# Single-model editor

## Document and observable state

- **M1. Grid.** A new document starts with an empty 32 × 32 × 32 volume. When creating, the user can choose three integer sizes from 1 to 256 inclusive. The origin is (0, 0, 0), Z points up. Valid coordinates on each axis run from zero to size minus one.
- **M2. Color.** A cell is empty or contains one palette index from 1 to 255. The artist selects the active cell, sets its RGB color and sees the result on all voxels with this index. Two cells of the same shade keep different indices.
- **M3. Feedback.** The working bounds, floor, current tool, active color and unsaved-changes indicator are visible. Before a stroke, the target cell or area is highlighted. Changing the camera, tool or active color does not by itself change the document.

## Actions

| ID | Action | Rule |
|---|---|---|
| E1 | Add | A click on the floor places a voxel at Z = 0. A click on an occupied face places a voxel in the neighboring cell along the outward normal, if it is free and inside the grid. |
| E2 | Erase or recolor | The nearest visible voxel under the cursor changes. Erasing frees the cell, painting keeps the geometry. A click into empty space leaves the document as it was. |
| E3 | Pick a color | The eyedropper makes the index of the chosen voxel active. With matching RGB values, the exact index is chosen. |
| E4 | Draw a box | The user sets two opposite corners in 3D with the ability to change depth. Before confirmation, the outline and dimensions are visible. Adding fills empty cells, erasing clears the area, painting changes only occupied ones. |
| E5 | Select a fragment | A volumetric selection by two corners includes both bounds and voxels behind the visible surface. You can clear the selection, delete the contents, copy or cut it. |
| E6 | Paste and move | Before confirmation, the new position and bounds of the fragment are visible. Occupied cells of the fragment replace occupied cells of the target. Empty cells of the fragment keep the target contents. An occupied cell going outside the grid blocks confirmation. For an overlapping move, the result is computed from the original fragment. |
| E7 | Look around | Orbiting the model, panning, zooming, fitting the whole model, switching between perspective and orthographic, front, side and top views. Navigation is available while a tool is selected. |
| E8 | Undo and redo | One continuous stroke, one confirmed box, move, paste or color edit is one history step each. Undo restores overwritten values. A new edit after undo clears the redo branch. |
| E9 | Manage the document | New, open, save, save as. When replacing a document with changes, saving, discarding the changes and canceling the transition are available. A write error leaves the document open with the unsaved-changes indicator. |

## Readiness check

1. **First voxel.** Create an empty 8 × 6 × 4 volume. Place a voxel on the floor, a second one above it, recolor the top one and erase the bottom one. Check the result from the side and from above. An action outside the volume creates no cell and no history step.
2. **Selection through depth.** Create a 2 × 3 × 4 box. Select and delete its back half. Orbiting shows the remaining geometry, undo restores the previously hidden voxels and their colors.
3. **Overlapping move.** Place red, blue and green voxels in a row. Select the first two and shift them one cell to the right. The expected row is empty, red, blue. One undo returns the original three colors.
4. **Shared palette.** Assign the same RGB to two indices, paint different parts with them. Change one index. Only its part changes. After saving and opening, the eyedropper distinguishes both indices.
5. **History and writing.** Save the model, make a stroke, undo it. The document is marked as saved again. Redo returns the edit and the unsaved-changes indicator. Canceling the save dialog leaves this model open.
6. **End-to-end acceptance.** Build the lantern from the README scenario, save, close, open again and check in MagicaVoxel by the criteria of the file contract.
