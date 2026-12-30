# Animation tempo after saving in MagicaVoxel

In MagicaVoxel 0.99.7.2, the Save As command keeps the frame range in META and removes the `_vb_fps` field. For example, the 192 frames of Harbor at 24 frames per second take 8 seconds. At the standard 12 frames per second, after returning to Voxelbox they take 16 seconds.

## How to keep the tempo

1. In "Export → VOX settings…" choose the whole scene or selected objects. At least one position, rotation or shape key is needed, including keys of a parent group.
2. Leave "Notes" on. Check "Maintain frame rate in note 32" and download the VOX. The setting works with both key writing modes.
3. After editing in MagicaVoxel, save the file, leaving the last note unchanged. On opening, Voxelbox reads the rate and removes the service line from the set of notes.

The checkbox is initially cleared and is reset when the dialog is reopened, notes are turned off or an unsuitable scope is chosen. An occupied line 32, even with a single space, and sets longer than 32 lines block this option. Regular export remains available. The marker is intended for the return to Voxelbox. It does not configure the MagicaVoxel player.

## Native check of December 29, 2026

The coordinator opened a VOX with precise positions and the marker in MagicaVoxel 0.99.7.2 Win64 under Wine and performed Save As. Re-reading the [source project](../out/Harbor.vbox), the [export](../out/Harbor-24.vox) and the [file after Save As](../out/Harbor-24-Resaved.vox) gave the same 24 frames per second on the range 0–191. 1,920 world transforms of ten objects on 192 frames matched. Each file has 42,459 occupied cells, 11 models, 12 nodes, 47 keys, two filled camera slots and nine source notes.

| Check | Before Save As | After Save As |
| --- | --- | --- |
| META | Range and Voxelbox fields | Only `_anim_range` |
| NOTE | 32 lines, the last `VB1F24N9#0a17` | 32 lines with the same marker |
| Importing notes via "Components" | 9 lines | 9 lines |

In the [control VOX without the marker](../out/Harbor-Resaved.vox), after saving in MagicaVoxel the import kept all 32 lines and the standard 12 frames per second.

## Format and limits

The [scene codec](../src/io/vox-scene.ts) and the [profile](../src/io/component-profile.ts) accept `portableFps: true`. When an unavailable option is requested, writing fails with an error. The [dialog](../src/ui/components.ts) checks the scope and free space in advance. The codec works with a copy of the notes, does not change the project and adds no undo steps.

The [marker](../src/io/animation-rate.ts) contains the version VB1, the rate F from 1 to 120, the original length N from 0 to 32 and four hexadecimal digits of a check number. It equals `((33 * F + N) * 40503) & 0xffff`. On reading, exactly 32 lines, the last position and an exact match with the rebuilt marker are checked. After the marker is removed, only the empty padding beyond the original length is trimmed. New entries in intermediate lines stay in their places.

`_vb_fps` takes priority. In a file with this field, removing the marker requires a matching confirmation `_vb_rate_note`. A regular VOX write preserves even an exact match in the author's text. When a third-party editor has removed both fields, a deliberately copied valid marker in line 32 cannot be told apart from a service one. A modified or wrong code remains ordinary text.

[Component import](../src/io/component-read.ts) is checked against the source META. A damaged, repeated or larger than 8 KiB chunk leaves the notes unchanged when extracting components. A lone service marker without source notes does not offer to clear the notes of the current project. Recovery of a damaged model still reads geometry and palette without transferring animation.

## Local checks

- `node --test test/animation-rate.test.js test/components.test.js test/group-links.test.js` passed 32 checks. The [six new scenarios](../test/animation-rate.test.js) cover edge values, behavior on META loss, conflicts, regular VOX, VBOX and JSON palettes, subsets, edits and document immutability.
- `node --test --test-concurrency=1 test/browser/animation-rate.test.js test/browser/components.test.js` passed 7 Chromium checks on a repeat run without changes. In the first run, three waits for project opening exceeded the timeout before the dialog call. The [two new checks](../test/browser/animation-rate.test.js) include a width of 320 pixels, cancellation, checkbox state, download, reopening the data and an occupied field.
