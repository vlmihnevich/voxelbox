# Console and voxel shaders

`rgb 100 120 50` sets the RGB of the selected colors. `pal_add r 20` increases the red channel. The r, g, b, s and v channels take integer increments on a 0–255 scale, h takes degrees. The commands work in both profiles. An invalid argument cancels the whole line.

In the MagicaVoxel profile, `full`, U and `prim` replace the content, while `dil` and `ero` consider 26 neighbors. In the Voxelbox profile, shapes add to the existing model and filters use six neighbors. Transform and mask details are in the [overview](ITERATION.md).

[Index](INDEX.md) · [Operations](../src/ui/console-commands.ts) · [F1 panel](../src/ui/console.ts) · [Filters](../src/editor/filters.ts) · [GLSL editor](../src/ui/modifiers.ts)

Press F1 or open "View → Console". Start typing a command or parameter name and press Tab to complete it. For example, type `set pt_sp` and press Tab to get `set pt_spp`. Enter runs the command. The up and down arrows move through history. Esc closes the panel. The "Clean" button removes the output and history. If the browser allows local storage, the last 80 lines are kept.

Try this on an empty 32³ project. The first line builds two identical parts. The second rotates the whole selected region around Z. The third undoes the rotation.

```
layer new "Beam"; box 2 2 1 7 4 4; fill 5; repeat x 2
rot z 45
undo
```

Names with spaces and separators can be enclosed in quotes. Commands are separated by `|` or a semicolon. Up to 32 commands and 8192 characters per line are allowed. Input is parsed against a dictionary. The console does not execute JavaScript, does not open arbitrary paths and does not load code from URLs.

One line can combine model **or** world editing with render settings, camera movement and statistics. All project changes are recorded as a single Undo step. On error, the view angle, selection and clipboard are also restored. A regular Undo restores document changes, while transient state such as the camera position stays current. Run `frame`, `undo`, `redo`, filters, generators, `xs`, `pal mask`, render switching and world tool switching separately. Lines that change the brush mode or tool may contain other [brush settings](BRUSH-COMMANDS.md). Open the shader editor with a separate line, `set b_mode code`.

```
index 7 | voxel 1 1 0 | set pt_spp 128 | set pt_prim sphr | log
cam top | set cam_slot 3 | cam zoom 2 | cam save
object link | set opos_x 45 | object paint 12 | log colors
```

## Reference

Angle brackets are not used in the examples. Axes are written as the letters x, y, z. The scale and repeat commands accept several axis groups, for example `scale x 0.5 yz 2` and `repeat xy 2 z 3`. Each axis is given once. When there is a selection, the selected part of the active layer is transformed. An ordinary move without a selection applies to the selected layers. For world objects, use object or the short commands with the o prefix.

