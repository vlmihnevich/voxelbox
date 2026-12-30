# REF-06 · How identical actions change a VOX

**Archived check.** The summary [after the repeat run](ITERATION.md) and the [new measurements](verification.zip) are stored separately. For the original snapshots, choose "Before" in the viewer.

[Remaining work](GAPS.md) · [Table of 79 pairs](REF-06-results.md) · [Interactive comparison](../out/Actions.html) · [Saves and console replies](measurements.zip)

December 29, 2026. Voxelbox `34731ab` in a clean Chromium was compared with [MagicaVoxel 0.99.7.2 Win64](https://github.com/ephtracy/ephtracy.github.io/releases/tag/0.99.7) in Wine under Xvfb. The resolution of both desktops is 1440×900. The MagicaVoxel keyboard profile is enabled in Voxelbox. The external program was run in two temporary containers with no network and no access to the computer's files. No decompilation was used. In a separate profile, QA worked independently with its own model and scenarios, see [QA-13](QA-13.md) and [QA-14](QA-14.md).

## What was measured

For each row, an unchanged input was opened anew. There was no selection in the model. In both editors index 79 is active, original color #99CCFF. In the world, all visible objects were first selected with `osel_all 0`. Commands were entered into the regular console. G and U were pressed separately with focus in the work area. "Save As" was called in MagicaVoxel, "VOX scene" was exported in Voxelbox. A repeat with newly generated inputs and a new Chromium profile gave **79 byte-identical Voxelbox files**. Reproducibility of the native side was rechecked here on individual operations, without a second full pass.

| Input model | Unchanged control | Matched after edit | Has a difference |
|---|---:|---:|---:|
| QOdd · 9×7×5, 30 voxels of five colors | 1 | 7 | 21 |
| QEven · the same shape on an 8³ grid | 1 | 7 | 21 |
| QGroup · 3 parts at different heights and two layers | 1 | 5 | 8 |
| QOverlap · 3 intersecting 6×4×4 blocks | 1 | 1 | 5 |
| Total | **4** | **20** | **55** |

In a model, the local coordinates and index of each voxel, the grid bounds, the pivot and the 255 palette values were compared. In the world, positions, orientations, sizes, visibility, layers of visible objects and the number of objects and groups were checked in addition. With overlaps, one position gets one visible color according to VOX 200 order. So the placement counter in the world may be smaller than the sum of the volumes of all objects.

Names, node numbers, the way identical cells are packed and service properties do not take part in this result. The word "Matched" refers to these fields on frame zero. For the link between shapes, a follow-up edit was done separately in each editor. The visual viewer restores the original coordinates from the files and uses a common orthographic camera. Materials and light are assessed [separately](REF-07.md).

## Observations that are easy to miss

- **Center and size.** For the [rotation around Z](../out/Actions.html#QOddRotZ), the difference of the sets of local cells is zero. But the grid became 7×9×5 in the original and stayed 9×7×5 in Voxelbox. On [cropping on an even grid](../out/Actions.html#QEvenShrink), both editors got 6×5×3. The pivots in the world came out as (0,−1,2) and (0,0,4). On mirroring X, the cell with index 142 moves from (6,5,2) to (2,5,2) and (1,5,2) on the 9×7×5 grid. On 8³ the mirror matched.
- **Doubling and halving.** [`x2`](../out/Actions.html#QOddDouble) doubles the whole size in both editors and gives 240 cells. [`scale xyz 2`](../out/Actions.html#QOddScale) in the original expands only the needed axes to 12×10×6 or 12×10×8. Voxelbox refused. With [`xh`](../out/Actions.html#QEvenHalf), 10 and 1 remained respectively. One reason is visible in the [layer recalculation](../src/editor/layers.ts). When halving, Voxelbox reads only fully even source coordinates. The original's color selection method cannot be established from two examples.
- **Fill and color.** The U key and the `full` command give 315 occupied cells on the first grid and 512 on the second. In the original the whole volume is colored, in Voxelbox 30 cells of the original colors remained. The [cone](../out/Actions.html#QOddCone) gave 83 and 101 cells. [After clearing](../out/Actions.html#QOddClearCone) both results contain 83 and match completely. The pyramid and cone passed a similar control on both grids.
- **Filters.** Computing neighbors over six faces reproduced all 95 cells of `dil` and one of `ero` in Voxelbox. Adding edges and corners up to 26 neighbors reproduced all 178 and 0 respectively in MagicaVoxel. Coordinate sets were compared on both grids. This is a testable hypothesis about the neighborhood for one step.
- **Gather.** The original Z centers of Rust, Reed and Sky are 5, 7, 10. After G, the original got 1, 3, 6 and Voxelbox 1, 2, 2. [`set opos_x 4`](../out/Actions.html#QGroupPosition) changes the three X from −6, 2, 11 to −5, 3, 12 in the original and to 4, 4, 4 in Voxelbox. On rotation around Z, all X in Voxelbox are one larger. Mirroring Y similarly changes Y. Pasting of regular and linked copies is offset by (+2,+2,0).
- **Boolean operations.** Without a designated cutter, `osub` and `orep` in the original kept the three original objects. Voxelbox was left with one. After explicitly assigning the middle part as an operand via `ooper`, [subtraction](../out/Actions.html#QOverlapCutMarked) gives two objects in both cases. In two bases there are 32 and 32 cells on the left, 32 and 96 on the right. Intersection occupies the same 32 positions, but all indices differ. The sizes obtained are 2×4×4 and 6×4×4. Union matched.
- **Console dictionary.** The `rgb` and `pal_add` commands turned up among the change handlers of interface fields. The static list of key presses missed them. The calls were verified with a real command and by reading the palette from disk. With `pal_add r 20`, the red channel in the original changes from 153 to 173. Both commands are unknown in Voxelbox. Error protection worked, the palette state was preserved.

## Checking without MagicaVoxel installed

After installing dependencies, run the commands below in the project root. To open the original data it is enough to unpack the [archive](measurements.zip). Its SHA-256 is `93723f26c36bc6ed2ad99411b9685bf9db1e95851c3fb91fb8fbf7d9a7fd925c`.

```sh
node test/reference/paired-archive.mjs verify
node test/reference/paired-report.mjs
npm run build
npm run test:audit
```

To check a modified Voxelbox on the same source files without launching the original, run a selective repeat. Without a list of identifiers, the whole series for the given mode is run. The command takes the inputs and MagicaVoxel saves from the archive, opens the current editor in a clean browser and compares the new exports with both saves. The `resolved` label means the measured fields now match the original, `regressed` that fields which matched before have diverged. A change of result with a remaining discrepancy is marked `changed`.

```sh
d=$(mktemp -d)
node test/reference/paired-actions.mjs replay "$d" QOddScale QEvenHalf
node test/reference/paired-actions.mjs world-replay "$d" QGroupGroundKey QOverlapCutMarked
```

The [archive check](../test/reference/paired-archive.mjs) compares checksums of 287 files, chunk integrity, the four inputs, gesture results, links, keys and neighbor computation. An [independent reader](../test/reference/observed.mjs) reads SIZE, XYZI, RGBA, LAYR, nTRN, nGRP, nSHP directly. For the 162 REF-06 files it separately transforms cell centers, traverses the graph in write order and gets the same positions, indices, palette, pivots and orientations as the Voxelbox reading module. This is a narrow check of the data structure of specific scenes. It is not intended as a general-purpose importer.

Inside `REF-06` are 4 inputs, 158 saves and 79 F1 replies. The prefixes M and V mean MagicaVoxel and Voxelbox. For example, `MQOddScale.vox` and `VQOddScale.vox` were obtained from `QOdd.vox`. The QA-13 and QA-14 folders keep control files from the independent run. Seven explanatory examples from these folders are available in the viewer. They are not part of the table of 79 pairs.

## A new paired run

You need Node.js with TypeScript support, Chromium for Playwright, the Docker image prepared according to the [bench description](NATIVE.md) and the original ZIP in the MVZIP variable. Work in new directories, because the script skips already exported results when resuming a series. Wait for the window to open after `open`. You can check it with the `screenshot` command from the bench description.

```sh
d=$(mktemp -d)
probe=test/reference/paired-actions.mjs
box=test/reference/box.mjs
node "$probe" fixtures "$d"
node "$probe" world-fixtures "$d"
node "$probe" web "$d"
node "$probe" world-web "$d"

export VOXELBOX_REFERENCE_SLOT=lead
node "$box" start "$MVZIP"
node "$box" put "$d/QOdd.vox" QOdd.vox
node "$box" open QOdd
node "$box" status
node "$probe" native "$d"
node "$probe" compare "$d"
node "$box" stop

export VOXELBOX_REFERENCE_SLOT=world
node "$box" start "$MVZIP"
node "$box" put "$d/QGroup.vox" QGroup.vox
node "$box" open QGroup
node "$box" status
node "$probe" world-native "$d"
node "$probe" world-compare "$d"
node "$box" stop
unset VOXELBOX_REFERENCE_SLOT
```

After the directory you can specify several identifiers from the [set of operations](../test/reference/paired-data.mjs) and [scenes](../test/reference/paired-scenes.mjs). For example, `QOddRotZ QOddScale QOddHalf`. The external programs receive synthetic models. Images of their interface, installation files and user projects are not in the archive. To pin down specifically the historical table, the command `node test/reference/paired-report.mjs --write` reads the archive, not the current runs.
