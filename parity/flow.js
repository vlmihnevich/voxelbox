import { eventsFrom, replay, eventLabels, statusLabels } from "./ledger.js";

const $ = (id) => document.getElementById(id);
// Keep historic event text immutable. Direct links are a view of the
// current task and work both from the live ledger and the portable folder.
const auditSamples = new Map([
  ["QA-13", "Esc"],
  ["QA-14", "Copies"],
  ["REF-06", "QGroupGroundKey"],
  ["GAP-01", "Esc"],
  ["GAP-02", "Copies"],
  ["GAP-03", "Keys"],
  ["GAP-04", "Drag"],
  ["GAP-05", "QOddRotZ"],
  ["GAP-06", "QOddScale"],
  ["GAP-07", "QOddKeyU"],
  ["GAP-08", "QEvenDilate"],
  ["GAP-09", "QGroupGroundKey"],
  ["GAP-10", "QOverlapCutMarked"],
  ["GAP-11", "Record"],
  ["GAP-12", "QOddColorSet"],
]);
const element = (tag, text, cls) => {
  const el = document.createElement(tag);
  if (text != null) el.textContent = text;
  if (cls) el.className = cls;
  return el;
};
const colors = {
  Проверено: "#73d8aa",
  Принято: "#73d8aa",
  Возврат: "#fc8b80",
  Ошибка: "#fc8b80",
  Контракт: "#aeabff",
  "В работе": "#ffbf69",
  Взято: "#ffbf69",
  Проверка: "#82c9fa",
  Передано: "#82c9fa",
  Ревью: "#82c9fa",
  Блок: "#fc8b80",
  Частично: "#e6a777",
};
const tint = (key) => colors[key] ?? "#a8b0bd";
const issue = (e) => ["block", "reopen", "fail"].includes(e.type);
const transfer = (e) => e.from !== e.to && !["note", "create"].includes(e.type);
let all = [],
  active = location.hash.slice(1) || "BR-02",
  cursor = 0,
  focused = 0,
  kind = "all",
  timer;
let scoped = null,
  previousCursor;