| Category | Examples and behavior |
|---|---|
| Help | `help` prints the whole dictionary. `help shear` shows the arguments. `info` prints dimensions and counters. `info colors` shows the number of cells of each index. |
| Scene statistics | `log` prints the bounding box size of the visible scene, the total number of models and world layers, and the number of visible instances and voxels per index. `log scene` leaves the summary, `log colors` shows only the indices. The contribution of each visible instance is counted separately, including where they intersect. Hidden model layers are excluded. |
| History | `undo`, `redo`. Camera navigation and selection changes add no steps. |
| Cell and color | `voxel 3 5 2 255` sets the index. Zero removes the voxel. `color 7` selects an index, `color 7 #f8bc61` changes its RGB. |
| Palette | `index 7` selects a color. `pal` shows indices and HEX. `pal set 1 7` copies color and material from 1 to 7. `pal swap 1 7` swaps them, remapping all models, shape keys and stamps. `pal grad 1 8` builds an RGB gradient, `pal fill 7` covers the palette with color 7. `pal bw` and `pal mac` load the Voxelbox grayscale and base palettes. Cell 0 always stays empty. |
| Sorting | `pal sort -v-sh` sorts by descending brightness, then saturation, and by ascending hue. The hsvrgb channels are allowed, each with its own sign in front. If several indices are selected, only they are sorted. Otherwise all 255 colors are sorted. The model's appearance is preserved. |
| Color selection | `pal mask` toggles the used-colors filter. `pal_sel sel 2 4 9` sets a group of indices. `pal_sel all`, `pal_sel inv`, `pal_sel none`, `pal_sel used` select all, the inverse group, the single active color, or the colors used anywhere in the project. `pal_sel flag` takes indices from the selection, `sel_col` selects voxels by the selected colors. For both commands 1 adds and −1 subtracts. `rand` repaints occupied cells with a random color from the group, respecting the mask. |
| Region | `box 0 0 0 8 8 8` includes the bounds. The last argument can be add, subtract or intersect. `sel all`, `sel none`, `sel invert`, `sel color 7`, `sel connected 0 0 0 color 26`, `sel grow`, `sel shrink`. There are the shorthands sel_all, sel_none, sel_inv. |
| Editing | `fill 4` fills the empty cells of the selection. `paint 7` paints the voxels of the selection or the selected layers. `full` fills empty cells. `fill` without a selection changes the color of all occupied cells of the active layer. `erase` removes the selection. `zero` clears a region or layer. `rev` swaps empty and occupied cells. |
| Clipboard | `copy`, `cut`, `paste 4 2 0`. `mask` keeps voxels in the shape of a periodic stamp, `tex` transfers its colors. `fractal` repeats the stamp at several scales. The source is the current stamp or the clipboard. |
| Layers | `layer list` numbers layers from the bottom, starting at 1. `layer new "House"`, `layer name "Roof"`, `layer select 2`, `layer toggle 1`, `layer hide`, `layer lock`, `layer solo`, `layer copy`, `layer merge`, `layer paint 5`, `layer order -1`, `layer delete`. |
| Transforms | `move x 2`, `move -1 0 3`, `loop y -1`, `rot z 30`, `rot90 z`, `flip x`, `mir y`, `dia z`, `scale xyz 2`, `scale 1 2 0.5`, `repeat xy 2`, `shear z 0.25 -0.3`. Repeat includes the original. The rotation angle is in degrees. Shear is given as the offset per layer along the two perpendicular axes. |
| Dimensions | `size 64 48 32` changes the size without losing occupied cells. `crop` trims the model to the box, `fit` removes margins. `x2` and `xh` resize all layers, remapping indices by the nearest-cell method. |
| Shapes | `prim elli`, `prim cyli`, `prim cone`, `prim pyra` inscribe an ellipsoid, cylinder, cone or pyramid into the region. |
| Filters | `shell 2` creates a shell of the given thickness. `flood` fills closed cavities. `flood 0` keeps only the surfaces reachable from outside. `seal 7`, `erode 2`, `dilate 1`, `smooth`, `clean`. Short forms ero, dil. |
| Generators | `noise 2 30 11`, `terrain 8 50 42` set the scale, fill percentage or height, and seed. `checker 3` creates a checkerboard pattern. For these generators the action add, paint, erase or replace can be given as the last argument. `noise -1` creates Perlin noise. `maze 7` creates a maze with the given seed. |
| Camera | `cam front`, `cam top`, `cam iso`, `cam focus`, `cam ortho`, `cam perspective`, `cam fov 50`, `cam zoom 2`. `cam face` picks the nearest face. Set the target coordinates x, y, z, the local offsets tx, ty, tz and the angles rx, ry, rz one at a time, for example `cam rx 30`. `cam free` enables free movement. `set cam_slot 0` selects the first slot of the panel. `cam save` and `cam load` work with the selected slot. The Voxelbox variants with an explicit number, `cam save 2` and `cam load 2`, use the panel numbering 1–10. |
| Objects | `object list`, `object select n1`, `object toggle n2`, `object new 8 8 8`, `object name "Window"`, `object move 2 0 0`, `object rot z 90`, `object flip x`, `object copy`, `object link`, `object detach`, `object group`, `object ungroup`, `object delete`. |
| World shorthands | `omove g` drops to the floor. `omove z 10`, `orot x 1` in quarter turns, `oflip y`, `oalign z 0` to center. `onew`, `osel_all`, `osel_inv`, `osel_none`, `ohide 1`, `ocopy ref`, `ocut`, `opaste`, `oref2obj`, `odel`, `order -2`. |
| Placement and selection | `m_copy` remembers the transform of the first selected object. `m_paste` pastes all of it, `m_paste t` transfers the position, `m_paste r` transfers the rotation, `m_paste i` resets the rotation. `set opos_x 20` places the pivot points of the selected objects at world coordinate X = 20. Likewise for Y and Z. `ocopy frame` copies the current frame. `sort` sorts the current level by name. `osel_layer 0` selects the models on the current layer. |
| Changes in the world | `ohide -1` shows everything, −2 shows the selected branches, −3 isolates them, −4 hides them. `order +2` and `order -2` move an object to the start or the end. `object fit` adjusts the size to the occupied cells. `object paint 8` repaints the visible selected objects, `object paint 8 layer` works on the current world layer. |
| Boolean operations | `object union`, `object intersect`, `object subtract`, `object xor`. Shorthands ounion, ointer, osub, orep. The last command replaces the index in the intersection. |
| Animation and rendering | `frame 7`, `key transform`, `key shape`. `render samples 128`, `render sun on`, `render exposure 0.5`. Parameter names are listed in the [schema](../src/model/materials.ts). |

