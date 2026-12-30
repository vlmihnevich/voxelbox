# Brushes in the F1 console

[Console reference](COMMANDS.md) · [Dictionary and handler](../src/ui/console-brush.ts) · [Input panel](../src/ui/console.ts)

Type `set b_` and narrow down the start of the name. Tab completes the first matching option. For a list of values use `help set b_geo`, to read the current value `set b_geo`. Flags accept 0, 1, off, on and `^` to toggle.

Each example below is entered as one line. The first enables a round flat brush of diameter 8. The second draws the outline of a square from the center. The third selects a contiguous area of one color without diagonals. The fourth recolors all voxels of the clicked color in the active layer, respecting the mask.

```
set b_type attach | set b_mode vox | set b_vox_size 8 | set b_vox_cube 0 | set b_vox_vol 0
set b_mode geo | set b_geo square | set b_center_fill 0 | set b_center_even 1
set b_type asel | set b_region 1 | set b_rsel_col 1 | set b_rsel_4 1
set b_type replace | set b_region 0
```

## Fields

The table lists all 27 bindings from `config/ui/m_brush.ui` of the MagicaVoxel 0.99.7.2 Win64 distribution. Names and ranges were compared against the file. The actions were checked in Voxelbox. A match of every pixel or voxel with the result of a gesture in Win64 was not checked.

| Parameters | Action |
|---|---|
| `b_mode` | vox is the freehand brush, box a block, face a face, geo geometry, pattern a stamp. The separate command `set b_mode code` opens the shader editor. After closing, the former brush remains. |
| `b_type` | attach adds, erase erases, paint colors, pick takes the color index. msel and asel enable selection, remove and replace delete or recolor an area. xform opens the transform. |
| `b_axis_x`, `b_axis_y`, `b_axis_z` | Extend the footprint along the full length of each enabled axis. |
| `b_mirror_x`, `b_mirror_y`, `b_mirror_z` | Mirror the footprint along the chosen axes. |
| `b_vox_size`, `b_vox_cube`, `b_vox_vol` | Diameter 1–64. For cube, 1 selects a cube, 0 a sphere. For vol, 1 gives a volumetric footprint, 0 a flat one. |
| `b_geo`, `b_line_proj` | line is a line, square a square, circle a circle. Projection of the line onto the visible surface is enabled with 1. |
| `b_center_fill`, `b_center_even` | Filling the center and an even side or diameter of the square and circle. These shapes use a flat block and ellipse with equal sides built from the center. |
| `b_face_pal`, `b_patt_pal` | 1 applies the palette index, 0 keeps the original colors when extruding a face or placing a stamp. A stamp needs a copied fragment or a sample. |
| `b_msel` | msel_rect is a screen rectangle, msel selection by brush shape, msel_box a volume by two corners. |
| `b_region` | For asel, remove and replace, 0 searches for the same index in the whole layer. 1 limits the search to a contiguous area. |
| `b_face_col`, `b_rsel_col` | 1 requires the same color, 0 takes all contiguous geometry into account. The face and the area have independent settings. |
| `b_face_4`, `b_rsel_4` | 1 excludes diagonals, 0 includes them. For a flat face this is 4 or 8 neighbors, for a three-dimensional area 6 or 26. |
| `b_xform` | move is a shift, scale the size, wrap a pattern, rotate a rotation. |
| `b_wrap_space_x`, `b_wrap_space_y`, `b_wrap_space_z` | Intervals between pattern copies in voxels, integers 0–256. |

## Transform and undo

On a model with a non-empty active layer or a non-empty selection, enter the following line.

```
set b_xform wrap | set b_wrap_space_x 2 | set b_type xform
```

The existing "Pattern" panel opens. Increase the size along X. Esc cancels the preview. Enter writes the result as one Undo step. The method and intervals serve as initial values on the next call from F1. Ordinary brush settings are not written to the project or the Undo history.

Changing the tool and mode in F1 allows only brush parameters in the same line. Other parameters, for example diameter and mirrors, can be combined with a model edit. The console first checks the whole line on a copy of the settings, the only thing shared with the working brush is the reference to the stamp. An invalid value does not change the tool choice, the mask or the Redo state. If entering the transform is impossible, the console stays open.

## Checks

- [Module tests](../test/console-brush.test.js) check the dictionary, the diameter of each size, real brush writes and error rollback. Run with `node --test test/console-brush.test.js test/wrap-crop.test.js`.
- [Chromium](../test/browser/console-brush.test.js) checks completion, quotes, a cursor in the middle of a line, a narrow screen, switching panels and the Esc, Enter, Undo cycle. Run with `node --test test/browser/console-brush.test.js`.

## Box and mask

- `set b_mode box | set b_gizmo 1` enables [block editing](BOX-GIZMO.md). An arrow moves the whole area, a square changes one side, Shift two. The `cmd undo_brush` and `cmd redo_brush` commands act inside the draft. Applying with Enter takes one step in the project.
- `set b_type resize` opens fitting of the model bounds.
- `set b_modify_sel 1` allows editing only inside the mask, `set b_modify_sel 0` removes the restriction without deleting the selection. An additional "Outside of selection" mode is available in the brush panel. On a 6³ control cube, when erasing beyond the selection, the original application and Voxelbox keep 216 and 215 cells respectively for the restricted and the free brush. [Regression](../test/console-brush.test.js).
