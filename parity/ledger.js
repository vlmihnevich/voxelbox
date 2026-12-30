// Shared by the command-line writer and the read-only browser timeline.
// Markdown rows are the source of truth. The task summary is a projection.
export const statusLabels = {
  create: "Очередь",
  assign: "Назначено",
  take: "В работе",
  design: "Контракт",
  note: null,
  pass: "Передано",
  review: "Ревью",
  test: "Проверка",
  fail: "Возврат",
  block: "Блок",
  partial: "Частично",
  done: "Проверено",
  reopen: "Возврат",
};
export const eventLabels = {
  create: "Создано",
  assign: "Назначено",
  take: "Взято",
  design: "Контракт",
  note: "Заметка",
  pass: "Передано",
  review: "Ревью",
  test: "Проверка",
  fail: "Ошибка",
  block: "Блок",
  partial: "Частично",
  done: "Принято",
  reopen: "Возврат",
};
export function eventsFrom(markdown) {
  const split = markdown.split("## Журнал событий");
  if (split.length !== 2) throw Error("Не найден однозначный раздел истории.");
  const rows = split[1].split(/\r?\n/).filter((s) => /^\|\s*\d+\s*\|/.test(s));
  return rows.map((row, i) => {
    const fields = row
      .split("|")
      .slice(1, -1)
      .map((f) => f.trim());
    if (fields.length !== 8) throw Error("Неверное число полей у события " + (i + 1));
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
      "Неверное событие № " +
        expected +
        " (" +
        task +
        "). Проверьте номер, поля и ссылку на предыдущую запись.",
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
    "| ИД | Источник | Проверяемый результат | Состояние | У кого | № |",
    "|---|---|---|---|---|---:|",
    ...Array.from(
      state.values(),
      (s) => "| " + [s.key, s.source, s.title, s.status, s.owner, s.n].join(" | ") + " |",
    ),
  ].join("\n");
}
