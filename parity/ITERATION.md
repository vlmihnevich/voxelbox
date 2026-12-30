# The editor after independent comparison

December 29, 2026 · [Open the editor](../out/Voxelbox.html) · [Compare "Before" and "Now"](../out/Actions.html) · [Compare nine frames](../out/Comparison.html) · [Ledger](INDEX.md)

Four separate menus appeared on the editing screen. Commands for creating, opening and saving are gathered in **File**. Data exchange is split between **Import** and **Export**. **View** holds the timeline, stamp library, console, appearance, panel reset and keyboard reference.

[![Menu bar and the open list of project commands](../out/Menu.png)](../out/Voxelbox.html)

[Export](../out/Export.png) · [Light theme](../out/Appearance.png) · [Keyboard shortcuts](../out/Shortcuts.png) · [Menus and components](DESIGN-09.md)

## What changed in the work

- With the MagicaVoxel profile enabled, **Esc** outside a gesture keeps the mask. **Ctrl/⌘ + D** removes it. While a mask is active, Delete removes only the selection. Without a mask, Delete clears the active layer. N selection starts from color. Ctrl with dragging moves the selection across the grid edge.
- Regular VOX copies with identical geometry are edited separately. Linked instances keep one editable shape and a shared key track. If links have already changed in an old export, open the source VOX again.
- In the MagicaVoxel profile, scaling and repeat extend the grid within allowed limits. Rotations of the whole model take unoccupied margins into account. Thin details are preserved on reduction. The G key drops the whole assembly while keeping height differences.
- In the same profile, **Fill** and primitives replace the contents of the area, and dilation and erosion take 26 neighbors into account. The Voxelbox profile keeps adding to the shape and 6 neighbors. The profile is chosen via **View → Keyboard shortcuts → Profile**. It affects the behavior of these tools.
- For the render, the passage of light through colored glass and the initial shadow state on VOX import were revised. The regular canvas view still uses a separate raster renderer.

## How the work was distributed

| Participant | Work and handoff to QA |
|---|---|
| Claude Code · Editor | [GAP-01, GAP-04](GAP-01.md) · deletion, mask, move with crossing the boundary |
| Claude Code · Core | [GAP-07, GAP-08](GAP-07.md) · fill, primitives and filters |
| Claude Code · Scene | [GAP-09, GAP-10](GAP-09.md) · assembly support, alignment, paste and boolean operations |
| Codex · IO | [GAP-02, GAP-03](GAP-02.md) · independent and linked shapes, animation. Second stage — [object and layer menus](DESIGN-11.md) |
| Codex · Model | [GAP-05, GAP-06](GAP-05.md) · size, center, scaling and cropping. Second stage — [palette menu](DESIGN-10.md) |
| Codex · PrincipalDesigner | [DESIGN-07, DESIGN-08](DESIGN-07.md) · component system, grid, typography, help, adaptivity |
| Coordinator | [DESIGN-09](DESIGN-09.md) · Menubar and appearance. Color commands, [glass](GAP-13.md), interaction of history and masks, acceptance of six directions and the release check |

## Actual results

The [original series](REF-06.md) compares local cells, indices, palette, grid sizes, position and a number of scene fields. The historical version is `34731ab`. The control inputs and all MagicaVoxel results remained byte-for-byte unchanged. The right side of the new comparison was obtained by browser input and downloading files from the modified Voxelbox.

| Series | Matched before | Matched now |
|---|---:|---:|
| Grid 9 × 7 × 5 | 8 of 29 | 29 of 29 |
| Grid 8 × 8 × 8 | 8 of 29 | 29 of 29 |
| Assembly | 6 of 14 | 14 of 14 |
| Overlapping objects | 2 of 7 | 7 of 7 |
| Total, including four controls without edits | **24 of 79** | **79 of 79** |

The same 79 actions were repeated with the network disabled in the standalone HTML. All bytes of all 79 files matched between the server and standalone versions of Voxelbox.

The [viewer](../out/Actions.html) has seven more examples on user gestures and file transfer. In five the result now matches. For [Esc and Delete](../out/Actions.html#Esc), 357 of 441 cells remained in both cases. For [regular copies](../out/Actions.html#Copies), recoloring affected only the first object. For the [animated reference](../out/Actions.html#Keys), an edit on frame 1 changed both instances. Two additional checks confirmed [selecting both areas of one color](../out/Actions.html#Region) and [moving 24 cells across the edge](../out/Actions.html#Drag).

**Render.** Nine pairs of 960 × 800 PNGs are within 5%. For the three glass panes, at 64 samples the error dropped from 8.39% to 2.51%, at 256 samples from 8.09% to 1.67%. The largest difference across the whole series was 4.03%.

## Remaining differences

- [GAP-11. Key recording](../out/Actions.html#Record) remains queued. When editing on an existing key, Voxelbox records the change automatically. The original editor needs one more F5 to save into the key. If you press it, both editors save a single-color frame.
- In the [loop comparison](../out/Actions.html#Loop), different gestures are compared. J → "Loop" keeps the wrapping within the selection. To move across the edge of the whole model, use Ctrl and drag. The arrow keys can still shift the selection differently.
- [Extrusion](EXTRUSION-QA.md) counts steps from zero by default. The behavior with an extra layer is enabled in the brush parameters.
- Safe refusals when changing bounds and moving the shared support are described [in the transform limitations](GAP-05.md). In boolean operations on an animated model, the current shape is taken into account. The limits of the [world check](GAP-09.md) and the [overall matrix](COVERAGE.md) remain.

The number of matched pairs does not determine the parity percentage for the whole editor. Both check stages are available offline. The comparison header lets you download the archive of the chosen stage.

## How to repeat

```sh
npm ci
npx playwright install chromium
npm test
npm run build
npm run test:audit
npm run test:e2e
node test/reference/paired-light.mjs measure out
```

[Source data](measurements.zip) · [Repeat measurements](verification.zip) · [Independent VOX analysis](../test/reference/observed.mjs) · [Repeat run check](../test/reference/verify-iteration.mjs)

For a new check of browser commands on the original inputs, follow the [replay instructions](REF-06.md). To check the standalone HTML with the network disabled instead of the local server, set `VOXELBOX_REPLAY_OFFLINE=1`. A follow-up edit of a copy in MagicaVoxel needs the output files themselves and a [separate program](NATIVE.md). The repeat run archive collects files on which these changes have already been made. Recalculating PNG metrics requires FFmpeg and frames from the out directory.
