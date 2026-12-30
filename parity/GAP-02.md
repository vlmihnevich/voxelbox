# GAP-02 and GAP-03. Copies and animated references

December 29, 2026. The files from [QA-14](QA-14.md) and [QA-13](QA-13.md) in the [measurement archive](measurements.zip) were checked. The control files remained unchanged.

## What changed

In VOX, an nTRN placement sets the layer and pose. A reference to one nSHP joins editing of the shape and its keys. Two different nSHP nodes may read one XYZI record, in which case each shape gets its own editable model with shared memory blocks. Within one track, several keys may repeat one model. The first edit of such a key separates its geometry from the other frames at once for all placements.

VBOX keeps the previous format. A shared track is determined by the base model, the model identifiers on each key, the frame numbers and the loop flag. An old VBOX scene can link only separate models of different tracks. When exporting such a partial link, Voxelbox writes the service attribute `_vb_shared`. Reading of this extension in third-party editors was not checked. For the regular copies and references in the table below, the standard VOX graph is enough.

Adding, moving, copying, deleting and looping shape keys act on all of its placements. The first edit between keys creates one shared key and is undone together with it. Pose edits stay with the specific placement. Repeating F5 on an existing key still keeps history without an additional command. The separate task GAP-11 about the moment of recording remains open.

## Observations after the edit

Each row was checked in a separate Chromium profile with the MagicaVoxel layout. The input and full scene exports before the edit, after it and after Undo and Redo are read by an [independent parser](../test/reference/observed.mjs). It goes from nTRN through nSHP to XYZI. Comparison with the source and with the reference after the edit takes into account links, layers, frame numbers, coordinates and indices of all cells. The object on layer 1 is selected for editing, numbers are given in the order of layers 1 / 0.

| File in the archive | Action | Voxelbox export | MagicaVoxel reference |
|---|---|---|---|
| QA-14/cp14.vox | I, index 79 | Two shapes. Color 79 took 441 / 0 cells | cpdirect.vox |
| QA-14/rf14.vox | I, index 79 | One shape. Color 79 took 441 / 441 cells | rfdirect.vox |
| QA-13/layer.vox | F5 → dot → F5 → I → F5 | One shape. Frame 0 is three-colored in both, on frame 1 color 79 took 441 / 441 cells | rframe.vox |
| QA-13/rframe.vox | dot → Delete → F5 | One shape. Frame 0 contains 441 / 441 original cells, frame 1 is empty in both | oe3.vox |

[Scene tests](../test/shape-links.test.js) additionally open the new VOX and VBOX for the next edit. Checked: separate poses, stroke undo, loop, pasting a reference after creating a key, unlinking and redo. In the case of 32 independent 256³ shapes with 4096 sparse blocks each, import and hand-off to export use one copy of the XYZI data. After a point write, one object changes. For VBOX, the volume limit on all separately saved layers still applies.

## Control of source files and recovery

In the first implementation, repeated keys were separated already at read time. So the 15 examples from the 0.99.7.2 distribution gave 56 models instead of 44. The whole difference came from `anim/Gomez.vox`. One shape in it uses 12 XYZI records on 24 keys. The second half of the animation repeats the first in reverse order. Now ordinary opening and the VOX → VBOX → VOX exchange keep all 24 keys and the original 12 models. Probing each frame separately gave 13 models after changing one cell. The paired frame stayed intact. Undo and Redo returned the corresponding exports byte for byte.

On the whole set, the [example check](../test/qa-reference.test.js) compared the original and re-written **44 XYZI chunks and 648,267 occupied cells**. Sizes, coordinates, indices accounting for IMAP, binding of keys and placements, poses and layers were compared. [Component recovery](../test/components.test.js) independently returned the same 44 models with the original indices and palette. Recovery of damaged files still reads whole geometry chunks without restoring the graph.

In an additional series of 65 local control VOX files, the distribution of placements over shapes matched on input and after exchange through VBOX. Nine files contained shape keys, five contained placements of one shape in several nTRN nodes. A separate probe on `mvan1.vox` with a second placement confirmed that editing a repeated key on frame 1 clears both instances and keeps 441 cells each on frame 0.

Rerun from the project root. For the last command, the variable `VOXELBOX_REFERENCE_09972` must point to the unpacked distribution.

```sh
node --import ./scripts/ts-register.mjs --test test/shape-links.test.js
node --import ./scripts/ts-register.mjs --test test/browser/shape-links.test.js
node --import ./scripts/ts-register.mjs --test test/qa-reference.test.js test/components.test.js test/import-scene.test.js
```

During integration, three final exports were reopened in MagicaVoxel. After changing the color of a regular copy, 441 and 0 changed cells were obtained, for a reference 441 and 441. For the animated pair, after clearing and recording frame 1 both instances are empty, frame 0 stayed intact. The original and re-saved files are in the [archive](verification.zip). If a link has already changed in an old export, the author's intent cannot be restored from geometry alone. Open the source VOX.
