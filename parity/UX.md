# Voxelbox workspace

The goal is to model and paint voxels while keeping the object itself, the active tool and the color in view. The behavior benchmark is the modeling scenarios of MagicaVoxel 0.99.7.2 and the [editor criteria](../specs/01-editor-mvp.md). This is Voxelbox's own interface. The [handoff ledger](INDEX.md) is maintained via scripts/flow.mjs.

## Agreements

- At the top are the file, the unsaved changes indicator, the "Model", "World", "Render" switches and history. The center belongs to the scene. The interface stays accessible while drawing without going to a separate page.
- On desktop there is an action strip on the left. Choose a tool, then shape and parameters on the right. World and render have their own panel in the same place. The canvas width is preserved when switching tabs.
- On the right, under the parameters, quick colors and the model stack are visible. The full 1–255 palette opens through the "Palette" tab or the "Color" label. In the active layer the text is brighter. Shift and Ctrl/⌘ extend the layer group. Visibility and locking are independent. The topmost visible occupied layer covers the lower ones.
- A mint selection indicates the active action. The world box is highlighted in amber. The X, Y, Z axes are marked by letter and color. The [first redesign](DESIGN.md), the [current composition](DESIGN-02.md) and the [height measurements](DESIGN-04.md) show how the interface changed.
- Navigation uses a single scene rectangle. A second canvas with the path tracing result is laid over the raster canvas. It never receives pointer events. Returning to the model hides it entirely.
- On a narrow screen there is one panel with switching between context, palette and layers. Changing the tab does not move the scene. Text names and tooltips are also available on buttons with only an icon.

## Verifiable scenarios

| Scenario | Expected result |
|---|---|
| Stroke and shape | V and B change the shape. E and P change the action. The chosen pair is visible, only applicable parameters are visible. |
| Precise palette | Choose index 255 and edit the color. Choose the same RGB again at another index. The eyedropper and color change respect the index. |
| Protection | Lock a layer and try to change voxels. The contents are preserved. Visibility and reading remain available. |
| Working with the stack | Create a layer, name it, move, hide, restore, duplicate, merge, undo. Select a group with Shift or Ctrl/⌘. |
| Region | Select a volume, adjust the Z bounds, subtract part of it. After switching to a mask, correction of the rectangular box is unavailable. |
| Placement | Copy to another layer, enter a coordinate outside the model, check that confirmation is forbidden. Move it back inside, rotate and confirm. Undo with one command. |
| Portability | Check a laptop, a phone and a wide display. Switch panels on the phone, change a layer and color, return to the brush. |
| Modes | Change projection and view, go to render, return to the model. The path-traced layer is hidden, the palette is available in both modes. |

## Controls

- On the left strip, click an action icon. Repeating the same action, for example P, returns from the palette to its parameters. On the right, under the quick colors, are the "Layers" and "Objects" tabs. In the second you can open a neighboring model without going to the world. Copying and deleting here apply only to the one selected model. For operations on a group, go to the world.
- Press **J** and choose "Angle, °". The inner arcs rotate around the axes, the outer ring turns the image in the screen plane, the free part of the circle works as a trackball. Cancel before confirming applies only to the draft. The [rotation description](ROTATION.md) has examples and the limitations of a discrete grid.
- **Ctrl/⌘ + =** and **Ctrl/⌘ + −** change the panel scale. Drag the border between a panel and the scene to change the width. **F12** restores the original sizes. In the view parameters you can choose an orientation cube or axes, and turn on a ruler. In render, the grid and edge buttons change image parameters, keeping the working view settings.

