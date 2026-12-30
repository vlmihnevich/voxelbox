# Next version of the editor

| Stage | Architectural decision | Acceptance |
|---|---|---|
| 1. Spatial view | Three.js handles the camera, grid, lighting, cube instances and bounding boxes. A screen ray picks cells through the existing DDA. | While rotating and zooming, a click still lands on the visible face. Navigation does not rebuild the model. |
| 2. Layers | One document, a shared palette and dimensions. Each layer has its own volume, name and visibility. The last visible layer in the stack takes priority in a shared cell. | Create, name, duplicate, reorder, hide and delete a layer. Editing the active layer and undo leave the others intact. |
| 3. Volume tools | Two corners define an inclusive box. The buffer holds a snapshot of the occupied cells with relative coordinates. Paste and move show the destination before confirmation. | Copy a region into another layer, offset it along X/Y/Z, confirm and undo with one command. Overlap and going out of bounds are handled for the whole fragment. |
| 4. Saving | A Voxelbox project saves all layers. For MagicaVoxel, the visible composite is exported as a single VOX 150 model. | After opening the project, order, names, visibility, coordinates and indices match. Exporting visible layers does not clear the project's unsaved changes indicator. |

The next extension after these stages is rotating and mirroring the selection. They will be able to use the same fragment snapshot and the same write operation. A future path tracer receives the visible voxel composite and the palette through the model interface.
