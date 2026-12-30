# GAP-05 and GAP-06 · Grid size and model anchor

[Original series](REF-06.md) · [Archived results](REF-06-results.md) · [New checks](../test/model-grid.test.js)

In the MagicaVoxel profile, F1 commands and the corresponding transform buttons use [shared calculations](../src/editor/grid-transform.ts). The Voxelbox profile keeps the previous handling of a fragment within the grid. Two fixes apply in both profiles. Cropping takes the model's position in the world into account, and `xh` looks for the color among all occupied cells of the block.

| Command in the MagicaVoxel profile | Without a selection | With a selection |
|---|---|---|
| `rot90`, `flip` | Anchored to the bounds of the whole grid. A quarter turn swaps the sizes of two axes | Anchored to the box of the selected voxels. The rest of the layer stays in place |
| `mir x`, `dia z` | The mirror copies the left half to the right, including emptiness. The diagonal copies the X ≥ Y region into the other half of the square | The same grid planes are applied to the selected voxels. When the square expands, neighboring parts keep their position in the world |
| `rot z 30`, `shear z 0.2 0.2` | The rotation center is taken from the contents. The slant depends on the height in the grid | Only the selected voxels are taken into account |
| `scale`, `repeat` | The size is computed from the occupied cells, the result is centered relative to them. The grid expands if necessary | The same operation on the selected cells |
| `x2`, `xh` | Doubling and halving the size of the whole grid. Division rounds up | Changing the selected part relative to its center |
| `shrink`, `fit` | Fitting across all layers | Fitting across all layers. For explicit cropping to the box there is `crop` |

When fitting, the [position correction](../src/scene/model-pivot.ts) takes into account instance rotations and their pose keys. Position, size and layer contents are undone in one step. Changes that exceed the limit of 256 cells per axis, that would crop a neighboring layer on rotation or that would shift a locked layer are rejected before writing.

## Result

A repeat in Chromium on the [original VOX files](measurements.zip) for QOdd and QEven gave **26 matches out of 26**. 22 discrepancies were fixed, the four previous matches were preserved. Among them, `scale xyz 2` gives 240 cells, `repeat xy 2` gives 120, `xh` keeps 10. After `shrink`, the QEven position became (0, −1, 2). Sizes, anchor, coordinates, indices and the palette were taken into account. The test repeats these comparisons after Undo and Redo.

In an additional series on MagicaVoxel 0.99.7.2 Win64 and Voxelbox commands from Node, 17 checks matched. Nine checks with a mask used an asymmetric part of color 6 on a 16×14×12 grid and two outer marks. Another eight checks included rotations, slants, scale, repeat and color choice in sparse 2×2×2 blocks. Examples with a mask and different colors are given in the test.

A one-off measurement in Node 26.3.1 without rendering gave 203 ms to enlarge a single cell to 256³ and 103 ms for the subsequent `xh`. Peak process memory was 125 MiB, including the Node runtime and history. Repeated growth beyond 256 was rejected. This is a measurement of one layer, with no guarantee of similar timing on other devices.

```sh
node --import ./scripts/ts-register.mjs --test test/model-grid.test.js
d=$(mktemp -d)
node test/reference/paired-actions.mjs replay "$d" Q{Odd,Even}{FlipX,RotX,RotZ,MirrorX,DiagZ,Angle,Shear,Scale,ScaleX,Repeat,Half,Shrink,Double}
```

## Limitations

- In a separate example, `shear z 1 0` in MagicaVoxel deleted a part beyond the edge. Voxelbox rejects such a slant. With `scale xyz 0.5` in another example, MagicaVoxel left an empty layer. `xh` is provided for preserving individual parts. Arbitrary fractional scale requires additional comparisons.
- If one pose track is used by several different shapes, fitting that shifts the anchor is rejected so as not to displace the other frames. Interpolation between keys with different orientations was not checked separately.
- The bounds of the interactive drag preview and the parameters of a fragment being placed did not change. Other combinations of axes, angles, masks and overlaps have not yet been checked against the original.
