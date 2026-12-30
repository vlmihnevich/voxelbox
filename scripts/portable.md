# Voxelbox · standalone package

Unpack the whole archive and open **[Voxelbox.html](Voxelbox.html)** in a modern browser with WebGL 2. Keep the `media/` folder next to the HTML file for the illustrations, panorama and video examples. The editor and examples work locally. The additional OIDN denoising in render requires WebGPU. This mode is enabled manually. The browser projects folder and settings belong to the current address and profile. Save your work as a separate VBOX file.

## Built-in handbook

Click the flag in the top bar of the editor or the guide. The default language is English. After choosing a language you can continue working with the same scene. Translations and interface screenshots work without a network. If the browser allows local storage, the language is kept between launches.

[Contents](Voxelbox.html#/docs) · [Render lessons](Voxelbox.html#/docs/recipes) · [Choosing a format](Voxelbox.html#/docs/video) · [Large worlds](Voxelbox.html#/docs/worlds)

Hover over a tool, menu command or field and press **Shift + F1**. You can choose **View → What’s this?** and point at an element. In an article, an underlined name shows where the command is in the editor. Clicking the key next to it opens the help for that binding. Command names and hotkeys work when searching the handbook with Ctrl/⌘ + K.

Choose **Start walkthrough** to follow the hints in the editor. **Back to lesson** returns you to the current command in the text. Open the [video collection](Voxelbox.html#/docs/videos), pick a frame from vertical 9:16 to wide 2:1 and press **Open with settings**. Use the **Video** button to record. The same window is available through **Export → Video and animation…**. MP4 and WebM require a local encoder and are saved without sound. If an encoder is unavailable, use PNG frames in a ZIP.

## First gesture

The lighthouse is open at start. The A key adds voxels, G activates the face tool. Grab the end of the red flag and pull along the arrow. The offset along each axis and the volume are shown at the top. Four steps of the flag add eight voxels. Releasing confirms the result. Moving back to the starting point returns zero, Esc cancels the gesture. In a view strictly along the normal, drag up to add and down to go inward.

On desktop, tools are on the left; settings, quick colors and the layer list are on the right. In brush mode, Shift + Alt + click selects the layer under the cursor. The "Whole layer" button changes all occupied cells of the selected layers. To change only the selected region, choose "Paint" under the scene.

- B draws a box. With the "Edit bounds" checkbox, the arrow moves the box and the square changes the selected face. Shift acts symmetrically. While the bounds are open, Ctrl/⌘ + Z restores their previous parameters. Enter applies the result, Esc cancels.
- M opens selection. J moves, rotates and resizes with a preview. The ΔX, ΔY, ΔZ fields denote a relative offset. "Set position" uses corner coordinates.
- The right button rotates the camera. Middle, or Shift with right, pans, the wheel changes the zoom.
- Ctrl/⌘ + Z undoes. Ctrl/⌘ + Shift + Z redoes. Ctrl/⌘ + S saves the document.
- Tab with focus on the canvas switches between "Model" and "World". F2 turns on path tracing and returns to the working view. The 6 key takes a PNG. Shift + 6 opens the JPEG settings.
- The question mark opens help. In the MagicaVoxel profile, add and face are assigned to T and F.

## What to open

**File → Examples…** has ten projects. Choose "Overview" or "Close-up", then click the cover. The next time you open the same example, the editor creates a fresh copy. You can save your own version as VBOX. Two 1024³ worlds are built into the editor. Path tracing them in full requires support for 3D textures up to 971 deep. Six dioramas are also in the [examples](examples/README.md) folder in VBOX and VOX 200 formats.

The top bar contains "File", "Import", "Export" and "View". Press F10 to go to the menu and use the arrows to navigate. On a phone, the sections open through the button in the top left corner. Choose "View → Appearance" to change the theme and accent.

In the MagicaVoxel profile, Esc cancels a gesture and keeps the finished mask. Ctrl/⌘ + D clears it. If you press Delete without a mask, the active layer is cleared.

| File                                  | Contents                                                                                                                                                     |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [Lighthouse](Beacon.vbox)             | Source document with seven layers                                                                                                                            |
| [Harbor](Harbor.vbox)                 | Groups, boat and seagull animation, light and two cameras. Drag the file onto the editor. The 8 key restores the first camera, Shift + Space starts playback |
| [Demonstrations](gestures/index.html) | The extrusion gesture from two camera angles and an eight-second orbit. MP4, WebM and GIF are included                                                       |
| [Final frame](Harbor.png)             | 1800 × 1800, 1024 samples per pixel                                                                                                                          |
| [Render panels](Inspector.png)        | Light, optics, effects, frame and glass editing in a 1280 × 720 window                                                                                       |
| [Action comparison](Actions.html)     | 86 examples before and after fixes with synchronized rotation, difference display and download of real VOX files                                             |
| [Render comparison](Comparison.html)  | Nine pairs in MagicaVoxel 0.99.7.2 and Voxelbox, a wipe slider, difference and RGB probes. All nine comparisons are within the 5% tolerance                  |
| [Development history](History.html)   | Sequence of events, roles, handoffs, returns, filters and JSON export of the history                                                                         |

## Graphics and exchange

Press F2 and drag the sphere in "Light". Horizontally the azimuth changes, vertically the sun elevation. For precise movement hold Shift before starting the gesture. Esc cancels the movement. One undo step restores both angles.

"Presets" change the lighting of the whole scene. "Color" on the "Effects" tab has its own presets. The PNG button saves the current result. In "Frame → Formats" choose a size for a separate photo capture. The "…" menu next to PNG opens animation export and resetting the render settings.

In render mode, Alt + click on a part selects a material. The "All" button enables bulk editing across 255 colors. The ×255 mark stays on the tab until the mode is turned off. The image comparison in the package shows the mean color difference on a 0–100% scale and a 5% tolerance for each camera angle.

Geometry and sprite settings are available through "Export → Other formats…". In F1 the `o obj` command offers a ZIP with OBJ, MTL and a PNG texture. Such an archive can be opened by dragging it in. For an isometric set with four views, enter `o iso`. For a front sprite with shadows, `o 2d`.

## VOX exchange

Regular copies and shared shapes keep different linkage even with identical geometry. Compare [editing a regular copy](Actions.html#Copies) and [editing a key](Actions.html#Keys). The "Before / Now" switch shows the two versions of the check. If a past export has already changed the links, reopen the original VOX.

[Beacon.vox](Beacon.vox) is the visible composition of one model. [Harbor.vox](Harbor.vox) is a scene VOX 200. Both VBOX variants keep local layers, invisible cells and additional settings.

When a file is saved in MagicaVoxel, its service fields may disappear. [Harbor-24.vox](Harbor-24.vox) uses an explicit transfer of the frame rate through free note 32. Compare the [regular resave](Harbor-Resaved.vox) and the [resave that keeps 24 frames/s](Harbor-24-Resaved.vox). Both files were obtained via Save As in MagicaVoxel.

The comparison confirms the described examples. Large scenes have video memory limits, and differences in optics, complex materials and shader numeric precision are possible. The shortcut reference is available inside the editor.

The licenses of the libraries, font and filter weights used are in the licenses directory. The original MagicaVoxel application and its projects are not included in the distribution. manifest.json records file sizes and SHA-256 hashes.
