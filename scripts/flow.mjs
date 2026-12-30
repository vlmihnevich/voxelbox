import { readFileSync, writeFileSync, mkdirSync, rmdirSync, renameSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { eventsFrom, applyEvent, replay, summaryFor } from "../parity/ledger.js";

const path = fileURLToPath(new URL("../parity/INDEX.md", import.meta.url));
const lock = path + ".lock";
const [task, type, from, to, ...message] = process.argv.slice(2);
const delay = new Int32Array(new SharedArrayBuffer(4));
for (let i = 0; ; i++) {
  try {
    mkdirSync(lock);
    break;
  } catch (error) {
    if (error.code !== "EEXIST" || i > 200) throw error;
    Atomics.wait(delay, 0, 0, 25);
  }
}
try {
  let md = readFileSync(path, "utf8");
  const events = eventsFrom(md),
    state = replay(events);
  if (task === "--json") console.log(JSON.stringify(events, null, 2));
  else if (task === "--at") {
    const n = Number(type);
    if (!Number.isInteger(n) || n < 0 || n > events.length) throw Error("Event number out of range");
    console.log(summaryFor(replay(events, n)));
  } else {
    if (task && task !== "--check") {
      const id = events.length + 1,
        utc = new Date().toISOString(),
        prev = state.get(task)?.n ?? null;
      const text = message.join(" ").trim().replaceAll("|", "∣").replace(/\s+/g, " ");
      applyEvent(state, { id, utc, task, type, from, to, prev, text }, id);
      const line = "| " + [id, utc, task, type, from, to, prev ?? "—", text].join(" | ") + " |";
      md += line + "\n";
      console.log(line);
    }
    const markers = /<!-- state -->[\s\S]*?<!-- \/state -->/;
    if (!markers.test(md)) throw Error("The index has no summary markers");
    const next = md.replace(
      markers,
      () => "<!-- state -->\n" + summaryFor(state) + "\n<!-- /state -->",
    );
    if (task === "--check") {
      if (next !== md) throw Error("The summary is out of date");
      console.log("Tasks: " + state.size + ", events: " + events.length);
    } else {
      writeFileSync(path + ".tmp", next);
      renameSync(path + ".tmp", path);
    }
  }
} finally {
  rmdirSync(lock);
}