const playbackEvents = () => (scoped ? all.filter((e) => e.task === scoped) : all);
const indexOfCursor = (events) => (scoped ? events.findLastIndex((e) => e.id <= cursor) : cursor - 1);
function describe(event) {
  const live = $("current-event");
  live.hidden = !event || !scoped;
  if (live.hidden) return;
  const role = event.from === event.to ? event.from : event.from + " → " + event.to;
  live.replaceChildren(element("b", "#" + event.id), element("span", role + " · " + event.text));
}
function label(status) {
  const node = element("span", status, "status");
  node.style.setProperty("--color", tint(status));
  return node;
}
function svg(tag, attrs = {}, value) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [key, v] of Object.entries(attrs)) node.setAttribute(key, v);
  if (value != null) node.textContent = value;
  return node;
}
function visit(id, scroll = true) {
  focused = id;
  describe(all[id - 1]);
  if (!document.querySelector('[data-row="' + id + '"]')) {
    kind = "all";
    list(all.slice(0, cursor).filter((e) => e.task === active));
  }
  for (const el of document.querySelectorAll("[data-row],[data-point]"))
    el.classList.toggle("active", Number(el.dataset.row ?? el.dataset.point) === id);
  if (scroll) document.querySelector('[data-row="' + id + '"]')?.scrollIntoView({ block: "nearest" });
}
function chart(entries) {
  const roles = [...new Set(entries.flatMap((e) => [e.from, e.to]))];
  const y = (role) => 51 + roles.indexOf(role) * 42;
  const width = Math.max(600, $("chart").clientWidth - 2, entries.length * 66 + 120);
  const x = (i) => 123 + (i * (width - 160)) / Math.max(1, entries.length - 1);
  const height = roles.length * 42 + 50;
  const drawing = svg("svg", {
    viewBox: "0 0 " + width + " " + height,
    role: "list",
    "aria-label": "Путь задачи",
  });
  drawing.style.minWidth = width + "px";
  for (const role of roles) {
    drawing.append(svg("text", { x: 17, y: y(role) + 4, class: "axis" }, role));
    drawing.append(
      svg("path", {
        d: "M103 " + y(role) + " H" + (width - 18),
        stroke: "#3a3f47",
        "stroke-dasharray": "3 4",
      }),
    );
  }
  let previous;
  entries.forEach((e, i) => {
    const u = x(i),
      start = y(e.from),
      end = y(e.to);
    if (previous) {
      const space = (u - previous.x) / 2;
      drawing.append(
        svg("path", {
          class: "trace",
          d: `M ${previous.x} ${previous.y} C ${previous.x + space} ${previous.y} ${u - space} ${start} ${u} ${start}`,
        }),
      );
    }
    const key = eventLabels[e.type],
      color = tint(key);
    const g = svg("g", {
      class: "node" + (e.id === focused ? " active" : ""),
      "data-point": e.id,
      role: "button",
      tabindex: 0,
      "aria-label": key + " № " + e.id + " · " + e.from + " → " + e.to,
    });
    g.append(svg("title", {}, key + " · " + e.from + " → " + e.to + "\n" + e.text));
    g.append(svg("rect", { class: "target", x: u - 25, y: 6, width: 50, height: height - 12, rx: 5 }));
    g.append(svg("text", { x: u, y: 25, "text-anchor": "middle" }, "#" + e.id));
    if (start !== end) {
      const d = Math.sign(end - start);
      g.append(
        svg("path", {
          d: `M ${u} ${start} V ${end - d * 8} m -4 ${-5 * d} l 4 ${5 * d} 4 ${-5 * d}`,
          fill: "none",
          stroke: color,
          "stroke-width": 2,
          "stroke-linejoin": "round",
        }),
      );
      g.append(
        svg("circle", { cx: u, cy: start, r: 3, fill: "#202329", stroke: color, "stroke-width": 1.8 }),
      );
    }
    g.append(
      svg("circle", {
        cx: u,
        cy: end,
        r: e.type === "note" ? 3.5 : 5.8,
        fill: color,
        stroke: "#202329",
        "stroke-width": 1.5,
      }),
    );
    g.onclick = () => visit(e.id);
    g.onkeydown = (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        visit(e.id);
      }
    };
    drawing.append(g);
    previous = { x: u, y: end };
  });
  const root = $("chart"),
    last = root.scrollLeft;
  root.replaceChildren(drawing);
  root.scrollLeft = last;
}
function list(entries) {
  const shown = entries.filter((e) => kind === "all" || (kind === "transfer" ? transfer(e) : issue(e)));
  $("event-count").textContent = shown.length;
  for (const b of $("type-filter").children) b.setAttribute("aria-pressed", String(b.value === kind));
  const nodes = shown.toReversed().map((e) => {
    const row = element("div", null, "evt" + (e.id === focused ? " active" : ""));
    row.dataset.row = e.id;
    const at = element("div");
    const time = element("time", e.utc.slice(11, 19));
    time.dateTime = e.utc;
    time.title = e.utc;
    at.append(element("code", "#" + e.id, "eid"), time);
    const detail = element("div"),
      head = element("div", null, "detail-head");
    head.append(element("b", eventLabels[e.type]), element("span", e.from));
    if (e.to !== e.from) head.append(element("span", "→"), element("span", e.to));
    head.style.setProperty("--color", tint(eventLabels[e.type]));
    detail.append(head, element("p", e.text));
    row.append(at, detail);
    row.onclick = () => visit(e.id, false);
    if (e.prev) {
      const prev = element("button", "↙ " + e.prev);
      prev.title = "К предыдущему событию задачи";
      prev.onclick = (event) => {
        event.stopPropagation();
        visit(e.prev);
      };
      row.append(prev);
    }
    return row;
  });
  $("events").replaceChildren(
    ...(nodes.length ? nodes : [element("p", "Событий с таким условием нет.")]),
  );
}
function selectTask(id, focus = true) {
  stop();
  scoped = null;
  active = id;
  kind = "all";
  focused = 0;
  history.replaceState(null, "", "#" + encodeURIComponent(id));
  render();
  if (focus) {
    $("detail").scrollTop = 0;
    $("chart").scrollLeft = 0;
  }
}
function render() {
  if (!all.length) return;
  cursor = Math.min(all.length, Math.max(1, cursor));
  const entries = all.slice(0, cursor),
    last = entries.at(-1);
  const track = playbackEvents(),
    step = indexOfCursor(track) + 1;
  $("cursor").max = track.length;
  $("cursor").value = step;
  $("cursor-id").textContent = scoped
    ? scoped + " · " + step + "/" + track.length
    : "#" + cursor + " / " + all.length;
  $("cursor").setAttribute("aria-valuetext", "Событие " + cursor + " · " + last.task);
  $("scope").setAttribute("aria-pressed", String(!!scoped));
  $("scope").textContent = scoped ? "Весь журнал" : "Только эта задача";
  $("scope").title = scoped
    ? "Снять ограничение и вернуться в журнал"
    : "Перемещаться только по событиям выбранной задачи";
  $("prev").disabled = step <= 1;
  $("next").disabled = step >= track.length;
  describe(scoped ? last : null);
  $("time").textContent = last.utc.slice(0, 10) + "  " + last.utc.slice(11, 19) + " UTC";
  $("time").dateTime = last.utc;
  const state = Array.from(replay(entries).values()),
    groups = new Map();
  for (const e of entries) {
    if (!groups.has(e.task)) groups.set(e.task, []);
    groups.get(e.task).push(e);
  }
  const query = $("search").value.trim().toLocaleLowerCase("ru");
  const role = $("role").value,
    status = $("status").value;
  const visible = state.filter((s) => {
    if (status && s.status !== status) return false;
    return groups
      .get(s.key)
      .some(
        (e) =>
          (!role || e.from === role || e.to === role) &&
          (!query ||
            (e.task + " " + e.text + " " + e.from + " " + e.to)
              .toLocaleLowerCase("ru")
              .includes(query)),
      );
  });
  $("task-count").textContent = visible.length + " / " + state.length;
  $("completion").textContent =
    "Проверено задач · " +
    state.filter((s) => s.status === "Проверено").length +
    " из " +
    state.length +
    "  ·  Передач " +
    entries.filter(transfer).length;
  const item =
    (scoped ? state : visible).find((s) => s.key === active) ??
    visible.find((s) => s.key === last.task) ??
    visible[0];
  const buttons = visible.map((s) => {
    const button = element("button");
    button.dataset.task = s.key;
    button.setAttribute("aria-current", String(item === s));
    const h = element("div", null, "task-head");
    h.append(element("code", s.key), label(s.status));
    button.append(h, element("div", s.title, "task-title"));
    button.title = s.title;
    button.onclick = () => selectTask(s.key);
    return button;
  });
  const oldScroll = $("tasks").scrollTop;
  $("tasks").replaceChildren(...buttons);
  $("tasks").scrollTop = oldScroll;
  $("empty").hidden = !!item;
  $("detail").hidden = !item;
  if (!item) {
    $("empty").textContent = "Нет задач с такими параметрами. Измените фильтры или момент истории.";
    return;
  }
  if (item.key !== active) {
    active = item.key;
    focused = 0;
  }
  const path = groups.get(active);
  $("task").textContent = active;
  $("state").replaceChildren(label(item.status));
  $("owner").textContent = "Ответственный · " + item.owner;
  $("title").textContent = item.title;
  $("figures").replaceChildren(
    ...[
      ["Источник", item.source],
      ["Событий", path.length],
      ["Передач", path.filter(transfer).length],
      ["Возвратов", path.filter(issue).length],
      ["Участников", new Set(path.flatMap((e) => [e.from, e.to])).size],
    ].map(([name, value]) => {
      const item = element("span");
      item.append(name, element("strong", value));
      return item;
    }),
  );
  const rendering = active === "GAP-13" || active === "REF-07";
  if (rendering || auditSamples.has(active)) {
    const destination = rendering
      ? "Comparison.html#glazing256"
      : "Actions.html#" + auditSamples.get(active);
    const link = element("a", rendering ? "Сравнить стекло →" : "Сравнить VOX →");
    link.href = (globalThis.voxelboxHistory ? "" : "../out/") + destination;
    $("figures").append(link);
  }
  chart(path);
  list(path);
}
function stop() {
  clearInterval(timer);
  timer = null;
  $("play-icon").setAttribute("d", "m5 3 12 7-12 7z");
  $("play").ariaLabel = "Воспроизвести";
}
function seek(n, follow = false) {
  cursor = Math.max(1, Math.min(n, all.length));
  if (follow && all[cursor - 1]) {
    active = all[cursor - 1].task;
    focused = cursor;
    kind = "all";
  }
  render();
  if (follow) {
    document
      .querySelector('#tasks [aria-current="true"]')
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
    const point = document.querySelector('[data-point="' + cursor + '"]');
    if (point && $("chart").scrollWidth > $("chart").clientWidth)
      $("chart").scrollLeft =
        point.getBoundingClientRect().right -
        $("chart").getBoundingClientRect().right +
        $("chart").scrollLeft +
        36;
  }
}
async function load() {
  stop();
  scoped = null;
  try {
    let events = globalThis.voxelboxHistory;
    if (!events) {
      const res = await fetch("./INDEX.md", { cache: "no-store" });
      if (!res.ok) throw Error("HTTP " + res.status);
      events = eventsFrom(await res.text());
    }
    replay(events);
    all = events;
    $("cursor").max = events.length;
    const roles = [...new Set(all.flatMap((e) => [e.from, e.to]))].sort();
    const statuses = [...new Set(Object.values(statusLabels).filter(Boolean))].sort();
    for (const [id, values] of [
      ["role", roles],
      ["status", statuses],
    ]) {
      const selected = $(id).value;
      $(id).replaceChildren($(id).firstElementChild, ...values.map((v) => new Option(v, v)));
      if (values.includes(selected)) $(id).value = selected;
    }
    seek(all.length);
    const selected = $("tasks").querySelector('[aria-current="true"]');
    if (selected) {
      const list = $("tasks"),
        area = list.getBoundingClientRect(),
        item = selected.getBoundingClientRect();
      if (item.bottom > area.bottom) list.scrollTop += item.bottom - area.bottom + 24;
      if (item.right > area.right) list.scrollLeft += item.right - area.right + 12;
    }
  } catch (e) {
    $("empty").hidden = false;
    $("detail").hidden = true;
    $("empty").textContent =
      "Не удалось прочитать INDEX.md. Откройте /parity/ через локальный сервер. " + e.message;
  }
}
function stepBy(delta) {
  const track = playbackEvents();
  const next = track[indexOfCursor(track) + delta];
  if (next) seek(next.id, true);
}
function play() {
  const track = playbackEvents();
  if (!track.length) return;
  if (cursor >= track.at(-1).id) seek(track[0].id, true);
  if (track.length === 1) return;
  $("play-icon").setAttribute("d", "M4 3h4v14H4zM12 3h4v14h-4z");
  $("play").ariaLabel = "Пауза";
  timer = setInterval(
    () => {
      stepBy(1);
      if (cursor === track.at(-1).id) stop();
    },
    (scoped ? 2200 : 750) / Number($("speed").value),
  );
}
$("play").onclick = () => (timer ? stop() : play());
$("speed").onchange = () => {
  if (timer) {
    stop();
    play();
  }
};
$("scope").onclick = () => {
  stop();
  if (scoped) {
    scoped = null;
    focused = 0;
    seek(previousCursor ?? all.length);
  } else {
    scoped = active;
    previousCursor = cursor;
    const path = playbackEvents();
    if (path.length) seek(path[0].id, true);
  }
};
$("cursor").oninput = (e) => {
  stop();
  const item = playbackEvents()[Number(e.target.value) - 1];
  if (item) seek(item.id, true);
};
$("prev").onclick = () => {
  stop();
  stepBy(-1);
};
$("next").onclick = () => {
  stop();
  stepBy(1);
};
$("latest").onclick = () => {
  stop();
  seek(playbackEvents().at(-1)?.id ?? all.length, !!scoped);
};
$("reload").onclick = load;
$("type-filter").onclick = (e) => {
  if (e.target.tagName === "BUTTON") {
    kind = e.target.value;
    render();
  }
};
for (const id of ["role", "status", "search"])
  $(id).oninput = () => {
    stop();
    if (scoped) {
      scoped = null;
      cursor = previousCursor;
    }
    render();
  };
$("export").onclick = () => {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(all.slice(0, cursor), null, 2)], { type: "application/json" }),
  );
  const a = element("a");
  a.href = url;
  a.download = "voxelbox-history-" + cursor + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
};
new ResizeObserver(() => {
  if (all.length && !$("detail").hidden) chart(all.slice(0, cursor).filter((e) => e.task === active));
}).observe($("detail"));
load();
