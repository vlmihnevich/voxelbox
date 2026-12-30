// Shared by the command-line writer and the read-only browser timeline.
// Markdown rows are the source of truth. The task summary is a projection.
export const statusLabels = {
  create: "Queued",
  assign: "Assigned",
  take: "In progress",
  design: "Contract",
  note: null,
  pass: "Handed off",
  review: "Review",
  test: "Testing",
  fail: "Returned",
  block: "Blocked",
  partial: "Partial",
  done: "Verified",
  reopen: "Returned",
};
export const eventLabels = {
  create: "Created",
  assign: "Assigned",
  take: "Taken",
  design: "Contract",
  note: "Note",
  pass: "Handed off",
  review: "Review",
  test: "Testing",
  fail: "Failed",
  block: "Blocked",
  partial: "Partial",
  done: "Accepted",
  reopen: "Reopened",
};
export function eventsFrom(markdown) {
  const split = markdown.split("## Event log");
  if (split.length !== 2) throw Error("Expected exactly one event log section.");
  const rows = split[1].split(/\r?\n/).filter((s) => /^\|\s*\d+\s*\|/.test(s));
  return rows.map((row, i) => {
    const fields = row
      .split("|")
      .slice(1, -1)
      .map((f) => f.trim());
    if (fields.length !== 8) throw Error("Wrong number of fields in event " + (i + 1));
    const [id, utc, task, type, from, to, prev, text] = fields;
    return {
      id: Number(id),
      utc,
      task,
      type,
      from,
      to,
      prev: prev === "—" ? null : Number(prev),
      text,
    };
  });
}
export function applyEvent(state, event, expected) {
  const { id, utc, task, type, from, to, prev, text } = event;
  const old = state.get(task);
  if (
    id !== expected ||
    !/^[A-Z][A-Z0-9]*-\d+$/.test(task) ||
    !Object.hasOwn(statusLabels, type) ||
    !from ||
    !to ||
    !text ||
    !Number.isFinite(Date.parse(utc)) ||
    prev !== (old?.n ?? null) ||
    Boolean(old) === (type === "create") ||
    [from, to, text].some((v) => /[|\r\n]/.test(v))
  )
    throw Error(
      "Invalid event #" +
        expected +
        " (" +
        task +
        "). Check its number, fields and link to the previous entry.",
    );
  state.set(task, {
    n: id,
    key: task,
    title: old?.title ?? text,
    source: old?.source ?? from,
    status: statusLabels[type] ?? old.status,
    owner: type === "note" ? old.owner : to,
  });
}
export function replay(events, until = events.length) {
  const state = new Map();
  for (let i = 0; i < until; i++) applyEvent(state, events[i], i + 1);
  return state;
}
export function summaryFor(state) {
  return [
    "| ID | Source | Verifiable result | Status | Owner | # |",
    "|---|---|---|---|---|---:|",
    ...Array.from(
      state.values(),
      (s) => "| " + [s.key, s.source, s.title, s.status, s.owner, s.n].join(" | ") + " |",
    ),
  ].join("\n");
}
