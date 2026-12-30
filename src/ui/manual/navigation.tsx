import { useRef, useState, useEffect } from "react";
import { Link, NavLink } from "react-router";
import { useManualLocation, groups, pathTo, search } from "./content.ts";
import { Glyph } from "./icons.tsx";
import { helpRoute, matchingCommands } from "./links.ts";
import type { KeyHints } from "../coach/commands.ts";

export function Chapters({ open, close }: { open: boolean; close: () => void }) {
  const list = useRef<HTMLElement>(null);
  const { pathname } = useManualLocation();
  useEffect(() => {
    const link = list.current?.querySelector<HTMLElement>("a[aria-current=page]");
    if (link) link.scrollIntoView({ block: "nearest" });
  }, [pathname, open]);
  return (
    <nav
      id="manual-chapters"
      ref={list}
      className={"manual-chapters" + (open ? " is-open" : "")}
      aria-label="Разделы руководства"
      onClick={(e) => {
        if (e.target instanceof Element && e.target.closest("a")) close();
      }}
    >
      <NavLink to="/docs" end>
        <Glyph name="book" />
        Обзор
      </NavLink>
      <NavLink to="/docs/videos" end>
        <Glyph name="play" />
        Видеопримеры
      </NavLink>
      {groups.map(({ name, pages }) => (
        <div key={name}>
          <h2>
            {pages[0].recipe ? (
              <NavLink to="/docs/recipes" end>
                {name}
                <Glyph name="chevron" />
              </NavLink>
            ) : (
              name
            )}
          </h2>
          {pages.map((page) => (
            <NavLink to={pathTo(page)} key={page.slug}>
              {page.title}
            </NavLink>
          ))}
        </div>
      ))}
    </nav>
  );
}

export function Finder({ onClose, hints }: { onClose: () => void; hints: KeyHints }) {
  const [term, setTerm] = useState("");
  const [cursor, setCursor] = useState(0);
  const results = [
    ...matchingCommands(term, hints).map((hit) => ({
      id: "command-" + hit.id,
      to: helpRoute(hit.id),
      label: "Команда · " + hit.page.title,
      heading: hit.label,
      keys: hit.keys,
    })),
    ...search(term).map(({ page, heading, section }) => ({
      id: page.slug,
      to: pathTo(page) + (section ? "?section=" + section : ""),
      label: page.section + (section ? " / " + page.title : ""),
      heading,
      keys: "",
    })),
  ];
  const box = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    box.current?.focus();
  }, []);
  useEffect(() => {
    list.current?.querySelector("[aria-selected=true]")?.scrollIntoView({ block: "nearest" });
  }, [cursor, term]);
  return (
    <div
      className="manual-veil"
      onClick={(e) => {
        if (e.currentTarget === e.target) onClose();
      }}
    >
      <section
        className="manual-finder"
        role="dialog"
        aria-modal="true"
        aria-label="Поиск по руководству"
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            onClose();
          }
          if (event.key === "Tab") {
            event.preventDefault();
            box.current?.focus();
          }
          if (!results.length) return;
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            setCursor(
              (cursor + results.length + (event.key === "ArrowDown" ? 1 : -1)) % results.length,
            );
          }
          if (event.key === "Enter") {
            event.preventDefault();
            list.current?.querySelector<HTMLAnchorElement>("[aria-selected=true]")?.click();
          }
        }}
      >
        <div className="manual-query">
          <Glyph name="search" />
          <input
            ref={box}
            type="search"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded="true"
            aria-controls="manual-results"
            aria-activedescendant={results.length ? "doc-hit-" + cursor : undefined}
            aria-label="Поиск по руководству"
            placeholder="Команда, клавиша, тема"
            value={term}
            onChange={(e) => {
              setTerm(e.currentTarget.value);
              setCursor(0);
            }}
          />
          <button onClick={onClose} aria-label="Закрыть поиск">
            <Glyph name="close" />
          </button>
        </div>
        <div className="manual-results" role="listbox" id="manual-results" ref={list}>
          {results.map(({ id, to, label, heading, keys }, i) => (
            <Link
              key={id}
              role="option"
              tabIndex={-1}
              id={"doc-hit-" + i}
              aria-selected={i === cursor}
              onClick={onClose}
              to={to}
            >
              <span>
                <small>{label}</small>
                {heading}
              </span>
              {keys ? <kbd>{keys}</kbd> : <Glyph name="arrow" />}
            </Link>
          ))}
          {!results.length && (
            <p role="status">Совпадений нет. Попробуйте название инструмента или сочетание клавиш.</p>
          )}
        </div>
      </section>
    </div>
  );
}
