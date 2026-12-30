# DESIGN-07 and DESIGN-08. Editor components and layout

December 29, 2026. The "Lighthouse" scene, Playwright Chromium, interface scale 100%.

## How the styling works

The [theme](../src/ui/theme.css) uses the [shadcn/ui semantic variables](https://ui.shadcn.com/docs/theming). Light and dark modes define the same color pairs for surfaces and labels. The accent color is set separately. The scene background, voxel colors, palette and render settings remain part of the workspace and the model.

The main menu bar and the appearance panel use local [Menubar](../src/ui/shadcn/menubar.tsx), [Popover and RadioGroup](../src/ui/shadcn/preferences.tsx) based on shadcn/ui and Radix. The other editor elements work with the previous DOM nodes. Buttons, fields, checkboxes, sliders, tooltips and lists use shared [styles](../style.css). For [Native Select](https://ui.shadcn.com/docs/components/radix/native-select), the HTML select and option elements are kept. Browsers with base-select support also style the open list. In others the choice opens the system way.

The sun button opens the light, dark and system themes and four accents. The dark theme and the mint accent are on by default. The preference is stored in the browser separately from the project file. If the browser blocks storage, the chosen appearance applies in the current window until reload.

## Panels and keyboard

- The position of tools, inspector and layers is kept when changing the brush. The mode switcher and render tabs highlight the active segment. Panel and stack tabs are marked with a line. The current tree row gets a color marker and a backing.
- On a tablet with a tall side panel, brush shapes are shown with labels in a 3 × 3 grid. On a short phone, a compact strip leaves room for radius, mirror and brush settings.
- Tab moves focus between [button groups](../src/ui/toggle-group.ts). Arrows, Home and End choose an available button inside a group. Enter or space applies the choice. When the focus is on the canvas, Tab switches between model and world.
- In [help](../src/ui/keymap.ts), the section is chosen on the left. On a phone the section is available through a list. Search works across all sections at once and recognizes names and shortcuts, for example Ctrl+Shift+S. macOS and Windows shortcuts use the same notation as the main menu. The "Bindings" tab keeps the configuration of individual keys and the conflict check.

## Check

Snapshots on a 1440 × 900 desktop screen cover "Model", "World", "Render", theme and accent change, the menu, camera settings and color correction. The compact layout at 990 × 700 and the touch windows 320 × 640, 390 × 844, 850 × 860 and 1024 × 768 were additionally checked. Touch input was emulated in Chromium. Key notation variants were checked by substituting navigator.platform in a test page.

The [browser scenarios](../test/browser/design-system.test.js) check group control, help, key notation, popup panel bounds, theme choice and restoration, reaction to OS settings and denied storage access.

```sh
node --import ./scripts/ts-register.mjs --test --test-concurrency=1 test/browser/design-system.test.js test/browser/design04.test.js test/browser/material-layout.test.js
```

Six design-system checks, three design04 and one material-layout passed. At widths of 800, 850 and 990 px, the visibility of "File" was rechecked after fixing a conflicting style. In these windows the page width matched the window width.

By the colors computed by Chromium, the contrast of body text to the background was 14.43 in the dark and 15.00 in the light theme. For secondary text on the same background, 7.98 and 5.70 were obtained respectively. For the label on the primary action button, the minimum result across the eight theme and accent combinations was 5.30. The measurements apply to these color pairs.
