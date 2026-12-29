import { unzipSync } from "three/examples/jsm/libs/fflate.module.js";
import { inspector } from "./action-view.js";
const el = (id) => document.getElementById(id);
const { rows, sections } = JSON.parse(el("audit").textContent);
const engine = inspector([el("a"), el("b")]);
const archive = el("archive").getAttribute("href").split(",")[1];
const files = unzipSync(Uint8Array.from(atob(archive), (ch) => ch.charCodeAt(0)));
let active,
  visible = [];
const links = new Map();
function download(id, path) {
  const link = el(id);
  if (links.has(id)) URL.revokeObjectURL(links.get(id));
  const href = URL.createObjectURL(new Blob([files[path]], { type: "application/octet-stream" }));
  links.set(id, href);
  link.download = path.split("/").at(-1);
  link.href = href;
  link.title = path;
}
const text = (id, str) => {
  el(id).textContent = str;
};
function select(id) {
  const item = rows.find((r) => r.id === id) ?? rows[0];
  active = item;
  const { a, b, delta, command, note, via, key } = item;
  text("title", item.label);
  text("collection", sections[key]);
  text("command", command);
  text("badge", delta.same ? "Совпало" : "GAP-" + item.gap + " · в журнале →");
  if (delta.same) el("badge").removeAttribute("href");
  else el("badge").href = "History.html#GAP-" + item.gap;
  el("badge").toggleAttribute("data-same", delta.same);
  text("first", via ? "Без обмена" : "MagicaVoxel");
  text("second", via ? "Через Voxelbox" : "Voxelbox");
  text("note", note);
  text("shape", delta.shape);
  text("tint", delta.tint);
  text(
    "status",
    item.error
      ? "Команда отклонена"
      : delta.palette.length
        ? "Палитра № 79"
        : delta.metadata
          ? "Отличается " + (a.size ? (a.pose !== b.pose ? "центр" : "сетка") : "сцена")
          : "",
  );
  el("records").replaceChildren();
  for (const [side, state] of [
    ["a", a],
    ["b", b],
  ]) {
    const n = state.points.length;
    const form =
      n % 10 === 1 && n % 100 !== 11
        ? "воксель"
        : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)
          ? "вокселя"
          : "вокселей";
    text("count-" + side, n + " " + form);
    text("size-" + side, state.size ?? "Объектов " + state.objects + " · групп " + state.groups);
    download("file-" + side, state.file);
    const details = document.createElement("pre");
    const contents = state.rows
      ? state.rows.map((row) => {
          const [name, layer, pose, rotation, size] = row.split("/");
          return (
            name +
            " · " +
            (layer === "hidden" ? "скрыт" : "слой " + layer) +
            " · " +
            size +
            "\nXYZ " +
            pose +
            " · оси " +
            rotation
          );
        })
      : ["Сетка " + state.size + " · центр " + state.pose];
    const counts = {};
    for (const p of state.points) counts[p[3]] = (counts[p[3]] ?? 0) + 1;
    const colors = Object.entries(counts)
      .map(([n, total]) => "№ " + n + " × " + total)
      .join(" · ");
    details.textContent = [state.file, ...contents, colors].join("\n");
    el("records").append(details);
  }
  engine.show(item);
  renderList();
}
const matches = {
  all: () => true,
  diff: (r) => !r.delta.same,
  same: (r) => r.delta.same,
  QA: (r) => r.key === "QA",
  model: (r) => r.key === "QOdd" || r.key === "QEven",
  world: (r) => r.world,
};
function renderList() {
  const q = el("search").value.trim().toLowerCase();
  visible = rows.filter(
    (r) =>
      matches[el("filter").value](r) &&
      [r.id, r.command, r.label, sections[r.key], r.gap && "GAP-" + r.gap]
        .join(" ")
        .toLowerCase()
        .includes(q),
  );
  const list = el("list");
  let section;
  list.replaceChildren();
  const index = visible.indexOf(active);
  text("sequence", index < 0 ? "Найдено " + visible.length : index + 1 + " / " + visible.length);
  el("prev").disabled = el("next").disabled = !visible.length;
  for (const item of visible) {
    if (section !== item.key) {
      section = item.key;
      const label = document.createElement("h2");
      label.textContent = sections[section];
      list.append(label);
    }
    const button = document.createElement("button");
    button.textContent = item.label;
    button.title = sections[section] + " · " + item.command;
    button.toggleAttribute("data-same", item.delta.same);
    button.dataset.id = item.id;
    if (item === active) button.setAttribute("aria-current", "true");
    button.onclick = () => {
      location.hash = item.id;
    };
    list.append(button);
  }
  if (!visible.length) list.textContent = "Совпадений нет";
  revealActive();
}
function revealActive() {
  const list = el("list"),
    current = list.querySelector("[aria-current]");
  if (current) {
    if (list.clientWidth < list.scrollWidth) {
      const { left, right } = list.getBoundingClientRect(),
        box = current.getBoundingClientRect();
      if (box.left < left + 8 || box.right > right - 8) list.scrollLeft += box.left - left - 12;
    } else {
      const { top, bottom } = list.getBoundingClientRect(),
        box = current.getBoundingClientRect();
      if (box.top < top + 39 || box.bottom > bottom)
        list.scrollTop += box.top - top - list.clientHeight / 2;
    }
  }
}
function step(n) {
  if (!visible.length) return;
  const i = visible.indexOf(active);
  location.hash =
    visible[i < 0 ? (n === 1 ? 0 : visible.length - 1) : (i + n + visible.length) % visible.length].id;
}
function display(contrast) {
  el("legend").hidden = !contrast;
  el("colors").setAttribute("aria-pressed", String(!contrast));
  el("differences").setAttribute("aria-pressed", String(contrast));
  engine.highlight(contrast);
}
el("colors").onclick = () => display(false);
el("differences").onclick = () => display(true);
el("reset").onclick = engine.reset;
el("prev").onclick = () => step(-1);
el("next").onclick = () => step(1);
el("search").oninput = renderList;
el("filter").onchange = renderList;
window.addEventListener("keydown", (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey || e.target.matches("input,select,canvas")) return;
  if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
    e.preventDefault();
    step(e.key === "ArrowRight" ? 1 : -1);
  }
});
window.addEventListener("hashchange", () => select(location.hash.slice(1)));
new ResizeObserver(revealActive).observe(el("list"));
select(location.hash.slice(1));
