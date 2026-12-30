# Render and materials

Area RT-01–RT-16. References are the [MagicaVoxel version log](https://ephtracy.github.io/mv_main.html), the [official description of VOX extensions](https://github.com/ephtracy/voxel-model/blob/master/MagicaVoxel-file-format-vox-extension.txt), the [control dictionary](https://github.com/ephtracy/voxel-model/blob/master/language/english/dict.txt) and a functional comparison of the six render panels of version 0.99.7.2. The comparison confirms the described operations. Exact numerical match with the MagicaVoxel engine was not checked.

[Snapshot of five tabs](../out/Inspector.png) · [Render window](../out/Renderer.png) · [Materials](../out/Materials.png) · [Right panel check](DESIGN-12.md)

## How to get a frame

1. Choose "Render" or press F2. The pointer and camera controls stay on the working canvas. Move the camera as usual. After a short preview the resolution returns to the target, the counter shows samples per pixel. Pause keeps what has been accumulated. When all samples are ready, the "Recalculate" button appears in its place.
2. Alt and a click on the model pick a material. Assign it to one color or a group of palette colors. "Material presets" contains settings for water, ice, mirror, plastic, lamp, smoke, wax and glass. RGB is still set by the palette. The copy, paste and reset buttons are also available via Ctrl/⌘ + C, V, R.
3. On the "Light" tab adjust the sun, environment, floor and fog. A Radiance HDR panorama chosen from disk is embedded into the .vbox and restored when the project is opened. In "Optics" increase the aperture and click on the model to set the focal plane.
4. In "Effects" change tone, exposure, contrast, saturation, gamma, vignette, denoising and halo. Changing post-processing keeps the accumulation. Changing the camera, geometry, lighting or material starts a new computation.
5. In "Frame" you choose the channel, background transparency, size, number of samples, depths, geometry and lines. The PNG button saves the last fully computed frame. For the final result, wait for "Done". Transparency excludes the background and floor from the first ray. The contribution of these surfaces to reflections and lighting is preserved.
6. When an explicit size is chosen, "Photo" is available. In this mode the whole computation is performed anew with the given number of samples. Each side is from 1 to 12,000 pixels. Writing uses fragments of up to 768 × 384 with an overlap for the filter, PNG strips with DEFLATE and checksums. The halo is accounted for with an additional overlap by its radius and stretch. The shot can be cancelled. For the interactive view and an ordinary PNG the limit is 4096 per side and about 8 MP.
7. Ctrl/⌘ with E, G, U, W, B toggles face lines, grid, floor, shadows and colored background respectively. System shortcuts may be intercepted by the browser. Esc or F2 returns to the previous working mode.

## Computation

| Unit | Implementation |
| --- | --- |
| Isolation | The [application](../src/app.ts) loads the [panel](../src/ui/render.ts) only on entry. The model and world modes use rasterized Three.js. Render has a separate canvas, WebGL2 context and frame scheduling. stop() synchronously stops scheduling new frames. |
| Grid | [Packing](../src/render/scene.ts) keeps color indices. [DDA](../src/render/intersection.ts) skips empty 8³ chunks, in large worlds also 64³ regions. Before loading, video card limits and the [budgets](SPARSE.md) of 32 MiB for the address table and 64 MiB for the atlas are checked. The upper bound is 8192 cells on an axis and 8192 computation steps per ray. |
| Geometry | Cubes, shrunken cells, spheres, cylinders and bricks with studs are intersected analytically. The [isosurface](../src/render/isosurface.ts) uses the Marching Cubes table from the installed Three.js. Density interpolation at level 0.5. The "Clay" variant smooths lighting using the field gradient. In render, isosurfaces of several models support sparse worlds beyond 256³. Two bytes are required per atlas cell. XYZ scale applies only in render. |
| Light | [GLSL](../src/render/light.ts) picks directions on the sun disk and points on emissive faces. Transparent shadows account for thickness and absorption. For diffuse rays and direct sampling of emitting faces, the MIS power heuristic is used. For large sources over 65,536 faces and shapes other than whole cubes, sampling through reflected rays remains. |
| Materials | [Parameters](../src/model/materials.ts) are stored by indices 1–255. Matte surface, GGX metal and plastic, glass with IOR and absorption, emission with visible brightness adjustment, blend, media with absorption, scattering, glow or subsurface transport. Parameters pass through history and projects, conversion of MATL and part of rOBJ is supported. |
| Paths | The [shader](../src/render/shaders.ts) generates independent pseudorandom paths, models reflection and refraction, models the free path in a volume and applies Russian roulette. Energy and depth are limited. Orthographic, perspective, panorama and stereographic projection are supported. An orbit with the shutter parameter picks a viewpoint within an angle interval for each path. |
| Image | [WebGL2](../src/render/gpu.ts) accumulates the linear light average in two RGBA32F textures. Without EXT_color_buffer_float, logarithmic RGBA8 with stochastic rounding is used. Index and normal are stored on a separate output for the bilateral filter. The [controller](../src/render/progressive.ts) waits for the GPU via fenceSync and is responsible for stopping, resuming and cancelling the capture. |

## Checks and limits

- `node --test test/render.test.js` checks parameters, MATL/rOBJ dictionaries, empty rCAM slots, projection matching, light sampling and the outermost pages of a large world.
- `node --test test/browser/render.test.js` checks lazy loading, mode switching, stopping, resuming, history, the alpha channel, absence of HDR buffers, interrupting a shot and visibility of voxel (2047, 2047, 1023). Control pixels check shadow, emission, mirror, glass and a local HDR panorama.
- In Chromium with SwiftShader six silhouettes were reviewed. For an 811 × 418 control frame, the RGBA after a PNG made of four fragments matched the ordinary frame. A 12,000 × 16 PNG was successfully decoded. A full 12,000 × 12,000 square was separately checked in hardware Metal mode, results are given below. Real time and the memory limit depend on the video driver, scene, browser and number of samples.
- Physical models have approximations. Fog accounts for lighting from the sky and sun, attenuation over segments and one in-air scattering per path section. The atmosphere is analytic, shadows use a straight-line transmittance estimate. [Local OIDN for WebGPU](OIDN.md) is available in "Effects". Glossy and volume sampling has the limits listed below. Clay mode uses triangles with smoothed normals. Focus and the eyedropper use a single optical ray. With blur, motion and anti-aliasing the result may differ from the color of the mixed pixel.
- [rCAM](../src/io/vox-camera.ts) stores the direction from −Y, and for an orthographic camera keeps the vertical extent. In a VOX project with a separate lens angle, the "VOX Camera" projection is selected. For perspective the angle from `rOBJ` is used, for orthographic the working camera is kept. Choosing "Editor camera" ties both the angle and the projection type to the working view. Entry from World adjusts the grid origin without changing saved viewpoints.

## Interactive light and the RT-06 comparison

- Drag the sphere in the "Sun" section. Left and right change azimuth, up and down change elevation. With Shift held before the gesture starts, the same mouse travel gives a six times smaller angle. Arrows change the value by 1°, Shift with an arrow by 10°. For exact setting, enter a number on the right. Esc interrupts the gesture, undo after release returns both angles in one step.
- In "Light → Presets" you can choose studio, cloudy sky, sunset and night. A preset changes the sun, sky and fog settings. The palette and model do not change. "Effects → Presets" sets a neutral, film, monochrome or soft variant. Each preset is reverted with one undo step. When the "Auto" source is chosen, a loaded HDR panorama lights the scene instead of the procedural sky.
- "Before", "After" and "Compare" use one linear accumulation. In comparison the source noise is on the left, the filter result on the right. A slider moves the boundary. "PNG" saves the corresponding variant, and during comparison the whole processed frame without the divider. Photo shooting and animation use the filter specified in the parameters.
- "Frame → Formats" contains square, Full HD, 4K, vertical orientation, swapping sides and fitting to the window. The button between width and height swaps them. In the "…" menu next to PNG choose "Orbit and animation…" to set up circular motion and the shutter. A common reset of render settings with HDR removal is available there too. Ctrl/⌘ + Z restores the parameters and panorama.
- "Frame → Ray tracing" controls secondary diffuse lighting, MIS for reflection and volume scattering, and discrete face lighting. For the latter, the position and pseudorandom number stream are tied to the center of a matte cubic face. The parameter does not change geometry. With secondary lighting off, the diffuse environment is evaluated directly by the normal.
- For GGX, samples of a visible emitting face and of the microfacet hemisphere are combined; for scattering, an emitting face and the Henyey-Greenstein phase function are used. The density ratio accounts for area under non-uniform scale. Direct estimation of volume light is limited to media with a unit refractive index and enabled transparent shadows. There is no separate bidirectional sampling for paths with complex interfaces and caustics. An ideal mirror keeps exact reflection.
- While a parameter is dragged, a temporary snapshot is updated. History is written on the change event. If only the roughness, color or intensity of an existing source changes, a 16 KiB material table goes to the GPU. Volume packing is needed on geometry edits, a change of isosurface family and a change in the set of potential emitting faces.
- In Chromium, changing exposure by dragging and reverting it with one undo, an unchanged counter during post-processing, a difference between saved before and after PNGs and a match of the saved comparison with the processed variant were checked. In a synthetic scene with a red source, enabling direct sampling changed the red channel of rough metal and of a scattering medium at limited path depth. Sunset light was additionally reviewed and the transition from optics to the orbit dialog checked.

## Scene coordinates

In "World" the grid origin coincides with the minimum of the bounding box. The application converts the camera to these coordinates. The floor is stored in the world, so when a snapshot is prepared, the minimum Z coordinate of the scene is subtracted from its level. This value is not written to history. When the model is raised, its shadow separates, and the floor height in the panel stays the same. If the scene size exceeds the composition or GPU limit, render reports the reason, stops the computation and blocks output of a stale image. In "World" you can reduce the distance between objects and open "Render" again.

## Optics and RT-07 ranges

"Editor camera" uses the orthographic or perspective camera of the working view. The other render variants set the angle independently. Switching does not change the viewpoint, zoom and field of view of the editor camera. The perspective limit while modeling stays 170°.

| Render projection | Field of view | Units and limit |
| --- | --- | --- |
| Perspective | 1–179° | Vertical angle. At the 180° boundary the tangent of the half angle is undefined. |
| VOX Camera | 1–179° | The lens angle applies with a perspective working camera. An orthographic view takes the frame extent from the viewpoint. |
| Stereographic | 1–359° | Vertical angle. The projection of a point directly behind the camera goes to infinity. |
| Panorama | 1–360° | Horizontal angle. The vertical angle is half as large. A 2:1 image is convenient for a full sphere. |
| Fisheye | 1–360° | Angle across the circle diameter. The radius is proportional to the angle between the ray and the camera axis. Outside the circle there remains a black field or transparency. |

- "Lock focus" remembers the distance from the camera to the focal plane. In wide-angle spherical projections the distance is measured along the ray. While locked, a single click does not shift focus. "Pick focus point" allows a one-time setting. When locking is turned off, depth is again measured relative to the rotation center. With a zero aperture blur is off. The eyedropper, focus picking and `cellAt(x,y)` use the same projection angles as the shader and skip image margins.
- The quick sample slider covers 1–256. The numeric field and batch API accept up to 100,000 samples per pixel. The upper bound of the energy limiter is 5000, zero turns it off. For small frames with a target above 4096 samples, the controller may submit several independent passes before the next window update. The first pass is displayed immediately. The requested limit is not exceeded.
- The project saves optics and depth. In the VOX rOBJ dictionary the angle and the supported projection index are saved for the lens. The additional fields _vb_lens, _vb_focus and _vb_depth are intended for exchange between Voxelbox copies. Third-party programs may ignore them.

### Full-size check on Metal

A separate command `node --test test/render-photo-metal.mjs` requires macOS, Chromium with hardware WebGL2 Metal and Node with `node:zlib.crc32`. The run on Apple M5 Pro through ANGLE Metal used the real "Photo" dialog. The scene contains two colored surfaces on a transparent background, up to three intersections per path and one sample per pixel. This is a control scenario; time in a complex scene and with more samples will differ.

| Measurement | Result |
| --- | --- |
| Frame size | 12,000 × 12,000, 144 million pixels |
| Until download completes | 15.5–15.7 s in two runs |
| PNG size | 101,885,875 bytes, 63 IDAT chunks |
| Streaming check | 12,000 rows and 576,012,000 unpacked bytes with row filters, all CRCs correct |
| Pixels | 81,578,943 transparent, 29,519,345 red and 29,670,925 blue |
| Sample upper bound check | On a separate 1 × 1 frame, 100,000 draw calls into the accumulation buffer were recorded in 6.64 s, energy limit 5000. The color of the saved PNG was checked. |

The verifying program reads compressed data in blocks of up to 64 KiB, unpacks them as a stream and keeps only the current row for PNG unfiltering. The render itself keeps fragment buffers, the current strip and the compressed file data. A check of 144 million pixels is not equivalent to computing a whole frame with 100,000 samples per pixel.

### Group adjustment

For selected indices a slider changes only a compatible property. For example, roughness is updated for the selected metals and glass while keeping individual metal fractions, highlights and refractive indices. A matte material without such a field stays the same. Changing the type, pasting a material or applying a full preset assigns a new set of properties to the whole group. A Chromium test checks the result in the palette JSON and restoration of the original values with one undo.

## Portable environment and light RT-08

### Attaching HDR

In "Light → Environment" press "HDR". If the "HDR Panorama" source is selected, press "Load HDR". To replace the panorama, press the file name. The original file name and its source bytes are saved once as a common project property. The .vbox format contains only the name and the data in base64. Removing the panorama returns the procedural sky with the old parameters. Undo and redo are available for adding, replacing, removing and the common reset of render parameters. Choosing the same file with the same name again does not add to history. Changing the project discards a stale file read. Export of settings to JSON and VOX carries light parameters without the source picture. Paths from other programs and network addresses are not opened.

- Radiance RGBE in -Y +X row order with the FORMAT=32-bit_rle_rgbe header, separate RLE channels and raw RGBE pixels are supported. Source files of up to 64 MiB, width up to 8192, height up to 4096 and area up to 16,777,216 pixels are allowed. The video driver's texture size limit also applies.
- The [check](../src/model/materials.ts) reads the header and verifies sizes, row lengths, runs of four channels and the exact end of the file. Loading a project with a damaged attachment requires an intact source file. In the application a failed open keeps the previous document. Projects without the environment field continue to open with the procedural sky.
- [Conversion](../src/render/environment.ts) to RGBA16F is called when the source is activated in render. Rotation and intensity do not require re-decoding. Only the source file bytes are passed into history. Base64 increases the attachment size on disk by about a third. At maximum area the decoded copy for transfer to the GPU requires 128 MiB, and video card memory is needed in addition.
- "HDR strength" is independent of "Sky intensity". Rotation is set in degrees. In VOX render carries over the _ibl parameters without image paths. To make a panorama portable with the objects, use .vbox.

### Light transport and geometry

"Frame → Quality" limits separately the total path length, diffuse events, specular reflections and refractions, and scattering in a volume. The specular event counter is shared between reflection and refraction. For example, a ray passing through a solid glass block in air needs two refractions and one more intersection to see a source behind the glass. The limit on the whole chain applies even with higher limits on individual events.

"Emission" sets the base level. "Power, 10ⁿ" multiplies it by 1, 10, 100, 1,000 or 10,000. The LDR slider separately adjusts the camera-visible brightness of the emitter surface without reducing the lighting of neighboring objects. An existing project with a single emission value uses a multiplier of 1. MATL reads _emit and _flux as independent fields. When outputting levels above one, part of the power is moved into the power of ten. The additional _vb_emission and _vb_flux allow restoring the original Voxelbox controls. Another editor may limit the level to its available range.

For full-size cubes, picking and focus use CPU traversal. For other shapes a single query is performed into an integer WebGL2 pixel with the same intersection calculations as in drawing. The query uses its own buffer and does not change the sample counter. For an isosurface the rotation center snaps to the nearest vertex with a visible color index out of eight source cells. At the image edge, picking a smoothed pixel by the central ray may miss.

Photo computes an additional border around each fragment by the larger of the filter and halo radii, taking X stretch into account. With a large halo, time and peak memory grow. An 811 × 418 comparison with light, filter and a halo stretched twofold gave byte-identical RGBA for the whole frame and the streamed PNG. The full 12,000² measurements above refer to a scene with the halo off.

### Reproducible checks

- `node --test test/render-environment.test.js` checks limits, damaged runs, shared resources, undo and redo, .vbox of both versions, MATL and rOBJ.
- `node --test test/browser/render-environment.test.js` loads two local panoramas and checks the colors of downloaded PNGs, document change, preservation of source bytes and handling of a corrupted attachment.
- After `npm run build` the command `VOXELBOX_RENDER_OFFLINE=1 node --test test/browser/render-environment.test.js` repeats the scenario from out/Voxelbox.html over file:// with HTTP and HTTPS requests blocked.
- `node --test test/browser/render.test.js` checks reflection and refraction limits on control pixels, transparency, joint editing of different materials, silhouette matching and the absence of seams in the halo.
