# REF-06 · Saved files by pair

[Method and commands](REF-06.md) · [Open the comparison](../out/Actions.html) · [Source VOX files and F1 responses](measurements.zip)

The link in the first column opens that pair in the viewer. MagicaVoxel data comes first, then Voxelbox. The number of occupied cells is in parentheses. For a scene, unique occupied positions after overlapping are counted. Shape Δ is the number of coordinates occupied on one side only. Index Δ is the number of shared positions with different color numbers. Bounds, position and palette are compared separately.

The table has 79 pairs, including 4 unchanged controls. Differences were found in 55 pairs. “Rejected” means an error message in the Voxelbox F1 console. Identical geometry alone does not establish that links, keys and settings are equal.

## Model · 9 × 7 × 5

| Action | MagicaVoxel | Voxelbox | Shape Δ | Index Δ | Notes | Result |
|---|---|---|---:|---:|---|---|
| [`No edits`](../out/Actions.html#QOddBase) | 9×7×5 (30) | 9×7×5 (30) | 0 | 0 | — | Match |
| [`flip x`](../out/Actions.html#QOddFlipX) | 9×7×5 (30) | 9×7×5 (30) | 22 | 18 | — | GAP-05 |
| [`loop x +1`](../out/Actions.html#QOddLoopX) | 9×7×5 (30) | 9×7×5 (30) | 0 | 0 | — | Match |
| [`rot90 z`](../out/Actions.html#QOddRotZ) | 7×9×5 (30) | 9×7×5 (30) | 0 | 0 | — | GAP-05 |
| [`rot90 x`](../out/Actions.html#QOddRotX) | 9×5×7 (30) | 9×7×5 (30) | 10 | 0 | Rejected | GAP-05 |
| [`mir x`](../out/Actions.html#QOddMirrorX) | 9×7×5 (55) | 9×7×5 (57) | 2 | 1 | — | GAP-05 |
| [`dia z`](../out/Actions.html#QOddDiagZ) | 9×9×5 (32) | 9×7×5 (30) | 4 | 6 | — | GAP-05 |
| [`rot z 30`](../out/Actions.html#QOddAngle) | 9×7×5 (34) | 9×7×5 (30) | 22 | 8 | Rejected | GAP-05 |
| [`shear z 0.2 0.2`](../out/Actions.html#QOddShear) | 9×7×5 (30) | 9×7×5 (30) | 10 | 4 | Rejected | GAP-05 |
| [`scale xyz 2`](../out/Actions.html#QOddScale) | 12×10×6 (240) | 9×7×5 (30) | 212 | 12 | Rejected | GAP-06 |
| [`scale x 2`](../out/Actions.html#QOddScaleX) | 12×7×5 (60) | 9×7×5 (30) | 32 | 11 | Rejected | GAP-06 |
| [`repeat xy 2`](../out/Actions.html#QOddRepeat) | 12×10×5 (120) | 9×7×5 (30) | 124 | 13 | Rejected | GAP-06 |
| [`shrink`](../out/Actions.html#QOddShrink) | 6×5×3 (30) | 6×5×3 (30) | 0 | 0 | — | Match |
| [`x2`](../out/Actions.html#QOddDouble) | 18×14×10 (240) | 18×14×10 (240) | 0 | 0 | — | Match |
| [`xh`](../out/Actions.html#QOddHalf) | 5×4×3 (10) | 5×4×3 (1) | 9 | 1 | — | GAP-06 |
| [`dil`](../out/Actions.html#QOddDilate) | 9×7×5 (178) | 9×7×5 (95) | 83 | 0 | — | GAP-08 |
| [`ero`](../out/Actions.html#QOddErode) | 9×7×5 (0) | 9×7×5 (1) | 1 | 0 | — | GAP-08 |
| [`fill`](../out/Actions.html#QOddFill) | 9×7×5 (30) | 9×7×5 (30) | 0 | 0 | — | Match |
| [`full`](../out/Actions.html#QOddFull) | 9×7×5 (315) | 9×7×5 (315) | 0 | 30 | — | GAP-07 |
| [`rev`](../out/Actions.html#QOddReverse) | 9×7×5 (285) | 9×7×5 (285) | 0 | 0 | — | Match |
| [`prim elli`](../out/Actions.html#QOddEllipsoid) | 9×7×5 (171) | 9×7×5 (171) | 0 | 30 | — | GAP-07 |
| [`prim pyra`](../out/Actions.html#QOddPyramid) | 9×7×5 (123) | 9×7×5 (136) | 13 | 17 | — | GAP-07 |
| [`prim cone`](../out/Actions.html#QOddCone) | 9×7×5 (83) | 9×7×5 (101) | 18 | 12 | — | GAP-07 |
| [`prim cyli`](../out/Actions.html#QOddCylinder) | 9×7×5 (255) | 9×7×5 (255) | 0 | 30 | — | GAP-07 |
| [`U`](../out/Actions.html#QOddKeyU) | 9×7×5 (315) | 9×7×5 (315) | 0 | 30 | — | GAP-07 |
| [`zero → prim cone`](../out/Actions.html#QOddClearCone) | 9×7×5 (83) | 9×7×5 (83) | 0 | 0 | — | Match |
| [`zero → prim pyra`](../out/Actions.html#QOddClearPyramid) | 9×7×5 (123) | 9×7×5 (123) | 0 | 0 | — | Match |
| [`pal_add r 20`](../out/Actions.html#QOddColorShift) | 9×7×5 (30) | 9×7×5 (30) | 0 | 0 | Rejected · Palette 79 | GAP-12 |
| [`rgb 100 120 50`](../out/Actions.html#QOddColorSet) | 9×7×5 (30) | 9×7×5 (30) | 0 | 0 | Rejected · Palette 79 | GAP-12 |

## Model · 8 × 8 × 8

| Action | MagicaVoxel | Voxelbox | Shape Δ | Index Δ | Notes | Result |
|---|---|---|---:|---:|---|---|
| [`No edits`](../out/Actions.html#QEvenBase) | 8×8×8 (30) | 8×8×8 (30) | 0 | 0 | — | Match |
| [`flip x`](../out/Actions.html#QEvenFlipX) | 8×8×8 (30) | 8×8×8 (30) | 0 | 0 | — | Match |
| [`loop x +1`](../out/Actions.html#QEvenLoopX) | 8×8×8 (30) | 8×8×8 (30) | 0 | 0 | — | Match |
| [`rot90 z`](../out/Actions.html#QEvenRotZ) | 8×8×8 (30) | 8×8×8 (30) | 24 | 1 | — | GAP-05 |
| [`rot90 x`](../out/Actions.html#QEvenRotX) | 8×8×8 (30) | 8×8×8 (30) | 60 | 0 | — | GAP-05 |
| [`mir x`](../out/Actions.html#QEvenMirrorX) | 8×8×8 (54) | 8×8×8 (56) | 2 | 2 | — | GAP-05 |
| [`dia z`](../out/Actions.html#QEvenDiagZ) | 8×8×8 (32) | 8×8×8 (30) | 4 | 6 | — | GAP-05 |
| [`rot z 30`](../out/Actions.html#QEvenAngle) | 8×8×8 (34) | 8×8×8 (34) | 34 | 13 | — | GAP-05 |
| [`shear z 0.2 0.2`](../out/Actions.html#QEvenShear) | 8×8×8 (30) | 8×8×8 (30) | 10 | 4 | Rejected | GAP-05 |
| [`scale xyz 2`](../out/Actions.html#QEvenScale) | 12×10×8 (240) | 8×8×8 (30) | 212 | 12 | Rejected | GAP-06 |
| [`scale x 2`](../out/Actions.html#QEvenScaleX) | 12×8×8 (60) | 8×8×8 (30) | 32 | 11 | Rejected | GAP-06 |
| [`repeat xy 2`](../out/Actions.html#QEvenRepeat) | 12×10×8 (120) | 8×8×8 (30) | 124 | 13 | Rejected | GAP-06 |
| [`shrink`](../out/Actions.html#QEvenShrink) | 6×5×3 (30) | 6×5×3 (30) | 0 | 0 | Center 0,-1,2 → 0,0,4 | GAP-05 |
| [`x2`](../out/Actions.html#QEvenDouble) | 16×16×16 (240) | 16×16×16 (240) | 0 | 0 | — | Match |
| [`xh`](../out/Actions.html#QEvenHalf) | 4×4×4 (10) | 4×4×4 (1) | 9 | 1 | — | GAP-06 |
| [`dil`](../out/Actions.html#QEvenDilate) | 8×8×8 (178) | 8×8×8 (95) | 83 | 0 | — | GAP-08 |
| [`ero`](../out/Actions.html#QEvenErode) | 8×8×8 (0) | 8×8×8 (1) | 1 | 0 | — | GAP-08 |
| [`fill`](../out/Actions.html#QEvenFill) | 8×8×8 (30) | 8×8×8 (30) | 0 | 0 | — | Match |
| [`full`](../out/Actions.html#QEvenFull) | 8×8×8 (512) | 8×8×8 (512) | 0 | 30 | — | GAP-07 |
| [`rev`](../out/Actions.html#QEvenReverse) | 8×8×8 (482) | 8×8×8 (482) | 0 | 0 | — | Match |
| [`prim elli`](../out/Actions.html#QEvenEllipsoid) | 8×8×8 (280) | 8×8×8 (281) | 1 | 29 | — | GAP-07 |
| [`prim pyra`](../out/Actions.html#QEvenPyramid) | 8×8×8 (176) | 8×8×8 (180) | 4 | 26 | — | GAP-07 |
| [`prim cone`](../out/Actions.html#QEvenCone) | 8×8×8 (136) | 8×8×8 (145) | 9 | 21 | — | GAP-07 |
| [`prim cyli`](../out/Actions.html#QEvenCylinder) | 8×8×8 (416) | 8×8×8 (416) | 0 | 30 | — | GAP-07 |
| [`U`](../out/Actions.html#QEvenKeyU) | 8×8×8 (512) | 8×8×8 (512) | 0 | 30 | — | GAP-07 |
| [`zero → prim cone`](../out/Actions.html#QEvenClearCone) | 8×8×8 (136) | 8×8×8 (136) | 0 | 0 | — | Match |
| [`zero → prim pyra`](../out/Actions.html#QEvenClearPyramid) | 8×8×8 (176) | 8×8×8 (176) | 0 | 0 | — | Match |
| [`pal_add r 20`](../out/Actions.html#QEvenColorShift) | 8×8×8 (30) | 8×8×8 (30) | 0 | 0 | Rejected · Palette 79 | GAP-12 |
| [`rgb 100 120 50`](../out/Actions.html#QEvenColorSet) | 8×8×8 (30) | 8×8×8 (30) | 0 | 0 | Rejected · Palette 79 | GAP-12 |

## World · assembly

| Action | MagicaVoxel | Voxelbox | Shape Δ | Index Δ | Notes | Result |
|---|---|---|---:|---:|---|---|
| [`No edits`](../out/Actions.html#QGroupBase) | 3 obj. / 0 grp. (245) | 3 obj. / 0 grp. (245) | 0 | 0 | — | Match |
| [`omove x +2`](../out/Actions.html#QGroupMove) | 3 obj. / 0 grp. (245) | 3 obj. / 0 grp. (245) | 0 | 0 | — | Match |
| [`omove g`](../out/Actions.html#QGroupGround) | 3 obj. / 0 grp. (245) | 3 obj. / 0 grp. (245) | 208 | 0 | Structure or pose | GAP-09 |
| [`G`](../out/Actions.html#QGroupGroundKey) | 3 obj. / 0 grp. (245) | 3 obj. / 0 grp. (245) | 208 | 0 | Structure or pose | GAP-09 |
| [`orot z +1`](../out/Actions.html#QGroupTurn) | 3 obj. / 0 grp. (245) | 3 obj. / 0 grp. (245) | 118 | 0 | Structure or pose | GAP-09 |
| [`oflip y`](../out/Actions.html#QGroupFlip) | 3 obj. / 0 grp. (245) | 3 obj. / 0 grp. (245) | 118 | 0 | Structure or pose | GAP-09 |
| [`oalign z -1`](../out/Actions.html#QGroupAlignLo) | 3 obj. / 0 grp. (245) | 3 obj. / 0 grp. (245) | 0 | 0 | — | Match |
| [`oalign x 0`](../out/Actions.html#QGroupAlignMid) | 3 obj. / 0 grp. (209) | 3 obj. / 0 grp. (209) | 40 | 0 | Structure or pose | GAP-09 |
| [`oalign z 1`](../out/Actions.html#QGroupAlignHi) | 3 obj. / 0 grp. (245) | 3 obj. / 0 grp. (245) | 0 | 0 | — | Match |
| [`ogroup`](../out/Actions.html#QGroupStack) | 3 obj. / 1 grp. (245) | 3 obj. / 1 grp. (245) | 0 | 0 | — | Match |
| [`ocopy ref ∣ opaste`](../out/Actions.html#QGroupLink) | 6 obj. / 0 grp. (245) | 6 obj. / 0 grp. (417) | 172 | 0 | Structure or pose | GAP-09 |
| [`ocopy ∣ opaste`](../out/Actions.html#QGroupCopy) | 6 obj. / 0 grp. (245) | 6 obj. / 0 grp. (417) | 172 | 0 | Structure or pose | GAP-09 |
| [`set opos_x 4`](../out/Actions.html#QGroupPosition) | 3 obj. / 0 grp. (245) | 3 obj. / 0 grp. (209) | 254 | 24 | Structure or pose | GAP-09 |
| [`ohide 2`](../out/Actions.html#QGroupHide) | 3 obj. / 0 grp. (0) | 3 obj. / 0 grp. (0) | 0 | 0 | — | Match |

## World · intersection

| Action | MagicaVoxel | Voxelbox | Shape Δ | Index Δ | Notes | Result |
|---|---|---|---:|---:|---|---|
| [`No edits`](../out/Actions.html#QOverlapBase) | 3 obj. / 0 grp. (160) | 3 obj. / 0 grp. (160) | 0 | 0 | — | Match |
| [`ounion`](../out/Actions.html#QOverlapUnion) | 1 obj. / 0 grp. (160) | 1 obj. / 0 grp. (160) | 0 | 0 | — | Match |
| [`ointer`](../out/Actions.html#QOverlapIntersection) | 1 obj. / 0 grp. (32) | 1 obj. / 0 grp. (32) | 0 | 32 | Structure or pose | GAP-10 |
| [`osub`](../out/Actions.html#QOverlapSubtract) | 3 obj. / 0 grp. (160) | 1 obj. / 0 grp. (32) | 128 | 0 | Structure or pose | GAP-10 |
| [`orep`](../out/Actions.html#QOverlapReplace) | 3 obj. / 0 grp. (160) | 1 obj. / 0 grp. (96) | 64 | 0 | Structure or pose | GAP-10 |
| [`osel_none → osel_layer 0 → osel_inv 0 → ooper → osel_all 0 → osub`](../out/Actions.html#QOverlapCutMarked) | 2 obj. / 0 grp. (64) | 2 obj. / 0 grp. (128) | 64 | 0 | — | GAP-10 |
| [`osel_none → osel_layer 0 → osel_inv 0 → ooper → osel_all 0 → orep`](../out/Actions.html#QOverlapReplaceMarked) | 2 obj. / 0 grp. (160) | 2 obj. / 0 grp. (160) | 0 | 32 | — | GAP-10 |
