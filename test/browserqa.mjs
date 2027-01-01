// Standalone cross-engine check. See parity/BROWSERS.md for setup.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile, mkdtemp, mkdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { firefox, webkit } from "playwright";
import { launch, preferRussian } from "./browser/launch.js";

async function restore(page, selector) {
  const restored = await page.locator(selector).evaluate((canvas) => {
    const gl = canvas.getContext("webgl2");
    const ext = gl.getExtension("WEBGL_lose_context");
    if (!ext) return false;
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error("WebGL restore timed out")), 10000);
      canvas.addEventListener(
        "webglcontextlost",
        () => {
          setTimeout(() => ext.restoreContext(), 100);
        },
        { once: true },
      );
      canvas.addEventListener(
        "webglcontextrestored",
        () => {
          clearTimeout(timeout);
          resolve(!gl.isContextLost());
        },
        { once: true },
      );
      ext.loseContext();
    });
  });
  assert.ok(restored, selector + " missing WEBGL_lose_context or still lost");
}

async function frame(page) {
  await page.waitForFunction(() => {
    const canvas = document.querySelector("#render-canvas");
    return (
      !canvas.classList.contains("rt-unavailable") &&
      canvas.width === 192 &&
      canvas.height === 128 &&
      document.querySelector("#render-panel").dataset.samples === "2"
    );
  });
  const download = page.waitForEvent("download");
  await page.click("#rt-save");
  const bytes = await readFile(await (await download).path());
  assert.equal(bytes.toString("ascii", 1, 4), "PNG");
  const { result, pixels } = await page.evaluate(async (b64) => {
    const img = new Image();
    img.src = "data:image/png;base64," + b64;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(img, 0, 0);
    const data = ctx.getImageData(0, 0, img.width, img.height).data;
    let clear = 0,
      visible = 0;
    for (let i = 3; i < data.length; i += 4) {
      if (!data[i]) clear++;
      else if (data[i] === 255) visible++;
    }
    let pixels = "";
    for (let i = 0; i < data.length; i += 8192) {
      pixels += String.fromCharCode(...data.subarray(i, i + 8192));
    }
    return { result: [img.width, img.height, clear, visible], pixels: btoa(pixels) };
  }, bytes.toString("base64"));
  assert.deepEqual(result.slice(0, 2), [192, 128]);
  assert.ok(result[2] > 10000 && result[3] > 50, JSON.stringify(result));
  return { result, pixels };
}