## Short panel commands

The `/ ` prefix before a name is optional. For example, `/ shrink` fits the model size to the occupied cells, like `fit`. A single `/` prints help. `cmd undo` and `cmd redo` control document history. `cmd console` closes F1.

### Single-line editing

- `ogroup` and `oungroup` group and ungroup the selected objects. `osel_all 0` and `osel_inv 0` work at the open level with all visible objects, with argument 1 they include hidden ones too. Without an argument they act on the models of the whole scene. `oref2obj 0` detaches the selected references, `oref2obj 1` also traverses nested ones. `ohide 2` toggles visibility. `order +1` and `order -1` shift by one position.
- `lay_sort` sorts world layers by name. `lay_vis -1 0` hides the current world layer, `lay_vis -1 1` shows it, `lay_vis -1 -1` isolates it, `lay_vis -1 -2` shows all layers. The first argument denotes the current layer. Individual object hidden flags are preserved.
- `note clear` clears all palette notes, including hidden VOX rows. `mtl_copy` copies the material of the active index, `mtl_paste` applies it to a group of colors, `mtl_reset` returns a matte material to the selected indices. The clipboard is shared with the render panel. The line `index 7 | mtl_copy | pal_sel sel 8 9 | mtl_paste` changes materials without changing RGB.

### Actions on a separate line

The [panel handlers](../src/ui/console-actions.ts) validate arguments before calling the interface. If these actions are mixed with other commands, the whole line is rejected. Opening a dialog leaves the file choice and confirmation to the user.

| Task | Commands |
|---|---|
| World | `olevel -2` repeats Tab, `olevel -1` repeats Shift+Tab. In the world, `olevel +1` opens a group or model. `oexpand -1` collapses the selected branches, −2 collapses the inactive ones, 2 expands the selected ones, 3 expands everything. `set b_obj msel`, `wrap`, `patt`, `move` choose box selection, repeat, stamp and move. |
| Operands | In the world, select objects and enter `ooper`. Then select the base. `osub` and `orep` use the pinned operands and the "Keep operands" toggle. The pinning can be removed on the world panel. |
| Stamps | `s_patt` creates a stamp from the selected voxels of a model or the visible selected objects of the world. `s_patt 1` creates linked stamps from objects. `onewpatt` places a copy of the current stamp in the world. `i_patt` opens the library for reading VOX or VBOX. |
| Palette | `i_pal sel` and `i_pal` open the file picker. The scope depends on the panel checkbox. `i_pal open 0` … `i_pal open 3` call up the [built-in palettes](PALETTE.md). `o_pal` saves in the format selected on the panel. `pal_sel copy` and `pal paste` pass HEX through the system clipboard if the browser allows access. `pal_sel copy_region` and `pal paste_region` use an internal clipboard of colors and materials. |
| Keys | `aadd` and `adel` correspond to F5 and F6. Adding an existing key again only selects it. `astep time +1` and `astep time -1` step through frames, `astep key +1` and `astep key -1` through keys. For the first and last keys give −2 and +2. |
| Timeline | `asel all`, `asel inv`, `asel none` change the key selection. `arev` reverses their order. `aset loop` toggles looped playback. `aset global` switches the timeline scope between all objects and the selection. `opack xform` opens model packing that keeps position and rotation. `ounpack` asks to confirm converting keys into objects. |
| Project | `new`, `open`, `save` and `saveas` correspond to the usual file commands. `name "Bridge 4"` sets the name for the next save and detaches the previous file. `name` shows the suggested name. `recover` offers to restore models and palette from a file. `dup` saves a copy in the local library. `del` only opens the library to pick an entry and confirm moving it to the trash. |
| Exchange | `i` adds a scene, `i_model` offers the model of the current frame. In place of a path only the `"<drop>"` marker is allowed, which also opens the file picker. `i_comp` and `o_comp` open components with the selected `mtl`, `camera`, `render`, `note` or `arg` profile. TXT is selected for export. |
| Export | `o` opens the list of formats. `o vox` opens the VOX 200 settings. With the argument obj, ply, mc, xraw, slab, qb, iso, 2d, slice, pcl, cube or jpeg, the dialog selects the format right away. For `o obj`, `o ply`, `o mc`, `o cube`, `o pcl`, `o iso` and `o 2d` the [MagicaVoxel profile](EXCHANGE.md) is selected initially. `snap scene` requests a clean PNG, `snap` closes the console and captures the window. |
| Tasks | `task play` starts playback. `task stop` stops playback and pauses the active render. `task anim` and `task spin` open path-traced export for frames or an orbit. `task photo` starts a PNG computation in render mode with an explicitly set photo size. In a modal window, cancel the current task with its button. |
| Filter and lighting | In render mode, `ibl` or `ibl [[<null>]]` opens the HDR picker. `denoise exec` turns on the built-in filter for beauty, clay and ao, `denoise close` turns it off, `denoise save` saves the current frame as PNG. For beauty and clay the command `denoise exec intel_oidn` runs Intel Open Image Denoise in the render tab. WebGPU and HDR support in WebGL are required. |
| Interface | `ui inc +0.125` and `ui inc -0.125` change the desktop interface scale by one step. `reset` resets the view angle and panel sizes, like F12. `xs_load` opens the editor and refreshes the shader list. To re-read from disk, choose the file again. `ui dpi` toggles high pixel density on the canvas. `cmd undo_brush` and `cmd redo_brush` act in the manipulator draft. |

