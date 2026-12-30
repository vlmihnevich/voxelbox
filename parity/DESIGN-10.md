# DESIGN-10 · Palette menu

[Palette](PALETTE.md) · [Navigation](../src/ui/palette-menu.ts) · [Styling](../src/ui/palette-menu.css) · [Tests](../test/browser/palette-menu.test.js)

The menu opens on a right click on a swatch or on the three-dot button. The first level has three groups of commands for selecting colors, working with voxels and the clipboard. Links to settings are at the bottom. Each section opens inside the same window.

- **Notes for Rows** keeps the previous row navigation with Tab, Shift+Tab and arrows. Enter saves the text, Esc cancels the current input.
- **Import and export** separates restricting import to the selected cells from choosing the export format. JSON keeps materials and notes. TXT and PNG carry colors.
- **Pre-built Palettes** show a preview grid of all 255 colors of the chosen palette. Changing the project requires pressing "Replace all colors".

## Keyboard

On the menu button, the down and up arrows start from the first or last command. In the list they skip unavailable commands. Home and End jump to the ends. Enter or the right arrow opens a section, the left arrow on the header button returns to the command that opened it. In an open section, Tab moves focus to the fields. Esc closes the menu.

While focus is in the command list, shortcuts act on the palette. Note fields keep the usual text shortcuts. Keys use the same [modifier notation](../src/ui/shortcut-label.ts) as the main menu.

| Action | macOS | Windows and Linux |
|---|---|---|
| Select all colors | ⌘A | Ctrl+A |
| Invert selection | ⌘I | Ctrl+I |
| Copy colors and materials | ⌘C | Ctrl+C |
| Paste colors and materials | ⌘V | Ctrl+V |

## Verification

Chromium screenshots in the light and dark themes checked the sizes 1440×900, 1280×720, 390×740 and 320×570. With a regular pointer the list height dropped from 701 to 540 pixels. At 320×570 the menu is 304 pixels wide. On touch devices rows grow from 33 to 38 pixels, and when height is short the list scrolls. The appearance of Ctrl labels was checked by substituting Win32 in Chromium on macOS.

The tests check commands and keyboard shortcuts, focus return, note editing, preview without changing the model, import and export, materials and undoing changes.

```sh
node --import ./scripts/ts-register.mjs --test --test-concurrency=1 test/browser/palette*.test.js
node --import ./scripts/ts-register.mjs --test --test-concurrency=1 --test-name-pattern='a group property edit|F1 import flags' test/browser/render.test.js test/browser/file-preferences.test.js
```
