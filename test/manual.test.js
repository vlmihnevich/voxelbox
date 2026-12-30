import { movies, dimensions, videoRecipe } from "../src/model/movie-recipes.ts";
import { defaultSettings } from "../src/model/materials.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readChapters } from "../scripts/manual.mjs";
import { gallery } from "../src/scene/examples.ts";
import { recipeModel, applyLesson } from "../src/ui/manual/lessons.ts";
import { materialTable } from "../src/render/scene.ts";
import { frameFormats, resolution } from "../src/model/frame-size.ts";
import { decodeWorkspace, encodeWorkspace } from "../src/io/project.ts";
import { readFile } from "node:fs/promises";

test("all chapters are linked, route-safe and structured for search", async () => {
  const chapters = await readChapters();
  const slugs = new Set(chapters.map((c) => c.slug));
  assert.equal(slugs.size, chapters.length);
  const inbound = new Set();
  for (const { slug, title, lead, paragraphs } of chapters) {
    assert.ok(/^[a-z0-9-]+$/.test(slug) && title && lead);
    for (const part of paragraphs) assert.ok(part.title && part.text && part.html, slug);
    for (const block of [lead, ...paragraphs.map((p) => p.html)]) {
      assert.doesNotMatch(block, /<(?:script|iframe|embed|object|style)\b/);
      for (const [, link] of block.matchAll(/href="(.*?)"/g)) {
        assert.ok(link.endsWith(".md") && slugs.has(link.slice(0, -3)), link);
        inbound.add(link.slice(0, -3));
      }
    }
  }
  assert.deepEqual(
    [...slugs].filter((slug) => !inbound.has(slug)),
    [],
  );
  assert.deepEqual(chapters.filter((c) => c.recipe).length, 14);
});

test("every lesson offers a fresh reproducible example with a real image, valid materials, a supported frame and the promised style", async () => {
  const chapters = await readChapters();
  for (const page of chapters.filter((p) => p.recipe)) {
    const req = recipeModel(page.slug);
    const sample = gallery.find((g) => g.id === req.id).create(req.plan);
    applyLesson(sample, req.recipe);
    const image = await readFile(new URL("../docs/media/" + page.slug + ".webp", import.meta.url));
    assert.equal(image.toString("ascii", 8, 12), "WEBP");
    const loaded = decodeWorkspace(encodeWorkspace(sample.data, sample.view));
    const options = { ...defaultSettings, ...loaded.data.render };
    const { width, height, sizeMode } = options;
    assert.equal(sizeMode, "custom");
    assert.deepEqual([width, height], resolution(options, 400, 300));
    assert.ok(loaded.view.camera);
    assert.ok(materialTable(loaded.data).every(Number.isFinite));
    if (page.slug === "alpha") assert.equal(loaded.data.render.transparent, true);
    if (page.slug === "panorama") assert.equal(loaded.data.render.projection, "panorama");
    const movie = videoRecipe(page.slug);
    if (movie) {
      const target = dimensions(movie);
      assert.deepEqual([width, height], [target.width, target.height]);
      assert.ok(movie.frames % movie.fps === 0);
      if (page.slug === "monochrome") assert.equal(options.saturation, 0);
      if (page.slug === "waterfall") assert.equal(options.saturation, 1.04);
    }
  }
  for (const { width, height } of frameFormats) {
    assert.equal((width | height) % 2, 0);
    assert.deepEqual(resolution({ width, height, sizeMode: "custom" }, 1, 1), [width, height]);
  }
});

test("inline references cover the live menu and bindings, and every guided step exists in its article", async () => {
  const { menuCommands } = await import("../src/ui/coach/commands.ts");
  const { bindingLabels } = await import("../src/ui/bindings.ts");
  const { workshops } = await import("../src/ui/manual/workshops.ts");
  const chapters = await readChapters();
  const ids = new Set();
  for (const page of chapters) {
    const html = [page.lead, ...page.paragraphs.map((p) => p.html)].join("");
    const controls = new Set(
      [...html.matchAll(/data-doc-command="([a-zA-Z0-9-]+)"/g)].map((m) => m[1]),
    );
    assert.ok(controls.size > 0, page.slug);
    for (const id of controls) ids.add(id);
    for (const id of workshops[page.slug] ?? []) assert.ok(controls.has(id), page.slug + " / " + id);
    if (page.recipe) assert.ok(workshops[page.slug]?.length > 3, page.slug);
  }
  assert.deepEqual(
    [...menuCommands.keys(), ...Object.keys(bindingLabels)].filter((id) => !ids.has(id)),
    [],
  );
});

test("movie examples cover six ratios with horizontal, vertical and square shots", () => {
  const pairs = Object.values(movies).map((recipe) => dimensions(recipe));
  assert.equal(pairs.length, 6);
  assert.deepEqual(
    new Set(pairs.map((f) => f.width / f.height)),
    new Set([16 / 9, 1, 9 / 16, 2, 4 / 5, 4 / 3]),
  );
  assert.equal(frameFormats[0].id, "full-hd");
});
