import { launch } from "../test/browser/launch.js";

const browser = await launch();
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on("pageerror", (e) => console.error("Page error", e));
  page.on("console", (m) => {
    if (["error", "warning"].includes(m.type())) console.error(m.text());
  });
  const origin = process.env.EDITOR_URL ?? "http://127.0.0.1:4187/";
  await page.goto(new URL(process.argv.includes("parity") ? "parity/" : ".", origin).href);
  await page.waitForTimeout(600);
  for (const step of process.argv.slice(2)) {
    if (step === "parity") continue;
    if (/^\d+x\d+$/.test(step)) {
      const [width, height] = step.split("x").map(Number);
      await page.setViewportSize({ width, height });
    } else if (step.startsWith("capture-")) {
      await page.waitForTimeout(350);
      await page.screenshot({ path: "/private/tmp/voxelbox-" + step.slice(8) + ".png" });
    } else if (step.startsWith("wait-")) await page.waitForTimeout(+step.slice(5));
    else if (step.startsWith("key-")) await page.keyboard.press(step.slice(4));
    else if (step.startsWith("set-")) {
      const [selector, value] = step.slice(4).split("=");
      await page.locator(selector).fill(value);
      await page.keyboard.press("Enter");
    } else await page.locator(step).first().click({ timeout: 4000 });
  }
  console.log(
    await page
      .locator("body")
      .evaluate((el) => [
        el.dataset.mode,
        document.querySelector("#count,#task-count")?.textContent,
        document.querySelector("#message,#title")?.textContent,
      ]),
  );
} finally {
  await browser.close();
}
