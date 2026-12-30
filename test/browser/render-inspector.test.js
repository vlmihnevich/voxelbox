import test from "node:test";
import assert from "node:assert/strict";
import { settingsSchema } from "../../src/model/materials.ts";
import { editor, preferRussian } from "./launch.js";

const hardware = process.env.VOXELBOX_METAL === "1";
const button = (page, name) => page.locator("#render-panel").getByRole("button", { name, exact: true });
const click = (page, name) => button(page, name).click();
const value = (page, id, expected) =>
  page.waitForFunction(
    ([id, expected]) => document.getElementById("rt-" + id).value === String(expected),
    [id, expected],
  );

async function open(t) {
  const { page, errors } = await editor(t, { hardware, width: 1280, height: 720 });
  t.after(() => assert.deepEqual(errors, []));
  // Pause without changing a property in the sample project. This also tests
  // the longest label in the transport on the narrowest supported dock.
  await page.focus("#viewport");
  await page.keyboard.press("F1");
  const command = page.locator("#command-console input");
  await command.fill("set pt_auto 0");
  await command.press("Enter");
  await page.waitForSelector("#command-console .command-out");
  await command.press("Escape");
  await page.keyboard.press("F2");
  await button(page, "Продолжить").waitFor();
  return page;
}

test("the four initial render pages fit a laptop dock and preserve every setting", async (t) => {
  const page = await open(t);
  const fields = await page
    .locator(".rt-settings [id^='rt-']")
    .evaluateAll((all) => all.map((el) => el.id.slice(3)));
  for (const key of Object.keys(settingsSchema))
    assert.equal(fields.filter((id) => id === key).length, 1, key);
  for (const width of [304, 264]) {
    if (width === 264) for (let i = 0; i < 4; i++) await page.press(".panel-grip", "ArrowRight");
    for (const [w, h] of [
      [1440, 900],
      [1280, 720],
      [1152, 682],
      [1024, 600],
    ]) {
      await page.setViewportSize({ width: w, height: h });
      for (const name of ["Свет", "Оптика", "Эффекты", "Кадр"]) {
        await click(page, name);
        const stats = await page.evaluate(() => {
          const root = document.getElementById("render-panel");
          const pane = root.querySelector(".rt-settings");
          const overflow = [root, pane].map((e) =>
            Math.max(e.scrollWidth - e.clientWidth, e.scrollHeight - e.clientHeight),
          );
          const clipped = [...root.querySelectorAll("button,select")]
            .filter((e) => e.offsetWidth > 0 && e.scrollWidth > e.clientWidth + 1)
            .map((e) => e.id || e.textContent);
          return { overflow, clipped, width: root.offsetWidth };
        });
        assert.deepEqual(stats, { overflow: [0, 0], clipped: [], width }, [w, h, name].join(" "));
      }
    }
  }
  assert.equal(await page.textContent("#dirty"), "");
});

test("the sample counter opens quality controls for noisy and deeply reflected paths", async (t) => {
  const page = await open(t);
  await click(page, "Кадр");
  await click(page, "Качество");
  await click(page, "Свет");
  await page.click("#rt-samples-done");
  assert.equal(await page.evaluate(() => document.activeElement.id), "rt-samples");
  await page.keyboard.type("512");
  await page.keyboard.press("Enter");
  await value(page, "samples", 512);
  await page.waitForFunction(() => document.querySelector("#render-panel progress").max === 512);
  await checkNumber(page, "bounces", "160");
  await checkNumber(page, "specularDepth", "128");
  assert.equal(await page.inputValue("#rt-bounces"), "160");
  assert.equal(await page.inputValue("#rt-samples"), "512");
});

test("two-axis lighting previews, cancels and commits as one edit", async (t) => {
  const page = await open(t);
  const ball = page.locator("#rt-sun-direction");
  const angles = () =>
    page.evaluate(() =>
      ["sunYaw", "sunPitch"].map((k) => document.getElementById("rt-" + k).valueAsNumber),
    );
  const before = await angles();
  const { x, y, width } = await ball.boundingBox();
  const drag = async () => {
    await page.mouse.move(x + width / 2, y + width / 2);
    await page.mouse.down();
    await page.mouse.move(x + width, y + width / 4, { steps: 4 });
  };
  await drag();
  const preview = await angles();
  assert.ok(preview[0] > before[0] && preview[1] > before[1]);
  assert.ok(await page.isDisabled("#undo"));
  await page.keyboard.press("Escape");
  await page.mouse.up();
  assert.deepEqual(await angles(), before);
  assert.ok(await page.isDisabled("#undo"));
  await drag();
  await page.mouse.up();
  assert.deepEqual(await angles(), preview);
  await page.keyboard.press("Control+z");
  await value(page, "sunYaw", before[0]);
  assert.deepEqual(await angles(), before);
  assert.ok(await page.isDisabled("#undo"));
  await page.keyboard.press("Control+Shift+z");
  await value(page, "sunYaw", preview[0]);
  assert.deepEqual(await angles(), preview);
  await ball.press("ArrowDown");
  assert.deepEqual(await angles(), [preview[0], preview[1] - 1]);
  const committed = await angles();
  await drag();
  await page.keyboard.press("Control+z");
  await page.mouse.up();
  assert.deepEqual(await angles(), committed);
  assert.ok(await page.isDisabled("#redo"));
  await drag();
  await page.keyboard.press("F2");
  await page.mouse.up();
  await page.waitForSelector("body[data-mode=model]");
  await page.keyboard.press("F2");
  await ball.waitFor();
  await value(page, "sunYaw", committed[0]);
  assert.deepEqual(await angles(), committed);
});

