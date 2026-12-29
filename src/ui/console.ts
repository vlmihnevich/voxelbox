import type { ConsolePanelContext, ConsoleContext } from "./console-context.ts";
import { parseJson, errorText, isList, hasKey } from "../model/values.ts";
import { $, parent, query } from "./controls.ts";
import { commands, commandOptions, executeCommands, parseCommands } from "./console-commands.ts";
import { brushHelp, brushOptions } from "./console-brush.ts";

export function commandConsole(context: ConsolePanelContext) {
  const slot = $("slot", "select");
  const bindings: ConsoleContext = {
    ...context,
    closeConsole() {
      toggle(false);
      return true;
    },
    getSlot: () => Number(slot.value),
    setSlot: (i) => {
      slot.value = String(i);
    },
    openShader() {
      $("fx-open").click();
      return $("fx-dialog", "dialog").open;
    },
    togglePaletteFilter() {
      const filter = $("pal-filter");
      filter.click();
      return filter.getAttribute("aria-pressed") === "true"
        ? "Показаны используемые цвета"
        : "Показаны все цвета";
    },
  };
  const style = document.createElement("link");
  style.rel = "stylesheet";
  style.href = new URL("./console.css", import.meta.url).href;
  document.head.append(style);
  const button = document.createElement("button");
  button.id = "console-toggle";
  button.setAttribute("aria-controls", "command-console");
  button.setAttribute("aria-expanded", "false");
  button.innerHTML = `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m4 5 7 7-7 7m9 0h7"/></svg>Консоль<kbd>F1</kbd>`;
  query(document, '#file-menu [data-click="help"]').before(button);
  const panel = document.createElement("aside");
  panel.id = "command-console";
  panel.hidden = true;
  panel.setAttribute("aria-label", "Командная строка");
  panel.innerHTML = `
    <div class="row">
      <strong>Консоль</strong>
      <button type="button" class="flat" data-help>Команды</button>
      <button type="button" class="flat" data-clear>Очистить</button>
      <button type="button" class="flat" data-close aria-label="Закрыть консоль">Esc</button>
    </div>
    <div role="log" aria-live="polite"></div>
    <form class="row">
      <span aria-hidden="true">›</span>
      <input aria-label="Команда" autocomplete="off" autocapitalize="off" spellcheck="false"
             placeholder="Введите команду или help" maxlength="8192">
      <button class="primary">Выполнить</button>
    </form>
    <div class="command-hints"></div>`;
  parent(context.canvas).append(panel);
  const input = query<HTMLInputElement>(panel, "input"),
    log = query(panel, "[role=log]");
  const hints = query(panel, ".command-hints");
  let history: string[] = [],
    cursor = 0,
    draft = "",
    busy = false;
  try {
    const previous: unknown = parseJson(localStorage.getItem("voxelbox.commands") ?? "[]");
    if (isList(previous)) history = previous.filter((v) => typeof v === "string").slice(-80);
  } catch {
    /* The console also works when local storage is unavailable. */
  }
  function write(text: string, kind: "command-in" | "command-out" | "command-error") {
    const entry = document.createElement("p");
    entry.className = kind;
    entry.textContent = text;
    log.append(entry);
    while (log.childElementCount > 80) log.firstChild?.remove();
    log.scrollTop = log.scrollHeight;
  }
  function suggest() {
    hints.replaceChildren();
    if (input.selectionStart !== input.value.length) return;
    const cut = Math.max(input.value.lastIndexOf(";"), input.value.lastIndexOf("|"));
    const prefix = input.value.slice(0, cut + 1);
    const tail = input.value.slice(cut + 1).trimStart();
    const [name, arg, ...more] = tail.toLowerCase().split(/\s/);
    let hits: string[] | undefined,
      limit = 6,
      base = "";
    if (cut >= 0) {
      // A separator inside an unfinished quoted label is not a new instruction.
      try {
        parseCommands(prefix);
      } catch {
        return;
      }
    }
    const brush = tail.match(/^((?:\/\s+)?set\s+)(b_\w*)(?:\s+([a-z0-9_^]*))?$/i);
    if (brush && hasKey(brushOptions, brush[2])) {
      const [, lead, , partial = ""] = brush;
      const key = brush[2];
      const values = brushOptions[key];
      base = lead + key + " ";
      if (typeof values !== "string") {
        hits = values.filter((v) => v.startsWith(partial));
        limit = hits.length;
      }
      if (!hits?.length || (hits.length === 1 && hits[0] === partial)) {
        hints.textContent = brushHelp(key);
        return;
      }
    } else if (brush && brush[3] === undefined) {
      base = brush[1];
      hits = commandOptions.set.filter((key) => key.startsWith(brush[2]));
    } else if (hasKey(commands, name) && (arg !== undefined || commands[name])) {
      if (arg !== undefined && hasKey(commandOptions, name) && !more.length) {
        hits = commandOptions[name].filter((k) => k.toLowerCase().startsWith(arg));
        base = name + " ";
      }
      if (!hits?.length || (hits.length === 1 && hits[0].toLowerCase() === arg)) {
        hints.textContent = name + " " + commands[name];
        return;
      }
    } else
      hits = name
        ? Object.keys(commands).filter((k) => k.startsWith(name))
        : ["log", "set", "cam", "pal", "sel", "xs"];
    for (const key of hits.slice(0, limit)) {
      const chip = document.createElement("button");
      chip.className = "flat";
      chip.textContent = key;
      chip.title = base ? base + key : key + " " + (hasKey(commands, key) ? commands[key] : "");
      chip.onclick = () => {
        if (input.selectionStart !== input.value.length) return;
        input.value = (prefix ? prefix + " " : "") + base + key + " ";
        input.focus();
        suggest();
      };
      hints.append(chip);
    }
  }
  function toggle(show: boolean) {
    panel.hidden = !show;
    button.setAttribute("aria-expanded", String(show));
    if (!show) context.canvas.focus({ preventScroll: true });
    else {
      cursor = history.length;
      suggest();
      input.focus({ preventScroll: true });
    }
  }
  async function run(line: string) {
    if (!line.trim() || busy) return false;
    busy = true;
    query<HTMLButtonElement>(panel, "form button").disabled = true;
    write("› " + line, "command-in");
    if (history.at(-1) !== line) {
      history.push(line);
      if (history.length > 80) history.shift();
      try {
        localStorage.setItem("voxelbox.commands", JSON.stringify(history));
      } catch {
        /* optional */
      }
    }
    cursor = history.length;
    draft = "";
    try {
      const result = await executeCommands(bindings, line);
      const message = typeof result === "string" ? result : result ? "Готово" : "Нет изменений";
      write(message, "command-out");
      context.status(message.split("\n")[0].slice(0, 150));
      return result;
    } catch (error) {
      write(errorText(error), "command-error");
      context.status(errorText(error));
      return false;
    } finally {
      busy = false;
      query<HTMLButtonElement>(panel, "form button").disabled = false;
      context.refresh();
    }
  }
  document.getElementById("fx-live")?.addEventListener("click", () => {
    if (!panel.hidden && document.body.classList.contains("shader-active")) toggle(false);
  });
  button.onclick = () => toggle(!!panel.hidden);
  query(panel, "[data-close]").onclick = () => toggle(false);
  query(panel, "[data-clear]").onclick = () => {
    log.replaceChildren();
    history = [];
    cursor = 0;
    draft = "";
    try {
      localStorage.removeItem("voxelbox.commands");
    } catch {
      /* optional */
    }
    input.focus();
  };
  query(panel, "[data-help]").onclick = () => {
    run("help");
    input.focus();
  };
  input.oninput = suggest;
  input.addEventListener("selectionchange", suggest);
  query<HTMLFormElement>(panel, "form").onsubmit = (event) => {
    event.preventDefault();
    if (busy) return;
    run(input.value);
    input.value = "";
    if (!panel.hidden) input.focus();
    suggest();
  };
  panel.onkeydown = (event) => {
    event.stopPropagation();
    if (event.key === "Escape" || event.key === "F1") {
      event.preventDefault();
      toggle(false);
      return;
    }
    if (event.target !== input) return;
    if (event.key === "Tab" && input.value && !event.shiftKey && hints.firstElementChild) {
      event.preventDefault();
      query<HTMLButtonElement>(hints, "button").click();
    }
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      if (cursor === history.length) draft = input.value;
      cursor = Math.min(history.length, Math.max(0, cursor + (event.key === "ArrowUp" ? -1 : 1)));
      input.value = history[cursor] ?? draft;
      suggest();
    }
  };
  return { run };
}
