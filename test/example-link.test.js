import test from "node:test";
import assert from "node:assert/strict";
import { gallery } from "../src/scene/examples.ts";
import { exampleHref, parseExampleLink } from "../src/ui/example-link.ts";

test("every gallery entry has a distinct link that survives a round trip", () => {
  const links = gallery.map(({ id }) => exampleHref({ id, plan: "overview" }));
  assert.equal(new Set(links).size, gallery.length);
  for (const [i, { id }] of gallery.entries()) {
    assert.equal(links[i], "#examples/" + id.toLowerCase());
    for (const suffix of ["", "?view=2", "?view=3", "?view=4"])
      assert.equal(exampleHref(parseExampleLink(links[i] + suffix)), links[i] + suffix);
  }
});
test("links ignore case and invalid views, and leave the other routes alone", () => {
  assert.deepEqual(parseExampleLink("#Examples/Harbor/?view=2"), { id: "harbor", plan: "detail" });
  assert.deepEqual(parseExampleLink("#examples/harbor?view=99"), { id: "harbor", plan: "overview" });
  for (const hash of [
    "",
    "#",
    "#examples",
    "#examples/",
    "#/docs/worlds",
    "#examples/a/b",
    "#examples/<b>",
  ])
    assert.equal(parseExampleLink(hash), undefined);
});