test("presets work from a closed section and return keyboard focus without extra undo steps", async (t) => {
  const page = await open(t);
  const trigger = button(page, "Световые схемы");
  // The first menu shares a lazy bundle with the menu bar. Escape must
  // dismiss a pending request without exiting render or stealing focus.
  const gate = Promise.withResolvers();
  await page.route(
    "**/editor-chrome.tsx",
    async (route) => {
      await gate.promise;
      await route.continue();
    },
    { times: 1 },
  );
  await trigger.press("ArrowDown");
  await page.keyboard.press("Escape");
  gate.resolve();
  assert.equal(await page.getAttribute("body", "data-mode"), "render");
  assert.equal(await trigger.getAttribute("aria-expanded"), "false");
  await click(page, "Солнце");
  const y = async () => (await button(page, "Окружение").boundingBox()).y;
  const before = await y();
  await trigger.press("ArrowUp");
  const night = page.getByRole("menuitem", { name: "Ночь" });
  await page.waitForFunction(() => document.activeElement?.textContent === "Ночь");
  assert.equal(await y(), before);
  await night.press("Escape");
  await night.waitFor({ state: "detached" });
  assert.ok(await trigger.evaluate((el) => document.activeElement === el));
  await trigger.press("ArrowDown");
  await page.waitForFunction(() => document.activeElement?.textContent === "Студия");
  await page.keyboard.press("ArrowDown");
  await page.waitForFunction(() => document.activeElement?.textContent === "Облачно");
  await page.keyboard.press("Enter");
  await value(page, "sky", "uniform");
  assert.equal(await page.isChecked("#rt-sun"), false);
  assert.ok(await page.isHidden("#rt-sunColor"));
  assert.ok(await page.isHidden("#rt-sunYaw"));
  assert.equal(await button(page, "Солнце").getAttribute("aria-expanded"), "false");
  assert.match(await button(page, "Туман").textContent(), /1/);
  await page.keyboard.press("Control+z");
  await value(page, "sky", "gradient");
  assert.ok(await page.isChecked("#rt-sun"));
  assert.ok(await page.isVisible("#rt-sunColor"));
  assert.match(await button(page, "Туман").textContent(), /Выкл/);
  assert.ok(await page.isDisabled("#undo"));
  for (let i = 0; i < 4; i++) await page.press(".panel-grip", "ArrowRight");
  await click(page, "Солнце");
  await checkNumber(page, "sunYaw", "-123.456");
  await click(page, "Оптика");
  await checkNumber(page, "focus", "-1000000");
  await click(page, "Эффекты");
  await click(page, "Обработка кадра");
  await page.getByRole("menuitem", { name: "Монохром" }).click();
  await value(page, "saturation", 0);
  await click(page, "Кадр");
  await click(page, "Размеры кадра");
  await page.getByRole("menuitem", { name: /Вертикальный · 9:16/ }).click();
  await value(page, "height", 1920);
  assert.equal(await page.inputValue("#rt-width"), "1080");
  await click(page, "Поменять оси");
  await value(page, "height", 1080);
  assert.equal(await page.inputValue("#rt-width"), "1920");
  await checkNumber(page, "width", "12000");
  await checkNumber(page, "samples", "100000");
  assert.match(await page.textContent("#rt-photo"), /12000 × 1080/);
});

