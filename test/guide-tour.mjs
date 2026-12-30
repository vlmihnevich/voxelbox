// Walk every practice path through real widgets, and audit all linked targets
// on a new project. No menu command or export is executed by a reference.
import assert from "node:assert/strict";
import { test } from "node:test";
import { editor } from "./browser/launch.js";
import { readChapters } from "../scripts/manual.mjs";
import { workshops } from "../src/ui/manual/workshops.ts";
import { menuCommands } from "../src/ui/coach/commands.ts";
const steps = await readChapters();
async function start(t) {
  const { page, errors } = await editor(t, { hardware: true, width: 1396, height: 868 });
  const downloads = [];
  page.on("download", (file) => downloads.push(file.suggestedFilename()));
  page.setDefaultTimeout(20000);
  t.after(() => {
    assert.deepEqual(errors, []);
    assert.deepEqual(downloads, []);
  });
  return page;
}
test("each lesson stops at a real, visible control or the prerequisite for that control", async (t) => {
  const p = await start(t);
  for (const { slug, recipe } of steps) {
    const path = workshops[slug];
    if (!path) continue;
    await p.goto(new URL("/docs/" + (recipe ? "recipes/" : "") + slug, p.url()).href);
    await p.click("#manual .manual-walk");
    for (const [i, id] of path.entries()) {
      const hit = p.locator('[data-guide-target="' + id + '"]');
      await hit.waitFor();
      const point = await hit.evaluate((el) => {
        const b = el.getBoundingClientRect();
        const node = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
        const help = document.getElementById("coach-description")?.textContent;
        return {
          x: b.x,
          y: b.y,
          available: !!node && (el.contains(node) || node.contains(el)),
          hit: node?.outerHTML.slice(0, 85),
          help,
        };
      });
      if (!point.available || !point.help || point.help.includes("Проверьте режим и выделение"))
        assert.fail(slug + " " + id + " " + JSON.stringify(point));
      assert.equal(await p.textContent("#dirty"), "", slug + " " + id);
      assert.equal(await p.textContent(".coach-count"), i + 1 + " из " + path.length);
      if (i < path.length - 1) await p.click("#coach-indicator [data-action=next]");
    }
    await p.click("#coach-indicator [data-action=return]");
    await p.waitForSelector(".manual-current");
    assert.equal(await p.getAttribute(".manual-current", "data-doc-command"), path.at(-1));
    t.diagnostic(slug + " " + path.length);
  }
});

test("every documented identifier resolves on the default project or explains a contextual prerequisite", async (t) => {
  const p = await start(t);
  const refs = new Map();
  for (const ch of steps)
    for (const m of [ch.lead, ...ch.paragraphs.map((p) => p.html)]
      .join("")
      .matchAll(/data-doc-command="([^"]+)"/g))
      if (!refs.has(m[1])) refs.set(m[1], ch.slug);
  let direct = 0;
  const needs = [];
  for (const [id, chapter] of [...refs].sort(([a], [b]) => a.localeCompare(b))) {
    const result = await p.evaluate(
      async ({ id, chapter }) => {
        const { lessonAction } = await import("/src/app.ts");
        window.dispatchEvent(new Event("voxelbox-coach-close"));
        const open = document.querySelector("dialog[open]");
        if (open) {
          open.close("cancel");
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        }
        await lessonAction({
          spotlight: { steps: [{ id, title: id, description: "ok", shortcut: "" }], index: 0, chapter },
        });
        const el = document.querySelector("[data-guide-target]"),
          rect = el?.getBoundingClientRect();
        const hit =
          rect && document.elementFromPoint(rect.x + rect.width * 0.5, rect.y + rect.height * 0.5);
        const blocked = !hit || (!el.contains(hit) && !hit.contains(el));
        const text = document.querySelector("#coach-description")?.textContent;
        return {
          id,
          chapter,
          tag: el?.id,
          text,
          blocked,
          dirty: document.querySelector("#dirty").textContent,
        };
      },
      { id, chapter },
    );
    assert.ok(
      result.text &&
        !result.blocked &&
        !result.dirty &&
        !result.text.includes("Проверьте режим и выделение"),
      JSON.stringify(result),
    );
    if (menuCommands.has(id)) assert.equal(result.tag, id);
    if (result.text === "ok") direct++;
    else needs.push(id);
  }
  t.diagnostic(JSON.stringify({ total: refs.size, direct, needs }));
});

test("every clickable keycap resolves to a live shortcut or editable binding under both profiles", async (t) => {
  const page = await start(t);
  for (const profile of ["voxelbox", "magic"]) {
    await page.click("#help");
    await page.selectOption("#key-profile", profile);
    await page.click("#hotkeys [data-close]");
    await page.click("#read-guide");
    await page.waitForSelector("#manual h1");
    const commands = await page.evaluate(async () => {
      const keys = new Map();
      for (const link of document.querySelectorAll("#manual-chapters div a")) {
        if (link.pathname.endsWith("/recipes")) continue;
        link.click();
        for (
          let i = 0;
          i < 120 && document.querySelector(".manual-article h1")?.textContent !== link.textContent;
          i++
        )
          await new Promise((r) => requestAnimationFrame(() => r()));
        if (document.querySelector(".manual-article h1")?.textContent !== link.textContent)
          throw Error(link.pathname);
        for (const el of document.querySelectorAll(".manual-key")) {
          const { shortcut, label } = el.dataset;
          keys.set(shortcut + "|" + label, { shortcut, label });
        }
      }
      return [...keys.values()];
    });
    await page.click(".manual-exit");
    const faults = await page.evaluate(async (items) => {
      const { showKeys } = await import("/src/ui/coach/session.ts");
      const missing = [];
      for (const { shortcut, label } of items) {
        showKeys(shortcut, label);
        const rows = [...document.querySelectorAll("#key-list p,#binding-list p")];
        if (!rows.some((row) => row.getClientRects().length)) missing.push({ shortcut, label });
      }
      return missing;
    }, commands);
    t.diagnostic(profile + " " + commands.length);
    assert.deepEqual(faults, []);
    assert.ok(commands.length >= 75);
    await page.click("#hotkeys [data-close]");
  }
});
