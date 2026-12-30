import { openMenu } from "../browser/menubar.js";
// Differential audit. An external installation runs via box.mjs, in a
// disposable, offline desktop. Inputs are synthetic, or replayed verbatim.
// Block data is read only after the applications have finished saving it.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, readFile, writeFile, access } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { unzipSync } from "three/examples/jsm/libs/fflate.module.js";
import { encodeSceneVox } from "../../src/io/vox-scene.ts";
import { editor, launch, preferRussian } from "../browser/launch.js";
import { globalCells } from "./paired-scenes.mjs";
import { suite, info, difference } from "./paired-data.mjs";

const [mode, dir, ...names] = process.argv.slice(2);
const world = mode?.startsWith("world-");
const action = world ? mode.slice(6) : mode;
if (!dir) throw Error("Usage: paired-actions.mjs [world-]fixtures|web|native|compare|replay DIR [IDs]");
const output = resolve(dir);
await mkdir(output, { recursive: true });
const source = (id) => join(output, id + ".vox");
const { inputs, cases } = suite(world);
const jobs = names.length ? names : Object.keys(cases);
for (const id of jobs) assert.ok(Object.hasOwn(cases, id), id);
const box = (...args) =>
  execFileSync(process.execPath, [fileURLToPath(new URL("./box.mjs", import.meta.url)), ...args], {
    env: { ...process.env, VOXELBOX_REFERENCE_SLOT: world ? "world" : "lead" },
    stdio: "inherit",
  });
const exists = async (name) =>
  access(name).then(
    () => true,
    () => false,
  );

async function setup() {
  for (const [key, create] of Object.entries(inputs)) {
    const scene = create();
    await writeFile(source(key), encodeSceneVox(scene), { flag: "wx" });
    console.log(key, globalCells(scene).cells.size);
  }
}
async function native() {
  for (const key of Object.keys(inputs)) box("put", source(key), key + ".vox");
  for (const id of jobs) {
    if (await exists(source("M" + id))) continue;
    const { key, command } = cases[id];
    console.log("Win64", id, command);
    box("load", key + ".vox");
    box("pointer", "sleep", "0.5");
    if (world) box("command", "osel_all 0");
    for (const step of [command].flat().filter(Boolean)) {
      if (step.startsWith("@")) {
        // Returning from F1 leaves text focus in the MV console.
        // Defocus on the static Brush label without changing selection.
        box(
          "pointer",
          "mousemove",
          "225",
          "73",
          "click",
          "1",
          "sleep",
          "0.28",
          "mousemove",
          "615",
          "335",
        );
        box("key", step.slice(1));
      } else box("command", step);
    }
    box("pointer", "sleep", "0.6");
    box("screenshot", join(output, "M" + id + ".png"));
    box("saveas", "M" + id + ".vox");
    box("get", "vox/M" + id + ".vox", source("M" + id));
  }
}

async function openEditor(clean) {
  const viewport = { width: 1440, height: 900 };
  if (process.env.VOXELBOX_REPLAY_OFFLINE !== "1")
    return editor({ after: (fn) => clean.unshift(fn) }, viewport);
  const browser = await launch();
  clean.unshift(() => browser.close());
  const page = await browser.newPage({ viewport, offline: true });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url());
  });
  page.setDefaultTimeout(8000);
  await preferRussian(page);
  await page.goto(new URL("../../out/Voxelbox.html", import.meta.url).href);
  return { page, errors };
}

