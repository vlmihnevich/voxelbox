# Project components and recovery

[IO-05 and IO-08 in the ledger](INDEX.md) · [Scene](SCENE.md) · [VOX format](VOX.md) · [Shader commands](COMMANDS.md) · [Adding a scene](IMPORT-SCENE.md)

## How to transfer settings between projects

1. In the source project, open "Export → Project components… → JSON Export". Keep the items you need. You can download a single component, for example the render settings, or several at once.
2. If you need individual colors, first select them in the palette. In the dialog, turn on "Only selected colors". The checkbox limits the palette and materials. Row notes are transferred in full.
3. In the other project, open "Import → Project components… → Import". Choose a file or drag it onto the window. You can take a ready-made JSON, a MagicaVoxel TXT, HEX or RGB text lines, the old palette JSON, a Voxelbox project or VOX 150/200. For VOX only the chunks present are available. Empty rCAM placeholders are discarded.
4. Check the number of entries, the first "from file → into project" index pairs and the warnings. Clear the checkboxes you do not need. "Apply" changes the shared project resources in a single command. Ctrl/⌘ Z undoes it even from another model. The voxel indices themselves are preserved. Choosing a file, an error, a cancellation and repeating an identical import add no history step.

### Color matching

Without a selection, the numbers from the file are used. With a selection, only the selected indices from 1 to 255 become targets. Matching numbers are paired first. If the file contains only part of a palette and the numbers do not match, sets of equal size are transferred in ascending order. A single source color can be spread over the whole selection.

The "Find the closest RGB value" checkbox matches each target color to the nearest source color by the sum of squared channel differences. Distances are computed from the original state of the palette. On a tie, the matching number is preferred, then the lower number. This keeps materials distinct for identical RGB values. To transfer glow or glass approximately without recoloring, keep only "Materials". An empty material value resets it to plain diffuse.

### Cameras and rendering

Choose "Cameras", then all saved view angles, a single slot or "Current angle". For a single view, set the output slot. On import you can replace the whole set, merge by numbers or put the view angle into another slot. The slots "View 1" through "View 10" are stored under keys 0–9 in world coordinates. To switch to a view, use the regular "Restore" command in the camera settings.

Render parameters are replaced as a whole. The JSON records the differences from the default values. The reference of allowed types, names and ranges is in the [material and render schemas](../src/model/materials.ts). An HDR environment loaded into the current session is not embedded in the text settings. Cameras and light from VOX are approximated during conversion, see the [VOX limits](VOX.md).

### Custom shader arguments

In the model, press C to open the editor. "Download arguments" saves the current values and the repeat count. "Remember…" adds a named set to the project. When saving `.vbox`, these sets go into `view.shaderPresets`. In "Components" you can move the library between projects. Import merges the sets, replacing those with the same name. Adding, replacing and deleting are reversible.

"Import arguments…" adds a set from a file. After choosing the right shader, click "Insert". The editor checks the number, ranges and step of all fields before transferring the values. For named parameters it also compares the labels. The code and model cells stay the same. The computation is started separately with the "Apply" button. At most 64 sets, 16 numeric parameters in each, 1–64 repeats. There is no VOX chunk for these sets.

### MagicaVoxel TXT

To exchange with MagicaVoxel 0.99.7.2, open "Export → Project components… → TXT Export", choose one component and click "Download TXT". The name ends with the setting type, for example `Harbor-camera.txt`. On import, Voxelbox determines the type from the content. Check the warnings before clicking "Apply".

| Profile | What is transferred |
| --- | --- |
| Render · `render` | Light, background, film, lens and effect parameters. As in VOX, the conversion is approximate. Missing render parameters get default values. The HDR path is skipped and nothing is loaded from it. |
| Cameras · `camera` | Ten slots in world coordinates. Imported views keep the vertical frame coverage. When writing a single view angle, the other slots in the file are empty. Perspective cameras with zero radius are skipped on reading. If all slots are empty, import is unavailable. To keep other view angles in the project, choose "Merge by cells". |
| Materials · `mtl` | All or selected indices 1–255 without RGB. A full export has a service record 256. It is skipped on import. Matching by index and transfer onto a selection work without recoloring. Closest-RGB selection is not available. |
| Notes · `note` | Up to 32 lines. Intermediate empty lines are preserved. On writing the list is padded to 32 lines, on reading trailing empty lines are removed. For apostrophes, multiline text or a larger number of notes, choose JSON. |
| Arguments · `arg` | From 1 to 16 numbers in field order. In the dialog you can choose a saved set, and in the shader editor the "TXT MagicaVoxel" button downloads the current values. On import, give the set a name. "Insert" keeps the current repeat count. |

