# DESIGN-09 · Main menu and appearance

[Open Voxelbox](../out/Voxelbox.html) · [Style and grid](DESIGN-07.md) · [Palette](DESIGN-10.md) · [Objects and layers](DESIGN-11.md) · [Summary](ITERATION.md)

The former "File" button had two columns and 26 actions with different purposes. In the right column the abbreviations OBJ and PLY stood in the same place as key shortcuts. Identical names hid different formats. In the new bar the user first chooses a task, then sees one group of commands.

| Section | Contents |
|---|---|
| [File](../out/Menu.png) | Eight commands. Create and open, library, save, backups, restore and example |
| Import | Adding a scene, model, image, frames or project components |
| [Export](../out/Export.png) | VOX model and VOX scene, exchange options, OBJ and PLY meshes, images, slices, components and other formats |
| View | Timeline, stamp library, console, appearance, view reset, key reference |

The list opens under the section name. After the first click, a neighboring section opens on hover. Names, including the file format, are on the left. Only working key shortcuts are on the right. A regular row is 33 px high, text size is 14 px. With a mouse, the first action is not outlined with a bright frame.

## Controls

- F10 focuses the menu bar. Left and right arrows choose a section. Down and up arrows open the list, Home and End go to its ends. Enter runs the action, Esc closes the menu and returns focus to its button.
- Below 800 px wide, the sections move inside one panel. There is no need to close the menu to switch between them. On a short screen the list scrolls. The section switcher stays visible.
- [Key shortcuts](../out/Shortcuts.png) use the notation of the current platform. The "Save as…" command is labeled ⇧⌘S on Mac and Ctrl+Shift+S on Windows. Search supports command names and shortcuts.
- [Appearance](../out/Appearance.png) opens through "View" or the sun button. Light, dark and system themes are available. Accents are mint, blue, violet and amber. The setting belongs to the browser profile. Project colors, the raster canvas, the file and history do not change because of it.
- Settings above the canvas are split into "Camera", "Canvas" and "Control". Each tab has its own fields. In render, the unavailable raster view tab is hidden. In the palette and scene options, everyday commands are separated from notes, files and renaming.

## Where to make changes

To update the screenshots, run `npm run capture -- --ui` on a system with hardware WebGL2. The script opens the real editor, selects menus, changes the theme and saves a screen of the model, world, render and materials. Print frame and animation export are not performed in such a run.

The repository contains the [menu bar](../src/ui/shadcn/menubar.tsx) and [popup panel](../src/ui/shadcn/preferences.tsx) components. The original [Menubar](https://ui.shadcn.com/docs/components/radix/menubar), [Popover](https://ui.shadcn.com/docs/components/radix/popover) and [Radio Group](https://ui.shadcn.com/docs/components/radix/radio-group) components from the shadcn/ui registry, new-york-v4 variant, were adapted. Accessibility and navigation are based on Radix. [Local styles](../src/ui/appearance.css) and [theme variables](../src/ui/theme.css) are used for the dense layout. The [shadcn license](../scripts/licenses/shadcn.txt) and [library notices](../scripts/licenses/appearance.txt) are included in the offline bundle.

The [action list](../src/ui/file-commands.ts) is connected to the real import, export and save handlers. Commands are available to the keyboard and F1 before the popup panel is opened. When the panel is closed, its rows are absent from the DOM. This removes the dependence of programmatic commands on the placement of hidden buttons.

[Loading](../src/ui/appearance.ts) happens on the first opening of the menu or appearance. React is mounted only in these areas. The other tools kept their existing DOM elements, now with shared typography, colors and states. This preserves the behavior of native file picker dialogs, hotkeys, the brush and pointer capture. Settings availability does not depend on the network.

The [menu bar checks](../test/browser/menubar.test.js) cover the keyboard, a quick repeated click, hover, save routes, focus return, import from the timeline and widths of 320–1440 px. The [theme checks](../test/browser/design-system.test.js) cover an OS theme change, blocked storage and reload. The Windows layout and touch gestures were checked in Chromium emulation.
