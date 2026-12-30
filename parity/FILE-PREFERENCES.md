# CLI-08. Exchange settings in F1

In the current project the user can set the VOX contents, the export scope and the color matching method for the next import. Menu buttons and F1 use the same forms. A value can be read with the `set name` command, changed with `0`, `1`, `off`, `on` and toggled with `^`.

| Parameter | When the project opens | Where the result is visible |
| --- | --- | --- |
| `save_pal` | 1 | RGBA palette in VOX 200 |
| `save_mtl` | 1 | MATL materials |
| `save_render` | 1 | rOBJ light and render parameters |
| `save_camera` | 1 | Recorded rCAM cameras |
| `save_note` | 1 | NOTE notes. Without them the optional frame rate record in row 32 is unavailable |
| `import_pal_sel` | 0 | "Import into selected cells" on the palette panel and "Only selected colors" when importing components |
| `import_match` | 0 | Nearest RGB when transferring components and nearest project colors when adding a scene |
| `export_sel` | 0 | Selected objects instead of the whole scene in VOX settings, other formats and the quick OBJ, PLY and slices |
| `export_local` | 0 | One file per visible non-empty object of the current frame in a ZIP. `export_sel` is taken into account |

Example for separate models of the selected group without cameras.

```text
set export_sel 1 | set export_local 1 | set save_camera 0
o vox
```

To export the scene and recorded cameras again, run `set export_sel 0 | set export_local 0 | set save_camera 1`. Enter `o vox` as a separate line. Opening a modal window cannot be mixed with changes in one line.

## Boundaries

- The five write settings apply to "VOX scene" and "VOX settings…". The quick "VOX scene" always saves the whole scene. "VOX model" remains a flat VOX 150 with a palette. VBOX, the library, recovery and backups keep their previous contents. Screenshots and explicit JSON or TXT component exports are independent of the write flags.
- With both scope flags off, other formats start from the current view. The local ZIP contains separate models of visible objects without links, offsets, world orientation and animation. VOX cameras are converted into the coordinates of the corresponding model. Files with identical names are distinguished by a number in scene order. The limit for the archive's exported data is 256 MiB. To preserve the hierarchy and keys, choose the VOX world scope and turn off local coordinates.
- Importing a PNG, TXT or JSON palette through the panel and `i_pal sel` preserves the color order or indices. RGB matching applies to the add-scene and component import windows. For TXT materials without RGB, matching by number or order remains, with an explanation in the form. Losses when adding a scene require the same explicit consent as before. Loading a whole project, the stamp library and image voxelization have their own rules.
- F1 changes are published after the whole line succeeds. An error, a value query or a toggle do not create history steps and do not break redo. Preferences are shared by the models of one project. They do not carry over to another project. The palette panel checkbox takes effect immediately. In modal windows, shared parameters are updated after the import is applied or the result is handed off for download. Cancel does not change shared parameters. On reopening, VOX may show the previous scope of an unfinished form. Consent to write the frame rate is always requested again.
- The names and purposes of the nine bindings were checked against `config/ui/file.ui` of the local MagicaVoxel 0.99.7.2 Win64 distribution. Initial values, application to Voxelbox formats, storage in the project session and ZIP packaging are Voxelbox decisions. The behavior of the Win64 executable was not measured in this cycle.

## Verification

- [Settings module](../src/ui/file-preferences.ts), [local archive building](../src/ui/file-local.ts), [VOX and components](../src/ui/components.ts), [adding a scene](../src/ui/import-scene.ts), [palette panel](../src/ui/palette.ts), [quick VOX](../src/ui/files.ts), [other formats](../src/ui/exchange-export.ts).
- [Node](../test/file-preferences.test.js) checks all keys and operands, rollback on error, deferred publication, the absence of new steps and redo after undo.
- [Chromium](../test/browser/file-preferences.test.js) reads the downloaded VOX chunks, reopens the full VBOX, unpacks a ZIP with VOX, OBJ and QB, chooses the closer of two materials by RGB and checks canceling a palette import. An additional scenario closes the export right after the form is submitted and opens it again. The late result must be discarded.

The final local run on December 29, 2026: 23/23 Node, 28/28 Chromium, including reopening from IO-11. The style of the changed modules and tests was checked with Prettier.

```sh
node --test test/file-preferences.test.js test/components.test.js test/console-extra.test.js
node --test --test-concurrency=2 test/browser/{file-preferences,reopen-file,components,animation-rate,console-actions,import-scene,exchange,native-settings,scene}.test.js
```
