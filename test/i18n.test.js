import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { readChapters } from "../scripts/manual.mjs";
import { languages, isLocale } from "../src/ui/i18n/locale.ts";
import { translator } from "../src/ui/i18n/messages.ts";
import { menus, menuNames } from "../src/ui/file-commands.ts";
import { bindingLabels } from "../src/ui/bindings.ts";
import { frameFormats } from "../src/model/frame-size.ts";
import { gallery } from "../src/scene/examples.ts";

const russian = /[а-яё]/i;
const dimensions = (s) =>
  Array.from(s.matchAll(/(\d+)\s*[×xX]\s*(\d+)/g), ([, width, height]) => width + "×" + height);
const formats = (s) =>
  (
    s.match(
      /\b(?:VBOX|VOX|JPEG|MP4|WebM|WEBP|VP9|RGB|H\.264|PNG|ZIP|TXT|GLSL|OIDN|WEBGPU|XYZ|GIF|PLY|SLAB6|XRAW|OBJ|HDR|MTL|HEX|JSON|APNG)\b/gi,
    ) ?? []
  ).map((word) => word.toUpperCase());
function labels(html) {
  // Keep executable examples and filenames inside fenced code verbatim.
  const body = html.replace(/<pre[^>]*>[\s\S]*?<\/pre>/g, "");
  const text = body.replace(/<[^>]*>/g, "\n").split("\n");
  for (const [, value] of body.matchAll(/(?:aria-label|title|placeholder|alt)="([^"]+)"/g))
    text.push(value);
  return text
    .map((t) =>
      t
        .trim()
        .replace(/\s+/g, " ")
        .replaceAll("&amp;", "&")
        .replaceAll("&quot;", '"')
        .replaceAll("&#39;", "'"),
    )
    .filter((t) => russian.test(t));
}

test("locales have the same keys and cover the shell, commands, video formats and handbook", async () => {
  const required = new Set([
    ...labels(await readFile(new URL("../index.html", import.meta.url), "utf8")),
    ...Object.values(menuNames),
    ...Object.values(bindingLabels),
    ...Object.values(menus)
      .flat(2)
      .flatMap(([, label, , hint]) => (hint ? [label, hint] : [label])),
    ...frameFormats.map((f) => f.label).filter((t) => russian.test(t)),
    ...gallery.map(({ name }) => name),
  ]);
  for (const chapter of await readChapters()) {
    for (const label of [chapter.title, chapter.section, ...labels(chapter.lead)]) required.add(label);
    for (const part of chapter.paragraphs) {
      required.add(part.title);
      for (const text of labels(part.html)) required.add(text);
    }
  }
  let keys;
  for (const lang of Object.keys(languages)) {
    if (lang === "ru") continue;
    const { default: catalog } = await import("../src/ui/i18n/" + lang + ".ts");
    const missing = [...required].filter((key) => !Object.hasOwn(catalog, key));
    assert.deepEqual(missing, [], lang);
    const invalid = Object.keys(catalog).filter((k) => !catalog[k].trim() || russian.test(catalog[k]));
    assert.deepEqual(invalid, [], lang);
    for (const { name } of gallery) {
      for (const plan of ["Общий план", "Крупный план"]) {
        const path = plan + " → " + name;
        if (Object.hasOwn(catalog, path))
          assert.equal(catalog[path], catalog[plan] + " → " + catalog[name], lang + " / " + path);
      }
    }
    for (const { label, width, height } of frameFormats) {
      if (!russian.test(label) || !label.includes(":")) continue;
      const size = width + " × " + height;
      const translated = catalog[label + ", " + size];
      assert.ok(translated?.includes(catalog[label]), lang + " / " + label);
      assert.ok(catalog[label].includes(label.split(" · ")[1]), lang + " / " + label);
      assert.deepEqual(dimensions(translated), [width + "×" + height], lang + " / " + label);
    }
    for (const [source, text] of Object.entries(catalog)) {
      const sizes = dimensions(source);
      if (sizes.length) assert.deepEqual(dimensions(text), sizes, lang + " / " + source);
      for (const token of formats(source))
        assert.ok(formats(text).includes(token), lang + " / " + token + " / " + source);
      // Only translate the explanation following a command, not the command itself.
      for (const [command] of source.matchAll(
        /\b(?:set (?:pt_mtl _trans|option_import patt_match|ui\/scene\.(?:cube|ruler)|b_type xform|b_mode code|pt_image 640 480)|help (?:set|render))\b/g,
      ))
        assert.ok(text.includes(command), lang + " / " + command);
    }
    const actual = Object.keys(catalog).sort();
    keys ??= actual;
    assert.deepEqual(actual, keys, lang);
  }
});
test("unknown locale ids and unknown text stay safe, longer messages take precedence", () => {
  for (const code of [null, "", "toString", "__proto__", "../en", "zh"])
    assert.equal(isLocale(code), false);
  assert.equal(isLocale("zh-CN"), true);
  const t = translator({ Сохранить: "Save", "Сохранить проект": "Save project", Имя: "Name" });
  assert.equal(t(" Сохранить проект (⌘S) "), " Save project (⌘S) ");
  assert.equal(t("Именование"), "Именование");
  const quoted = translator({ "Скрыт слой «": "Hidden layer «" });
  assert.equal(quoted("Скрыт слой «Вода»"), "Hidden layer «Вода»");
  assert.equal(t("file.vbox"), "file.vbox");
});

test("the same Russian caption resolves by control, including hints and units", async () => {
  const { default: en } = await import("../src/ui/i18n/en.ts");
  const t = translator(en);
  for (const [source, context, ordinary, contextual] of [
    ["В", "frame-height", "In", "H"],
    ["Повторить", "repeat-geometry", "Redo", "Repeat"],
    ["Отменить", "photo-cancel", "Undo", "Cancel"],
    ["Тон", "palette-hue", "Tone mapping", "Hue"],
    ["Свечение", "rt-bloomEnabled", "Emission", "Bloom"],
    ["Рамка", "select-marquee", "Framing", "Marquee"],
    ["Высота", "rt-sunPitch", "Height", "Elevation"],
    ["Начало", "transform-origin", "Start", "Origin"],
    ["Канал", "rt-pass", "Channel", "Render pass"],
    ["Масштаб", "zoom-value", "Scale", "Zoom"],
  ]) {
    assert.equal(t(source), ordinary);
    assert.equal(t(source, context), contextual);
  }
  assert.equal(t("Показать в редакторе · Свечение", "rt-bloomEnabled"), "Show in editor · Bloom");
  assert.equal(t("Высота, ° · ползунок", "rt-sunPitch"), "Elevation, ° · slider");
  assert.equal(t("Красный", "palette-hue"), t("Красный"));
  assert.equal(t(" В ", "unrelated"), " In ");
});
