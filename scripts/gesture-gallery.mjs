// The page is copied next to its recordings. Relative links work for both
// file:// and the local dev server, including the unpacked portable edition.
import { readFile, writeFile, access } from "node:fs/promises";
const folder = new URL("../out/gestures/", import.meta.url);
const here = (file) => new URL(file, folder);
export async function writeGallery() {
  try {
    await access(here("manifest.json"));
  } catch (err) {
    if (err.code === "ENOENT") return;
    throw err;
  }
  const { videos } = JSON.parse(await readFile(here("manifest.json"), "utf8"));
  const video = videos["Extrusion.mp4"];
  for (const file of [
    "Poster.png",
    "Extrusion.png",
    "Extrusion.mp4",
    "Extrusion.webm",
    "Extrusion.gif",
  ])
    await access(here(file));
  const font = async (name) =>
    (
      await readFile(new URL("../src/ui/fonts/golos-text-" + name + ".woff2", import.meta.url))
    ).toString("base64");
  const license = await readFile(new URL("../src/ui/fonts/OFL.txt", import.meta.url), "utf8");
  const seconds = video.seconds.toLocaleString("en-US", { maximumFractionDigits: 1 });
  let page = await readFile(new URL("./gesture-gallery.html", import.meta.url), "utf8");
  page = page
    .replace("<!--font-license-->", "<!-- " + license.replaceAll("--", "—") + " -->")
    .replace("FONT-CYRILLIC", await font("cyrillic"))
    .replace("FONT-LATIN", await font("latin"))
    .replace("CLIP_INFO", video.width + " × " + video.height + " · " + seconds + " s");
  await writeFile(here("index.html"), page);
}