async function web() {
  const clean = [];
  try {
    const { page, errors } = await openEditor(clean);
    await page.waitForSelector(".layer-row.active");
    await page.click("#help");
    await page.selectOption("#key-profile", "magic");
    await page.keyboard.press("Escape");
    for (const id of jobs) {
      if (await exists(source("V" + id))) continue;
      const { key, command } = cases[id];
      await page.setInputFiles("#input", {
        name: id + ".vox",
        mimeType: "application/octet-stream",
        buffer: await readFile(source(key)),
      });
      await page.waitForFunction(
        (name) =>
          document.getElementById("filename").textContent === name + ".vbox" ||
          document.querySelector('dialog[open] button[value="open"]'),
        id,
      );
      if (await page.isVisible('dialog[open] button[value="open"]'))
        await page.click('dialog[open] button[value="open"]');
      await page.waitForFunction(
        (name) => document.getElementById("filename").textContent === name + ".vbox",
        id,
      );
      const view = world ? "world" : "model";
      if ((await page.getAttribute("body", "data-mode")) !== view)
        await page.click('#modes [data-mode="' + view + '"]');
      let result = "control";
      const messages = [];
      for (const line of [world ? "osel_all 0" : "index 79", command].flat().filter(Boolean)) {
        if (line.startsWith("@")) {
          await page.focus("#viewport");
          await page.keyboard.press(line.slice(1));
          messages.push(line);
          continue;
        }
        await page.focus("#viewport");
        await page.keyboard.press("F1");
        const field = page.locator("#command-console input");
        await field.fill(line);
        await field.press("Enter");
        await page.waitForFunction(
          () => !document.querySelector("#command-console form button").disabled,
        );
        const entry = page.locator("#command-console [role=log] p").last();
        result = (await entry.getAttribute("class")) + " " + (await entry.textContent());
        messages.push(line + " → " + result);
        await page.keyboard.press("Escape");
      }
      console.log("Web", id, command, result);
      await writeFile(join(output, "V" + id + ".txt"), messages.join("\n") + "\n");
      await page.screenshot({ path: join(output, "V" + id + ".png") });
      await openMenu(page, "export");
      const event = page.waitForEvent("download");
      await page.click("#export-scene");
      await (await event).saveAs(source("V" + id));
      await page.reload();
      await page.waitForSelector(".layer-row.active");
    }
    assert.deepEqual(errors, []);
  } finally {
    for (const fn of clean) await fn();
  }
}
// Test a future editor without reinstalling MagicaVoxel. Start with the
// precise input AND native result of each case, never a regenerated model.
async function replay() {
  const files = unzipSync(await readFile(new URL("../../parity/measurements.zip", import.meta.url)));
  const keys = new Set(jobs.map((id) => cases[id].key));
  for (const id of jobs)
    assert.ok(!(await exists(source("V" + id))), "Use a new output directory for " + id);
  for (const file of [...keys, ...jobs.map((id) => "M" + id)]) {
    await writeFile(source(file), files["REF-06/" + file + ".vox"], { flag: "wx" });
  }
  await web();
  await compare(files);
}
async function compare(recordings) {
  let checked = 0,
    matched = 0;
  for (const id of jobs) {
    if (!(await exists(source("M" + id))) || !(await exists(source("V" + id)))) continue;
    const [a, b] = await Promise.all(
      ["M", "V"].map(async (prefix) => info(await readFile(source(prefix + id)), world)),
    );
    const { shape, tint, palette, same } = difference(a, b);
    checked++;
    if (same) matched++;
    const label = same ? "=" : "≠";
    const header = [id, label, palette.join(",") || "—"];
    if (recordings) {
      const archived = info(recordings["REF-06/V" + id + ".vox"], world);
      const wasEqual = difference(a, archived).same;
      header.push(
        wasEqual === same
          ? difference(archived, b).same
            ? "unchanged"
            : "changed"
          : same
            ? "resolved"
            : "regressed",
      );
    }
    if (world)
      console.log(
        [
          ...header,
          a.objects,
          b.objects,
          a.groups,
          b.groups,
          a.models,
          b.models,
          a.cells.size,
          b.cells.size,
          shape,
          tint,
          a.rows.join(" "),
          b.rows.join(" "),
        ].join("\t"),
      );
    else
      console.log(
        [
          ...header,
          a.size,
          b.size,
          a.count,
          b.count,
          shape,
          tint,
          a.pose,
          b.pose,
          JSON.stringify(a.counts),
          JSON.stringify(b.counts),
        ].join("\t"),
      );
  }
  if (recordings) assert.equal(checked, jobs.length);
  console.log("Compared", checked, "matched", matched, "different", checked - matched);
}
switch (action) {
  case "replay":
    await replay();
    break;
  case "fixtures":
    await setup();
    break;
  case "web":
    await web();
    break;
  case "native":
    await native();
    break;
  case "compare":
    await compare();
    break;
  default:
    throw Error("Unknown action");
}
