import { locale } from "./i18n/locale.ts";
import type { Workspace } from "../io/project.ts";
import type { ExampleReply, ExampleItem, ExampleRequest } from "../io/example-worker.ts";
import { restoreDocument } from "../io/document-transfer.ts";
import { errorText } from "../model/values.ts";
import { restoreCheckpoint } from "./document-open.ts";
import { icon } from "./icons.ts";
import { query } from "./controls.ts";

type Selection = Workspace & ExampleRequest & { name: string };

// Keep one focus stop in the gallery. Measure on key presses so the same
// navigation works when the dialog reflows from four to two columns.
function navigate(event: KeyboardEvent, tiles: HTMLButtonElement[]) {
  const current = tiles.findIndex((tile) => tile === event.target);
  if (current < 0 || event.altKey || event.ctrlKey || event.metaKey) return;

  let next = current;
  switch (event.key) {
    case "ArrowRight":
      next++;
      break;
    case "ArrowLeft":
      next--;
      break;
    case "ArrowUp":
    case "ArrowDown": {
      // The large worlds span two columns. Find the nearest tile in the
      // adjacent row, allowing for the narrow, single-column covers.
      const down = event.key === "ArrowDown";
      const tile = tiles[current];
      const candidates = tiles.filter((t) =>
        down ? t.offsetTop > tile.offsetTop : t.offsetTop < tile.offsetTop,
      );
      const row = (down ? candidates[0] : candidates.at(-1))?.offsetTop;
      const distance = (t: HTMLButtonElement) => Math.abs(t.offsetLeft - tile.offsetLeft);
      const closest = candidates
        .filter((t) => t.offsetTop === row)
        .sort((a, b) => distance(a) - distance(b))[0];
      if (closest) next = tiles.indexOf(closest);
      break;
    }
    case "Home":
      next = 0;
      break;
    case "End":
      next = tiles.length - 1;
      break;
    default:
      return;
  }
  event.preventDefault();
  tiles[next]?.focus();
}

