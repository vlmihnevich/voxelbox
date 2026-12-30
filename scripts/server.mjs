import { manualPlugin } from "./manual.mjs";
import { createServer } from "node:http";
import { createReadStream } from "node:fs";
import { stat, readFile } from "node:fs/promises";
import { build, transform } from "esbuild";
import { resolve, extname, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const types = {
  ".js": "text/javascript",
  ".ts": "text/javascript",
  ".tsx": "text/javascript",
  ".mjs": "text/javascript",
  ".md": "text/markdown",
  ".html": "text/html",
  ".txt": "text/plain",
  ".json": "application/json",
  ".css": "text/css",
  ".png": "image/png",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".gif": "image/gif",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".tza": "application/octet-stream",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".vox": "application/octet-stream",
  ".vbox": "application/octet-stream",
  ".zip": "application/zip",
};

// Browser media players seek via single byte ranges, including suffix
// requests for a trailer. Unknown units and multipart requests use a full GET.
function videoRange(value, size) {
  const match = /^bytes=(\d*)-(\d*)$/i.exec(value ?? "");
  if (!match || (!match[1] && !match[2])) return;
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  if (!Number.isSafeInteger(start) || start > end || start >= size) return null;
  return { start, end };
}
export function server() {
  return createServer(async (req, res) => {
    try {
      if (!["GET", "HEAD"].includes(req.method)) {
        res.writeHead(405);
        return res.end();
      }
      let name = decodeURIComponent(new URL(req.url, "http://localhost").pathname).slice(1);
      // Support direct links and refresh on every /docs route. Assets and
      // Markdown files keep their normal MIME types.
      if (/^docs(?:\/[a-z0-9-]*)*$/i.test(name)) {
        const html = (await readFile(resolve(root, "index.html"), "utf8"))
          .replace("./src/editor-entry.ts", "./src/start.ts")
          .replace("<head>", '<head><base href="/">');
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" });
        return res.end(req.method === "HEAD" ? undefined : html);
      }
      if (name === "favicon.ico") {
        res.writeHead(204);
        return res.end();
      }
      if (name.split("/").some((part) => part.startsWith(".") || part.includes("\\"))) throw Error();
      let path = resolve(root, name);
      if (path !== resolve(root) && !path.startsWith(resolve(root) + sep)) throw Error();
      if ((await stat(path)).isDirectory()) {
        if (name && !name.endsWith("/")) {
          res.writeHead(301, { Location: "/" + name + "/" });
          return res.end();
        }
        name += "index.html";
        path = resolve(root, name);
      }
      const type = types[extname(name)];
      if (!type) throw Error();
      const filename = path,
        info = await stat(filename);
      if (!info.isFile()) throw Error();
      // TSX islands need npm resolution. Only bundle them on demand, with
      // the same JSX transform as the portable file. Keep the editor ESM.
      if (filename.endsWith(".tsx") && filename.startsWith(resolve(root, "src", "ui") + sep)) {
        const result = await build({
          entryPoints: [filename],
          plugins: [manualPlugin()],
          bundle: true,
          minify: true,
          format: "esm",
          target: "es2022",
          platform: "browser",
          write: false,
          jsx: "automatic",
        });
        res.writeHead(200, {
          "Content-Type": "text/javascript; charset=utf-8",
          "Cache-Control": "no-cache",
          "X-Content-Type-Options": "nosniff",
        });
        return res.end(req.method === "HEAD" ? undefined : result.outputFiles[0].contents);
      }
      if (filename.endsWith(".ts")) {
        const { code } = await transform(await readFile(filename, "utf8"), {
          loader: "ts",
          target: "es2022",
        });
        res.writeHead(200, {
          "Content-Type": "text/javascript; charset=utf-8",
          "Cache-Control": "no-cache",
          "X-Content-Type-Options": "nosniff",
        });
        return res.end(req.method === "HEAD" ? undefined : code);
      }
      const movie = type.startsWith("video/");
      const range =
        movie && req.method === "GET" ? videoRange(req.headers.range, info.size) : undefined;
      if (range === null) {
        res.writeHead(416, { "Content-Range": "bytes */" + info.size, "Accept-Ranges": "bytes" });
        return res.end();
      }
      res.writeHead(range ? 206 : 200, {
        "Content-Type": type + (type.startsWith("text/") ? "; charset=utf-8" : ""),
        "Content-Length": range ? range.end - range.start + 1 : info.size,
        ...(movie ? { "Accept-Ranges": "bytes" } : {}),
        ...(range
          ? { "Content-Range": "bytes " + range.start + "-" + range.end + "/" + info.size }
          : {}),
        "Cache-Control": "no-cache",
        "X-Content-Type-Options": "nosniff",
      });
      if (req.method === "HEAD") return res.end();
      const stream = createReadStream(filename, range);
      res.on("close", () => stream.destroy());
      stream.on("error", () => res.destroy()).pipe(res);
    } catch {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("File not found.");
    }
  });
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 4187);
  const app = server();
  app.listen(port, "127.0.0.1", () => {
    const base = "http://127.0.0.1:" + app.address().port + "/";
    console.log("Voxelbox · " + base + "\nHistory ·  " + base + "parity/");
  });
}
