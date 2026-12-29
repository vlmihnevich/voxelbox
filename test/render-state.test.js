import test from "node:test";
import assert from "node:assert/strict";
import { History } from "../src/editor/history.ts";
import { VoxelDocument } from "../src/model/document.ts";
import { renderState } from "../src/ui/render-state.ts";
import { renderEnvironment } from "../src/ui/render-environment.ts";

test("render drafts belong to one palette and index, and only the final change enters history", () => {
  const session = new History(new VoxelDocument());
  const { doc } = session;
  const edits = renderState({ getSession: () => session, getIndex: () => 1, refresh() {} }, () => {});
  edits.changeSettings({ samples: 2 }, true);
  assert.equal(edits.inputs(doc, 1).settings.samples, 2);
  assert.deepEqual(doc.render, {});
  assert.equal(edits.inputs(doc, 2).settings, doc.render);
  edits.changeMaterial({ type: "glass" }, true);
  assert.equal(edits.inputs(doc, 1).materials[1].type, "glass");
  const other = new VoxelDocument();
  assert.equal(edits.inputs(other, 1).materials, other.materials);
  assert.equal(edits.inputs(doc, 1).materials, doc.materials);
  edits.changeSettings({ samples: 3 }, true);
  edits.cancel();
  assert.equal(edits.inputs(doc, 1).settings, doc.render);
  assert.equal(session.dirty, false);

  edits.changeSettings({ samples: 4 }, true);
  edits.changeSettings({ samples: 5 });
  assert.equal(doc.render.samples, 5);
  assert.equal(session.undoStack.length, 1);
  assert.equal(doc.changedChunks(0).size, 0);
  session.undo();
  edits.changeSettings({ samples: 64 });
  assert.equal(session.dirty, false);
  assert.equal(session.redo(), true);
  assert.equal(doc.render.samples, 5);
});

test("late HDR reads cannot publish into another project, replace a newer image or survive stop", async () => {
  let session = new History(new VoxelDocument());
  const uploads = [];
  const hdr = renderEnvironment({
    getSession: () => session,
    engine: {
      setEnvironment(image) {
        this.environment = image;
        uploads.push(image);
      },
    },
    refresh() {},
    draw() {},
    showError(message) {
      assert.equal(message, "");
    },
  });
  const file = (name) =>
    new File(
      ["#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y 1 +X 1\n", Uint8Array.of(0, 128, 0, 129)],
      name,
    );
  const stopped = hdr.load(file("stopped.hdr"));
  hdr.cancel();
  await stopped;
  assert.equal(session.dirty, false);
  const stale = hdr.load(file("stale.hdr"));
  session = new History(new VoxelDocument());
  await stale;
  assert.equal(session.dirty, false);
  await Promise.all([hdr.load(file("old.hdr")), hdr.load(file("new.hdr"))]);
  assert.equal(session.doc.environment.name, "new.hdr");
  assert.equal(session.undoStack.length, 1);
  hdr.sync(session.doc);
  assert.equal(uploads.length, 1);
  assert.equal(uploads[0].source, session.doc.environment);
  const pending = hdr.load(file("pending.hdr"));
  session.undo();
  hdr.sync(session.doc);
  await pending;
  assert.equal(uploads.at(-1), null);
  assert.equal(session.dirty, false);
});