for (const name of (process.env.VOXELBOX_ENGINES || "webkit,firefox").split(",")) {
  test(name + " drawing, layers, render PNG and independent WebGL restores", async (t) => {
    const executablePath = process.env["PLAYWRIGHT_" + name.toUpperCase() + "_EXECUTABLE_PATH"];
    const home = await mkdtemp(join(tmpdir(), "voxelbox-browserqa-"));
    // Pre-create the temporary home folders before macOS adds a delete-deny ACL.
    await mkdir(join(home, "Downloads"));
    await mkdir(join(home, "Library", "Application Support", "Firefox"), { recursive: true });
    const env = { ...process.env, HOME: home, CFFIXED_USER_HOME: home, MOZ_LEGACY_PROFILES: "1" };
    const browser =
      name === "chromium"
        ? await launch()
        : await { webkit, firefox }[name].launch({ executablePath, env });
    t.after(async () => {
      await browser.close();
      await rm(home, { recursive: true, force: true });
    });
    t.diagnostic(name + " " + browser.version());
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    let phase = "start";
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(phase + " " + m.text());
    });
    page.setDefaultTimeout(15000);
    t.after(() => {
      if (errors.length) t.diagnostic(JSON.stringify(errors));
    });
    await preferRussian(page);
    await page.goto("http://127.0.0.1:4187/");
    const gl = await page.locator("#viewport").evaluate((c) => {
      const gl = c.getContext("webgl2");
      return gl && [gl.getParameter(gl.VERSION), gl.getParameter(gl.RENDERER)];
    });
    assert.ok(gl, "WebGL2 unavailable");
    t.diagnostic(gl.join(" / "));
    const mode = async (value) => {
      await page.click('#modes [data-mode="' + value + '"]');
      await page.waitForSelector('body[data-mode="' + value + '"]');
    };
    await page.click("#file-button");
    await page.click("#new");
    await page.click('.vb-dialog button[value="create"]');
    await page.click("#views");
    await page.click('#view-menu [data-view="top"]');
    await page.click("#add-layer");
    assert.equal(await page.locator("#layer-list .layer-row").count(), 2);
    const box = await page.locator("#viewport").boundingBox();
    const k = Math.min(box.width * 0.68, box.height * 0.76) / 32;
    const cell = (x) => [box.x + box.width / 2 + (x + 0.5 - 16) * k, box.y + box.height / 2 + 1.5 * k];
    const count = async (n) => assert.equal(await page.textContent("#count"), String(n));
    await page.mouse.move(...cell(5));
    await page.mouse.down();
    await page.mouse.move(...cell(23), { steps: 4 });
    await page.mouse.up();
    await count(19);
    await page.click("#undo");
    await count(0);
    await page.click("#redo");
    await count(19);
    await page.hover(".layer-row.active");
    await page.click(".layer-row.active .lock");
    await page.mouse.click(...cell(26));
    await count(19);
    await page.hover(".layer-row.active");
    await page.click(".layer-row.active .lock");
    phase = "restore raster";
    await restore(page, "#viewport");
    phase = "edit after restore";
    await page.mouse.click(...cell(26));
    await count(20);
    phase = "world";
    await mode("world");
    phase = "model";
    await mode("model");
    assert.equal(
      await page.evaluate(() =>
        performance.getEntriesByType("resource").some((r) => r.name.includes("/src/render/")),
      ),
      false,
    );
    assert.equal(await page.locator("#viewport").evaluate((c) => c.getContext("webgl2").getError()), 0);
    phase = "render";
    await mode("render");
    await page.waitForSelector("#rt-save");
    await page.evaluate(() => {
      for (const [key, value] of Object.entries({
        sizeMode: "custom",
        width: 192,
        height: 128,
        samples: 2,
        transparent: true,
        ground: false,
      })) {
        const el = document.getElementById("rt-" + key);
        if (el.type === "checkbox") el.checked = value;
        else el.value = value;
        el.dispatchEvent(new Event("change", { bubbles: true }));
      }
    });
    try {
      const before = await frame(page);
      t.diagnostic("PNG [width,height,transparent,opaque] " + JSON.stringify(before.result));
      phase = "restore render";
      await restore(page, "#render-canvas");
      const after = await frame(page);
      assert.deepEqual(after.result, before.result);
      assert.ok(after.pixels === before.pixels, "RGBA values changed after context restoration");
      assert.equal(
        await page.locator("#render-canvas").evaluate((c) => c.getContext("webgl2").getError()),
        0,
      );
    } catch (e) {
      t.diagnostic(
        "render: " +
          (await page.textContent(".rt-error")) +
          " / " +
          (await page.textContent(".rt-state")),
      );
      throw e;
    }
    phase = "render inspector";
    const inspector = page.locator("#render-panel");
    const presets = inspector.getByRole("button", { name: "Световые схемы" });
    await presets.press("ArrowUp");
    const night = page.getByRole("menuitem", { name: "Ночь" });
    await night.waitFor();
    await night.press("Escape");
    await night.waitFor({ state: "detached" });
    assert.ok(await presets.evaluate((el) => document.activeElement === el));
    await presets.click();
    await page.getByRole("menuitem", { name: "Закат" }).click();
    await page.waitForFunction(() => document.getElementById("rt-sunYaw").value === "-155");
    await page.press("#rt-sun-direction", "ArrowDown");
    assert.equal(await page.inputValue("#rt-sunPitch"), "18");
    await page.click("#undo");
    await page.waitForFunction(() => document.getElementById("rt-sunPitch").value === "19");
    for (const label of ["Свет", "Оптика", "Эффекты", "Кадр"]) {
      await inspector.getByRole("button", { name: label, exact: true }).click();
      assert.ok(
        await inspector.locator(".rt-settings").evaluate((el) => el.clientWidth >= el.scrollWidth),
        label,
      );
    }
    await mode("model");
    assert.ok(await page.isHidden("#render-canvas"));
    await page.mouse.click(...cell(28));
    await count(21);
    phase = "example gallery";
    await page.click("#file-button");
    await page.click("#demo");
    await page.waitForSelector("#example-gallery .example-cover");
    assert.equal(await page.locator("#example-gallery [data-example]").count(), 12);
    await page.getByRole("button", { name: "Крупный план" }).click();
    await page.click('[data-example="Obelisk"]');
    await page.click('dialog.vb-dialog button[value="discard"]');
    await page.waitForFunction(
      () => document.getElementById("filename").textContent === "Сердце топи.vbox",
    );
    assert.equal(await page.textContent(".layer-row.active .name"), "Янтарные жилы");
    const lit = await page.textContent("#count");
    await page.click(".layer-row.active .eye");
    assert.notEqual(await page.textContent("#count"), lit);
    await page.click("#undo");
    assert.equal(await page.textContent("#count"), lit);
    phase = "handbook";
    await page.click("#read-guide");
    await page.click('.manual-card[href="/docs/recipes/waterfall"]');
    await page.waitForSelector(".manual-article video, .manual-outline video");
    const canPlay = await page.locator("#manual video").evaluate((el) => el.canPlayType("video/mp4"));
    t.diagnostic("MP4 player: " + (canPlay || "unavailable"));
    if (canPlay)
      await page.waitForFunction(() => document.querySelector("#manual video")?.duration === 5);
    phase = "linked handbook";
    await page.locator('[data-doc-command="export-video"]').first().click();
    await page.waitForSelector('#export-video[data-guide-target="export-video"]');
    await page.click('#coach-indicator [data-action="return"]');
    await page.waitForSelector(".figure-waterfall");
    await page.locator('[data-doc-command="rt-saturation"]').first().click();
    await page.waitForSelector('#rt-saturation[data-guide-target="rt-saturation"]');
    await page.click('#coach-indicator [data-action="return"]');
    await page.waitForSelector(".figure-waterfall");
    await page.keyboard.press("Control+k");
    await page.locator(".manual-query input").fill("Видео и форматы");
    await page.keyboard.press("Enter");
    await page.waitForSelector(".manual-controls");
    await page.locator(".manual-controls select").first().selectOption("square");
    await page.waitForFunction(() =>
      document.querySelector(".manual-controls output").textContent.includes("1080 × 1080"),
    );
    await page.keyboard.press("Escape");
    await page.waitForSelector("#manual", { state: "hidden" });
    assert.equal(await page.textContent("#filename"), "Сердце топи.vbox");
    assert.equal(await page.textContent("#count"), lit);
    await mode("model");
    await page.click("#export-button");
    await page.click("#export-video");
    await page.waitForSelector("#sequence-dialog [value=start]:enabled,#seq-warning:not(:empty)");
    await page.selectOption("#seq-type", "zip");
    assert.ok(await page.isEnabled("#sequence-dialog [value=start]"));
    await page.keyboard.press("Escape");
    await page.waitForSelector("#sequence-dialog", { state: "detached" });
    await page.goto("http://127.0.0.1:4187/docs/recipes/panorama");
    await page.waitForSelector(".manual-panorama canvas");
    assert.equal(await page.locator(".layer-row").count(), 0);
    phase = "localized video library";
    await page.selectOption("#manual .language-icon select", "en");
    await page.waitForFunction(() => document.documentElement.lang === "en");
    await page.click('.manual-chapters a[href="/docs/videos"]');
    await page.click('[data-film="airship"]');
    await page.waitForSelector('[data-film="airship"][aria-pressed=true]');
    assert.equal(await page.textContent(".film-caption h2"), "Airship over the city");
    if (canPlay) {
      await page.click(".film-play");
      await page.waitForFunction(() => {
        const v = document.querySelector(".film-screen video");
        return v.controls && !v.paused && v.currentTime > 0;
      });
    }
    await page.click(".film-tools a");
    await page.waitForSelector(".figure-airship");
    await page.reload();
    await page.waitForFunction(() => document.documentElement.lang === "en");
    await page.waitForSelector(".manual-article h1");
    assert.equal(await page.textContent(".manual-article h1"), "Airship over the city");
    await page.selectOption("#manual .language-icon select", "ru");
    await page.waitForFunction(() => document.documentElement.lang === "ru");
    assert.equal(await page.textContent(".manual-article h1"), "Дирижабль над городом");
    assert.deepEqual(errors, []);
  });
}
