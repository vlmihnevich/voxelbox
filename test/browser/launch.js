import { chromium } from "playwright";
import { existsSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { server as localServer } from "../../scripts/server.mjs";

function shell() {
  if (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH)
    return process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
  if (process.platform !== "darwin") return undefined;
  const root = join(homedir(), "Library/Caches/ms-playwright");
  if (!existsSync(root)) return;
  return readdirSync(root)
    .filter((name) => name.startsWith("chromium_headless_shell-"))
    .sort()
    .reverse()
    .map((name) =>
      join(
        root,
        name,
        "chrome-headless-shell-mac-" + (process.arch === "arm64" ? "arm64" : "x64"),
        "chrome-headless-shell",
      ),
    )
    .find((name) => existsSync(name));
}
export async function launch(hardware = false) {
  const args = hardware
    ? ["--disable-software-rasterizer", ...(process.platform === "darwin" ? ["--use-angle=metal"] : [])]
    : ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"];
  return chromium.launch({ executablePath: shell(), args });
}
// Existing interaction fixtures and Russian-language instructional captures
// address commands by their displayed labels. An unseeded tab tests first use.
export async function preferRussian(page) {
  await page.addInitScript(() => {
    if (window.top !== window) return;
    const key = "voxelbox.locale.v1";
    try {
      if (!localStorage.getItem(key)) localStorage.setItem(key, "ru");
    } catch (e) {
      if (e.name !== "SecurityError") throw e;
    }
  });
}
export async function editor(
  t,
  { width = 1440, height = 900, hardware = false, firstRun = false } = {},
) {
  const server = localServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => server.close());
  const browser = await launch(hardware);
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width, height } });
  if (!firstRun) await preferRussian(page);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.setDefaultTimeout(8000);
  await page.goto("http://127.0.0.1:" + server.address().port + "/");
  return { page, errors };
}