export function chooseExample(request?: ExampleRequest) {
  return new Promise<Selection | undefined>((resolve) => {
    const worker = new Worker(new URL("../io/example-worker.ts", import.meta.url), { type: "module" });
    const dialog = document.createElement("dialog");
    dialog.id = "example-gallery";
    dialog.setAttribute("aria-labelledby", "examples-title");
    dialog.innerHTML = `
      <header>
        <h2 id="examples-title">Примеры</h2>
        <div class="example-views" role="group" data-slot="toggle-group" data-variant="segmented" aria-label="Начальный ракурс">
          <button type="button" aria-pressed="true">Общий план</button>
          <button type="button" aria-pressed="false">Крупный план</button>
        </div>
        <button type="button" class="flat" aria-label="Закрыть примеры"></button>
      </header>
      <div class="examples-grid" role="group" aria-label="Открыть пример"></div>
      <p role="status">Загрузка примеров…</p>`;
    const close = query<HTMLButtonElement>(dialog, "header .flat");
    close.append(icon("close"));
    const grid = query(dialog, ".examples-grid");
    const message = query(dialog, "[role=status]");
    const controller = new AbortController();
    const { signal } = controller;
    let busy = false;
    let chosen = request;
    const views = Array.from(dialog.querySelectorAll<HTMLButtonElement>(".example-views button"));
    let plan: ExampleRequest["plan"] = "overview";
    for (const [index, button] of views.entries())
      button.onclick = () => {
        if (busy) return;
        for (const view of views) view.setAttribute("aria-pressed", String(view === button));
        plan = index === 0 ? "overview" : "detail";
        grid.dataset.plan = plan;
      };
    function finish(result?: Selection) {
      if (signal.aborted) return;
      controller.abort();
      worker.terminate();
      if (dialog.open) dialog.close();
      dialog.remove();
      resolve(result);
    }
    function fail(reason: string) {
      if (signal.aborted) return;
      busy = false;
      dialog.removeAttribute("aria-busy");
      grid.querySelector("[aria-busy]")?.removeAttribute("aria-busy");
      message.textContent = reason;
      message.setAttribute("role", "alert");
    }
    function populate(items: ExampleItem[]) {
      message.textContent = "";
      const tiles = items.map(({ id, name, scale }) => {
        const tile = document.createElement("button");
        tile.type = "button";
        tile.dataset.example = id;
        const cover = document.createElement("span");
        cover.className = "example-cover";
        const caption = document.createElement("span");
        caption.className = "example-caption";
        if (scale) {
          tile.className = "example-world";
          tile.setAttribute("aria-label", name);
          const title = document.createElement("strong");
          title.textContent = name;
          const volume = document.createElement("span");
          const [w, d, h] = scale.size;
          volume.textContent = w === d && d === h ? w + "³" : scale.size.join(" × ");
          const details = document.createElement("small");
          details.id = "scale-" + id;
          const cells = document.createElement("span");
          cells.textContent =
            (scale.occupied / 1e6).toLocaleString(locale(), { maximumFractionDigits: 1 }) +
            " млн вокселей";
          cells.title = scale.occupied.toLocaleString(locale()) + " занятых ячеек";
          const objects = document.createElement("span");
          objects.textContent = scale.objects + " объектов";
          details.append(cells, objects);
          tile.setAttribute("aria-describedby", details.id);
          caption.append(volume, title, details);
        } else {
          const animated = id === "Harbor";
          if (animated) tile.title = "Анимация парусника и чаек";
          caption.append(name, icon(animated ? "film" : "chevronRight"));
        }
        tile.append(cover, caption);
        tile.onfocus = () => {
          for (const other of tiles) other.tabIndex = other === tile ? 0 : -1;
        };
        tile.onclick = () => {
          if (busy) return;
          busy = true;
          message.textContent = "";
          dialog.setAttribute("aria-busy", "true");
          tile.setAttribute("aria-busy", "true");
          chosen = { id, plan };
          worker.postMessage(chosen);
        };
        return tile;
      });
      grid.append(...tiles);
      grid.onkeydown = (event) => navigate(event, tiles);
      tiles[0]?.focus({ preventScroll: true });
    }
    worker.onmessage = async ({ data }: MessageEvent<ExampleReply>) => {
      if (signal.aborted || !dialog.open) return;
      if ("error" in data) return fail(data.error);
      if ("items" in data) {
        if (!request) return populate(data.items);
        const item = data.items.find(({ id }) => id.toLowerCase() === request.id.toLowerCase());
        if (!item) {
          // A mistyped or retired link still leads to the whole catalogue.
          query(dialog, ".example-views").hidden = false;
          populate(data.items);
          return fail("Такого примера нет.");
        }
        chosen = { id: item.id, plan: request.plan };
        message.textContent = "Открываем «" + item.name + "»…";
        dialog.setAttribute("aria-busy", "true");
        worker.postMessage(chosen);
        return;
      }
      try {
        const result = await restoreDocument(data.result, restoreCheckpoint(signal));
        if (dialog.open && chosen) finish({ ...result, ...chosen, name: data.name });
      } catch (error) {
        fail(errorText(error) || "Не удалось собрать пример.");
      }
    };
    worker.onerror = worker.onmessageerror = (event: Event) => {
      event.preventDefault();
      fail("Не удалось загрузить примеры. Закройте окно и повторите попытку.");
    };
    if (request) query(dialog, ".example-views").hidden = true;
    close.onclick = () => finish();
    dialog.oncancel = (event) => {
      event.preventDefault();
      finish();
    };
    dialog.onclose = () => finish();
    dialog.onclick = (event) => {
      if (event.target !== dialog) return;
      const b = dialog.getBoundingClientRect();
      if (
        event.clientX < b.left ||
        event.clientX > b.right ||
        event.clientY < b.top ||
        event.clientY > b.bottom
      )
        finish();
    };
    document.body.append(dialog);
    dialog.showModal();
  });
}
