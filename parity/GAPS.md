# Initial differences from MagicaVoxel

**Historical report from before the fixes.** Go to the [new results](ITERATION.md). Of the groups listed below, GAP-11 remains in the queue. The viewer opens the new result by default. Choose "Before" to see the state described on this page.

**December 29, 2026 · Voxelbox `34731ab` · [MagicaVoxel 0.99.7.2 Win64](https://ephtracy.github.io/mv_main.html)**

[Compare actions](../out/Actions.html) · [Compare renders](../out/Comparison.html) · [VOX saves](measurements.zip) · [Tasks and handoffs](INDEX.md)

For everyday work there are both editing modes, layers, selection, transforms, materials, animation and a separate renderer. **Three data risks, nine groups of behavior differences and one group of palette commands remain before parity.** What matters first is that edits survive deletion and scene transfer between editors. In two cases the difference shows only at the next edit.

## What to keep in mind on version 34731ab

- In the MagicaVoxel profile, to delete a selection press **Delete** while the mask is visible. The action sequence **Esc → Delete** removes the mask and clears the whole active layer. If that has already happened, **Ctrl+Z** brings the voxels back. To clear the mask explicitly, **Ctrl+D** works in both editors.
- For scenes with linked objects, keep the source VOX separately from the export through Voxelbox. Check on a copy which object changes when repainting and keying a frame. Two scenes looking the same on opening does not guarantee the same link between models.
- If you need to double the **whole grid**, `x2` works in the tested examples. The `scale xyz 2` command scales the content and may hit the current bounds. These are different actions.
- To match the original extrusion, turn on **Brush settings → Include clicked layer**. To select separate areas of one color, press **N → By color**.

## First queue

The table gives the criteria for the next acceptance. All three tasks are open.

| ID | Check result | What must pass |
|---|---|---|
| [GAP-01](../out/Actions.html#Esc) · deletion | With the same selection of 84 out of 441 cells, after Esc and Delete the original keeps 357, Voxelbox 0. Undo restores the geometry everywhere, the mask only in the original | In the MagicaVoxel profile, Esc outside a gesture keeps the mask for the next command. Repeat with cancelling an active gesture, typing into a field and explicitly clearing the selection |
| [GAP-02](../out/Actions.html#Copies) · regular copies | In the source VOX, after Ctrl+C and Ctrl+V, editing one object repaints 441 voxels on it and 0 on the neighbor. After a round trip through Voxelbox it gives 441 and 441 | Independent shapes with common source geometry stay independent. A control with Ctrl+Shift+C keeps the link. Check in each editor after export |
| [GAP-03](../out/Actions.html#Keys) · animated references | Editing shared frame 1 in the original makes both instances empty. After opening and exporting through Voxelbox, one of them keeps 441 voxels | Keying changes all instances of a shared shape, both when creating animation and after exchange. Frame 0, different layers and the objects' own poses are preserved |

[Independent check of deletion, gestures and animation](QA-13.md) · [Control of a regular and a linked copy](QA-14.md)

## Next queue

| ID | Where behavior differs | What to check after the change |
|---|---|---|
| [GAP-04](../out/Actions.html#Drag) · selection | N selects 48 instead of 84 cells. When shifting five to the right, the source editor wraps 24 over the edge. Voxelbox refuses, and "Cycle" uses the selection bounds. Arrow keys also move the mask differently | Initial N mode, the connectivity toggle, wrapping across the full grid bounds along three axes, and undo |
| [GAP-05](../out/Actions.html#QOddRotZ) · transform pivot | Rotating a rectangular grid around Z changes 9×7×5 into 7×9×5 only in the original. On a cubic grid after cropping in Voxelbox, the world position of parts changes. Mirroring, diagonal and shear also differ | Size, axes, colors and world coordinates on even and odd grids, with and without a mask |
| [GAP-06](../out/Actions.html#QOddScale) · scale and repeat | With `scale xyz 2`, 240 and 30 voxels result respectively. With `repeat xy 2`, 120 and 30. With `xh` the grid matches, but 10 and 1 remain | Automatic model expansion within the allowed limits and downscaling without losing thin parts. Locks, the 256 limit and a single undo |
| [GAP-07](../out/Actions.html#QOddKeyU) · filling | U and `full` keep the previous colors on 30 cells in Voxelbox. MagicaVoxel changes the whole volume. Primitives in Voxelbox are added to the previous shape | Separate replacing from adding. Repeat on an empty and an occupied layer. Regular repainting with `fill` already matched |
| [GAP-08](../out/Actions.html#QEvenDilate) · filters | Surface dilation gives 178 and 95 cells. Erosion gives 0 and 1. Computing with 26 and with 6 neighbors respectively reproduces all the coordinates of these examples | Access to a compatible neighborhood, diagonal contacts, edges, masks, multiple iterations |
| [GAP-09](../out/Actions.html#QGroupGroundKey) · assemblies | G in the original keeps the relative heights of parts. Voxelbox puts each part on the floor. Setting X for a whole assembly may make parts coincide. After pasting there is a (+2,+2,0) shift, and rotation and mirroring show a shift by one | A single pivot, consistent rounding for mixed sizes, a separate paste in place. Check nested groups and poses on keys |
| [GAP-10](../out/Actions.html#QOverlapCutMarked) · boolean operations | With an explicitly marked cutter, the original subtracts from both bases, Voxelbox from one. Without a cutter, the original left three objects, Voxelbox created one. For intersection, size and color diverged | Several bases, a missing operand, choice of color priority, preservation of other objects, and undo |
| [GAP-11](../out/Actions.html#Record) · frame keying | After F5 → next frame → F5 → I, the original waits for another F5, while Voxelbox already changes the saved key | Define explicit keying and the behavior when moving away with unrecorded changes. After confirmation the resulting keys must match |
| [GAP-13](../out/Comparison.html#glazing256) · colored glass | On three glass blocks, the whole-frame difference is **8.39%** at 64 samples and **8.09%** at 256. The 5% tolerance is exceeded. The other seven pairs give 0.65% to 4.57% | Check the transfer of glass parameters, the passage of light through different thicknesses and secondary rays. Repeat all nine pairs with the same tolerance |

**GAP-12 · command compatibility.** The direct calls [`rgb 100 120 50`](../out/Actions.html#QOddColorSet) and [`pal_add r 20`](../out/Actions.html#QEvenColorShift) are missing from F1. In the original they change swatch No. 79 to #647832 and #ADCCFF respectively. The palette in Voxelbox can be changed manually. For the other `pal_add` channels a separate run is needed before approving the syntax.

## How to assess readiness

An independent agent started with a new model and an artist's action plan, without the previous matrix. It compared input, dialogs and saves using its own VOX parser. Then, based on the results of an additional series, it checked whether the difference between a regular copy and a reference is preserved. Both editors were actually run. The original ran in an isolated Wine/Xvfb, Voxelbox in separate Chromium profiles.

The second series produced **79 pairs**. Four control pairs without changes matched. Of the remaining 75, in 20 all compared fields matched, and differences were found in 55. Deliberately hard cases, repetitions of one operation on two grids and individual keyboard shortcuts are included. All 79 Voxelbox exports repeated byte for byte. [Methodology](REF-06.md) · [All rows](REF-06-results.md) · [Light measurements](REF-07.md).

This sample helps find errors. Its composition does not allow estimating a product readiness percentage. The 159 previously closed tasks describe individual release checks. The number 13 is the number of work groups after this audit. It has not yet been possible to check every combination of gestures, modifiers, imported projects, external shaders and GPU configurations. The limits of broader trials are given in the [matrix](COVERAGE.md).

Differences that may be useful in Voxelbox require a separate decision. For example, a standard four-step drag gives four rows, while the click-inclusive mode gives five, as in the [control cube](EXTRUSION-QA.md). The familiar Voxelbox controls and the MagicaVoxel profile behavior should be accepted separately. For link errors in files and silent geometry changes, a check is needed in any profile.

## Handoff to development

The proposed order is based on the impact on saved work. The three P1 tasks are accepted before changes to the profile, geometry and light. Below are the check points in the `34731ab` code. The editor code was not changed in this audit.

| Package | Contract owners | Where to start and how to check |
|---|---|---|
| GAP-01 and GAP-04 | UX → Editor → QA | [Key handling](../src/ui/shortcuts.ts) first handles an active placement and other modes. In the free state, Esc clears the selection, and Delete without a mask in the MagicaVoxel profile triggers clearing. Fix the order of cancelling a gesture, leaving a mode and changing the mask, check both layouts and Undo |
| GAP-02 and GAP-03 | Architect → IO and Scene → QA | Separate the identity of the editable shape, the instance and the stored geometry. In the [VOX graph](../src/io/vox-graph.ts), reading a static shape uses the model number. On writing, reuse of a shape node excludes shapes with keys. The [animation write](../src/scene/animation.ts) changes the key list of the selected nodes. Shared memory for identical blocks must not link independent edit histories. Repeat on each of the source files of QA-13 and QA-14, including VBOX and undo |
| GAP-05–08 | Architect → Model and Editor → QA | Currently the [session](../src/editor/session.ts) in a number of operations takes the bounds of occupied cells and checks that they fit into the previous grid. Refine the region computation before capturing a fragment. Changing size, pose and content must roll back in one action. For [filters](../src/editor/filters.ts), check the cost at 256³ and cancellation of computations |
| GAP-09 and GAP-10 | Architect → Scene → QA | Check the difference between shifting the common box and [aligning each part](../src/scene/objects.ts). In [boolean operations](../src/scene/boolean.ts), a single base is used for marked operands. Acceptance must include editing each base after the operation, groups, locks and links |
| GAP-11 and GAP-12 | UX → Scene and Commands → QA | Agree on the moment of keying and on change warnings. For the [console](../src/ui/console-catalog.ts), compare actual palette changes, the refusal message and undo, including an error inside a command sequence |
| GAP-13 | Architect → Graphics → QA | Reconcile parameter units in [materials](../src/model/materials.ts), ray travel through a medium in the [tracer](../src/render/shaders.ts) and [direct light attenuation](../src/render/light.ts). The working view and the geometry preparation path must not depend on sample accumulation |

The archived snapshots pin a specific version. When fixing, a new export must be obtained and compared with the saved result of the original. Overwriting an old control file would hide a behavior change.
