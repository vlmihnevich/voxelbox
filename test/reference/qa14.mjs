import { openMenu } from "../browser/menubar.js";
// QA-14. Compare a static copy and a linked instance from MagicaVoxel.
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { editor } from "../browser/launch.js";
const [dir, copy, reference] = process.argv.slice(2);
if (!dir || !copy || !reference)
  throw Error("Expected a new output directory, a copy VOX and a reference VOX");
mkdirSync(dir);
for (const [label, source] of [
  ["cp", copy],
  ["rf", reference],
]) {
  const cleanup = [];
  try {
    const { page, errors } = await editor({ after: (f) => cleanup.unshift(f) });
    const text = (s) => page.getByText(s, { exact: true }).filter({ visible: true }).first();
    const save = async (stage) => {
      await openMenu(page, "export");
      const [download] = await Promise.all([
        page.waitForEvent("download"),
        page.locator("#export-scene").click(),
      ]);
      await download.saveAs(join(dir, label + stage + ".vox"));
    };
    await page.click("#help");
    await page
      .locator("select:visible")
      .filter({ hasText: "MagicaVoxel" })
      .first()
      .selectOption({ label: "MagicaVoxel" });
    await page.keyboard.press("Escape");
    await page.locator("#input").setInputFiles(source);
    await text("Открыть копию").click();
    await text("Открыть копию").waitFor({ state: "hidden" });
    await save("pass");
    await text("Мир").click();
    await text("Объект 2").click();
    const layer = await page.locator("select:visible").filter({ hasText: "Слой 2" }).inputValue();
    if (layer !== "1") throw Error("Select the object in scene layer 1");
    console.log(
      source,
      "layer",
      layer,
      "×2 badges",
      await page.getByText("×2", { exact: true }).filter({ visible: true }).count(),
    );
    await text("В модель").click();
    await page.locator("#index").fill("79");
    await page.keyboard.press("Enter");
    await page.locator("#index").blur();
    if ((await page.locator("#index").inputValue()) !== "79") throw Error("Expected color 79");
    await page.mouse.move(485, 330);
    await page.keyboard.press("i");
    await save("paint");
    if (errors.length) throw Error(errors.join("\n"));
  } finally {
    for (const f of cleanup) await f();
  }
}