## Settings via set

`help set` prints the dictionary of names, `help render` shows the names in the Voxelbox scheme. To read a setting, omit the value, for example `set pt_spp`. Enter `set b_mode` or `set b_type` to read the brush mode or tool. `help set b_type` shows the available values. Flags accept 0, 1, off, on and `^` to invert. A color can be entered as `#ffaa66` or as three integers from 0 to 255. The [settings handler](../src/ui/console-settings.ts) validates every field. The [project schema](../src/model/materials.ts) defines the allowed values.

| What to configure | Examples |
|---|---|
| Working view and brush | `set rm_b_grid ^` toggles the grid. Edges, frame, background objects, shadows and wireframe are named rm_b_edge, rm_b_frame, rm_b_bo, rm_b_sw, rm_b_wire. `set b_mirror_x 1`, `set b_axis_z 0` set the brush mirroring and axis. `set b_mode` accepts vox, box, face, geo, pattern and code. `set b_type` accepts attach, erase, paint, pick, msel, asel, remove, replace and xform. See [brush parameters](BRUSH-COMMANDS.md). | 
| Model view | `set rm_b_const 1` turns shading off. `set rm_b_fade 0` restores full brightness to background objects. `rm_space` sets the grid step from 1 to 1024. `rm_bg_col`, `rm_grid_col`, `rm_edge_col` and `rm_sel_col` accept HEX and three integer RGB values. These are working view parameters. The `pt_*` commands control rendering separately. |
| Working camera | `set cam_mode 0` turns on perspective, 1 free camera, 2 orthographic, 3 isometric. `set cam_fov 50`, `set cam_zoom 2`, `set cam_ry 45`, `set cam_key 1`, `set cam_mouse 0.5` set the field of view, zoom, azimuth, flight speed and sensitivity. `set cam_dx 2` and `set cam_dy 3` set the multipliers for `cam tx` and `cam ty` from 0.01 to 10. The cam_slot slots are numbered 0 to 9. |
| Rendering | `set pt_mode ^` toggles the mode, like F2. `set pt_spp 256`, `set pt_image 1280 720`, `set pt_bounce_d 4`, `set pt_bounce_sp 12`, `set pt_bounce_sc 6`, `set pt_clamp 32`. Flags pt_jit, pt_mis_ggx, pt_mis_cloud, pt_px, pt_b_aa, pt_b_sw, pt_tr. |
| Geometry | `set pt_prim cube` selects the cube. Other values are lego, mc, clay, sphr and cyli. `set pt_cell 0.85`, `set pt_ws_z 1.5`, `set pt_b_gd ^`, `set pt_b_grid 1`, `set pt_grid_spa 8`, `set pt_b_edge 0`, `set pt_b_bg_a 1`. |
| Light | `set pt_sun_p 40`, `set pt_sun_y 240`, `set pt_sun_disk 1`, `set pt_sun_area 0.1`, `set pt_isun 2`, `set pt_sun_col 255 180 90`. A source area from 0 to 1 is converted to a size of up to 43.5°, as when reading VOX. `set pt_env 0` selects a solid-color sky, 1 an atmosphere. A loaded panorama has its own pt_ibl_i and pt_ibl_rot. |
| Lens and post-processing | First set the projection: `set pt_proj 0` for perspective, 1 for stereographic, 2 for panorama. Then give the angle, `set pt_fov 90`. `set pt_fix_focus 1`, `set pt_focus 25`, `set pt_dof 0.5`, `set pt_aces 1`, `set pt_gamma 2.2`. The `pt_expo` value is a multiplier. With linear transfer, `set pt_expo 4` corresponds to `render exposure 2`. With ACES an adaptation factor of 0.6 is applied, so the same multiplier gives log₂(4 × 0.6) ≈ 1.2630344 stops. The `set pt_aces` command keeps the multiplier. |
| Materials | `set pt_mtl_t 1` assigns emission to the selected indices. 0 corresponds to matte material, 2 to blend, 3 to metal, 4 to glass, 5 to medium. `set pt_emit 0.5`, `set pt_flux 2`, `set pt_rough 0.3`, `set pt_trans 0.75`, `set pt_ri 1.5`. If a field is unavailable for at least one material, the whole line is cancelled. Reading prints the property of the active index. `set pt_mod 1` turns on "All" mode for the 255 materials. The setting affects only compatible materials, while type selection, reset and paste act on all. `set pt_mod 0` returns editing to the selected swatches. |

