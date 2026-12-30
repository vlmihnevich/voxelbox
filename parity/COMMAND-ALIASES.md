# Menu commands in F1

[CLI-12](INDEX.md) · [Console reference](COMMANDS.md)

## Panel control

| Enter in F1 | Result |
|---|---|
| `ui dpi` | Toggles "High resolution" of the working view. The screen density is used, capped at 2. The interface scale and OS settings stay the same. |
| `set ui/scene.ruler` | Shows or hides the camera ruler. |
| `set ui/scene.cube` | Toggles "View cube" and "Hide". If axes are selected, the first press shows the cube. |
| `set option_import patt_match` | Toggles "Select similar colors when opening a set" in the stamp library. Choosing files remains a separate action. |
| `set pt_mtl _trans` | Reads `pt_trans` of the active material. Available for glass and blend. |
| `set pt_mtl _trans 0.6` | Sets the transmission coefficient. Range from 0 to 1. The same material editing scope applies as for `set pt_trans 0.6`. |

Run the first four toggles one at a time. They do not create a document history step. The application remembers ruler visibility and the cube choice in local browser settings. A material change can be combined with other edits. For example, `set pt_mtl_t glass | set pt_mtl _trans 0.6` assigns glass and sets transmission in one Undo step. On an error the whole line is rolled back.

## Sprite import

Enter `i "<drop>" | opack loop`. A file picker opens for importing animation frames. The quotes around `<drop>` are optional. For a sprite sheet, specify the number of columns and rows. Set the keyframe step and frame rate. The "Create project" button opens the frames in a **new project** with looped playback. If the current project has unsaved changes, the usual project change confirmation applies.

`<drop>` means manual selection. The command does not read files by path. It does not add models to the current scene and does not enable separate object channel loops. For selected objects of the current scene there is `opack xform`. A standalone `opack loop` returns a hint about import. In the checked configuration it occurs only as part of the import command.

## Closing a menu

At the start of a line you can specify `set ui/popup_pal.hidden 1` and, after a separator, one action of that menu. For example, `set ui/popup_pal.hidden 1 | pal_sel all` selects all colors and closes the palette menu. If the menu is already closed, the selection is still performed. The prefix can be used on its own to close. Only the value `1` is allowed.

| Name in the `set` command | Which menu is closed | Example action |
|---|---|---|
| `ui/popup_anim.hidden` | Keyframe editor or timeline settings | `asel all` |
| `ui/popup_outline.hidden` | World objects | `oexpand 3` |
| `ui/popup_layer.hidden` | World layers | `lay_vis -1 -2` |
| `ui/popup_pal.hidden` | Palette | `pal sort -v-sh` |
| `ui/popup_import.hidden` | "File" menu with import actions | `i_model "<drop>"` |

[Explicit mappings](../src/ui/console-aliases.ts) of names and actions are defined. Arbitrary access to interface elements is forbidden. The special pair for sprite import is handled as a single dialog opening. Additional commands in such a line are rejected.

## Checks

In the 19 `config/ui/*.ui` files of the MagicaVoxel 0.99.7.2 Win64 package, after excluding comments, 253 `onClick` (including numbered variants), `onEnter` and `onResize` handlers were found, 241 distinct strings. 40 of them contain a menu closing prefix. The [configuration check](../test/console-aliases.test.js) parses these 40 expressions without executing them. The [binding reconciliation](../test/qa-reference.test.js) checks all 192 distinct names from `bind`. Button commands are counted separately from these parameters.

The [Chromium scenarios](../test/browser/console-aliases.test.js) check the toggles, the states of menus and their buttons, the absence of keys on an empty timeline, key selection after adding, preservation of edits when import is cancelled and the result of importing two frames. This is a check of Voxelbox and a parse of the source configuration. The behavior of the Win64 executable was not checked in these scenarios.

```sh
VOXELBOX_REFERENCE_09972=/path/to/MagicaVoxel-0.99.7.2-win64 node --test test/console-{aliases,actions,extra}.test.js test/qa-reference.test.js
node --test --test-concurrency=1 test/browser/console-{aliases,actions,extra}.test.js test/browser/box-gizmo.test.js
```
