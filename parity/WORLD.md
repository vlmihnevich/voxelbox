# World tools

[Tasks WORLD-04 and WORLD-05](INDEX.md) · [Scene structure](SCENE.md) · [Checks](AUDIT.md)

In "World" mode, four tools are on the left strip or, when width is short, above the tree. Their state is not written to the project. Switching the tool, going to model or render and changing the document reset an unfinished repeat.

| Tool | Actions |
|---|---|
| Move | In the regular profile, drag an object or an axis. Shift creates a linked copy, Ctrl lets you drag a nested model, Ctrl+Shift creates an independent copy. In the MagicaVoxel profile, a click on a model selects it, and moving goes by an axis or along a surface with Ctrl. |
| Box, M | Start a box even over a model. Objects of the current level whose centers fall inside the box are selected. Shift adds to the selection, Shift+Alt excludes. |
| Repeat, N | Drag the circle of one of the X, Y, Z colors to change the number of copies. The square on the same axis changes the interval in voxels. Shift during the gesture enables repeat in both directions. Numeric fields and arrows with PageUp and PageDown are available. |
| Stamp, P | Choose a sample from the list or press "Stamp in World" in the library. Point at a voxel face or the floor and release the left button. While working with another tool, use Ctrl+Alt with a drag. The − / + keys rotate around Z, 9 / 0 around X, Home resets the rotation. All three axes are available in the panel. |

## Moving onto a surface

Open the camera settings above the scene, go to the "Control" tab and expand "Object control". You can choose the double-click action, the type of copies with Shift and the move mode with Ctrl. The settings are stored separately for each keyboard layout. They do not create steps in the project.

In the MagicaVoxel profile, dragging with Ctrl places the selected group on the surface under the cursor. Contact is by the outer edge of its common box. If there is no object under the cursor, the floor plane serves as the support. When looking strictly parallel to the floor without a support object, no move is performed. Ctrl + Shift moves a copy. The choice of linkage is determined by the "Shift creates a linked copy" setting. While dragging, the copy is highlighted separately and the original stays in place. Esc cancels, releasing creates one operation. The link was also checked through [Save As in the original](NATIVE.md).

In F1, `set b_drag_ref 1`, `set b_switch_obj 0` and `set b_obj_wrap_space_x 4` are available, with the axis replaced by y or z. In an active repeat, numeric settings and the gesture stay a draft until confirmation. Esc does not carry temporary values over to the next gesture.

## Color and sizes of several objects

Click a layer name in the right panel. "Recolor layer" applies the current index to the occupied cells of visible models to which exactly this layer is assigned. The color chip next to the name changes only the layer label. In the tree menu, "Recolor the selected ones" works on the selected objects, including the contents of groups.

Hidden local layers stay in the saved project with their previous colors. A locked target cancels the whole operation. If another model or a neighboring key uses the same geometry, the change separates only the needed references. On an intermediate frame of an animated shape, a new key appears. If in a linked group the change would touch an object outside the selection, first separate the group's composition. One undo restores the original links and colors.

In the tree menu, press "Resize to voxels". The editor removes the empty margins around each object. Hidden layers take part in computing the sizes. For several shapes of one object, a common box relative to the local center is kept. When sizes change, the position of cells in the world is preserved, including between keys with integer interpolation. The [cropping check](../test/scene-fit.test.js) iterates over frames from 0 to 360 in a scene with rotated groups and loops.

If you open render from the world, the "Layers" tab toggles the visibility of the layers of the whole scene. This lets you, for example, temporarily remove boats or lighting. You can return to the previous visibility via undo.

## Repeat

The fields give the number of **additional** copies. For example, for an object 8 wide with an interval of 2 and one copy along X, the center of the new instance moves by 10 voxels. A negative number changes the direction. In two-sided mode, one copy along X and one along Y give a 3 × 3 rectangle including the original.

Before applying, blue outlines and semi-transparent models are visible on screen. Enter or "Apply" writes the whole array as one change. Esc cancels it without changing the document history. The result contains the selected instances with their nested objects and keys. If the link checkbox is cleared, each new position gets its own copies of the models. The step is taken from the world bounds of the whole selection in the current frame.

The panel accepts up to 63 copies in each direction and intervals from 0 to 256. On one placement, the command adds up to 4096 nodes including nested groups. Other placements of a linked group count toward the overall tree limit. With more than 128 visible copies, only outlines are shown before applying; with more than 256 positions, the overall bounds. These limits apply to the current Voxelbox implementation.

## References, tree and paste