- Press **?** or open help in the "File" menu. Shortcuts for common commands use ⌘ on a Mac. Menu items are chosen with arrows, Esc closes the menu and returns focus.
- The action and brush shape are independent. For example, **P** then **G** paints a face. Switching shape keeps radius, mirrors and depth. In selection mode, **N** selects a connected region. Shift adds to the selection, Alt subtracts.
- Ctrl/⌘ and click on a layer name change the group membership, Shift sets a range. A double click opens the name for editing. Dragging a row records one reorder on release. On a touch screen a layer can also be moved with up and down arrows. Alt and click on the eye icon isolate a layer.
- The box under the list selects the occupied cells of the active layer. The label of the "Whole layer" button changes to "2 layers" and so on by the number of targets. This action repaints all occupied voxels of the corresponding layers, including those outside the selection box. On hover, the affected rows are highlighted. A locked or hidden layer blocks the whole operation. To change only the mask, press "Paint" on the strip under the scene. Undo and Redo of a simple repaint keep the mask.
- Under the scene you can see the number of selected voxels and actions on them. Four arrows open J mode with zero ΔX, ΔY, ΔZ. For absolute movement, press "Set position" and give the coordinates of the minimum corner. During placement, the availability of "Apply" takes into account only occupied voxels. Esc cancels, Enter applies the draft. A discrete shift without a mask acts on the selected layers. Rotation, reflection, repeat and scale without a mask apply to the active layer.
- The color swatch opens the system color dialog. The code next to it opens numeric HEX and RGB input. Changes apply after confirmation. You can move through palette cells with arrows, Home and End.
- On a phone the tabs are directly under the scene. The brush icon next to the projection button changes one-finger dragging from rotation to drawing. Two fingers pan and zoom the view.

## Face

To add, press G or the button with an arrow above a plane. Hovering over an available face shows a direction arrow. Grab any voxel of the surface with the left button and drag along the arrow. When the camera rotates, the direction changes on screen. To erase and paint, drag inward. In a view nearly straight along the normal, a vertical gesture is used, up to add and down to go inward.

The top strip shows the signed axes and the number of affected cells. The numbers change during movement. The grid edge, an obstacle, the mask and coinciding mirror copies are taken into account before release. The whole model counter changes after applying. Returning to zero creates no history step. A regular click without movement uses "Click depth". To add this first row to a drag as well, there is the "Include clicked layer" setting. With it, the gesture always leaves at least one row. [Video example](../out/gestures/index.html) and [check on six faces](EXTRUSION-QA.md).

If in painting mode the cursor points at another layer, a dashed line marks the face, and the coordinates and owner's name are shown at the bottom. Shift + Alt + click selects it without applying a stroke.

## Checks

December 28, 2026. The command `node --test test/browser/workspace.test.js` runs three end-to-end checks in Chromium with software WebGL 2. On a shared build, checked: group lock and repaint undo, layer isolation, preview outside the bounds, cancel and confirm of an offset, HEX change and rollback, index navigation, entering a name with spaces, Esc and preservation of the scene size when changing a mobile tab.

A visual run of the editor with the lighthouse covered 1440×900, 1280×720, 864×590, 390×844 and 320×640. The brush area, switching to palette and layers, selection, placement and keyboard help were inspected. A reduced browser window does not confirm ergonomics on a physical touch device.

[Color groups, gradients, rearrangement and palette exchange](PALETTE.md)

[Timeline, keyframes and animation import](TIMELINE.md)

While working with the brush, you can select the layer under the cursor with Alt+Shift and the left button. In selection mode this combination subtracts voxels from the mask.

## Profiles and interface verification

The **?** help offers the Voxelbox and MagicaVoxel profiles. The active profile updates tool and button tooltips. The search field filters actions and keys. On the "Bindings" tab, press the desired button and enter a new physical key without modifiers. Backspace or Delete remove the primary binding. Esc ends input. On a conflict, the original command stays accessible. "Reset profile" restores the standard bindings of the selected profile only.

In Voxelbox Ctrl/⌘+D duplicates, in MagicaVoxel it clears the selection. For the layer-under-brush command use Alt+Shift with the left button outside selection. Some system shortcuts may be intercepted by the browser or OS. All main actions are also available through the panels. Checked: conflicts, rejection of reserved codes, binding a letter, tool activation, reload and settings restoration.

An additional audit of the shared interface checked the model and world modes in Chromium at widths from 320 to 1920 px. A linked instance was created, moved along X, opened from the tree, objects were grouped and moved to a scene layer. After a remark about two voxels being written by mistake on a double click, choosing the working layer was moved to a separate combination.

## Clarifying the gesture target

If a face belongs to another layer, the layer name and the way to select it appear briefly above the scene. Shift + Alt + click selects the owner. On a touch screen the hint points to the layer list. Esc, a new gesture or a layer change dismiss the message. [Check on a lighthouse stripe](DESIGN-06.md).

The B brush usually applies a drag immediately. The ["Edit bounds"](BOX-GIZMO.md) checkbox leaves an editable box with six directions. Volume selection supports the same editing. Key variants and two-sided editing are shown in a separate instruction. For [merging layers through an intermediate one](MERGE.md), preservation of the current composition is checked.
