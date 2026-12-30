# Voxelbox · Large worlds

Open **File → Open…** and choose a VBOX file. In the editor the same works are available through **File → Examples…**. The two versions of each world differ in format. VBOX keeps the original Voxelbox project, VOX 200 carries the scene with groups, instances and cameras for exchange with MagicaVoxel.

- **Highlands.vbox** — "Citadel of Clouds". Rocks, a palace, a lower harbor and an airship. 348 objects, 35,700,502 occupied positions. Try turning off the "Clouds" layer.
- **Metropolis.vbox** — "Neon Meridian". A tower, a station, two express trains and an air port. 587 objects, 44,866,117 occupied positions. Press Shift + Space. The ten-second loop has 240 frames at 24 fps. In VOX, intermediate positions are recorded per frame, the frame rate is duplicated in a palette note.

Each scene measures 1024 × 1024 × 1024 including air. Occupied positions are counted on frame 0 after objects are overlaid.

## Try the four cameras

In "World" mode, press the camera icon above the canvas. In **Camera → Angles**, choose "View 1" and press **Restore**. Compare with "View 2" for a close-up. "View 3" and "View 4" give perspective at the water and in the air.

To edit, select an object and press **Into the model**. For path tracing, press F2. The full world requires support for 3D textures up to 971 deep. If the video card reports that the limit is exceeded, turn off some of the scene layers.

The built-in lesson with an example of shooting the trains is in **View → User guide… → Large 1024³ worlds**.