Only one type of block is allowed in a file. The [reader](../src/io/native-settings-read.ts) checks the whole text before showing the result, including field names, number bounds, vector sizes and record uniqueness. Mixed profiles, repeated fields, unknown keys, comments and unfinished text are rejected. The [writer](../src/io/native-settings.ts) uses UTF-8 and CRLF line endings. Materials, light and cameras use the same conversions as VOX. TXT has no Voxelbox service fields. Numeric parameters and effects with different ranges in the two editors may change. To exchange Voxelbox settings without loss, use JSON.

### Voxelbox text format

The format is open for editing. The minimal example transfers two palette entries, two materials, light settings and one set of numbers.

```json
{
  "format": "voxelbox-components",
  "version": 1,
  "palette": { "2": "#ffd576", "17": "#268fbd" },
  "materials": { "2": { "type": "emit", "emission": 5 }, "17": null },
  "render": { "sunPitch": 36, "ground": false },
  "shaderPresets": [
    { "name": "Slow wave", "labels": ["Waves"], "values": [2], "iterations": 1 }
  ]
}
```

For a file containing only materials, the `reference` field instead of `palette` holds the RGB values for matching. In both cases the material and color keys must match. A missing component does not change the destination state. Empty `notes: []`, `render: {}` and `cameras: {}` clear the corresponding settings when replacement is explicitly chosen. Notes allow up to 256 lines of 4096 characters. For positional arguments from TXT, all labels in the non-empty `labels` array are empty, and the `iterations` value is ignored on insertion. No program code from a settings file is executed.

## VOX settings

"Export → VOX settings…" downloads a separate VOX 200. For each of the five groups "Palette", "Materials", "Cameras", "Render", "Notes", writing of the corresponding chunks can be turned off. Without RGBA the file keeps the same indices and the receiving program assigns its own colors. Export settings do not affect regular project saving.

| Scope | What goes into the file |
| --- | --- |
| The entire stage | World layers, groups, hidden objects, models, references and animation |
| Selected Objects | Selected instances and the models inside selected groups, the chains of parent transforms and all their key shapes. The geometry of linked instances is stored once |
| Local Model | The active shape of the current frame without world transforms. Camera coordinates are moved into the local system of the model |
| Highlighted Voxels | Cells of the visible active layer inside the mask. The size is taken from the box. Cameras account for the offset of the box origin |

Inside each model, VOX merges the visible layers. For the scene and selected objects, "Standard" keeps editable keys. The "Precise positions" variant calls `encodeSceneVox(data, {bake:true})`. Intermediate positions are added only on segments sensitive to rounding. Voxelbox recognizes and removes the service keys on reading.

[Optional frame rate transfer](ANIM-09.md) is available with notes turned on for an animated scene and selected objects. It does not replace the author's text in line 32. The [native format comparison](NATIVE.md) shows the results of the two modes on the source scene.

## Restore from file

The "File → Restore from file…" command is intended for partially damaged VOX and VBOX. Recovery from the browser backup remains a separate command. Before opening, the number of models and the warnings are shown. "Open a copy" checks for unsaved changes with the regular project dialog. The copy gets a separate name and an unsaved-work flag. If only a palette survived, only its reversible replacement is offered.

- In VOX the header, the valid chunk boundaries, sizes 1–256, the number of cells and every coordinate are checked. A SIZE/XYZI pair with a duplicate, zero color, invalid coordinate or length is excluded entirely. At a damaged boundary the traversal stops. Signatures are not searched for inside content. RGBA and a correct IMAP permutation are supported.
- In VBOX each layer goes through the regular model decoder. The visibility and locks of surviving layers are preserved. If the file was cut off while being written, the handler accepts only completed records in a valid initial fragment of JSON. Everything after the break is unavailable. With a syntax error inside the fragment or a damaged header, recovery may be impossible.
- Models are placed independently on a grid. The hierarchy, original placements, animation, library, materials, cameras and render are discarded. If the palette is damaged, the standard VOX palette is used with a warning.

## Implementation and acceptance

[Dialogs](../src/ui/components.ts), [argument sets](../src/ui/component-presets.ts), [schema validation and history command](../src/io/component-settings.ts), [extraction and recovery](../src/io/component-read.ts), [VOX profile](../src/io/component-profile.ts), [worker](../src/io/component-worker.ts), [volume transfer](../src/io/component-transfer.ts).

