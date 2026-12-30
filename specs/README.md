# Voxel editor specification

Status: proposal for starting a new project, December 2, 2026. The working name of the product is still open. MagicaVoxel serves as the reference for tools, terms and model exchange. The requirements below describe our own product.

## For whom and why

The first audience is an artist who builds small static objects for a game or an illustration. The first result is an editable colored model that can be closed, reopened and handed to another artist in MagicaVoxel.

The end-to-end example is a table lantern. The artist draws the base and the stem, selects and copies a side panel, paints the shade, looks at the lantern from all sides and saves the file. After opening it in another editor, the shape, orientation and colors are preserved.

## Scope of the first version

| Area | Required result |
|---|---|
| Document | One static model, a rectangular grid of up to 256 voxels along each axis, an indexed palette |
| Editing | Adding, erasing, painting, eyedropper, volume box, rectangular volume selection, moving and copying |
| Viewing | Orbit camera, panning, zoom, orthographic projection and axis-aligned views |
| Reliability | Undo and redo, unsaved changes indicator, protection when opening and saving |
| Exchange | Opening and saving a documented subset of .vox, verified in both directions with MagicaVoxel |

[Editor requirements and acceptance scenarios](01-editor-mvp.md) · [File exchange contract](02-vox.md) · [Stages and further scope](03-roadmap.md)

## Decisions open before implementation starts

- Target platform and delivery: browser, desktop application or both. The choice determines how local files, backups and the graphics API are handled.
- Devices for the first release. The interaction specification assumes, as a working assumption, a computer with a mouse and keyboard. Specific key combinations are left to the implementation.
- Minimum device configuration and target figures for brush response, scene rotation and memory. They should be fixed on a prototype with reproducible models before choosing the storage and rendering structure.

The MVP limits and the order of the following stages are proposed for discussion. The technology stack and timeline are still open.

The development plan after the first prototype and the verification order for the editor with layers are in the [next stage specification](04-layered-editor.md).
