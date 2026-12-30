# Local shader library

[Task SHADER-02](INDEX.md) · [Commands and GLSL](COMMANDS.md) · [Project argument sets](COMPONENTS.md)

In model mode, press C or open "Layer operations → Voxel shader → Open GLSL editor". At the top of the editor there is a shared list of the built-in examples and your programs. The text below the list shows the command for F1.

## How to add your own program

1. Press "Files…" and select one or more `.glsl` or `.txt` files in UTF-8. The "Folder…" button, in supported browsers, adds the files of the selected folder and its subfolders. The extension is dropped. For example, `Set/Rocks/Granite.txt` gets the name `Set/Rocks/Granite`. Nested names make it possible to distinguish several sets with identical shader names.
2. After import, the first added program opens. If you continued typing or selected another shader while the files were being read, the editor keeps the current content. All new programs appear in the list. On name collisions the new records get numbers, for example `torus-2` and `torus-3`. Built-in names remain reserved for the examples and the `custom` command.
3. Change the code, arguments or iterations. A dot in the list marks a draft. When you switch programs or close the editor window, drafts remain available in this tab **until reload**. "Reset" restores the original record after confirmation.
4. To add an example or your own text to the library, press "To library…". For a local record, the "Save…" button suggests the current name. Confirm the replacement or give a free name to create a copy. Renaming keeps the draft. Before deleting, save or reset it. Deletion requires confirmation and is not part of the project history.
5. "Download code" exports the editor contents to a separate `.glsl` file. Arguments and iterations changed in the numeric fields are saved together with the program in the library. To transfer parameters separately, use [argument sets](COMPONENTS.md).

## How to run

Selecting in the list, reading a project and importing files do not start computations. "Apply" or Ctrl/⌘ + Enter processes the layer with its current mask. "In the scene" opens a preview. Change the region and arguments, return via "Code" or finish the computation with the "Done" button. Esc cancels the preview. A voxel change is recorded as one Undo step.

In the F1 console, give the full name. For a name with spaces, use quotes. Typing `xs` with the start of a name and Tab inserts the first match from the suggestions.

To change [parameters of the current draft](SHADER-SETTINGS.md), hover over the desired field in the editor. A tooltip shows the name for F1. For example, for "Wave" the command `set xs_arg_0 5 | set xs_iter 2` sets five waves and two passes. Then run `xs` as a separate line. The command `xs wave` still runs the original example.

| Command | Result |
|---|---|
| `xs Set/Rocks/Granite` | Run the saved code with its arguments and iteration count. |
| `xs -n 2 "My set/Granite" 4.5` | Run two passes, changing the first argument for this run only. |
| `xs -prev Set/Rocks/Granite` | Read the previous frame according to the [console rules](COMMANDS.md). |
| `xs` | Run the current text with the panel's arguments and iteration count. |
| `xs custom` | Run the current text with the editor fields, including unsaved edits. One pass by default. |

## Boundaries and recovery

- The library belongs to the browser and the application address. The code does not go into the scene file. When changing browser or address, or switching to the standalone HTML, a different library may open. Download important programs before clearing browser data.
- Up to 128 programs and 2 MiB for the whole JSON record are allowed. One program gets 64 KiB of source text, up to 16 numeric arguments and from 1 to 64 passes. Code is executed by the existing GLSL ES 3.00 handler in a Worker with WebGL 2 and a time limit. Syntax is checked at run time.
- A name is up to 128 characters. Each part starts with a letter, digit or underscore. Spaces, hyphens, parentheses and dots are also allowed inside. Case of local names is ignored in lookup. A file with a purely numeric name gets a `_` prefix, to distinguish it from a pass count. The `/` character separates parts of a name. The `xs` command searches only in the library memory, without reading files or requesting URLs.
- Other extensions are skipped. If one of the shaders is empty, contains a zero byte, cannot be read as UTF-8 or violates the limits, the whole batch is rejected. When space runs out, the previous record is preserved. If another tab has already changed the library, download your drafts and refresh the page. When storage is unavailable or the catalog is damaged, the editor reports a temporary mode. In this mode, changes are available until the page is reloaded.

## Checks

[Storage](../src/io/shader-library.ts) · [Panel](../src/ui/shader-library.ts) · [Execution](../src/ui/modifiers.ts) · [Data checks](../test/shader-library.test.js) · [Chromium scenarios](../test/browser/shader-library.test.js)

```sh
npm test
node --test --test-concurrency=1 test/browser/{shader-library,live-shader,console-extra,components}.test.js test/editor-browser.mjs
```

The checks cover carrying arguments, iterations and code between editor openings, duplicate names, read and write failure, working with drafts, selection in F1, running through a Worker and returning to the original model. For a manual check of narrow windows, set the environment variable `SHADER_SCREENSHOT=/private/tmp/voxelbox-shader-library` when running the Chromium scenario. You get screenshots of the dialog at window widths of 1280, 390 and 320 pixels.