### Camera units

In the Voxelbox profile, `cam zoom 2` sets 2x magnification. The target coordinates and angles correspond to the working camera. The `tx`, `ty`, `tz` moves shift the target along the camera axes in model units.

In the MagicaVoxel profile, `cam x`, `cam y`, `cam z` set the world point of the target even when editing a single model. The angles `rx`, `ry`, `rz` are entered in degrees. At zero angles the camera looks from −Y. With the initial step of 0.1, the shift `cam tx 10` moves the target one unit to the right on screen, and `cam ty 10` one unit up, taking roll into account. In orthographic projection, `cam zoom 60` sets a full frame height of 60, and `cam tz 5` increases it to 65. In perspective, `zoom` sets the radius and `tz` adds the given number to it. Changing `fov` keeps the radius. The [unit conversion](../src/ui/camera-values.ts) is checked against [rCAM values](../test/native-camera.test.js) obtained from MagicaVoxel.

## Custom GLSL

Open "Layer operations → Voxel shader". Pick an example or open a local .txt or .glsl file, edit the text and click "Apply". Ctrl/⌘ + Enter also starts the computation. The brush and filters share the mask choice. If needed, clear the selection before computing.

To change the region before writing, click "In the scene". Draw a box, drag the face handles or enter the origin and size. While dragging, Shift resizes symmetrically and Ctrl moves the box. The parameters in the "Arguments" section recompute the preview. Enter or "Done" applies it in one step. Shift+Enter or "Into a mask" selects the non-empty cells of the result without changing geometry. Esc cancels the preview. The [brush](../src/ui/shader-brush.ts) and the [local volume](../src/editor/shader-region.ts) respect the mask and mirrors.

In the console, `xs wave 4`, `xs torus 2`, `xs -n 3 shift` and `xs highlight` call the built-in Voxelbox examples. `xs` without arguments runs the current draft with the repeat count from the panel. `xs custom` runs one pass by default, `xs -n 2 custom` sets two. When referred to by name, the saved text is used. 1–64 passes and up to 16 numeric arguments are allowed. The code of one file is limited to 64 KiB. Shaders require WebGL 2 and OffscreenCanvas in a separate thread.

`xs 3 shift` and `xs -n 3 shift` run three passes. By default the input is the current layer, as with `xs -cur shift`. The command `xs -prev -n 2 shift` reads the layer with the same ordinal number on the previous frame and writes the result on the current one. Outside the mask, the voxels of the current frame remain. Frame zero, a missing corresponding layer or different model sizes cause a failure without writing. For another shader, open it through the dialog and use `xs custom`.