// Native number editors can clip digits inside their shadow tree without
// reporting a wider scrollWidth. Compare against the real font metrics.
async function checkNumber(page, key, number) {
  const field = page.locator("#rt-" + key);
  await field.fill(number);
  await field.press("Enter");
  await value(page, key, number);
  const fits = await field.evaluate((el) => {
    const css = getComputedStyle(el);
    const probe = document.createElement("span");
    probe.style.cssText = "position:fixed;visibility:hidden;white-space:nowrap";
    probe.style.fontFamily = css.fontFamily;
    probe.style.fontSize = css.fontSize;
    probe.style.fontWeight = css.fontWeight;
    probe.textContent = el.value;
    document.body.append(probe);
    const width = probe.getBoundingClientRect().width;
    probe.remove();
    return width <= el.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight) + 1;
  });
  assert.ok(fits, key + " clips " + number);
}

test("scroll, disclosure state, animation and renderer reset are independent of the active tab", async (t) => {
  const page = await open(t);
  const offset = () => page.locator(".rt-settings").evaluate((el) => el.scrollTop);
  await page.selectOption("#rt-sky", "atmosphere");
  await page.locator("#render-panel").getByText("Рассеяние", { exact: true }).click();
  await click(page, "Пол");
  await click(page, "Туман");
  await page.locator("#rt-fogPhase").scrollIntoViewIfNeeded();
  const light = await offset();
  assert.ok(light > 0);
  await click(page, "Кадр");
  assert.equal(await offset(), 0);
  await click(page, "Геометрия и линии");
  await page.check("#rt-grid");
  await page.check("#rt-edges");
  await click(page, "Трассировка лучей");
  const frame = await offset();
  assert.ok(frame > 0);
  await click(page, "Свет");
  assert.equal(await offset(), light);
  assert.ok(await page.isVisible("#rt-rayleighColor"));
  await click(page, "Кадр");
  assert.equal(await offset(), frame);
  assert.ok(await page.isVisible("#rt-edgeWidth"));
  await click(page, "Другие действия рендера");
  await page.getByRole("menuitem", { name: /Облёт/ }).click();
  await page.waitForSelector("dialog[open] #seq-start");
  await page.keyboard.press("Escape");
  assert.equal(await offset(), frame);
  await click(page, "Другие действия рендера");
  await page.getByRole("menuitem", { name: "Сбросить настройки рендера" }).click();
  await value(page, "sky", "gradient");
  assert.ok(!(await page.isChecked("#rt-grid")));
  await page.click("#undo");
  await value(page, "sky", "atmosphere");
  assert.ok(await page.isChecked("#rt-grid"));
  assert.ok(await page.isChecked("#rt-edges"));
});

test("touch dragging the sphere and opening lower sections never scroll the scene away", async (t) => {
  const { page: source } = await editor(t, { hardware });
  const page = await source
    .context()
    .browser()
    .newPage({ viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await preferRussian(page);
  await page.goto(source.url());
  await page.waitForSelector("#layer-list .active", { state: "attached" });
  await page.tap("#modes [data-mode=render]");
  const ball = page.locator("#rt-sun-direction");
  await ball.waitFor();
  const initial = await page.inputValue("#rt-sunYaw");
  const rect = await ball.boundingBox();
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, dx, dy) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints:
        type === "touchEnd"
          ? []
          : [{ x: rect.x + rect.width / 2 + dx, y: rect.y + rect.height / 2 + dy }],
    });
  await touch("touchStart", 0, 0);
  await touch("touchMove", 36, 16);
  await touch("touchEnd");
  assert.notEqual(await page.inputValue("#rt-sunYaw"), initial);
  const fixedScene = async () =>
    assert.deepEqual(
      await page.evaluate(() => [
        window.scrollY,
        document.documentElement.scrollHeight - innerHeight,
        document.documentElement.scrollWidth - innerWidth,
        document.querySelector(".rt-settings").scrollWidth -
          document.querySelector(".rt-settings").clientWidth,
      ]),
      [0, 0, 0, 0],
    );
  const reachable = async (locator) =>
    assert.ok(
      await locator.evaluate((el) => {
        const bounds = el.getBoundingClientRect();
        return el.contains(
          document.elementFromPoint(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2),
        );
      }),
    );
  await button(page, "Световые схемы").tap();
  await page.getByRole("menuitem", { name: "Закат" }).tap();
  await button(page, "Туман").tap();
  await reachable(button(page, "Туман"));
  await fixedScene();
  await button(page, "Кадр").tap();
  await button(page, "Геометрия и линии").tap();
  await page.tap("#rt-grid");
  const last = page.locator("#rt-gridGroundOnly");
  await last.scrollIntoViewIfNeeded();
  await reachable(last);
  await fixedScene();
  await reachable(page.locator("#rt-save"));
  await page.setViewportSize({ width: 812, height: 375 });
  await button(page, "Свет").tap();
  await fixedScene();
  await reachable(page.locator("#rt-save"));
  assert.deepEqual(errors, []);
});