- Ctrl+H hides the selected objects or brings them back. Ctrl+Shift+H shows objects and layers. To work with one branch or layer, right-click the row or open the section menu. Sorting the tree by name, collapsing branches and renaming with a common prefix or suffix are also available there.
- Tab enters the selected group or opens a model, Shift+Tab leaves the group. The arrow to the left of a group name collapses the branch, the one on the right enters it. In the "Hierarchy and Clipboard" section you can move the selection to another group or to the root. Reparenting a group to its own descendant is forbidden.
- Ctrl+C saves an independent copy. Ctrl+Shift+C remembers a reference. Ctrl+V pastes into the open level. "Current frame" copies the poses and geometry visible at the current time without keys. When the parent changes, world coordinates are preserved. For an animated target group, additional keys may be required, up to all 361 frames.
- Linked groups share child objects and each group has its own position. The ×2 mark next to a group name means two placements. When entering such a group, a hint appears above the tree.
- A stamp stays in the open group. Rotation, position on a face and the paste result are calculated in world coordinates. "As a link" is available for a sample linked to an existing model. After the source model is deleted, the library keeps an independent copy.

## Linked groups

Select a group and press "Associated instance". Move or rotate the resulting group. The second placement keeps the original pose. Enter either of them and move a child model. The other group repeats the shift in its own local coordinates. If one of the groups was rotated, the directions in world coordinates may differ.

Each placement has its own name, layer, visibility, lock, position and root transform keys. Inside, the branch composition, order, names, properties, local transforms, voxel values, shape keys and animation stay shared. Creating an object or stamp, deleting, grouping, repeating and importing a scene inside a group propagate to its placements. One undo restores all affected branches. This also applies to creating a new key on the first stroke between shape keys.

To change one group, select its root and use one of the commands.

| Command | Result |
|---|---|
| Ctrl+T or "Separate the group’s composition" | Composition and local poses become independent. References to model geometry and explicitly linked subgroups are preserved. |
| Ctrl+Shift+T or "Unlink" | The selected branch gets independent models, including models from shape keys. Nested groups are also separated. |
| Ctrl+C, then Ctrl+V | The new branch is not linked to the original. Links between objects inside the copy itself are preserved. |

If you edit the same child object through several placements at once, the results in local coordinates must match. For example, a shift along world X in two differently rotated placements may give different local shifts. The editor rejects such a command entirely. Change one branch or separate it first.

### Saving and boundaries

VBOX stores the expanded tree with a `groupRef` link number at the roots of linked branches. Before writing, the composition and consistency of local data are checked. In VOX each placement has its own `nTRN`, and the contents are written into one shared `nGRP`. When reading, identical geometry of different groups is not taken as a sign of shared structure. Old projects without a link number keep the previous independence of branches. Importing a whole scene assigns new numbers to the links. On selective export, incomplete branches are saved separately.

You cannot paste a reference into the group itself, create an indirect loop or delete the last model through linked branches. The expanded tree allows up to 100,000 nodes, with depth from level zero up to 128. The size after propagating edits is checked before additional instances are created. On refusal, the document and history are preserved, including when the palette and tree are changed at the same time.

## Subtraction and color replacement

The option for a one-off action is to select objects together and specify the "Base". For sequential selection, first select the subtracting or coloring objects and press "Set as operands". Then select the base. A blue mark in the tree shows the pinned operands. They can be reset or kept in the scene with the "Keep operands" checkbox.

On color replacement, the object higher in the tree takes priority at intersections. Subtraction removes a base cell if there is at least one operand voxel in the same place. The result is one model on the current frame. Inside a rotated group, the result keeps the world placement of the original cells. The other boolean commands apply to the whole selection. The size of the combined grid is limited to 256 voxels along each axis.

## Verification

- [Unit scenarios](../test/world-tools.test.js) reproduce array bounds, unlinking a model used only through keys, six directions of stamp placement, moving between moving parents, palette rearrangement and removing the preview before a clean frame.
- [Actions in Chromium](../test/browser/world-tools.test.js) use regular gestures on the canvas and check saved VBOX files, undo, base selection, group control, names and visibility. The interface was also inspected at 1280 × 720 and 390 × 844.
- [Linked group scenarios](../test/group-links.test.js) check both sides of a link, nested repeats, moves and local loops over 361 frames, import, selective export, incompatible changes and tree boundaries. The [browser check](../test/browser/group-links.test.js) opens a group, edits a child object, checks loop rejection, both ways of unlinking and the number of `nGRP` chunks written.
- The [external ogt_vox reader](../test/interop/check.mjs) checks two placements of a shared animated group, four model instances and ten time points. An additional run was done on [25 examples](VOX.md), including 15 distribution files. The external file `test-transform.vox` was used to check a shared nested model in four mirrored placements.
- Key bindings and modes were checked against the text description of the 0.99.7.2 release configuration. No behavior comparison with the running Win64 program was performed here.

```sh
node --test test/world-tools.test.js test/group-links.test.js test/scene.test.js test/qa-scene.test.js test/library.test.js
node --test --test-concurrency=1 test/browser/world-tools.test.js test/browser/group-links.test.js
VOXELBOX_GROUP_FIXTURE=/path/to/test-transform.vox node --test test/group-links.test.js
node test/interop/check.mjs --bake /path/to/ogt_vox.h
npm run test:e2e
```
