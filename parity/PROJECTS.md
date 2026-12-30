# Projects in the browser

[LIB-01 in the ledger](INDEX.md) · [Workspace](UX.md)

In MagicaVoxel 0.99.7.2 a project is chosen from a local file list. In Voxelbox, open **File → Project library**. The list belongs to the current browser profile and the editor's address, including the port. To move to another computer, download a VBOX. Clearing site data may delete the library, trash and auto-copies.

## What is saved where

| Action | Result |
|---|---|
| **Save project** or Ctrl/⌘+S | A regular VBOX file write or a download. **Save as** stays on Ctrl/⌘+Shift+S. |
| **Save current** in the library | Creates a standalone record with the name, frame, camera angle, objects, layers and settings of the project. The external file and the unsaved changes flag stay as before. |
| Ctrl/⌘+Shift+P in the editor | Immediately creates a copy of the current project in the library. The copy's name appears in the status bar. |
| **Replace…** | After confirmation, writes the state from the editor into the selected record. **Previous Version** extracts the previous snapshot into a separate record. Writing identical data again leaves the previous version available. |
| **Autosaves** | Shows backup snapshots from the existing recovery mechanism. One copy is available for each of the last six sessions with edits. **To library** saves it separately. **Open a copy** loads the recovered project marked as changed. |

## Working with the list

- The **New** button creates an empty record with a name and a size along three axes. The project appears in the list, the work in the editor is preserved.
- **Import** and dragging files into the library window add each VBOX or VOX as a separate project. VOX conversion warnings can be accepted, or that file can be skipped. A damaged file does not prevent importing the rest. The **Stop** button or Esc ends the batch after the current file.
- A single click selects a project, a double click or Enter opens it. With unsaved changes you will be offered to save them, continue without saving or cancel opening. Successfully opened library records go into **Recent**.
- The search field and sorting by date, name or size work across the whole section. Ctrl/⌘+F selects search. The down arrow from search moves focus to the selected project. Arrows, Home and End move the selection through the grid and between pages.
- The icon next to the title or F2 renames the record. **Duplicate** creates a copy of the selected record. If the name is taken, a number is added when copying, importing and restoring. Renaming to a taken name is rejected.
- The trash icon or Delete moves the record to **Trash**. There, restoring, downloading and permanent deletion with confirmation are available. Actions in the library are not part of the brush history.
- **VBOX** downloads the saved snapshot, including hidden layers. **VOX** exports a VOX 200 scene, merging visible layers within each model. When an original VBOX is loaded from the library, the original bytes of that file are available.

## Storage and boundaries

The [catalog](../src/io/catalog.ts) uses the IndexedDB `voxelbox.catalog`. The list reads only metadata. VBOX snapshots and images are stored in separate tables. On replace, the previous snapshot moves to the negative key of the same number. One transaction commits the data, thumbnail and metadata. A revision check inside the transaction protects against stale edits from another tab. The list can be refreshed with the arrow button to the right of sorting.

The [dialog](../src/ui/projects.ts) builds up to 60 cards at a time. IntersectionObserver loads thumbnails near the visible area. [Thumbnail construction](../src/view/project-preview.ts) takes into account the position, rotation, visibility and palette of instances on the saved frame. A single orthographic camera angle and simple lighting are used. See the render for the look of materials and path-traced lighting. Auto-copies are read only when the corresponding section is requested.

The browser may limit storage volume. If a write is refused, the previous snapshot remains available. If local storage is forbidden, regular loading and downloading of files through the "File" menu remain available. There is no automatic scanning of system folders, no cloud sync and no watching for changes to the source file on disk.

## Verification

```sh
node --test --test-concurrency=1 test/projects.test.js test/browser/projects.test.js test/browser/qa-project.test.js
```

- [Unit tests](../test/projects.test.js) check search, names and filters, overlap, an empty scene and animation in thumbnails.
- [Chromium](../test/browser/projects.test.js) checks library operations after reload, open and cancel, the previous version, batch import and stopping, preservation of VBOX bytes, VOX export, auto-copies and denial of storage access. Two tabs modify the same records. A failure of image serialization checks the transaction rollback.
- On 109 projects, lazy loading and page navigation were checked. For windows of 320×640, 390×844, 680×360, 620×550, 864×590 and 1280×800, the absence of dialog overflow was measured. These are Chromium window sizes with software WebGL 2. The interface was not separately checked on a physical phone.
- [Independent save checks](../test/browser/qa-project.test.js) reproduce edits during a deferred write, recovery after reload and preservation of hidden layers.
