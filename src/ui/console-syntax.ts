import { hasKey } from "../model/values.ts";
import type { CommandName, ParsedCommand } from "./console-context.ts";
import { requireValue } from "./console-values.ts";

// Deliberately small grammar. Quoted labels may contain spaces and separators.
export function parseCommandLine(line: string, commands: Record<CommandName, string>) {
  requireValue(typeof line === "string" && line.length <= 8192, "Слишком длинная строка.");
  const result: ParsedCommand[] = [];
  let words: string[] = [],
    quote = "",
    token = "",
    quoted = false;
  function next() {
    if (token.length || quoted) words.push(token);
    quoted = false;
    token = "";
  }
  function end() {
    next();
    if (!words.length) return;
    // The native entry box prefixes the command with a slash. Normalize
    // once, before scope checks, without reparsing quoted text or subcommands.
    if (words[0] === "/" && words.length > 1) words.shift();
    const name = words[0].toLowerCase();
    words.shift();
    requireValue(name !== "/" || !words.length);
    requireValue(hasKey(commands, name), "Неизвестная команда «" + name + "». Введите help.");
    result.push({ name, args: words });
    words = [];
  }
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quote) {
      if (quote === ch) quote = "";
      else if (ch === "\\" && (line[i + 1] === quote || line[i + 1] === "\\")) token += line[++i];
      else token += ch;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
      quoted = true;
    } else if (ch === "|" || ch === ";" || ch === "\n") end();
    else if (/\s/.test(ch)) next();
    else token += ch;
  }
  requireValue(!quote, "Закройте кавычки.");
  end();
  requireValue(result.length > 0 && result.length <= 32, "Введите от 1 до 32 команд.");
  return result;
}