The GLSL ES 3.00 profile is implemented. `map(vec3 v)` receives the coordinates of the cell center and returns an index. `voxel(v)` reads the previous pass. `palette(k)` returns a color, `color_sel(k)` an index from the color selection, with a zero-based position. Available are `i_volume_size`, `i_color_index`, `i_num_color_sels`, `i_args`, `i_mirror`, `i_iter`, `i_rand`, `i_frame`, `i_num_frames` and the earlier name variants. `i_axis` (`iAxis`) is three brush axis flags, each 0 or 1. In a local preview, the `v` coordinates are counted from the start of the region. To get model coordinates, add `i_origin` (`iOrigin`). For a whole-layer computation the origin is (0, 0, 0).

## Compatibility limits

The `config/hotkey.txt` file and 19 panel descriptions `config/ui/*.ui` were checked in the [Win64 0.99.7.2 release](https://github.com/ephtracy/ephtracy.github.io/releases/tag/0.99.7). An automated comparison finds 226 bindings in 16 panels, 192 distinct `bind` names and 108 distinct command names. All these names are available in F1. The [dictionary check](../test/qa-reference.test.js) does not establish that each command behaves the same. The examples were also compared with the [help](https://ephtracy.github.io/index.html?page=mv_commands) and the [version history](https://ephtracy.github.io/mv_main.html).

Five known `set ui/popup_…` prefixes close the corresponding menus. `set option_import patt_match`, `set pt_mtl _trans`, the cube and ruler toggles, and `i "<drop>" | opack loop` for frame import are available. [Syntax and limits](COMMAND-ALIASES.md). Running system commands, accessing arbitrary paths and assigning values to arbitrary interface elements is not possible.

In the [description of version 0.98](https://ephtracy.github.io/mv_main.html), `xs` uses the previous frame by default. Voxelbox keeps the earlier behavior with the current frame. When porting a script, specify the flag explicitly. Additional sources are the [interface dictionary](https://github.com/ephtracy/voxel-model/blob/master/language/english/dict.txt) and the [shader description](https://github.com/lachlanmcdonald/magicavoxel-shaders/wiki/Shaders-in-MagicaVoxel).

## What has been verified

- `node --test test/console-actions.test.js` checks names and arguments, rollback of the object and material clipboard, hidden notes, group selection, world layer history and rejection of paths and mixed actions.
- `node --test test/browser/console-actions.test.js` checks in Chromium VBOX and component exchange, saving a 64 × 32 PNG photo, dialogs, the shared material memory, stamps, operands, keys and cancelling a project change.

- `node --test test/console-extra.test.js` checks unit conversion, the shared scene and model history, material and index permutations across frames, clipboard restoration, erroneous input and the limits of `xs -prev`.
- `node --test test/browser/console-extra.test.js` checks autocompletion after a separator, slot numbers, the shared palette, render switching, applying GLSL to adjacent frames and reading the axes and origin of a local region.
- `node --test test/editor-commands.test.js` checks batch execution and rollback on error, world commands, limit coordinates, rejection of invalid input and the absence of a step after zero-result changes.
- `node --test test/editor-browser.mjs` checks F1, autocompletion, history, undo, layer protection, world commands and GLSL in Chromium. Windows 390 and 1366 pixels wide were checked.
- `node test/editor-shader-fixtures.mjs /path/to/shader/*.txt` checks external files without adding them to the project. All seven shaders from the MagicaVoxel 0.99.7.2 release compiled and produced a non-empty result on a 32³ input in Chromium with SwiftShader. gear, mandelbulb, poly, round, sphere, stair and torus were checked. Separately, [the saved voxels were compared](NATIVE.md) for all seven examples.

## ARCH-07 · Console architecture

F1 currently recognizes **136 commands and 192 `set` parameters**. Details by area are collected in separate sections: [brushes](BRUSH-COMMANDS.md), [frames and names](TIMELINE-COMMANDS.md), [capture](CAPTURE-COMMANDS.md), [exchange parameters](FILE-PREFERENCES.md), [shader arguments](SHADER-SETTINGS.md) and [panel aliases](COMMAND-ALIASES.md).

The [parser](../src/ui/console-syntax.ts) splits commands only outside quotes. The [catalog](../src/ui/console-catalog.ts) defines the hints and scope of each command. The [controller](../src/ui/console-commands.ts) checks command compatibility and access to the object, then passes operations to the [model](../src/ui/console-model.ts), [scene](../src/ui/console-scene.ts) and [effects](../src/ui/console-effects.ts) handlers. For a batch of commands, the controller is responsible for the single history step and the rollback on error.
