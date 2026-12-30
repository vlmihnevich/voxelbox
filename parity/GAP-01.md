# GAP-01 and GAP-04. Mask, Esc and moving across the edge

December 29, 2026. A fix based on the [independent QA-13 probe](QA-13.md). All behavior changes apply only in the MagicaVoxel profile. Accepted in Chromium after integration.

## Behavior

| Action | MagicaVoxel profile | Voxelbox profile |
|---|---|---|
| Esc with no active action | The mask stays, a hint about Ctrl + D appears at the bottom | The mask is cleared, as before |
| Esc during a gesture, placement or typing in a field | Only that action is canceled | Unchanged |
| Esc after the first corner of a box | The corner is canceled, the previous mask returns | The corner and the mask are cleared |
| Delete after the first corner of a box or while pasting | The layer is not cleared | Unchanged |
| Delete without a mask | Clears the layer, as in the original | Deletes nothing |
| Undo and Redo | Restore the voxels and the mask that existed before or after the edit | The mask is cleared, except on repaint |
| N | "By color" first. An explicit choice of connectivity is remembered | "Connected" |
| Ctrl + drag | Cells wrap across the edge of the whole grid in X, Y and Z, the mask follows them | Moving past the edge is rejected |

## Design

- The [history](../src/editor/history.ts) remembers the layer and the mask before an edit. Before Undo the current mask is remembered, and Redo restores it. The mask is restored only if the same visible layer is active. Mask memory counts toward the overall history limit.
- Mask restoration is set for the current project's history. The [key handler](../src/ui/shortcuts.ts) updates the mode when the profile changes.
- A cyclic fragment is marked with the `cyclic` field. The `wrapPlacement` function in [region.ts](../src/editor/region.ts) computes the resulting cells both for the preview and for writing. The coordinate hint shows the original offset.
- A marquee cut by the grid edge continues as a mask of occupied cells. Empty cells of the marquee are not included in it.
- Without a mask, Ctrl + drag cyclically shifts all selected layers in one edit. QA-13 did not compare this case with the original.

## Checks

`node --import ./scripts/ts-register.mjs --test test/magic-selection.test.js`

On the QA-13 model the result was 84 selected, 357 remaining and 441 after Undo together with the mask. With a +5 shift, 24 cells wrap across the edge, and the X values of color 53 are 0, 1, 8–11, 15. Axes, negative shifts and full periods were verified against an independent calculation. The keys were checked through the real handler with a substituted page environment.

[Three browser scenarios](../test/browser/magic-selection.test.js) check selection by color, undo, wrapping across the edge and the buttons of both profiles. The test of the first edit of a held frame confirms that the mask returns. Undoing a grid expansion via F1 restores the original mask size in all dimensions.

## Additional observations

1. The first edit of a held frame now restores the mask on undo. Acceptance is given [in the copy check](GAP-02.md).
2. **Arrow keys are unchanged.** There is one observation: four presses to the right did not move the voxels in the original. What exactly they do has not been established.
3. **Fill after N.** Choosing "By color" also switches the fill region to "Entire color", because the `b_region` parameter is shared. This was already the case with manual selection, and now it happens after the first N.
4. Button tooltips and the selection help take the active profile into account.
