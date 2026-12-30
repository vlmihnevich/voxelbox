# GAP-09 and GAP-10 · Assemblies and boolean operations in World

[Remaining work](GAPS.md) · [REF-06 methodology](REF-06.md) · [Table of 79 pairs](REF-06-results.md) · [World tools](WORLD.md)

December 29, 2026. The changes apply in the MagicaVoxel profile. In the Voxelbox profile the previous results are preserved. The profile is passed to `Objects.magic` and to the `magic` parameter of the `combineObjects` function; the scene does not depend on the interface.

## Assembly anchor

An assembly is several selected roots or one group. On each axis the anchor equals `min + floor(size / 2)` of the common bounding box. A single model keeps its own anchor.

| Action | Result in the MagicaVoxel profile |
|---|---|
| G, `omove g`, "To floor" | The common box is placed at Z = 0, relative heights are preserved |
| `set opos_x`, coordinate field, "Reset" | The assembly shifts as a whole. The field and the `opos_x` query show the anchor |
| `orot`, `oflip`, keys and buttons | The anchor stays in place. Four rotations and two mirrorings restore the original poses for any parity |
| `oalign … 0` | The box anchors of the parts coincide with the anchor of the common box |
| Ctrl+V, `opaste`, "Paste" | Paste in place, including when moving into another group |

The `object rot`, `object flip` and `object subtract` commands belong to the Voxelbox vocabulary and always follow its rules.

## Subtraction, replacement, intersection

- `osub` and `orep` apply the marked cutters to each selected base. A base keeps its node, name, scene layer, parent, pose and its keys. Model layers are preserved, hidden ones do not change. The cutters are then deleted unless "Keep operands" is enabled.
- A base gets its own geometry. A linked instance outside the selection does not change. If the shape varied across frames, the shape of the current frame remains, as in the previous boolean operations.
- The "Base" list has an "All bases" item. A single one can also be chosen.
- With several cutters on one cell, the color comes from the one highest in the tree.
- Without a cutter the scene does not change and a hint is shown. A lock, a hidden operand and a missing intersection are handled the same way.
- Intersection gets the common extent of all boxes and the color of the top part.
- Each operation is undone in one step.

## Verification

The [test](../test/world-parity.test.js) reads inputs and saves from `measurements.zip`, runs the commands, exports VOX and compares it with the files of the original. In the MagicaVoxel profile 21 of 21 World cases matched, where 13 differed before. In the Voxelbox profile all 21 results matched the previous saves. Also checked separately: eight parity combinations across three axes, a nested group, keys, a rotated parent, links, model layers, locks and undo.

```sh
node --import ./scripts/ts-register.mjs --test test/world-parity.test.js
d=$(mktemp -d)
node test/reference/paired-actions.mjs world-replay "$d"
```

After integration, `world-replay` was run with the real buttons, F1, the G key, cutter marking and VOX export through the new menu. All 21 pairs matched, including object sizes and positions. [Compare lowering an assembly](../out/Actions.html#QGroupGroundKey).

## What the reference does not show

- Rotating one selected group, and an assembly with sides of different parity in the rotation plane. Keeping the same anchor was adopted.
- The intersection box when there are empty margins inside the models. Intersection of the boxes was adopted, not trimming to occupied cells.
- The behavior of a cutter that touches none of the bases, and of bases with shape keys.
