import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { eventsFrom, replay, summaryFor } from "../parity/ledger.js";
test("every task state and handoff in the index can be replayed from Markdown", () => {
  const md = readFileSync(new URL("../parity/INDEX.md", import.meta.url), "utf8");
  const events = eventsFrom(md);
  const state = replay(events);
  assert.equal(summaryFor(state), md.split("<!-- state -->")[1].split("<!-- /state -->")[0].trim());
  assert.equal(replay(events, 0).size, 0);
  for (const e of events)
    if (e.prev !== null) {
      assert.ok(e.prev < e.id);
      assert.equal(events[e.prev - 1].task, e.task);
    }
  const last = events.at(-1);
  assert.throws(() => replay([...events, { ...last, id: last.id + 1, prev: 0 }]));
  assert.throws(() => replay(events.slice(1)));
  assert.throws(() => eventsFrom(md.replace("| 1 | 20", "| 1 | broken | 20")));
});
