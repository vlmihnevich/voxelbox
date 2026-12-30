# Six large dioramas

[Open the gallery](http://127.0.0.1:4187/#examples) · [Offline editor](../out/Voxelbox.html#examples) · [Download six VBOX and six VOX](../out/Examples.zip) · [View the interface](../out/ExampleGallery.png)

In the **File → Examples…** menu, choose "Overview" or "Close-up", then click a scene. The arrow keys move focus between covers, Enter opens the selected project. Esc closes the gallery and can stop the build. While you are choosing, the current work stays in place. Before replacing a document with edits, the editor offers to save it.

[![Overviews of the six works](../out/Examples.png)](../out/Examples.png)

## How the examples are built

Each VBOX has working layers, its own color set, palette notes, materials, light and two cameras. To switch the view angle, open the camera settings, choose "View 1" or "View 2" and click "Restore". The **8** key returns the selected view angle. The **7** key overwrites it with the current view. The "Model" tab uses raster display. **F2** starts path tracing.

| Diorama | Grid X × Y × Z | Visible voxels | Layers | Active layer | Files |
|---|---|---:|---:|---|---|
| [Winged Guardian](../out/examples/Guardian.png) | 245 × 184 × 222 | 2,112,676 | 10 | Guardian’s visage | [VBOX](../out/examples/Guardian.vbox) · [VOX](../out/examples/Guardian.vox) |
| [Walled City](../out/examples/Citadel.png) | 212 × 188 × 148 | 473,794 | 8 | Cathedral of St. Rose | [VBOX](../out/examples/Citadel.vbox) · [VOX](../out/examples/Citadel.vox) |
| [Waterfall Tower](../out/examples/Falls.png) | 218 × 207 × 206 | 564,865 | 9 | Tile and weather vane | [VBOX](../out/examples/Falls.vbox) · [VOX](../out/examples/Falls.vox) |
| [Heart of the Marsh](../out/examples/Obelisk.png) | 208 × 194 × 166 | 312,071 | 9 | Amber veins | [VBOX](../out/examples/Obelisk.vbox) · [VOX](../out/examples/Obelisk.vox) |
| [Geothermal Station](../out/examples/Caldera.png) | 248 × 232 × 176 | 599,834 | 10 | Reactor tower | [VBOX](../out/examples/Caldera.vbox) · [VOX](../out/examples/Caldera.vox) |
| [Orbital Shipyard](../out/examples/Shipyard.png) | 224 × 184 × 224 | 955,403 | 10 | Cargo transfer vessel | [VBOX](../out/examples/Shipyard.vbox) · [VOX](../out/examples/Shipyard.vox) |

In the VOX 200 archive, each layer corresponds to a separate object with a Russian name. Its volume is trimmed to the occupied cells. The [pivot position is recalculated](../src/scene/example-layers.ts) in the process, so turning an object off reveals the details it hid. For further edits that keep local layers, use VBOX. A regular VOX export from the editor menu merges the visible layers inside each model.

## Details

[![Six close-ups](../out/Examples-Detail.png)](../out/Examples-Detail.png)

- [Wings, cheekbones and reliefs](../out/examples/Guardian-Detail.png). Turn off the "Wings and feathers" layer, look at the gate composition and change the mask color. [Source](../src/model/examples/guardian.ts).
- [Square and cathedral](../out/examples/Citadel-Detail.png). Behind the cart on the bridge you can see the market street. Look at the clock, the stained glass and the cathedral roof. [Source](../src/model/examples/citadel.ts).
- [House on a trunk](../out/examples/Falls-Detail.png). Follow the path from the shore to the spiral staircase. On a separate layer you can change the height and width of the cascades. [Source](../src/model/examples/falls.ts).
- [Obelisk](../out/examples/Obelisk-Detail.png). On the active layer, turn the glow of the stone, the rings and the cracks on or off. The lantern by the footbridge and the lights in the water stay in place. [Source](../src/model/examples/obelisk.ts).
- [Turbines and galleries](../out/examples/Caldera-Detail.png). Hiding the "Steam" layer reveals the distant rocks. In path tracing, steam scatters light. A path depth of 22 lets rays pass through several puffs of steam without leaving dark rims. [Source](../src/model/examples/caldera.ts).
- [Landing pad](../out/examples/Shipyard-Detail.png). Select the whole active layer, press J and lift the shuttle above the dock. [Source](../src/model/examples/shipyard.ts).

| "Amber veins" off | "Amber veins" on |
|---|---|
| [![Unpowered obelisk](../out/examples/Obelisk-Quiet.png)](../out/examples/Obelisk-Quiet.png) | [![Glowing obelisk](../out/examples/Obelisk.png)](../out/examples/Obelisk.png) |

All pictures were produced by the Voxelbox renderer. The shots are set to 1440 × 1080 and 192 samples per pixel. The projects open at interactive resolution. In live mode, computation time and graininess depend on the settings and the graphics card.

## Build and check

The [registry](../src/scene/examples.ts) combines the six works, the starting "Lighthouse" and "the bay" with animation. The [gallery](../src/ui/example-gallery.ts) shows prepared covers. The [worker](../src/io/example-worker.ts) builds only the selected scene and passes volume blocks to the editor. Both view angle variants use the same geometry. The original work is reproduced on every opening, local edits are saved in your own copy.

- `npm run examples` builds the projects, models and archive. `npm run release` in the working repository regenerates the diorama files and includes them in the offline package.
- `npm run capture:examples` creates covers and overviews in Chromium with hardware WebGL 2. For a single work you can specify, for example, `npm run capture:examples -- Shipyard`. Overviews from already finished files are assembled by `npm run capture:examples -- --sheets`.
- The [unit checks](../test/examples.test.js) compare independent generations, VBOX reading, cameras, data transfer from the worker and all VOX cells. The [browser scenarios](../test/browser/examples.test.js) check the keyboard, a narrow screen, cancellation, unsaved changes, reopening, detail selection and project independence. The [archive check](../test/portable.mjs) compares all twelve files from the two archives with the result of a new generation.

### Saving in MagicaVoxel 0.99.7.2

On December 30, 2026, all six VOX files from the package were opened in MagicaVoxel 0.99.7.2 Win64 on an [isolated bench](NATIVE.md) and saved under different names via Save As. 5,443,137 cells in 56 objects were re-read. Accounting for overlaps, the six compositions came to 5,018,643 visible voxels. Position and color index matched for all cells. The 255 colors of each palette, its row notes, material types and 12 cameras were preserved. In the Wine interface some Russian letters were displayed as squares. In the files, the object and layer names stayed intact.

The camera check compares the center, projection, the shortest angular difference to within 0.00001 radian and the ratio of zoom to grid size with a tolerance of 0.0000001. The VOX format limits the precision of light and material settings. The exchange check does not establish that the two path tracers match on new scenes.

To repeat, save the copies in a separate folder under the names `ReGuardian.vox`, `ReCitadel.vox`, `ReFalls.vox`, `ReObelisk.vox`, `ReCaldera.vox` and `ReShipyard.vox`. Point `VOXELBOX_NATIVE_EXAMPLES` to that folder and run `node --import ./scripts/ts-register.mjs --test test/examples.test.js`. The source VBOX files for comparison are in `out/examples/`.
