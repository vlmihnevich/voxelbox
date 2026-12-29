import { readFile } from "node:fs/promises";
import { transform } from "esbuild";
const app = new URL("../src/", import.meta.url).href;
export async function load(url, context, nextLoad) {
  if (url.startsWith(app) && url.endsWith(".ts")) {
    const { code } = await transform(await readFile(new URL(url), "utf8"), {
      loader: "ts",
      sourcefile: url,
      target: "es2022",
      sourcemap: "inline",
      format: "esm",
    });
    return { source: code, format: "module", shortCircuit: true };
  }
  return nextLoad(url, context);
}
