# Shader arguments and repetitions in F1

[CLI-09](INDEX.md) · [Shader library](SHADERS.md) · [Console](COMMANDS.md) · [Project sets](COMPONENTS.md)

## How to modify a program

1. In model mode press C or enter `xs_load` in F1. Choose "Wave". Hovering over the "Waves" field shows the name `xs_arg_0` and the range from 1 to 12.
2. Close the editor and enter `set xs_arg_0` in F1. The console shows the current value. Before the first change it is `xs_arg_0 3`.
3. Enter `set xs_arg_0 5 | set xs_iter 2`. The values go into the "Wave" draft. A dot in the list and the "Draft · xs" label mark the changes. The model stays as it was.
4. Run `xs` as a separate line. Another way is to open the editor and press "Apply" or "In the scene". In the preview, expand "Arguments and repetitions". Field changes are also visible when returning through "Code". Esc cancels the preview, keeping the draft values.
5. Undo reverts the voxel changes. To restore the original arguments, repetition count **and code**, choose "Reset" in the editor and confirm.

## Which values are used

| Action | Code and arguments | Repetitions |
|---|---|---|
| `xs`, "Apply", "In the scene" | Current draft | "Repetitions" field |
| `xs custom` | Current draft | One pass |
| `xs -n 4 custom 7` | Current draft, first value 7 for this call only | Four passes |
| `xs wave` | Original "Wave" example | One pass |
| `xs "My set/Stones"` | Saved library entry | Saved number of passes |

The console refers to the program selected in the editor. Running by name does not switch the selection. When switching programs, drafts stay separate until the tab is reloaded. For permanent storage, save the program to the library or separately store the arguments in the project. Simple editing through F1 does not overwrite these entries.

## Input limits

- The names were checked against the 17 shader window bindings from `config/ui/file.ui` of the MagicaVoxel 0.99.7.2 package for Windows. `xs_arg_0`…`xs_arg_15` and `xs_iter` are available. The bindings and Voxelbox behavior were checked. Command execution in the Windows version was not compared here.
- Field numbering starts at zero. For parameters declared via `// arg`, the editor's range and step apply. With direct access to `iArgs` or `i_args` without metadata, the editor provides 16 numeric fields. If a shader combines declarations with direct access to additional indices, those fields appear too. Accessing a missing field gives an error.
- `set xs_iter` accepts an integer from 1 to 64. Arguments in F1 are subject to the general console number bounds from −1048576 to 1048576. The decimal separator is a point. The value can be read in the same line right after setting it, for example `set xs_iter 3 | set xs_iter`.
- On an error in any part of the line, parameter and document changes roll back together. An empty or unsuitable draft field can be fixed through F1. Until it is fixed, running `xs` is rejected before a worker is created.
- Program import and `set` commands do not run the shader. After explicitly switching to "In the scene", field edits update the preview. Writing to the layer requires "Done".

## Checks

[Console link](../src/ui/shader-settings.ts) · [Editor](../src/ui/modifiers.ts) · [Preview](../src/ui/shader-brush.ts) · [Program selection](../src/ui/console-effects.ts)

```sh
node --test test/shader-settings.test.js test/console-extra.test.js
node --test --test-concurrency=1 test/browser/{shader-settings,shader-library,live-shader,console-extra,components,native-settings}.test.js test/editor-browser.mjs
```

In the [Chromium check](../test/browser/shader-settings.test.js) a test program modifies one cell. The color index equals the sum of the first and last arguments plus the pass number counted from zero. With values 7.25, 3.75 and three repetitions, the commands `xs Paint`, `xs custom`, `xs -n 2 custom`, `xs` gave 4, 11, 12 and 13 respectively. Between runs, one Undo returned the empty model. In the [transaction check](../test/shader-settings.test.js), a failure after a voxel change kept the draft and the ability to Redo.
