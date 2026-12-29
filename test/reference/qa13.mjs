import { openMenu } from "../browser/menubar.js";
// QA-13. Independent fixture and observer. No editor state or VOX codecs imported.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { observe } from "./observed.mjs";

function scene() {
  const i = (n) => {
    const b = Buffer.alloc(4);
    b.writeInt32LE(n);
    return b;
  };
  const cat = (...parts) =>
    Buffer.concat(parts.map((x) => (typeof x === "string" ? Buffer.from(x) : x)));
  const chunk = (name, data, sub = Buffer.alloc(0)) =>
    cat(name, i(data.length), i(sub.length), data, sub);
  const v = [];
  for (let x = 1; x < 15; x++)
    for (let y = 2; y < 14; y++) for (let z = 0; z < 2; z++) v.push(x, y, z, 13);
  for (const x of [3, 4, 5, 6, 10, 11, 12])
    for (let y = 5; y < 10; y++) for (let z = 2; z < 5; z++) v.push(x, y, z, y === 5 ? 42 : 53);
  const size = chunk("SIZE", cat(i(16), i(16), i(8)));
  const voxels = chunk("XYZI", cat(i(v.length / 4), Buffer.from(v)));
  return cat("VOX ", i(150), chunk("MAIN", Buffer.alloc(0), cat(size, voxels)));
}

function inspect(path) {
  const { models, transforms, shapes, hidden } = observe(readFileSync(path));
  console.log(JSON.stringify({ path, models, transforms, shapes, hidden }));
}

async function probe(dir, linkedFixture) {
  const { editor } = await import("../browser/launch.js");
  const cleanup = [];
  try {
    const { page: p, errors } = await editor({ after: (fn) => cleanup.unshift(fn) });
    const button = (s) => p.getByText(s, { exact: true }).filter({ visible: true }).first().click();
    const keys = async (...names) => {
      for (const name of names) await p.keyboard.press(name);
    };
    const save = async (file, world = false) => {
      const path = join(dir, file + ".vox");
      await openMenu(p, "export");
      const [dl] = await Promise.all([
        p.waitForEvent("download"),
        p.locator(world ? "#export-scene" : "#export").click(),
      ]);
      await dl.saveAs(path);
      inspect(path);
    };
    await p.click("#help");
    await p
      .locator("select:visible")
      .filter({ hasText: "MagicaVoxel" })
      .first()
      .selectOption({ label: "MagicaVoxel" });
    await keys("Escape");
    if (linkedFixture) {
      await p.locator("#input").setInputFiles(linkedFixture);
      await button("Открыть копию");
      await p.getByText("Открыть копию", { exact: true }).waitFor({ state: "hidden" });
      await save("imported", true);
      await p.mouse.move(485, 330);
      await keys(".");
      await save("next", true);
      if (errors.length) throw Error(errors.join("\n"));
      return;
    }
    let attempt = 0;
    const load = async () => {
      const name = "ka" + ++attempt;
      const loaded = p.getByText(name + ".vbox", { exact: true }).first();
      const discard = p.getByText("Не сохранять", { exact: true });
      await p.locator("#input").setInputFiles({
        name: name + ".vox",
        mimeType: "application/octet-stream",
        buffer: scene(),
      });
      await loaded.or(discard).first().waitFor();
      if (await discard.isVisible()) await discard.click();
      await loaded.waitFor();
      await p.mouse.move(485, 330);
    };
    const select = async (all = true) => {
      await load();
      await keys("n");
      if (all) await button("По цвету");
      await p.mouse.click(485, 330);
    };
    for (const [label, all, steps] of [
      ["region", false, ["Delete"]],
      ["color", true, ["Delete"]],
      ["esc", true, ["Escape", "Delete"]],
      ["undo", true, ["Escape", "Delete", "Control+z"]],
      ["clear", true, ["Control+d", "Control+d"]],
      ["paint", false, ["i"]],
      ["right", true, Array(4).fill("ArrowRight")],
    ]) {
      await select(all);
      await keys(...steps);
      await save(label);
    }
    await select();
    await p.keyboard.down("Control");
    await p.mouse.down();
    await p.mouse.move(646, 388, { steps: 6 });
    await p.mouse.up();
    await p.keyboard.up("Control");
    await save("drag");
    await select();
    await keys("j");
    await p.locator("#transform-kind").selectOption({ label: "Цикл" });
    await p.locator("input:visible").first().fill("5");
    await keys("Enter");
    await save("loop");
    await load();
    await keys("f", "g");
    await p.mouse.click(485, 330);
    await save("face");
    await load();
    await keys("v", "t", "1");
    await p.mouse.click(485, 330);
    await save("pair");
    await keys("1");
    await load();
    await keys("F5", ".", "F5", "i");
    await save("edited", true);
    await keys("F5");
    await save("recorded", true);
    await load();
    await button("Мир");
    await p.mouse.move(485, 330);
    await keys("Control+Shift+c", "Control+v");
    await save("linked", true);
    await button("Слои");
    await p.getByRole("button", { name: "Добавить слой сцены" }).click();
    await button("На этот слой");
    await p.getByRole("button", { name: "Скрыть Слой 2" }).click();
    await save("hidden", true);
    await button("Показать все");
    await button("Сцена");
    await button("В модель");
    await keys("F5", ".", "F5", "i", "F5");
    await save("animated", true);
    if (errors.length) throw Error(errors.join("\n"));
  } finally {
    for (const f of cleanup) await f();
  }
}

const [mode, ...paths] = process.argv.slice(2);
if (mode === "inspect" && paths.length) paths.forEach(inspect);
else if (mode === "exchange" && paths.length === 2) {
  mkdirSync(paths[0]);
  await probe(...paths);
} else if (["make", "browser"].includes(mode) && paths.length === 1) {
  const [dir] = paths;
  mkdirSync(dir);
  writeFileSync(join(dir, "ka.vox"), scene(), { flag: "wx" });
  inspect(join(dir, "ka.vox"));
  if (mode === "browser") await probe(dir);
} else throw Error("Use make DIR, browser DIR, exchange DIR MVFILE.vox or inspect FILE.vox ...");
