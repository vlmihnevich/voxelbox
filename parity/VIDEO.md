# Six scenes for filming in Voxelbox

[Video library in the editor](http://127.0.0.1:4187/docs/videos) · [Local catalog](../out/tutorials/index.html) · [Choosing size and duration](http://127.0.0.1:4187/docs/video) · [Screenshot](../out/Videos.png)

## Watch and repeat

1. In the handbook, open **Video examples**. Choose a clip and click the play button. When switching to another clip, the previous one stops. On a narrow screen, a list above the player replaces the side column.
2. Choose **Open with settings**. The editor prepares a separate instance of the scene. If the current project has unsaved edits, save them first.
3. Open **Export → Video and animation…** or click **Video** next to PNG. Check the dimensions, motion source and total duration. Export starts only after confirmation.
4. For your own frame, open the [planner](http://127.0.0.1:4187/docs/video?format=classic&seconds=6&fps=24&container=webm). For example, at 24 frames/s six seconds give 144 frames. Change 4:3 to 1:1 and compare the position of the tower with the waterfall. The choice of dimensions, rate, duration and file type carries over to the editor.

## Materials

Each row has a lesson, two full-size files and the source scene. All clips run at 24 frames/s without sound. To open a VBOX from disk, drag the file onto the editor window. The project stores objects, camera, animation and image settings. To repeat the recording parameters, follow the link to the lesson.

| Lesson | Frame | Duration | Motion | Files |
| --- | --- | --- | --- | --- |
| [Orbit of the bay](http://127.0.0.1:4187/docs/recipes/orbit) | 16:9 · 1920 × 1080 | 8 s · 192 frames | Full turn, sailboat and gulls | [MP4](../out/tutorials/orbit.mp4) · [WebM](../out/tutorials/orbit.webm) · [VBOX](../out/tutorials/orbit.vbox) |
| [Monochrome shipyard](http://127.0.0.1:4187/docs/recipes/monochrome) | 1:1 · 1080 × 1080 | 5 s · 120 frames | The camera travels a 48° arc along the dock | [MP4](../out/tutorials/monochrome.mp4) · [WebM](../out/tutorials/monochrome.webm) · [VBOX](../out/tutorials/monochrome.vbox) |
| [Tower by the waterfall](http://127.0.0.1:4187/docs/recipes/waterfall) | 9:16 · 1080 × 1920 | 5 s · 120 frames | A 28° turn in the reverse direction | [MP4](../out/tutorials/waterfall.mp4) · [WebM](../out/tutorials/waterfall.webm) · [VBOX](../out/tutorials/waterfall.vbox) |
| [Under the bridge arch](http://127.0.0.1:4187/docs/recipes/viaduct) | 2:1 · 2048 × 1024 | 6 s · 144 frames | A 36° turn from a low point by the water | [MP4](../out/tutorials/viaduct.mp4) · [WebM](../out/tutorials/viaduct.webm) · [VBOX](../out/tutorials/viaduct.vbox) |
| [Airship over the city](http://127.0.0.1:4187/docs/recipes/airship) | 4:5 · 1080 × 1350 | 10 s · 240 frames | A 20° turn and a flight over the roofs | [MP4](../out/tutorials/airship.mp4) · [WebM](../out/tutorials/airship.webm) · [VBOX](../out/tutorials/airship.vbox) |
| [Passing express trains](http://127.0.0.1:4187/docs/recipes/trains) | 4:3 · 1440 × 1080 | 10 s · 240 frames | Static camera, keyframed motion | [MP4](../out/tutorials/trains.mp4) · [WebM](../out/tutorials/trains.webm) · [VBOX](../out/tutorials/trains.vbox) |

Five orbits were recorded with path tracing, 24 samples per pixel and a 90° shutter angle. The trains are shown in the working raster mode. For the bridge scene the editor recorded WebM with VP9, for the others MP4 with H.264. The other container and the downscaled copy for help were obtained from the same recording using FFmpeg.

The web version offers to download the originals when the full `out/tutorials` folder is next to the application. In that folder you can open `index.html` without a network. The MP4 and WebM buttons switch local files right on the page. The project name is shown next to them. When moving the folder, keep the adjacent `out/Voxelbox.html` file so that the lesson links open. The offline editor build and the source archive use lightweight copies for playback.

## How to maintain the examples

- The [scene parameters](../src/model/movie-recipes.ts) are shared by the editor, recording and checks. Dimensions are set by the [format table](../src/model/frame-size.ts). Old links to the two vertical lessons and the old name of the vertical size keep working. The monochrome lesson now opens in a square.
- For a trial render, run `npm run capture:movies -- --proof airship`. The command checks six downscaled frames in a temporary folder. For a full recording use `npm run capture:movies -- airship`. Without a name the whole series is recaptured. Chromium hardware acceleration, WebCodecs, FFmpeg, ffprobe and cwebp are required.
- If the source recording has not changed, `npm run capture:movies -- --from-files airship` updates the derived files. After updating files or translations, run `npm run gallery:movies` and `npm run build`.
- `npm run test:movies` checks codecs, frame count, duration, aspect ratios, dimensions, that projects match the settings, and playback from disk. `npm run test:offline` checks the same path in the offline editor without a network. The [browser tests](../test/browser/film-library.test.js) check downloading and the parameters of the real export window.
