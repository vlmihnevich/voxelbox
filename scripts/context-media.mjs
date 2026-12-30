import { execFileSync } from "node:child_process";
import { copyFile, readFile } from "node:fs/promises";
const { language } = JSON.parse(await readFile("out/guide/manifest.json", "utf8"));
for (const theme of ["Dark", "Light"]) {
  const prefix = "out/guide/" + theme;
  const target = "docs/media/keys-" + theme.toLowerCase() + (language === "en" ? "-en" : "");
  await copyFile(prefix + ".webp", target + ".webp");
  execFileSync("ffmpeg", [
    "-v",
    "error",
    "-y",
    "-i",
    prefix + ".mp4",
    "-vf",
    "scale=1152:720:flags=lanczos",
    "-an",
    "-c:v",
    "libx264",
    "-crf",
    "20",
    "-preset",
    "fast",
    "-pix_fmt",
    "yuv420p",
    "-movflags",
    "+faststart",
    target + ".mp4",
  ]);
}