VOX and VBOX files are limited to 128 MiB, JSON settings to 8 MiB, text palettes and MagicaVoxel TXT to 1 MiB. Recovery is limited to 4096 models, 16,384 layers and 262,144 blocks of an 8³ grid. 192 MiB is allotted for transferring geometry arrays. VOX decoding and writing run in a Worker. On the interface side, packing and unpacking of large volumes are split into parts that yield control to the browser. Closing the window cancels the unfinished operation.

The definitions of the `i_comp`, `o_comp`, `i_pal`, `o_pal`, `save_*`, `import_pal_sel`, `import_match`, `export_sel`, `export_local`, `recover`, `xs` and `xs_load` commands in `config/ui/file.ui` of the local [MagicaVoxel 0.99.7.2](https://ephtracy.github.io/) release were compared. Both the release and Voxelbox offer up to 16 argument fields and a repeat range of 1–64. The original examples, shaders and control files are not included in the project.

### Two-way TXT check, IO-08

On December 28, 2026, five TXT files exported from MagicaVoxel 0.99.7.2 Win64 under Wine were read in Chromium via "Components → Import". In the saved copy of Harbor, ten view angles, the sun azimuth of −128°, the color #FFD69E, the emission of index 51, metal 255, nine notes and positional arguments 6 and 0.5 were checked.

For the reverse check, five TXT files with modified values were produced from Harbor. The coordinator loaded four files into MagicaVoxel and saved a new VOX. It contains the sun color 255 153 85 and angles 48° and 55°, background 24 34 53, camera focus 0 at point (2, −3, 22), angles (−45°, 30°, 15°), eight empty slots, emission 0.73 with exponent 1 for material 51, metalness 0.82 for index 255 and the first lines "Проверка 08" and "Harbor 42". The fifth file was imported into the selected gear shader. A repeat export from MagicaVoxel returned 8 and 0.25. This check confirms the exchange of the listed values. After ACES calibration, a new TXT with `_expo=0.9841605511912753` was loaded into the original again. Its Save As kept `_expo=0.984161` and `_aces=1`. Voxelbox read −0.75999934 EV instead of the original −0.76 EV.

- `node --test test/native-settings.test.js` passed six [checks](../test/native-settings.test.js) on synthetic data, including syntax errors, duplicates, bounds and undo.
- `node --test --test-concurrency=1 test/browser/native-settings.test.js` passed three [Chromium checks](../test/browser/native-settings.test.js). Five profiles, a width of 320 px, selection of individual slots and materials, repeated import, undo and the absence of requests to paths from the file were checked. A wrong step in the second argument leaves both fields unchanged.

### Initial component check, IO-05

Checks of December 28, 2026

- `npm test` passed 134 checks in the common build. The [component tests](../test/components.test.js) check history, RGB, limits, masks, overlapping names and truncated files, geometry and keys.
- `VOXELBOX_REFERENCE_09972=/path/to/unpacked/release node --test test/components.test.js` passed 13 checks. Argument metadata of seven files from the `shader` directory was transferred through JSON without source code. The model check uses all 15 VOX files from the `vox` and `vox/anim` directories. For 44 models, the sizes, the values and positions of 648,267 occupied cells and the palettes matched. The comparison was made with the result of a regular read in Voxelbox. For the setting groups present, the already converted values were compared.
- `node --test --test-concurrency=1 test/browser/components.test.js` passed five [Chromium checks](../test/browser/components.test.js). Downloading and re-reading files, a camera between slots, cancelling recovery when there are edits, separately loading a surviving palette, cancelling a read and shader presets were checked. In the test GLSL, cells changed only on the 64th pass. The color in the downloaded project confirmed that the last pass ran. Window accessibility was checked at widths of 320 and 390 pixels.

In a separate single run of Node.js 26.3.1 on macOS arm64, a fully occupied 128³ volume was passed through `packScene`, VOX export, recovery and `unpackScene`. The count of 2,097,152 occupied cells matched. The dense transfer buffer took 2,097,152 bytes, the VOX 8,390,040 bytes. Packing before export took 15.4 ms, unpacking after recovery 38.2 ms. When yielding control via `setImmediate` after accumulating 7 ms, the maximum measured intervals were 7.3 and 8.1 ms respectively. These measurements do not include VOX processing by the worker, message passing or interface drawing.
