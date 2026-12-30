import { execFileSync } from "node:child_process";
import { copyFile } from "node:fs/promises";
for (const theme of ["Dark", "Light"]) {
  const prefix = "out/guide/" + theme;
  const target = "docs/media/keys-" + theme.toLowerCase();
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
