import test from "node:test";
import assert from "node:assert/strict";
import { createShaderLibrary } from "../src/io/shader-library.ts";

const code = "float map(vec3 v){return i_args[0];}";
const shader = { name: "Тест/Мой шейдер", code, args: [7.5], iterations: 3 };
function file(path, source = code) {
  const f = new File([source], path.split("/").at(-1));
  return Object.assign(f, { webkitRelativePath: path.includes("/") ? path : "" });
}
function storage(raw = null) {
  return {
    raw,
    getItem() {
      return this.raw;
    },
    setItem(key, value) {
      assert.equal(key, "voxelbox.shaders.v1");
      this.raw = value;
    },
  };
}

test("local shader catalogue preserves code, arguments and iterations without scene data", () => {
  const store = storage();
  const library = createShaderLibrary(() => store);
  const item = library.save({ ...shader, project: "unused", run: true });
  assert.deepEqual(JSON.parse(store.raw), [shader]);
  assert.deepEqual(createShaderLibrary(() => store).get("тест/МОЙ ШЕЙДЕР"), shader);
  assert.throws(() => {
    item.args[0] = 0;
  });
  assert.throws(() => library.save({ ...shader, code: "changed" }), /занято/);
  library.save({ ...shader, name: "Other" });
  assert.throws(() => library.save({ ...item, name: "other" }, item), /занято/);
  const renamed = library.save({ ...item, name: "Новое имя" }, item);
  assert.equal(library.get(shader.name), undefined);
  assert.deepEqual(renamed.args, [7.5]);
  library.remove(renamed.name);
  assert.deepEqual(createShaderLibrary(() => store).names(), ["Other"]);
});

test("multi-file import retains full set names, resolves duplicates and ignores unrelated files", async () => {
  const store = storage();
  const library = createShaderLibrary(() => store);
  const files = [
    file("wave.glsl"),
    file("A/torus.txt"),
    file("B/torus.glsl"),
    file("A/Torus.TXT", "other\r\nsource"),
    file("45.TXT"),
    file("ignore.js"),
  ];
  assert.deepEqual(await library.importFiles(files), {
    added: ["wave-2", "A/torus", "B/torus", "A/Torus-2", "_45"],
    renamed: 2,
    skipped: 1,
  });
  assert.equal(library.get("wave"), undefined);
  assert.equal(library.get("A/torus").code, code);
  assert.equal(library.get("A/Torus-2").code, "other\nsource");
  assert.equal(library.get("torus"), undefined);
  await library.importFiles([file("A/torus.glsl")]);
  assert.equal(library.get("A/torus-3").code, code);
});

test("invalid programs, paths, oversized or malformed files never leave partial imports", async () => {
  const store = storage();
  const library = createShaderLibrary(() => store);
  library.save(shader);
  const before = store.raw;
  for (const name of [
    "",
    "Custom",
    "WAVE",
    "123",
    "-n",
    "../x",
    "x/../y",
    "/tmp/a",
    "x//y",
    "D:\\a",
    "https://site/a",
    "a;b",
    "a|b",
    "a\nb",
    '"',
    "a".repeat(129),
  ])
    assert.throws(() => library.save({ ...shader, name }));
  for (const invalid of [
    { args: [NaN] },
    { args: Array(17).fill(1) },
    { iterations: 0 },
    { iterations: 65 },
    { iterations: 2.1 },
    { code: "я".repeat(32769) },
  ])
    assert.throws(() => library.save({ ...shader, ...invalid }));
  for (const bad of [
    file("big.txt", "x".repeat(65537)),
    file("empty.glsl", "  "),
    file("binary.txt", "a\0b"),
    file("utf8.txt", Uint8Array.of(255)),
    file("../folder/name.glsl"),
  ])
    await assert.rejects(library.importFiles([file("ok.glsl"), bad]));
  await assert.rejects(library.importFiles([file("wrong.exe")]));
  await assert.rejects(library.importFiles(Array(128).fill(file("test.txt"))));
  await assert.rejects(library.importFiles(Array(33).fill(file("test.txt", "x".repeat(65536)))));
  assert.equal(store.raw, before);
  assert.deepEqual(library.names(), [shader.name]);
});

test("blocked and corrupted local storage leave a labelled temporary catalogue", () => {
  const denied = () => {
    throw new DOMException("Blocked", "SecurityError");
  };
  for (const source of [denied, () => ({ ...storage(), setItem: denied })]) {
    const library = createShaderLibrary(source);
    library.save(shader);
    assert.match(library.warning, /перезагрузки/);
    assert.deepEqual(library.get(shader.name), shader);
  }
  for (const raw of [
    "{",
    "{}",
    JSON.stringify([shader, shader]),
    JSON.stringify([{ ...shader, args: ["0"] }]),
  ]) {
    const store = storage(raw);
    const library = createShaderLibrary(() => store);
    assert.match(library.warning, /не затронуты/);
    assert.deepEqual(library.names(), []);
    library.save(shader);
    assert.equal(store.raw, raw);
  }
});

test("failed storage writes and stale tabs never replace the last good version", () => {
  const store = storage();
  const library = createShaderLibrary(() => store);
  const stale = createShaderLibrary(() => store);
  library.save(shader);
  const saved = store.raw;
  assert.throws(() => stale.save(shader), /другой вкладке/);
  store.setItem = () => {
    throw new DOMException("Quota", "QuotaExceededError");
  };
  assert.throws(() => library.remove(shader.name), /место/);
  assert.deepEqual(library.get(shader.name), shader);
  assert.equal(store.raw, saved);
});
