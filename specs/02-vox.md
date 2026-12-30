# VOX exchange contract for the first version

The goal is to transfer the geometry and indexed palette of one static model in both directions between the new editor and MagicaVoxel. Compatibility is measured by the model contents after opening. A byte-for-byte file match is not required.

## What we read and write

| Data | Rule |
|---|---|
| Container | For writing, use VOX version 150 with a root MAIN chunk and one SIZE + XYZI pair. The required input is the same kind of single-object file. For sources from MagicaVoxel, prepare a sample by exporting an individual model and record the program version and the sample header version. |
| Dimensions | Preserve all three sizes, including empty margins around the model. Cell positions are given relative to the origin of this grid. |
| Geometry | Each occupied cell is written once with X, Y, Z coordinates and a color index. An empty model is allowed. The value 255 is valid both as a coordinate in a grid of size 256 and as a color index. |
| Palette | Write RGBA with an explicit mapping of entries 0–254 to indices 1–255. For a file without RGBA, apply the standard VOX palette. The MVP edits the RGB of opaque colors. |
| Data beyond the MVP | For a scene with a hierarchy, animation, materials, transparency of a color in use or unknown extra chunks, show which data falls outside the profile. If the model can be extracted unambiguously, offer a separate import of a copy. The user explicitly chooses to save such a copy to a new file. |
| Corruption | Check the signature, version, chunk and model sizes, entry count, coordinates, indices and duplicate cells before replacing the open document. The error explains the cause and preserves the current work. |

## Compatibility checks

1. **Editor → MagicaVoxel.** Save an 8 × 6 × 4 volume with margins and four distinguishable color markers at points (0,0,0), (5,0,0), (0,3,0), (0,0,2). Check sizes, axis directions, position and colors after opening.
2. **MagicaVoxel → editor.** Open an export of one model with a non-standard palette. Compare the sizes, the set of entries (x, y, z, index) and the palette RGB before and after saving again. For a source project with a scene, check the separate copy import scenario.
3. **Boundaries.** Check an empty 1 × 1 × 1 model, a single voxel with index 255 at X = 255, two identical RGB values in different palette slots, and a file without an explicit palette.
4. **Read or write failure.** Check a truncated file, an out-of-bounds coordinate, an unknown version and a failed write over an existing file. The open work and the previously saved version must remain available.
5. **Data loss protection.** Try to open a project with two models or keyframes. The editor reports the limitation. Cancel leaves the open document unchanged, and the copy import, when available, preserves the source file.

[Base VOX specification and standard palette](https://github.com/ephtracy/voxel-model/blob/master/MagicaVoxel-file-format-vox.txt) · [Extensions for scenes, materials, layers, cameras and frames](https://github.com/ephtracy/voxel-model/blob/master/MagicaVoxel-file-format-vox-extension.txt)
