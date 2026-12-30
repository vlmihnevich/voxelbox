# DESIGN-11. World object and layer menus

December 29, 2026. The menu opens with the "…" button next to the panel header and by right-clicking a row. At the top you see the object name and the number of its linked placements, or the layer name and the number of objects on it. When several objects are selected, their number is shown. The visible actions change with the selection and scene state.

The [world menu](../src/ui/world-menus.ts) separates properties, clipboard, visibility and order. For a simple model, the group expansion commands are hidden. A regular copy keeps a snapshot, copying a reference uses the current shape. Two actions are available for linked groups. "Separate components" keeps the references of nested models, "Unlink" separates the models too. When renaming, an example of the result with prefix and suffix is visible.

In the layer menu you can select its objects, move the current selection there or recolor visible models. Recoloring is unavailable on an empty layer. On right-clicking another row, the commands apply to that layer.

## Controls

- The up and down arrows open the menu from the keyboard and move focus over the available commands. Home and End go to the first and last item.
- A letter moves focus to the next matching command. Enter and Space execute it. Esc returns focus to the menu button, Tab continues moving through the panel.
- Keyboard shortcuts are displayed through a [common formatter](../src/ui/shortcut-label.ts). Their labels are placed in one column. For screen readers, the menu, group and menuitem roles are set, as well as aria-keyshortcuts.

For compatibility with the F1 console and context invocation, native buttons and a common [menu](../src/ui/menus.ts) handler are kept. The [styling](../src/ui/world-menu.css) uses shadcn/ui semantic tokens. Commands are set in a 14 px font, the row height is 33 px on a desktop screen and at least 40 px on a touch screen. A short window limits the list height. The menu itself scrolls.

## Checking

In Chromium, the light and dark themes were checked at a window size of 1360 × 840, a short window of 1000 × 476, names of up to 120 characters and the placement of keyboard hints. The Ctrl+Shift+C variant was checked by spoofing the browser platform as Win32 on macOS. There was no separate run on Windows.

```sh
node --import ./scripts/ts-register.mjs --test --test-concurrency=1 test/browser/world-menu.test.js test/browser/scene-recolor.test.js
```

The [menu checks](../test/browser/world-menu.test.js) cover independent and linked copies, pasting, unlinking with undo, renaming, layer settings, keyboard navigation, scrolling and the absence of horizontal overflow. The [existing world scenario](../test/browser/world-tools.test.js) additionally checks renaming several objects, collapsing and expanding a group, layer isolation and undo.
