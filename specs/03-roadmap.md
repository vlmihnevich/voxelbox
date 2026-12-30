# Development stages and further scope

## First release

| Stage | Result that can be checked |
|---|---|
| 1. End-to-end prototype | Create a grid, place the first voxel on the floor, select a face, delete a voxel, rotate the camera. Save a minimal VOX and open it in MagicaVoxel. In the reverse direction, check the export of one model. Fix the target platform and test configuration. |
| 2. Working tools | Build and paint a lantern. Box, volume selection, clipboard, move and history pass scenarios E1–E8. |
| 3. Readiness for handoff | Opening, saving and handling of unsupported data and failures pass the checks of the file contract. The full scenario runs on the target platform. |

## Candidates after the first version

This is a preliminary order. Each row defines a separate user result that can be assessed before inclusion in a release.

| Direction | Candidate features | Example result |
|---|---|---|
| Modeling tools | Lines and circles, round brushes, face extrusion, axis mirroring, selection of a connected region and color, rotation, mirroring, scaling, cropping and fitting bounds, shell and cavity filling | Draw a symmetric hull, extrude a protrusion and change the color of one connected part |
| Palette and stamps | Gradients, sorting, group edits, palette import, stamp from a selection, stamp rotation and repetition | Assemble a facade with repeating windows and change its color scheme |
| Multi-object scene | Scene tree, groups, layers, visibility, independent and linked copies, precise placement and alignment, boolean operations, model library, extended VOX | Assemble a street of repeating houses and change all instances of a window with one edit |
| Exchange and publishing | OBJ voxelization, image import, OBJ/PLY, slice and point cloud export, isometric PNG and transparent background | Pass an object to a 3D package and get a game sprite from it |
| Materials and rendering | Metal, glass, emission, volumetric media, sun, HDR environment, shadows, path tracing, optics settings, denoising and final frame | Get an image of a lantern with a glass shade and a lit surface under it |
| Animation | Geometry and transform keys, local and global timelines, range playback, import of a sprite series, frame output and orbit | Animate the lantern's movement and the flickering of its shade, export a series of frames |
| Procedural tools | Parametric brushes and generators, noise, masks, iterations, batch processing | Repeatably generate terrain variants from one set of parameters |
| Convenience and safety | Auto-recovery, configurable keyboard shortcuts, camera slots, localization, extended display settings | Restore an unfinished model after a crash |

The scene will require extending the document model and the VOX contract. Object animation will need a representation of transforms over time. Static sprite export can be implemented on the existing model view before path tracing appears.

[MagicaVoxel features by version](https://ephtracy.github.io/mv_main.html) · [Tools from the official interface dictionary](https://raw.githubusercontent.com/ephtracy/voxel-model/master/language/english/dict.txt)
